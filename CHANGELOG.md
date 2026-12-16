# CHANGELOG - 决策番茄钟

## 未发布

- 将 React 版工具配置收进 `config/`，保留 npm 命令和 TypeScript 项目入口；扩充 README 的使用、开发、数据维护与排障说明。

- 按计时、决策、历史和设置整理 React 版前端；将样式和实施计划移入对应目录，并在 README 记录启动方式与文件归位规则。

## 版本存档

| 版本 | 文件 | 内容 |
|------|------|------|
| v1.1 | `archives/pomodoro-v1.1.html` | + 时间自定义设置（配置档案系统）+ 音效基础设施 |
| v1.2 | `archives/pomodoro-v1.2.html` | + 木鱼音效系统（ConvolverNode 混响）+ Google Calendar 集成 + AI 辅助 |
| v1.3 | `archives/pomodoro-v1.3.html` | + 产出类型胶囊按钮组 + placeholder 联动 |
| v1.4 | `archives/pomodoro-v1.4.html` | + 轮次选择器（1轮/2轮）+ 蓝色色调优化 |
| v1.5 | `archives/pomodoro-v1.5.html` | + 浏览器通知（阶段完成时桌面弹窗） |
| **v2.0** | `decision-pomodoro/` | 从单 HTML 重构为 Vite + 模块化 JS，继承 v1.5 全部功能 |

### 版本命名对照

| 旧命名 | 新命名 |
|--------|--------|
| pomodoro-v2.html | v1.1 |
| pomodoro-v3.html | v1.2 |
| pomodoro-v4.html | v1.3 |
| pomodoro-v5.html | v1.4 |
| pomodoro-v6.html | v1.5 |
| decision-pomodoro/ (Vite) | **v2.0** |

### 当前文件结构

```
20250611-番茄钟决策系统/
├── decision-pomodoro/            # v2.0 项目（Vite 模块化）
│   ├── index.html
│   ├── package.json
│   ├── public/favicon.svg
│   └── src/
│       ├── main.js
│       ├── timer.js
│       ├── ui.js
│       ├── state.js
│       ├── config.js
│       ├── sound.js
│       ├── storage.js
│       ├── export.js
│       ├── settings.js
│       ├── ai.js
│       └── style.css
├── 启动番茄钟.bat                 # 一键启动 Vite 开发服务器
├── agent-v2.0.md                  # 最新版说明
├── CLAUDE.md                      # 项目说明
├── CHANGELOG.md                   # 本文件
└── archives/                      # v1.x 旧版本存档
    ├── pomodoro-v1.1.html
    ├── pomodoro-v1.2.html
    ├── pomodoro-v1.3.html
    ├── pomodoro-v1.4.html
    ├── pomodoro-v1.5.html
    ├── agent-v1.1.md
    ├── agent-v1.2.md
    ├── agent-v1.3.md
    ├── agent-v1.4.md
    ├── agent-v1.5.md
    └── 启动番茄钟-v1.0.md
```

---

## 2026-12-16：React 版蓝白工作台

- 桌面双栏、手机单列；拆分、执行、复盘和今日记录共用工作区。
- 用 SVG 白云显示当前阶段进度，背景增加微风动效并尊重减少动态效果设置。
- 移除卡住操作及输入区，保留既有历史数据。
- 当前阶段使用单条加厚斜纹进度条，切换阶段时重新计进度；放大桌面字号并调整间距，简化今日记录区，并支持多行想法便签。
- 工作区下方加入水波与楷体诗词，首批为苏轼诗词，按北京时间每两天轮换。
- 诗词出处右对齐，统一提示和字号；声音移到设置，移除界面上的执行轮次切换入口。

---

## 2026-12-16：取消 React 版执行中途专注检查

- 执行阶段满 10 分钟不再弹出「还在主线上吗？」或暂停计时。
- 保留倒数提示音和阶段结束提醒。
- 首版部署采用免登录方案。

---

## 2026-12-16：React 版后端持久化（阶段 3）

