// The one place the app talks to the server.
export class ApiError extends Error { constructor(msg, status, coach) { super(msg); this.status = status; this.coach = coach; this.offline = !status; } }
export async function call(method, path, body, today) {
  let r;
  try {
    r = await fetch('/api/' + path, { method, credentials: 'same-origin', signal: AbortSignal.timeout(/^coach\//.test(path) ? 120000 : 20000), headers: { 'x-coach': '1', 'x-today': today, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new ApiError('No connection right now', 0); }
  const j = await r.json().catch(() => null);
  if (!j) throw new ApiError('The server isn’t answering right now', 0);
  if (!r.ok) throw new ApiError(j.error || 'Something went wrong', r.status, j.coach);
  return j;
}
export const DEMO = false;
export const samplePartner = null, sampleHistory = null, sampleWatch = null;
