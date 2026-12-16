// 后端入口：独立进程，只提供 /api/*。开发时由 Vite 把 /api 代理过来（见 config/vite.config.ts）
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { sessionsRoute } from './routes/sessions';

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true }));
app.route('/api/sessions', sessionsRoute);

const port = Number(process.env.PORT) || 3001;
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});
