# 决策番茄钟（React 版）

决策番茄钟把一次专注拆成「拆解 → 执行 → 复盘」。先把问题写清楚，再用限时执行产出一个可用结果，最后记录结论和下一步。这个目录是 React 版：浏览器负责界面和计时，后端负责保存完成的会话。

## 先跑起来

需要 Node.js 24（本项目已在 Node.js 24.15.0 上验证）和 npm。先在仓库中进入 `pomodoro-react/`，按锁文件安装依赖：

```powershell
cd pomodoro-react
npm ci
```

在 `pomodoro-react/` 下打开两个终端，各跑一条命令：

| 终端 | 命令 | 预期结果 |
| --- | --- | --- |
| 后端 | `npm run dev:server` | API 默认监听 `http://localhost:3001`；首次启动会创建 SQLite 文件并应用迁移。 |
| 前端 | `npm run dev` | 打开 Vite 输出的 `Local` 地址。前端通过 `/api` 访问后端。 |

后端可以用 `Invoke-RestMethod http://localhost:3001/api/health` 检查。日常验收可以走一遍拆解、执行和复盘，保存会话后刷新页面，检查历史是否仍能读取。

## 如何使用

1. 在**拆解**阶段写下要解决的问题和可执行的任务。
2. 在**执行**阶段启动计时、推进任务并记录产出；可以在设置里调整各阶段用时和轮数。
3. 在**复盘**阶段记录结果与下一步。会话保存后，可以在历史里查看当天记录，或导出为 Markdown。

## 去哪里找文件

```text
pomodoro-react/
├── README.md                  # 项目入口文档
├── package.json               # 依赖和 npm 命令
├── package-lock.json          # npm 自动生成的依赖锁文件
├── tsconfig.json              # 编辑器和 tsc -b 使用的 TypeScript 项目入口
├── index.html                 # Vite 的 HTML 入口
├── .gitignore
├── config/                   # Vite、ESLint、Drizzle 和各部分 TypeScript 配置
├── docs/                     # 实施计划等开发文档
├── public/                   # 按 URL 访问的静态文件
├── src/                      # React 前端
│   ├── main.tsx / App.tsx      # 挂载应用 / 组装页面与流程
│   ├── state.ts / storage.ts  # 应用状态 / 会话 API 与本地设置的读写
│   ├── features/
│   │   ├── timer/             # 计时界面与计时 Hook
│   │   ├── decision/          # 拆解、执行、复盘
│   │   ├── history/           # 历史与 Markdown 导出
│   │   └── settings/          # 设置弹窗
│   ├── components/           # 页面级组件，如灵感列表和流程弹窗
│   ├── styles/               # 全局样式
│   └── assets/               # 由源码导入的图片等资源
├── server/
│   ├── index.ts              # API 入口
│   ├── routes/               # API 路由及就近存放的测试
│   └── db/                   # 数据库连接与表结构
└── drizzle/                  # 已提交的迁移 SQL 和元数据
```

加功能时，把同一功能的组件、Hook 和工具放在对应的 `src/features/` 子目录。跨功能的页面组装、状态和存储留在 `src/`。维护背景见 [React 实施计划](docs/react-implementation-plan.md)。

### 工具配置

| 文件 | 修改时机 |
| --- | --- |
| [`config/vite.config.ts`](config/vite.config.ts) | 改前端开发服务器、代理或构建设置。 |
| [`config/eslint.config.js`](config/eslint.config.js) | 改代码检查规则。 |
| [`config/drizzle.config.ts`](config/drizzle.config.ts) | 改数据库表结构入口或迁移输出目录。 |
| `config/tsconfig.app.json` | 改 `src/` 下前端代码的类型检查规则。 |
| `config/tsconfig.node.json` | 改 Vite、Drizzle 等工具配置的类型检查规则。 |
| `config/tsconfig.server.json` | 改 `server/` 下后端代码的类型检查规则。 |

根目录的 `tsconfig.json` 只负责引用三个子配置，方便编辑器识别项目。npm 命令会指向 `config/` 内的相关文件；开发、构建和数据库迁移仍在 `pomodoro-react/` 下执行。

## 数据与 API

- **会话历史**保存在 SQLite，默认路径是 `data/pomodoro.db`。`data/` 不进 Git；有需要保留的历史时，先停后端再备份数据库。部署时可用 `DATABASE_PATH` 把数据文件放到持久化卷。
- **计时档案、静音和音量**保存在当前浏览器的 `localStorage`，不会随 SQLite 备份迁移。
- **修改表结构**：先改 [`server/db/schema.ts`](server/db/schema.ts)，再运行 `npm run db:generate`，把新 SQL 和迁移元数据一起提交。后端启动时会自动应用迁移。

| 请求 | 用途 |
| --- | --- |
| `GET /api/health` | 检查 API 是否启动。 |
| `POST /api/sessions` | 保存会话。 |
| `GET /api/sessions?date=YYYY-MM-DD` | 按日期查询会话。 |
| `GET /api/sessions/:id` | 按 ID 查询一条会话。 |

## 检查与构建

| 命令 | 用途 |
| --- | --- |
| `npm run lint` | 检查代码规则。 |
| `npm test` | 运行后端测试，覆盖保存、查询、输入校验和事务回滚。 |
| `npm run build` | 检查 TypeScript 并把前端产物写到 `dist/`。 |
| `npm run preview` | 在本地预览构建结果。 |
| `npm run start:server` | 启动 API，不监听源码改动。 |

部署时把 `dist/` 交给静态站点服务，同时将同一站点的 `/api` 转发到后端，并给 SQLite 配置持久化路径。

## 常见问题

- **能计时，但历史无法读取或保存**：先确认后端已启动并能访问 `/api/health`。如果用了自定义 `PORT`，同步修改 `config/vite.config.ts` 里的开发代理目标。
- **`npm ci` 安装 SQLite 依赖时报错**：先用 `node --version` 检查是否为 Node.js 24，并确认是在 `pomodoro-react/` 下安装。
- **如何清理构建产物？** `dist/` 可用 `npm run build` 重建；`data/` 保存本地历史，清理目录时请保留。
