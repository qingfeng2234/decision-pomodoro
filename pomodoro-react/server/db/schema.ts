// Drizzle 表定义：一个 sqliteTable = 一张表；左边是 TS 里用的字段名，右边是库里真实的列名（snake_case）
//
// 一个前端 Session 拆成 4 张表：
//   sessions（主表，一轮番茄钟一行）
//   phases / ideas / tasks（子表，用 session_id 指回主表）
// 执行/复盘卡的多轮记录嵌套深、暂时不需要按内容查询，整块存成 JSON 列。
import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Cards } from '../../src/state';

export const sessions = sqliteTable(
  'sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD，按天查历史靠它
    startTime: text('start_time'),
    taskName: text('task_name').notNull().default(''),
    bigProblem: text('big_problem').notNull().default(''),
    execRounds: text('exec_rounds', { mode: 'json' }).$type<Cards['exec']['rounds']>().notNull(),
    reviewRounds: text('review_rounds', { mode: 'json' }).$type<Cards['review']['rounds']>().notNull(),
    version: integer('version').notNull(),
    createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [index('sessions_date_idx').on(t.date)],
);

// 每个阶段走完后的产出（output 就是 md 文本，TEXT 列放得下）
export const phases = sqliteTable(
  'phases',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: integer('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(), // 保持原来的先后顺序
    phaseKey: text('phase_key').notNull(), // split / exec1 / review1 / ...
    phaseName: text('phase_name').notNull().default(''),
    outputType: text('output_type').notNull().default(''),
    outputTypeName: text('output_type_name').notNull().default(''),
    output: text('output').notNull().default(''),
    completedAt: text('completed_at').notNull().default(''),
  },
  (t) => [index('phases_session_idx').on(t.sessionId)],
);

export const ideas = sqliteTable(
  'ideas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: integer('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    capturedAt: text('captured_at').notNull().default(''),
  },
  (t) => [index('ideas_session_idx').on(t.sessionId)],
);

// 拆分卡里的小任务。clientId 是前端生成的任务 id，执行卡的 checks 用它做 key，必须原样存回
export const tasks = sqliteTable(
  'tasks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: integer('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    clientId: text('client_id').notNull(),
    text: text('text').notNull().default(''),
    criterion: text('criterion').notNull().default(''),
  },
  (t) => [index('tasks_session_idx').on(t.sessionId)],
);
