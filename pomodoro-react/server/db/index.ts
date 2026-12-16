// 数据库连接：整个进程只开一次（模块只会被加载一次，天然单例）
// 启动时自动跑 drizzle/ 目录里的迁移，所以新机器上第一次启动就会建好表。
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

// 数据文件位置：默认 pomodoro-react/data/pomodoro.db，可用 DATABASE_PATH 覆盖（部署时指向持久卷）
const dbPath = resolve(process.env.DATABASE_PATH ?? resolve(projectRoot, 'data/pomodoro.db'));
mkdirSync(dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL'); // 读写互不阻塞
sqlite.pragma('foreign_keys = ON'); // 让 onDelete: cascade 生效

export const db = drizzle({ client: sqlite, schema });

migrate(db, { migrationsFolder: resolve(projectRoot, 'drizzle') });