- 使用 Hono、Drizzle 和 SQLite 保存会话及相关阶段、任务和想法，前端通过 API 读取和保存当天记录。
- 时间配置和声音偏好继续保存在浏览器 localStorage；旧版历史不迁移。
- 后端启动时自动执行数据库迁移，运行方式见 `pomodoro-react/README.md`。
- 验证：8 项后端测试和前端构建通过；使用临时数据库验证保存、重启后读取和 Markdown 生成。
- 浏览器中的完整操作流程仍待用户试用。

---
## 2026-12-16：React + TypeScript 迁移（阶段 2：UI 平移）

从原生 JS 平移为 React + TypeScript，功能与旧版 `decision-pomodoro` 对等；Google 日历、AI 助手决定不做。

### 改动
- 新建 `pomodoro-react/`（Vite + React 19 + TypeScript，零运行时依赖）
- **状态层 `src/state.ts`**：旧版 25 个全局变量收敛为一个 `AppState`，用 `useReducer` 统一改状态。reducer 保持纯函数——`Date.now`/`localStorage`/声音等副作用不进 reducer，由调用方通过 action 传入
- **计时器 `src/hooks/useTimer.ts`**：复用旧版 `phaseDeadline` 绝对截止时刻锚定逻辑（后台/息屏不漂移），`visibilitychange` 回前台即时校正；`useRef` 存 deadline/interval 副作用句柄
- **组件 `src/components/`**：`TimerCard`（顶部声音/音量/设置图标 + 开始/暂停/完成/卡住/结束本轮 + footer 槽）、`SplitCard`/`ExecCard`/`ReviewCard` 三张胶囊卡、`IdeaList`、`History`（含 Markdown 导出）、`Modals`（专注/卡住/止损/时间到弹窗）、`SettingsModal`
- **音效/通知/存储**：`sound.ts`（木鱼合成音）、`notifications.ts`（桌面通知）、`storage.ts`（会话 + 配置 localStorage 读写）
- **导出 `src/export.ts`**：Markdown 导出（今日记录一键下载为 `.md`），历史区底部加「📝 导出 Markdown」按钮
- `#root { display: contents }` 消除 React 根节点对旧版 body→.container 弹性布局的影响

### 文件变化
- `pomodoro-react/src/state.ts`、`hooks/useTimer.ts`、`components/*.tsx`、`sound.ts`、`notifications.ts`、`storage.ts`、`export.ts`、`style.css`、`index.css`、`App.tsx`、`main.tsx`

### 决定不做 / 暂缓
- Google 日历连接、AI 助手：决定不做（AI 占位按钮已移除）
- 强制止损触发逻辑（`checkStandardMet`）：先不做
- ICS/日历导出：不做（仅保留 Markdown 导出）

### 验证
- `npm run build` 通过（31 modules transformed，无错误）
- 功能与旧版对等，浏览器手动验证待用户使用

---

## 2026-06-23：v3.6 CSS 设计令牌地基
### 改动
- style.css 抽出 :root 设计令牌（颜色/圆角/阴影/过渡），逐像素不变，为深色模式铺路

## 2026-06-23：v3.5 计时准确性 + 卡住落实 + 桌面通知

### 修复
- **后台/息屏计时漂移**：倒计时从「每秒自减」改为「基于绝对截止时刻反算」。
  切到后台标签或息屏导致 `setInterval` 被节流/暂停时，回到前台会立刻校正到真实剩余时间。
  并监听 `visibilitychange`，恢复可见时即时刷新显示。
- **桌面通知形同虚设**：权限申请从「页面加载时自动请求」（常被浏览器静默忽略）改为
  在点击「开始」（真实用户手势）时请求；权限被拦截时给出一次性提示，告知如何开启。

### 改动
- **「卡住了」策略落实为具体文字**：选择应对策略后追问一句（最小版本是什么 / 新问法是什么 /
  第一个动作是什么），把回答拼成完整一句写入当轮「卡住记录」，不再只塞一个静态标签。

