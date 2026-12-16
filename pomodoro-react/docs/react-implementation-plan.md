# decision-pomodoro React 全栈实施计划

> 决策依据见 [requirements-and-decisions.md](requirements-and-decisions.md)。本计划替换旧的 whimsical-juggling-hamster.md（Next.js 版，已作废）。

## Context（为什么做这件事）

`decision-pomodoro` 现状是 Vite + 原生 JS 纯前端单页（约 2100 行 JS + 1090 行 CSS），数据存浏览器 localStorage。两个诉求：

1. **完成一个简洁、符合现代化习惯的工具**：上服务器 + 手机用，多设备同步（电脑为主、手机补充）。
2. **借项目学全栈**（第二优先级）。

结论：用 **Vite + React + TypeScript 重写前端** + **薄后端 + SQLite**，不用 Next.js（其 SSR/RSC/中间件对单用户工具 App 收益低、复杂度高）。

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | Vite + React + TypeScript |
| 后端 | Hono（默认，可换 Express）+ Node |
| 数据库/ORM | SQLite + Drizzle（默认，可换 Prisma 或原生 SQL） |
| 登录 | 单密码 + `jose` 签发 httpOnly session cookie |
| 部署 | Docker + Caddy（自动 HTTPS）+ SQLite 持久卷 |
| 手机 | 响应式 + PWA（可选） |

## 全局约束

- 单用户，不做注册/多租户。
- 完成大于完美、简单优先。
- 前后端分离：前端 Vite 起 dev server，后端独立进程；计时器逻辑保持客户端（锚定墙钟），服务端不负责倒计时。
- Git 工作流：每阶段 commit，里程碑打 tag。
- 老 `decision-pomodoro/` 原样保留，新应用放独立目录（默认 `pomodoro-react/`），功能对等后再切换。

## 分阶段路线图

### 阶段 0：基线打点
**目标：** 锁定迁移前基线。
**步骤：** `main` 打迁移前 tag `pre-react`；确认老 `decision-pomodoro` 仍可 `npm run dev`。
**验证：** `git tag` 可见 `pre-react`。

### 阶段 1：Vite + React + TS 脚手架
**目标：** 建起可运行的 React + TS 空壳。
**步骤：**
1. `npm create vite@latest pomodoro-react -- --template react-ts`
2. `npm run dev` 起服务；确认 `npm run build` 无错。
**验证：** `localhost:5173` 可见默认页；build 无错误。
commit：`chore: Vite + React + TS 脚手架`

### 阶段 2：UI 平移成 React（不碰后端）
**目标：** 现有界面翻译成 React 组件，状态暂用 React state + localStorage，专注组件/hooks/响应式。
**文件（`pomodoro-react/src/`）：**
- `components/TimerCard.tsx`、`SplitCard.tsx`、`ExecCard.tsx`、`ReviewCard.tsx`、`IdeaList.tsx`、`History.tsx`、`Modals.tsx`、`SettingsModal.tsx`、`GCalPanel.tsx`
- 移植 `decision-pomodoro/src/style.css`（沿用/组件化，先不引 CSS 框架）
**复用/对照的现有实现：**
- `decision-pomodoro/index.html`：DOM 结构逐块平移对照源。
- `decision-pomodoro/src/cards.js`：三张卡数据模型 shape（split/exec/review）原样保留为 React state。
- `decision-pomodoro/src/timer.js`：`phaseDeadline` 时间戳锚定逻辑（后台/息屏不漂移）**必须复用，不要重写成 `setInterval` 累减**。
**关键决策（本阶段内定）：** `useState` 还是 `useReducer`（默认 `useReducer`，状态结构已复杂）。
**验证：** 功能与现版对等；手机 ≈400px 下不横向滚动、可用。
commit：`feat: UI 平移成 React（状态仍 localStorage）` → tag `react-ui-parity`

### 阶段 3：数据上后端（SQLite + API）
**目标：** 用 SQLite 取代 localStorage，读写走 API。
**文件：**
- `server/db/schema.ts`（Drizzle 表定义）、`server/db/index.ts`（连接单例）
- `server/routes/sessions.ts`、`server/routes/sessions/[id].ts`
- 前端状态层：localStorage 读写 → `fetch` API
**数据模型（草案，展开时定稿）：**
- `Session`：id、date、startTime、taskName、linkedEventId?、version、createdAt
- `Phase`：id、sessionId、phaseKey（split/exec1/review1/…）、phaseName、outputType、output、completedAt
- `Idea`：id、sessionId、text、capturedAt
- `Task`：id、sessionId、text、criterion、order
- 深层 cards（exec.rounds/review.rounds）：本阶段内定「归一化 + 少量 JSON 列」还是全 JSON。
- 「结果文件」若是真文件附件 → 文件存磁盘、DB 存路径；待确认。
**验证：** 清空浏览器数据后，仍能通过 API 读到服务端持久化历史。
commit：`feat: 数据持久化上后端（SQLite + API）`

