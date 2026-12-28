// node test/fake-server.mjs  → a stand-in Gemini on port 8799 for trying the app without a key
import { createServer } from 'node:http'; import { fakeReply } from './fake-gemini.js';
createServer((q, r) => { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => setTimeout(() => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(b ? fakeReply(JSON.parse(b)) : { models: [] })); }, 500)); }).listen(8799);
