// drizzle-kit 配置：改完 server/db/schema.ts 后跑 `npm run db:generate` 生成迁移 SQL 到 drizzle/
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/db/schema.ts',
  out: './drizzle',
});
