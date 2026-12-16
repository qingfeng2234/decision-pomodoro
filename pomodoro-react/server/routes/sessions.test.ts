// /api/sessions 接口测试：node:test + tsx，直接调用 Hono 的 request()，不起端口。
// 每次运行用一个临时 SQLite 文件，跑完删掉，不碰 data/pomodoro.db。
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Session } from '../../src/state';

const dir = mkdtempSync(join(tmpdir(), 'pomodoro-test-'));
process.env.DATABASE_PATH = join(dir, 'test.db');
// db 模块在导入时就打开文件并跑迁移，所以必须在设置 DATABASE_PATH 之后再动态加载
const { db } = await import('../db');
const { sessionsRoute } = await import('./sessions');

after(() => {
  db.$client.close();
  rmSync(dir, { recursive: true, force: true });
});

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    date: '2026-12-16',
    startTime: '09:00',
    taskName: '写测试',
    version: 2,
    phases: [
      { phase: 'split', phaseName: '拆分', outputType: 'conclusion', outputTypeName: '结论', output: '- a\n- b', completedAt: '09:05' },
      { phase: 'exec1', phaseName: '执行', outputType: 'conclusion', outputTypeName: '结论', output: '做完了', completedAt: '09:30' },
    ],
    ideas: [
      { text: '想法一', capturedAt: '09:10' },
      { text: '想法二', capturedAt: '09:20' },
    ],
    cards: {
      split: {
        bigProblem: '大问题',
        tasks: [
          { id: 't1', text: '任务1', criterion: '标准1' },
          { id: 't2', text: '任务2', criterion: '标准2' },
        ],
      },
      exec: { rounds: { 1: { checks: { t1: true, t2: false }, outputType: 'conclusion', output: '结论', stuck: '' } } },
      review: { rounds: { 1: { finding: '发现', mistake: '', nextStep: '下一步' } } },
    },
    ...overrides,
  };
}

function post(body: unknown) {
  return sessionsRoute.request('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function getByDate(date: string): Promise<Session[]> {
  const res = await sessionsRoute.request('/?date=' + date);
  assert.equal(res.status, 200);
  return (await res.json()) as Session[];
}

describe('POST + GET 往返', () => {
  test('完整 Session 存进去再读出来，内容一致（多了服务端 id）', async () => {
    const input = makeSession({ date: '2026-01-01' });
    const res = await post(input);
    assert.equal(res.status, 201);
    const { id } = (await res.json()) as { id: number };
    assert.ok(Number.isInteger(id));

    const got = await sessionsRoute.request('/' + id);
    assert.equal(got.status, 200);
    assert.deepEqual(await got.json(), { id, ...input });
  });

  test('没有阶段/想法/任务的会话也能存取', async () => {
    const input = makeSession({ date: '2026-01-02', startTime: null, phases: [], ideas: [] });
    input.cards.split.tasks = [];
    const res = await post(input);
    assert.equal(res.status, 201);
    const { id } = (await res.json()) as { id: number };
    assert.deepEqual(await getByDate('2026-01-02'), [{ id, ...input }]);
  });

  test('按日期查询只返回当天的，且按保存顺序', async () => {
    await post(makeSession({ date: '2026-02-01', taskName: '第一轮' }));
    await post(makeSession({ date: '2026-02-02', taskName: '别的日子' }));
    await post(makeSession({ date: '2026-02-01', taskName: '第二轮' }));

    const list = await getByDate('2026-02-01');
    assert.deepEqual(
      list.map((s) => s.taskName),
      ['第一轮', '第二轮'],
    );
    // 子表各自按 position 还原顺序，且没有串到别的会话
    for (const s of list) {
      assert.deepEqual(s.phases.map((p) => p.phase), ['split', 'exec1']);
      assert.deepEqual(s.ideas.map((i) => i.text), ['想法一', '想法二']);
      assert.deepEqual(s.cards.split.tasks.map((t) => t.id), ['t1', 't2']);
    }
    assert.deepEqual(await getByDate('2026-02-03'), []);
  });
});

describe('输入校验', () => {
  test('GET 缺少或格式错误的 date → 400', async () => {
    assert.equal((await sessionsRoute.request('/')).status, 400);
    assert.equal((await sessionsRoute.request('/?date=2026-1-1')).status, 400);
  });

  test('GET /:id 非整数 → 400，不存在 → 404', async () => {
    assert.equal((await sessionsRoute.request('/abc')).status, 400);
    assert.equal((await sessionsRoute.request('/999999')).status, 404);
  });

  test('POST 非法 JSON → 400', async () => {
    assert.equal((await post('{not json')).status, 400);
  });

  test('POST 结构不对 → 400，且什么都没写', async () => {
    assert.equal((await post({ date: '2026-03-01' })).status, 400);
    assert.equal((await post({ ...makeSession(), date: '2026/03/01' })).status, 400);
    const noCards = { ...makeSession({ date: '2026-03-01' }), cards: undefined };
    assert.equal((await post(noCards)).status, 400);
    assert.deepEqual(await getByDate('2026-03-01'), []);
  });
});

describe('事务', () => {
  test('子表写入失败时主表也回滚', async () => {
    const bad = makeSession({ date: '2026-04-01' });
    // 通过了最小形状校验，但 tasks.client_id 是 NOT NULL，插入子表时会失败
    delete (bad.cards.split.tasks[0] as Partial<{ id: string }>).id;
    const res = await post(bad);
    assert.equal(res.status, 500);
    assert.deepEqual(await getByDate('2026-04-01'), []);
  });
});
