// 一輩子玩魔獸｜裝備預約轉發（Cloudflare Worker）
// 網頁（pray-glitch.github.io）→ 這支 Worker → Discord Webhook。真正的 Webhook 網址只放在 Secret：DISCORD_WEBHOOK_URL。
// 路徑跟 Discord Webhook 一樣，前端只要把網址換成 Worker 的就好：
//   POST  /                送一則（?wait=true 會回那則訊息的 id、timestamp）
//   PATCH /messages/{id}   只能改「【開預約】」開頭的那種（鎖定時間校正用）
//   GET   /messages/{id}   只能讀「【即時名單】」那一則（名單頁每 8 秒讀一次；這裡快取 3 秒）
const ORIGIN = 'https://pray-glitch.github.io';
const PREFIX = ['【裝備預約】', '【開預約】', '【保底】', '【十人新團本調查】'];
const PATCH_PREFIX = '【開預約】';
const LIVE_PREFIX = '【即時名單】';
const USERS = ['裝備預約', '團本調查'];
const AVATAR = /^https:\/\/wow\.zamimg\.com\/images\/wow\/icons\/large\/[\w-]{1,80}\.jpg$/;
const MAX_BODY = 6000;      // 位元組
const MAX_CONTENT = 1950;   // 字（Discord 上限 2000）
const ID = /^\d{15,22}$/;

const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
const out = (status, obj, extra) => new Response(obj == null ? null : JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors, extra || {}) });
const err = (status, code) => out(status, { error: code });

// 只留允許的欄位，allowed_mentions 一律由這裡強制（不能 @everyone、@角色、@人）
function clean(body, prefixes, patch) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const c = body.content;
  if (typeof c !== 'string' || !c.length || c.length > MAX_CONTENT) return null;
  if (!prefixes.some(p => c.startsWith(p))) return null;
  const pay = { content: c, allowed_mentions: { parse: [] } };
  if (!patch) {
    pay.username = USERS.includes(body.username) ? body.username : USERS[0];
    if (typeof body.avatar_url === 'string' && AVATAR.test(body.avatar_url)) pay.avatar_url = body.avatar_url;
  }
  return pay;
}

async function readJson(req) {
  const len = +(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { tooBig: true };
  const t = await req.text();
  if (new TextEncoder().encode(t).length > MAX_BODY) return { tooBig: true };
  try { return { v: JSON.parse(t) }; } catch (e) { return { bad: true }; }
}

// Discord 回來的東西只挑要的欄位給網頁，不整包轉
const slim = m => ({ id: m.id, timestamp: m.timestamp, content: m.content, embeds: (m.embeds || []).map(e => ({ description: e.description || '' })) });
const pass = async (r, pick) => {
  if (r.status === 204) return out(204, null);
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.ok) return out(200, pick && j ? pick(j) : {});
  const h = {}; const ra = r.headers.get('retry-after'); if (ra) h['Retry-After'] = ra;
  return out(r.status, { error: 'discord', status: r.status, retry_after: j && j.retry_after }, h);
};

export default {
  async fetch(req, env, ctx) {
    // Secret 貼的時候多帶了引號、分號或整行也沒關係，這裡只挑出裡面那串 Discord webhook 網址
    const raw = String((env && env.DISCORD_WEBHOOK_URL) || '');
    const hook = (/https:\/\/(?:[a-z]+\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/.exec(raw) || [''])[0];
    const url = new URL(req.url), origin = req.headers.get('Origin');
    if (req.method === 'OPTIONS') return origin === ORIGIN ? new Response(null, { status: 204, headers: cors }) : err(403, 'origin');
    // 瀏覽器一定會帶 Origin；不是我們網站的一律不收（擋別的網頁盜用。直接用程式偽造 Origin 擋不住，所以下面還有前綴白名單）
    if (origin !== ORIGIN) return err(403, 'origin');
    if (!hook) return out(500, { error: 'not_configured', secret_length: raw.length });
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const mm = /^\/messages\/([^/]+)$/.exec(path);
    const J = { 'Content-Type': 'application/json' };
    try {
      if (req.method === 'POST' && path === '/') {
        const b = await readJson(req); if (b.tooBig) return err(413, 'too_large'); if (b.bad) return err(400, 'bad_json');
        const pay = clean(b.v, PREFIX, false); if (!pay) return err(400, 'not_allowed');
        const wait = url.searchParams.get('wait') === 'true';
        return pass(await fetch(hook + (wait ? '?wait=true' : ''), { method: 'POST', headers: J, body: JSON.stringify(pay) }), slim);
      }
      if (mm && !ID.test(mm[1])) return err(400, 'bad_id');
      if (req.method === 'GET' && mm) {
        const key = new Request('https://cache.local/messages/' + mm[1]), cache = typeof caches !== 'undefined' && caches.default;
        if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { status: 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors) }); }
        const r = await fetch(hook + '/messages/' + mm[1]);
        if (!r.ok) return pass(r);
        const m = await r.json();
        if (typeof m.content !== 'string' || !m.content.startsWith(LIVE_PREFIX)) return err(403, 'not_allowed');
        const body = JSON.stringify(slim(m));
        if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=3' } })));
        return new Response(body, { status: 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors) });
      }
      if (req.method === 'PATCH' && mm) {
        const b = await readJson(req); if (b.tooBig) return err(413, 'too_large'); if (b.bad) return err(400, 'bad_json');
        const pay = clean(b.v, [PATCH_PREFIX], true); if (!pay) return err(400, 'not_allowed');
        // 先看原本那則是不是「【開預約】」：不讓人改即時名單或別人的預約
        const cur = await fetch(hook + '/messages/' + mm[1]);
        if (!cur.ok) return pass(cur);
        const old = await cur.json();
        if (typeof old.content !== 'string' || !old.content.startsWith(PATCH_PREFIX)) return err(403, 'not_allowed');
        return pass(await fetch(hook + '/messages/' + mm[1], { method: 'PATCH', headers: J, body: JSON.stringify(pay) }), slim);
      }
      return err(404, 'not_found');
    } catch (e) { return err(502, 'upstream'); }
  }
};