### 阶段 4：登录（单密码 + session cookie）
**目标：** 未登录跳登录页；手机/电脑登录后看到同一份数据。
**文件：**
- `server/auth.ts`（密码校验 + `jose` 签发/校验 httpOnly cookie）
- `server/routes/auth.ts`（login/logout）
- 前端 `Login` 页 + 请求守卫（401 → 跳登录）；后端中间件保护 `/api/*`
**步骤：** 密码放 `AUTH_PASSWORD`（`.env`，不提交，附 `.env.example`）；登录签发 httpOnly cookie。
**验证：** 未登录访问被重定向；登录后跨设备看到同一数据。
commit：`feat: 单用户登录（session cookie）` → tag `react-auth`

### 阶段 5：密钥上移（GCal token、AI key）
**目标：** GCal OAuth token、AI API Key 从浏览器挪到服务端。
**文件：**
- `server/routes/ai.ts`（服务端读 `AI_API_KEY` 转发）
- `server/routes/gcal/*`（OAuth 流程改服务端，token 存 DB）
**验证：** 浏览器 DevTools / localStorage 不再出现明文 key 或 token。

### 阶段 6：部署到 VPS（Docker + Caddy）
**目标：** 手机通过 `https://域名` 访问。
**文件：**
- `pomodoro-react/Dockerfile`（构建前端静态产物 + 起后端）
- `docker-compose.yml`（前端 + 后端 + SQLite 持久卷）
- `Caddyfile`（反向代理 + 自动 HTTPS）
**验证：** 手机浏览器通过 `https://域名` 打开、登录、容器重启数据不丢。
commit → tag `react-deployed`

### 阶段 7：PWA（可选收尾）
**目标：** 可加主屏、离线可用。
**文件：** `public/manifest.json`、`public/sw.js`。
**验证：** 手机「添加到主屏幕」后图标出现，断网核心页面仍可打开。

## 全栈学习路径

总原则：以项目为主线，概念用到才学；每个概念最小闭环「看官方文档 → 在项目里用 → 卡住回查」。

| 阶段 | 真正学到什么 | 该补的理论 |
|---|---|---|
| 1 脚手架 | Vite 项目结构、React + TS 工程化 | React 官方「快速入门」；TS 基础类型 |
| 2 UI 平移 | React 组件/JSX/props/state/hooks、受控组件、响应式 | React「描述 UI」「State 管理」 |
| 3 数据上后端 | REST API、SQLite/关系模型、前后端联调 | Drizzle 文档；SQL 基础；fetch 数据流 |
| 4 登录 | cookie/session 认证、httpOnly、密码哈希理念 | cookie vs token 科普 |
| 5 密钥上移 | 环境变量、密钥不能进前端、OAuth 流程 | OAuth 授权码流程 |
| 6 部署 | Docker、反向代理、HTTPS/TLS、持久卷、备份 | Docker「Get started」；Caddy quick start |
| 7 PWA | service worker、缓存策略、manifest | MDN「Service Worker API」 |

## 里程碑与 tag

| 阶段 | tag |
|---|---|
| 0 | `pre-react` |
| 2 完成 | `react-ui-parity` |
| 4 完成 | `react-auth` |
| 6 完成 | `react-deployed` |

## 待确认事项（阻塞对应阶段）

1. TypeScript：默认一起上（可改）——阻塞阶段 1
2. 后端框架：Hono 还是 Express（默认 Hono）——阻塞阶段 3
3. 数据访问：Drizzle / Prisma / 原生 SQL（默认 Drizzle）——阻塞阶段 3
4. 「结果文件」是真实文件附件，还是文本——阻塞阶段 3（数据模型）
5. 老 localStorage 历史是否迁移（默认从新开始）——阻塞阶段 3
6. 新应用目录名（默认 `pomodoro-react/`）——阻塞阶段 1

## 端到端验收方式

- 功能对等：逐阶段跑通后，用老 `decision-pomodoro` 对照核心流程（拆分 → 执行 → 复盘 → 导出/回写）。
- 跨设备：手机 + 电脑同时登录，验证同一份数据、计时器后台/息屏不漂移。
- 数据持久化：重启容器后历史仍在（SQLite 卷挂载正确）。
- 安全：浏览器侧无明文密钥；未登录无法访问 `/api/*`。