### 文件变化
- `src/timer.js`：
  - 新增 `phaseDeadline` 时间戳锚点 + `tick()`；`startTimer` 用截止时刻驱动倒计时
  - 新增 `visibilitychange` 监听器，回前台即时校正
  - 新增 `ensureNotificationPermission()`，在「开始」时按用户手势申请通知权限
  - `sendNotification()` 在无权限时给出一次性开启提示
  - `handleStuckOption()` 改为追问式具体化

---


### 新增
- GCal OAuth 连接（GIS Token Client，calendar.readonly + userinfo.email scope）
- 今日日程面板（含全天事件标记、点击选中/取消）
- 番茄钟 session 关联到日程事件（linkedEvent 字段）
- 历史记录展示关联日程
- ICS 导出含关联（RFC 5545 DESCRIPTION 转义）
- Markdown 导出含关联日程

### 改动
- 新增 `src/calendar.js` 模块（OAuth + Calendar API + 事件管理）
- 新增 `pomodoro_gcal_config` localStorage key
- HTML 新增 GCal 连接栏 + 日程面板（`.gcal-section`）
- 统一 CustomEvent 通信：`gcal:connected` / `gcal:disconnected` / `gcal:events` / `gcal:error` / `gcal:link-event`

### 安全
- `disconnect()` 调用 Google OAuth revoke endpoint 撤销服务端 token
- scope 最小权限：只读日历 + 仅 email 身份识别
- ICS 输出按 RFC 5545 转义（防逗号/分号/换行破坏格式）

### 文件变化
- `src/config.js`：新增 GCAL_CONFIG_KEY
- `src/calendar.js`：新建（~300 行）
- `index.html`：GCal 连接栏 + 日程面板 + 样式
- `src/main.js`：GCal 按钮绑定 + 事件处理
- `src/storage.js`：历史渲染含关联日程
- `src/export.js`：ICS/MD 导出含关联 + ICS 转义
- `CHANGELOG.md`：本文件

## 2026-06-17：v3.3 想法拦截器添加清空按钮

### 问题
`🛡️ 新想法拦截器` 列表随 session 推进只增不减，整页越来越冗余。

### 变化
- 拦截器 label 行加入 `🗑️` 图标按钮（黄色基调匹配 idea-capture）
- `currentSession.ideas.length > 0` 时显示，为 0 时隐藏
- 点击 → confirm 确认 → 调用新增的 `timer.js / clearIdeas()` 清空 + 持久化

### 文件变化
- `decision-pomodoro/index.html`：label 行加 `#btnClearIdeas`
- `decision-pomodoro/src/timer.js`：新增 `clearIdeas()`；`renderIdeas()` 同步按钮 hidden 状态
- `decision-pomodoro/src/main.js`：import `clearIdeas` + 绑定 click + confirm
- `decision-pomodoro/src/style.css`：新增 `.idea-clear-btn` 紧凑黄色样式

---

## 2026-06-17：v3.2 AI 测试连接错误提示改进

### 问题
配置 DeepSeek 时 endpoint 漏写 `/v1/chat/completions`，服务器返回空响应，`testAIConnection` 强行 `r.json()` 失败，提示是迷惑的 `Failed to execute 'json' on 'Response': Unexpected end of JSON input`，看不出真实原因。

### 变化
- `ai.js / testAIConnection` 改写为 async/await：
  - 先 `await r.text()` 拿原文，避免 body 二次读取
  - 非 2xx → 显示 `❌ HTTP {status}：{正文前 200 字}`
  - 2xx 但非 JSON → 显示 `❌ 响应不是 JSON：{前 100 字}`
  - 网络层异常 → 显示 `❌ 网络错误：{message}`
- 用内嵌 `setResult(level, text)` 替代重复的 DOM 操作

### 文件变化
- `decision-pomodoro/src/ai.js`

---

## 2026-06-17：v3.1 胶囊卡瘦身 + R2 按需添加

### 根因诊断
v3.0 体验后发现整页向下拉得太长。问题是结构性的：执行卡 / 复盘卡默认渲染 R1+R2 两段，纵向高度 ≈ 拆分卡的 2 倍；三列因 grid stretch 被拉到等高，拆分阶段时 R2 完全是"未来的事"，纯视觉负担。降字号/padding 治标不治本。

