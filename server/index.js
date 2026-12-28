import { createHandler } from './handler.js';
import { d1Store } from './store.js';
let handler;
export default {
  async fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    handler ||= createHandler({ store: d1Store(env.DB), env });
    return handler(req);
  },
  async scheduled(event, env, ctx) { handler ||= createHandler({ store: d1Store(env.DB), env }); ctx.waitUntil(handler.tick(new Date(event.scheduledTime))); },
};
