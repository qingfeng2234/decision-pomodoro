// /api/sessions —— 会话读写
// 写：前端整个 Session 发过来，在一个事务里拆进 4 张表（要么全成功，要么全不写）。
// 读：从 4 张表取出来，拼回前端用的 Session 形状。
import { Hono } from 'hono';
import { asc, eq, inArray } from 'drizzle-orm';
import { db } from '../db';
import { ideas, phases, sessions, tasks } from '../db/schema';
import type { PhaseKey, Session } from '../../src/state';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type SessionRow = typeof sessions.$inferSelect;

// 最小形状校验：只挡住明显不对的请求，不做完整 schema 校验
function isSession(x: unknown): x is Session {
  const s = x as Session;
  return (
    !!s &&
    typeof s === 'object' &&
    typeof s.date === 'string' &&
    DATE_RE.test(s.date) &&
    typeof s.version === 'number' &&
    Array.isArray(s.phases) &&
    Array.isArray(s.ideas) &&
    !!s.cards &&
    Array.isArray(s.cards.split?.tasks) &&
    typeof s.cards.exec?.rounds === 'object' &&
    typeof s.cards.review?.rounds === 'object'
  );
}

function toSessions(rows: SessionRow[]): Session[] {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const phaseRows = db.select().from(phases).where(inArray(phases.sessionId, ids)).orderBy(asc(phases.position)).all();
  const ideaRows = db.select().from(ideas).where(inArray(ideas.sessionId, ids)).orderBy(asc(ideas.position)).all();
  const taskRows = db.select().from(tasks).where(inArray(tasks.sessionId, ids)).orderBy(asc(tasks.position)).all();

  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    startTime: r.startTime,
    taskName: r.taskName,
    version: r.version,
    phases: phaseRows
      .filter((p) => p.sessionId === r.id)
      .map((p) => ({
        phase: p.phaseKey as PhaseKey,
        phaseName: p.phaseName,
        outputType: p.outputType,
        outputTypeName: p.outputTypeName,
        output: p.output,
        completedAt: p.completedAt,
      })),
    ideas: ideaRows.filter((i) => i.sessionId === r.id).map((i) => ({ text: i.text, capturedAt: i.capturedAt })),
    cards: {
      split: {
        bigProblem: r.bigProblem,
        tasks: taskRows
          .filter((t) => t.sessionId === r.id)
          .map((t) => ({ id: t.clientId, text: t.text, criterion: t.criterion })),
      },
      exec: { rounds: r.execRounds },
      review: { rounds: r.reviewRounds },
    },
  }));
}

export const sessionsRoute = new Hono();

// 某一天的全部会话：GET /api/sessions?date=2026-12-16
sessionsRoute.get('/', (c) => {
  const date = c.req.query('date');
  if (!date || !DATE_RE.test(date)) return c.json({ error: 'date 参数需为 YYYY-MM-DD' }, 400);
  const rows = db.select().from(sessions).where(eq(sessions.date, date)).orderBy(asc(sessions.id)).all();
  return c.json(toSessions(rows));
});

// 单个会话：GET /api/sessions/12
sessionsRoute.get('/:id', (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id)) return c.json({ error: 'id 需为整数' }, 400);
  const rows = db.select().from(sessions).where(eq(sessions.id, id)).all();
  if (rows.length === 0) return c.json({ error: 'not found' }, 404);
  return c.json(toSessions(rows)[0]);
});

// 保存一轮：POST /api/sessions，body 是前端的 Session
sessionsRoute.post('/', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '请求体不是合法 JSON' }, 400);
  }
  if (!isSession(body)) return c.json({ error: 'Session 结构不正确' }, 400);
  const s = body;

  const id = db.transaction((tx) => {
    const row = tx
      .insert(sessions)
      .values({
        date: s.date,
        startTime: s.startTime ?? null,
        taskName: s.taskName ?? '',
        bigProblem: s.cards.split.bigProblem ?? '',
        execRounds: s.cards.exec.rounds,
        reviewRounds: s.cards.review.rounds,
        version: s.version,
      })
      .returning({ id: sessions.id })
      .get();

    if (s.phases.length > 0) {
      tx.insert(phases)
        .values(
          s.phases.map((p, i) => ({
            sessionId: row.id,
            position: i,
            phaseKey: p.phase,
            phaseName: p.phaseName ?? '',
            outputType: p.outputType ?? '',
            outputTypeName: p.outputTypeName ?? '',
            output: p.output ?? '',
            completedAt: p.completedAt ?? '',
          })),
        )
        .run();
    }
    if (s.ideas.length > 0) {
      tx.insert(ideas)
        .values(s.ideas.map((it, i) => ({ sessionId: row.id, position: i, text: it.text ?? '', capturedAt: it.capturedAt ?? '' })))
        .run();
    }
    if (s.cards.split.tasks.length > 0) {
      tx.insert(tasks)
        .values(
          s.cards.split.tasks.map((t, i) => ({
            sessionId: row.id,
            position: i,
            clientId: t.id,
            text: t.text ?? '',
            criterion: t.criterion ?? '',
          })),
        )
        .run();
    }
    return row.id;
  });

  return c.json({ id }, 201);
});
