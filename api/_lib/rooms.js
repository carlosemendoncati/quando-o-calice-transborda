// Salas PvP/MP na Vercel — mesma regra do worker Cloudflare, storage trocável.
// Produção: Upstash Redis (integração Vercel KV/Upstash) via REST.
// Env aceitas: KV_REST_API_URL + KV_REST_API_TOKEN  (Vercel KV)
//           ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (Upstash direto)
// Sem env: memória do processo — serve para teste local, NÃO é confiável em
// serverless (cada instância tem a sua; salas somem entre invocações).
const PVP = require('../../public/assets/js/pvp-core.js');
const MP = require('../../public/assets/js/mp-core.js');

const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const TTL = 60 * 60 * 24; // sala vive 24h
const mem = globalThis.__roomsMem || (globalThis.__roomsMem = new Map());

async function redis(cmd) {
  const r = await fetch(REST_URL, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + REST_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error('redis_' + r.status);
  return (await r.json()).result;
}
const key = code => 'room:' + code;
async function load(code) {
  if (REST_URL && REST_TOKEN) {
    const v = await redis(['GET', key(code)]);
    return v ? JSON.parse(v) : null;
  }
  const v = mem.get(code);
  return v ? JSON.parse(v) : null;
}
async function save(room) {
  const v = JSON.stringify(room);
  if (REST_URL && REST_TOKEN) await redis(['SET', key(room.code), v, 'EX', String(TTL)]);
  else mem.set(room.code, v);
}

const code6 = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
const tok = () => require('crypto').randomBytes(16).toString('hex');
const auth = (room, b) => { const p = room && room.players.find(x => x.id === b.id); return p && p.token === b.token; };
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id);

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(obj));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 16000) return null; chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return null; }
}

// mode: 'pvp' | 'mp' — espelha pvpApi/mpApi de src/worker.js
function handler(mode) {
  const Core = mode === 'mp' ? MP : PVP;
  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      const op = url.searchParams.get('op') || url.pathname.split('/').pop();
      if (op === 'state') {
        const room = await load((url.searchParams.get('code') || '').toUpperCase());
        if (!room || (mode === 'mp' && room.mode !== 'mp') || (mode === 'pvp' && room.mode === 'mp'))
          return send(res, 404, { ok: false, error: 'room_not_found' });
        if (mode === 'mp' && MP.maybeTimeout(room, Date.now())) await save(room);
        return send(res, 200, { ok: true, room: Core.view(room, url.searchParams.get('id') || '') });
      }
      if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method' });
      const b = await readBody(req);
      if (!b) return send(res, 400, { ok: false, error: 'bad_json' });
      if (!validId(b.id)) return send(res, 400, { ok: false, error: 'bad_id' });
      if (op === 'create') {
        let code = code6(); while (await load(code)) code = code6();
        const token = tok();
        const room = mode === 'mp'
          ? MP.createRoom(code, b.id, token, b.player || {}, Math.floor(Math.random() * 1e9), b.npcPool)
          : PVP.createRoom(code, b.id, token, b.player || {}, Math.floor(Math.random() * 1e9));
        await save(room);
        return send(res, 200, { ok: true, code, token, room: Core.view(room, b.id) });
      }
      const room = await load(String(b.code || '').toUpperCase());
      if (!room || (mode === 'mp' && room.mode !== 'mp') || (mode === 'pvp' && room.mode === 'mp'))
        return send(res, 404, { ok: false, error: 'room_not_found' });
      if (op === 'join') {
        const token = tok();
        const r = Core.joinRoom(room, b.id, token, b.player || {});
        if (r.error) return send(res, 409, { ok: false, error: r.error });
        await save(room);
        return send(res, 200, { ok: true, code: room.code, token, room: Core.view(room, b.id) });
      }
      if (!auth(room, b)) return send(res, 403, { ok: false, error: 'bad_token' });
      const r = op === 'close' ? Core.closeRoom(room, b.id)
        : op === 'force' && mode === 'mp' ? MP.forceAdvance(room, b.id)
        : op === 'act' ? (mode === 'mp' ? MP.act(room, b.id, b.action, b.target) : PVP.act(room, b.id, b.action))
        : { error: 'not_found' };
      if (r.error) return send(res, 409, { ok: false, error: r.error });
      await save(room);
      return send(res, 200, { ok: true, room: Core.view(room, b.id) });
    } catch (e) {
      return send(res, 500, { ok: false, error: 'server' });
    }
  };
}
module.exports = { handler, storage: () => (REST_URL && REST_TOKEN ? 'upstash' : 'memory') };