### 关键变化
- **默认 1 轮模式**：`DEFAULT_ROUNDS` 由 2 → 1；默认"经典" profile rounds 由 2 → 1
- **R2 按需添加**：执行卡末尾出现 `+ 添加轮次 2` 按钮 → 一键追加 R2（重建 `PHASE_ORDER` / `PHASES` / phase-indicator / subtitle）；已添加但未进入时变 `− 移除轮次 2`；已进入 R2 后置灰显示 `✓ 已启用 2 轮`
- **`min-height: 380px` → `min-height: 0`**：三列自适应内容，不再硬撑空白
- **产出形式按钮组折叠**：用 `<details>` 包住 4 个类型按钮（默认折叠，summary 显示"📐 产出形式 · 当前: 主结论"），textarea 仍常驻；默认形态减少 ~50px 高度
- **R2 toggle 按钮放在 `.capsule-body` 外**：避开 locked 状态的 `pointer-events: none`，确保拆分阶段也能点

### 文件变化
- `decision-pomodoro/src/config.js`：DEFAULT_ROUNDS / 默认 profile rounds
- `decision-pomodoro/src/cards.js`：`renderExecCard` 改按 `currentRounds` 循环；新增 `addRound2 / removeRound2 / canRemoveRound2 / renderRoundToggle / updateOutputTypeLabel`
- `decision-pomodoro/src/main.js`：`#btnToggleRound2` 事件绑定；默认 profile rounds 改 1
- `decision-pomodoro/src/settings.js`：`applyAndClose` 后调 `renderAllCards / renderRoundToggle`
- `decision-pomodoro/index.html`：执行卡 4 类型按钮包进 `<details>`；R2 默认 hidden；R2 toggle 按钮放卡底（capsule-body 外）
- `decision-pomodoro/src/style.css`：min-height 取消；`.exec-round + .exec-round` 兄弟选择器替代 margin-bottom；新增 `.round-toggle-btn`、`.output-type-details summary` 样式

### 验证
- `vite build` 通过（16 modules transformed，0 错误，1 个动态 import warning 不影响运行）
- 浏览器手动验证待用户使用

---

## 2026-06-17：v3.0 三胶囊卡架构

把原本"同一个 textarea 三阶段共用"的设计拆成 **3 张胶囊卡横向 grid**（拆分 / 执行 / 复盘），解决"切换阶段时上一阶段内容留不留"的死结——已写完的内容不消失，只是从"可编辑"变成"已锁定参考卡"，下一阶段在新卡里写，上一阶段的卡常驻可见。

### UI 变化
- 三张卡横向并列（移动端 < 900px 降级为纵向）
- 当前阶段卡高亮 + 可编辑，已完成卡变 ✓ 状态，未到达卡 locked + 半透明
- 执行卡 / 复盘卡内部纵向堆叠 **轮次 1 / 轮次 2** 小节；1 轮模式下 R2 自动隐藏
- container 最大宽度 600px → 1180px 容纳三列

### 数据模型升级（`session.version = 3`）
- 拆分卡：`{ bigProblem, tasks: [{id, text, criterion}] }`
- 执行卡：`{ rounds: { 1: {checks, outputType, output, stuck}, 2: {...} } }`
- 复盘卡：`{ rounds: { 1: {finding, mistake, nextStep}, 2: {...} } }`
- 拆分任务自动镜像到执行卡的勾选列表 + 复盘卡的只读对照列表
- 旧 v2 历史记录沿用原渲染（前向兼容）

### 各阶段字段重新设计
- **拆分**：今日大问题（一句话）+ 1–3 个小任务（每个带"完成判断标准"），不再要求一段自由产出
- **执行**：勾选完成的任务 + 本轮最小产物（主结论/概念卡/证据表/文段或代码）+ 可选卡住记录
- **复盘**：自动显示本轮完成情况 + 一个发现 + 一个失误 + 下一个番茄钟要做什么（结构化短字段，非大段 textarea）

