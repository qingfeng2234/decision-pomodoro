# 决策番茄钟 — Agent 项目说明

## 开发范围

- 新功能和日常修复默认在 `pomodoro-react/` 进行。前端是 React + TypeScript + Vite，后端是 Hono + SQLite。
- `decision-pomodoro/` 是旧版前端，根目录 `start.bat` 仍启动旧版。`archives/` 是 v1.x 历史存档。只有任务明确涉及旧版或存档时才修改这些内容。
- React 版的使用、目录分工、部署和排障见 [pomodoro-react/README.md](pomodoro-react/README.md)。

## 启动与验证

从 `pomodoro-react/` 执行命令。建议使用 Node.js 24；首次安装运行 `npm ci`。

- 分别在两个终端运行 `npm run dev:server` 和 `npm run dev`。后端默认监听 3001，前端通过 Vite 的 `/api` 代理访问它。
- 改代码后按影响范围运行 `npm run build`、`npm run lint` 和 `npm test`。构建产物在 `dist/`，后端测试和路由同放在 `server/routes/`。
- 工具配置在 `config/`，根目录 `tsconfig.json` 是 TypeScript 项目入口。新增前端功能优先放进 `src/features/` 对应目录。

## 数据与迁移

- 会话历史保存在 SQLite，默认文件是 `pomodoro-react/data/pomodoro.db`，可用 `DATABASE_PATH` 覆盖。`data/` 不提交到 Git，不要用真实数据库验证会修改数据的操作。
- 计时档案、静音和音量留在浏览器 `localStorage`。历史读写失败时，先检查后端 `/api/health` 与 `config/vite.config.ts` 的代理；计时器能运行，不能证明后端正常。
- 修改 `server/db/schema.ts` 后运行 `npm run db:generate`，将生成的 SQL 和迁移元数据随代码提交。后端启动时会应用 `drizzle/` 下的迁移。

## 工作与版本管理

- 动手前明确目的、预期结果和验证方法；需求有实质歧义时先沟通。只改必要文件，保持现有风格；修复行为问题时先尝试复现，再验证修复。
- 功能变更更新仓库根目录的 `CHANGELOG.md`。提交时仅暂存本次相关文件，保留工作区中已有的其他改动。按项目工作流提交并推送；大版本用 Git tag 作回溯点，不复制目录留版本。
