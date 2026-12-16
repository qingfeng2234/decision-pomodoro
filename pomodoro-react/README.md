# 决策番茄钟（React 版）

用番茄钟推进拆解、执行和复盘，并查看历史或导出 Markdown。前端使用 React、TypeScript 和 Vite，后端使用 Hono 和 SQLite。

## 本地运行

在 `pomodoro-react/` 下安装依赖：

```sh
npm ci
```

然后在同一目录下开两个终端，分别运行：

```sh
npm run dev:server  # 后端 API，默认监听 3001 端口
npm run dev         # 前端，打开 Vite 打印的地址
```

开发时，Vite 把 `/api` 请求代理到后端。后端未启动时仍可计时，但无法读取或保存历史记录，页面会给出提示。

## 目录结构

```text
pomodoro-react/
├── README.md      # 本文件：启动方式和维护约定
├── docs/          # 实施计划
├── public/        # 通过公开 URL 访问的静态文件
├── src/
│   ├── main.tsx   # 前端入口，按顺序加载全局样式
│   ├── App.tsx    # 组装页面并串联各功能
│   ├── state.ts   # 应用状态与状态更新规则
│   ├── features/
│   │   ├── timer/      # 计时界面和 Hook
│   │   ├── decision/   # 拆解、执行、复盘
│   │   ├── history/    # 历史和 Markdown 导出
│   │   └── settings/   # 设置弹窗
│   ├── components/    # 页面级组件（灵感列表、流程弹窗）
│   ├── styles/        # 全局样式
│   └── assets/        # 通过源码引用的资源
├── server/
│   ├── index.ts   # 后端入口
│   ├── routes/    # API 路由及对应测试
│   └── db/        # 数据库连接与表结构
└── drizzle/       # 数据库迁移和元数据
```

新增代码先找它的功能归属：同一功能的组件、Hook 和工具放在对应的 `features/<功能>/`；应用入口和跨功能模块留在 `src/`。路由测试与路由文件同目录。项目级工具配置和 `index.html` 留在根目录。迁移背景见 [React 实施计划](docs/react-implementation-plan.md)。

## 后端与数据库

- 接口：`GET /api/health`、`POST /api/sessions`、`GET /api/sessions?date=YYYY-MM-DD`、`GET /api/sessions/:id`。
- SQLite 默认写到 `data/pomodoro.db`，已被 Git 忽略。`DATABASE_PATH` 可指定其他路径，部署时指向持久化卷。
- `PORT` 默认是 `3001`。本地修改端口时，同步修改 `vite.config.ts` 中的代理目标。
- 后端启动时自动执行 `drizzle/` 下的迁移。修改 `server/db/schema.ts` 后，运行 `npm run db:generate` 并提交生成的迁移文件。
- 非开发环境可用 `npm run start:server` 启动 API。

## 常用检查

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 检查 TypeScript 并构建前端到 `dist/` |
| `npm run lint` | 运行 ESLint |
| `npm test` | 运行后端测试 |