### AI 按钮分阶段定制
- 拆分卡：「让 AI 帮我拆任务」—— 给出 1–3 个可执行小任务
- 执行卡：「让 AI 帮我聚焦/整理」—— 把草稿整理成更聚焦的产物
- 复盘卡：「让 AI 帮我提炼经验」—— 给出发现/失误/下一步三行建议
- 原全局"AI 建议"按钮移除

### 文件变化
- 新增 `src/cards.js`（约 250 行）：胶囊卡数据模型 + 渲染 + 拆分↔执行同步
- 重写 `index.html` 胶囊卡区
- 重写 `src/main.js` 事件绑定，加入卡级 AI 调用
- 简化 `src/ui.js`（移除旧 outputType 切换）
- 调整 `src/timer.js`：产出校验改用 `currentPhaseHasInput()` / `currentPhaseSnapshot()`
- `src/style.css` 新增 ~250 行胶囊卡样式

### 验证
- `vite build` 通过，15 modules transformed，无错误
- 浏览器手动验证待用户使用

---

## 2026-06-17：迁移至 GitHub 仓库

- 项目代码托管到 GitHub：https://github.com/qingfeng2234/decision-pomodoro（公开仓库）
- 新增项目根 `.gitignore`（排除 `node_modules/`、`dist/`、`.env`、IDE 临时文件等）
- 新增 `README.md` 作为 GitHub 仓库主页说明（项目介绍 + 启动方式 + 技术栈）
- 更新 `CLAUDE.md`：版本管理由"复制目录改名为 vX"改为 git commit + tag 工作流，`archives/` 不再扩充
- 首次 commit 打 tag `v2.0` 作为重构基线

---

## 2026-06-17：新增 `start.bat` 启动脚本并优化启动速度

- 新增 `start.bat`（项目根目录），双击启动 Vite 开发服务器
- **去掉 `npx`**：直接调用本地 `node_modules\.bin\vite.cmd`，省去 npx 解析包路径的开销（约 1–3 秒）
- **并行打开浏览器**：用 `start "" http://localhost:5173/` 在 Vite 启动同时发起浏览器请求，整体启动感受更快
- 原 `启动番茄钟.bat` 保留不动作为回溯基线

---

## 2026-06-16：Vite 模块化重构（v2.0）

从单 HTML 重构为 Vite 项目，功能完全继承 v1.5。

### 结构变化
- **单 HTML → 模块化**：功能按模块拆分至 `src/` 目录（timer、ui、sound…）
- **开发模式**：`npx vite` 启动，热更新
- **生产构建**：`npm run build` 输出 `dist/index.html`

### 功能不变
- 五阶段决策流程（1轮/2轮）
- 防发散机制（强制产出、走神检查、止损）
- 木鱼音效（Web Audio API）
- Google Calendar 集成
- AI 助手（OpenAI 兼容）
- 产出类型胶囊按钮组
- 浏览器通知（Notification API）
- 时间自定义（最多5套配置）

### 批处理文件更新
- `启动番茄钟.bat` 改为 `cd decision-pomodoro → npx vite --open`
- 修复编码问题（GBK 编码写入，CMD 不再乱码）

---

## 2026-06-16：启动番茄钟批处理修复

（同 v1.5，详见 archives）

---

## 2026-06-16：浏览器通知（v1.5）

（详见 archives/agent-v1.5.md）

---

## 2026-06-16：启动番茄钟批处理 + 目录整理

（详见 archives）

---

## 2026-06-15：轮次选择器 + 蓝色色调优化（v1.4）

（内容不变，详见 archives）

---

## 2026-06-15：产出类型胶囊按钮组（v1.3）

（内容不变，详见 archives）

---

## 2026-06-14：四大功能改进（v1.2）

（内容不变，详见 archives）

---

## 2025-06-11：番茄钟决策系统诞生

- 将日历模板升级为交互式网页应用
- 核心创新：把"防发散"机制嵌入到计时流程中
- 单 HTML 文件，零依赖，localStorage 持久化

## 2025-06-10：日历模板先行

- 创建 `.ics` 日历模板用于 Google Calendar 规划决策时间块
- 发现纯日历模板无法解决"执行过程中发散"的问题，推动了番茄钟应用的开发
