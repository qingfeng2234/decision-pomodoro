# 决策番茄钟（React 版）

## 本地运行

前端（Vite）和后端（Hono + SQLite）是两个进程，开发时各开一个终端：

```bash
npm install
npm run dev:server   # 后端 API，默认 http://localhost:3001
npm run dev          # 前端，/api 请求由 Vite 代理到 3001
```

后端没启动时计时功能照常可用，但历史记录读不出来，也存不进去，页面会给出提示。

## 后端与数据库

- 入口：`server/index.ts`；接口：`GET /api/health`，`POST /api/sessions`，`GET /api/sessions?date=YYYY-MM-DD`，`GET /api/sessions/:id`
- 数据库：SQLite，默认 `data/pomodoro.db`（已加入 .gitignore）
- 环境变量：
  - `PORT`：后端端口，默认 `3001`（如果改了，`vite.config.ts` 里的代理也要一起改）
  - `DATABASE_PATH`：数据库文件路径（部署时指向持久化卷）
- 迁移：后端启动时会自动执行 `drizzle/` 下的迁移。修改 `server/db/schema.ts` 后，运行 `npm run db:generate` 生成新的迁移文件，并把它一起提交
- 非开发环境运行：`npm run start:server`

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
