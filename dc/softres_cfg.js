// 瀏覽器還存著舊頁面就自動換新的：改了 softres*.html 就把這裡和三個 html 的 data-v 一起加 1
(function(){
  const V = '76', u = new URL(location.href);
  if (document.documentElement.dataset.v !== V && u.searchParams.get('v') !== V) { u.searchParams.set('v', V); location.replace(u); }
})();

// ===== 裝備預約的場次：都從開團頁（softres_new.html）開，這裡不用改 =====
window.SRLIST = [];
// 12/22 改版前就開好的團；之後在開團頁修改或取消，會以新的為準
window.SRSEED = ['r=1227&z=hs&t=202612272100&e=202612272030&n=2&h=16665'];

// 團長在 softres_new.html 開的團：設定全部寫在網址裡（r 代號、z 團本、t 開打、e 截止、n 件數、h 團長保留），不用改這個檔
window.SRRAID = { hs: ['海加爾山', 'Hyjal Summit'], bd: ['地深獸穴', 'Barrow Deeps'], ony: ['奧妮克希亞', "Onyxia's Lair"] };
// +15 許願保底（SR+）的池子：一個團本一池。開團頁可以每場改（網址 b=1 開、b=0 關），沒寫就照這裡
window.SRPITY = { hs: true, bd: false, ony: false };
window.SRMAKE = function(q){
  q = new URLSearchParams(q); q.delete('v'); q.delete('lang');
  const z = q.get('z'), n = +q.get('n'), T = s => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(s || ''); return m ? m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00+08:00' : ''; };
  const t = T(q.get('t')), e = T(q.get('e'));
  if (!/^[\w-]{1,30}$/.test(q.get('r') || '') || !window.SRRAID[z] || isNaN(Date.parse(t)) || isNaN(Date.parse(e)) || !(n >= 1 && n <= 5)) return null;
  const f = (d, tz, o) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: tz }, o)).format(new Date(d));
  const day = d => { const p = new Date(Date.parse(d) + 288e5); return (p.getUTCMonth() + 1) + '/' + p.getUTCDate() + '（' + '日一二三四五六'[p.getUTCDay()] + '）'; };
  const hm = d => new Date(Date.parse(d) + 288e5).toISOString().slice(11, 16), O = { month: 'short', day: 'numeric' }, H = { hour: 'numeric', minute: '2-digit' };
  // 截止有兩種：固定時間（e），或手動鎖定（ml=1：組滿開打、匯入 Gargul 前由團長在名單頁按「鎖定」；e 只是開打後 3 小時的保險）。
  // l＝團長按下鎖定的時間（Unix 秒，用 Discord 伺服器的時間），有 l 就以它為準，不看 e
  const lk = /^\d{10}$/.test(q.get('l') || '') ? new Date(+q.get('l') * 1000).toISOString() : '', manual = q.get('ml') === '1' || Date.parse(e) - Date.parse(t) >= 108e5;
  // 頂部摘要用：開打、截止都寫台灣時間，英文再附美東／美西
  const sameDay = day(t) === day(e), TW = d => f(d, 'Asia/Taipei', H), SV = 'America/Chicago', us = d => f(d, SV, Object.assign({ weekday: 'short' }, H)) + ' server time / ' + f(d, 'America/New_York', H) + ' ET / ' + f(d, 'America/Los_Angeles', H) + ' PT';  // 伺服器時間＝美中（團長 12/27：台灣 21:00 開打＝遊戲內 7:00）
  const lockZh = '已鎖定預約（' + (lk && day(lk) !== day(t) ? day(lk) + ' ' : '') + (lk ? hm(lk) : '') + ' 鎖表）', manZh = '組滿開打、匯入 Gargul 前鎖定（手動鎖表）', manEn = 'manually when the raid is full, right before the Gargul import';
  // 12/31：中文摘要也附伺服器／美東／美西時間（跟英文對齊）；星期跟台灣不同才寫星期
  const z24 = (d, tz) => { const w = x => new Intl.DateTimeFormat('zh-TW', { timeZone: x, weekday: 'short' }).format(new Date(d)), h = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d)); return (w(tz) !== w('Asia/Taipei') ? w(tz) + ' ' : '') + h; };
  const usZh = d => '伺服器 ' + z24(d, SV) + '／美東 ' + z24(d, 'America/New_York') + '／美西 ' + z24(d, 'America/Los_Angeles');
  const st = 'Starts ' + f(t, 'Asia/Taipei', Object.assign({ weekday: 'short' }, O)) + ', ' + TW(t) + ' Taiwan time (' + us(t) + '). ';
  const sumZh = lk || manual ? day(t) + ' ' + hm(t) + ' 開打（台灣時間；' + usZh(t) + '）・' + (lk ? lockZh : manZh) : day(t) + ' ' + hm(t) + ' 開打（台灣時間；' + usZh(t) + '）・' + (sameDay ? '' : day(e) + ' ') + hm(e) + ' 截止預約';
  const sumEn = lk ? st + 'Reserves locked at ' + TW(lk) + ' Taiwan time.' : manual ? st + 'Locks ' + manEn + '.' : st + 'Reserves close ' + (sameDay ? '' : f(e, 'Asia/Taipei', Object.assign({ weekday: 'short' }, O)) + ', ') + TW(e) + ' Taiwan time (' + us(e) + ').';
  return { z: z, start: t, pity: q.get('b') ? q.get('b') === '1' : !!window.SRPITY[z], name: window.SRRAID[z][0], nameEn: window.SRRAID[z][1], sumZh: sumZh, sumEn: sumEn, key: q.get('r'), title: window.SRRAID[z][0] + ' ' + day(t), titleEn: window.SRRAID[z][1] + ', ' + f(t, 'Asia/Taipei', { weekday: 'short', month: 'short', day: 'numeric' }) + ' (Taiwan)',
    when: day(t) + ' ' + hm(t), whenEn: f(t, SV, Object.assign({ weekday: 'short' }, O, H)) + ' server time / ' + f(t, 'America/New_York', H) + ' ET / ' + f(t, 'America/Los_Angeles', H) + ' PT',
    deadline: lk || e, close: e, locked: !!lk, manual: manual, deadlineText: lk ? lockZh : manual ? manZh : day(e) + hm(e) + ' 截止', deadlineEn: lk ? 'reserves locked' : manual ? 'locks ' + manEn : 'closes ' + f(e, SV, Object.assign({}, O, H)) + ' server time / ' + f(e, 'America/New_York', H) + ' ET / ' + f(e, 'America/Los_Angeles', H) + ' PT',
    limit: Math.floor(n), raids: z === 'hs' ? [z, ''] : [z], /* 還沒確認哪隻王掉的那幾件都是海加爾山的，其他團本不列 */ hard: (q.get('h') || '').split('.').map(Number).filter(x => x > 0).map(id => ({ id: id })), query: q.toString() };
};

// 團長開過的團：機器人從 DC 收的（SOFTRES.raids，最新設定）＋這個瀏覽器自己開的（還沒登記到的先頂著）
(function(){
  const seen = new Set(window.SRLIST.map(x => x.key)), L = window.SRLIST;
  let mine = []; try { mine = JSON.parse(localStorage.getItem('softres_raids') || '[]'); } catch (e) {}
  let lr = []; try { lr = (sessionStorage.getItem('softres_lr') || '').split('\n').filter(Boolean); } catch (e) {} // 即時名單帶來的（比網站上那份新）
  const qs = ((window.SOFTRES || {}).raids || []).map(x => ({ q: x.q, at: Date.parse(x.at) || 0 })).concat(lr.map(q => ({ q: q, at: +(new URLSearchParams(q).get('m') || 0) * 1000 })), mine.map(q => ({ q: q, at: +(new URLSearchParams(q).get('m') || 0) * 1000 })), window.SRSEED.map(q => ({ q: q, at: -1 })));
  try { JSON.parse(localStorage.getItem('softres_gone') || '[]').forEach(k => { seen.add(k); window.SRGONE = (window.SRGONE || []).concat(k); }); } catch (e) {} // 剛取消、機器人還沒收到的
  qs.sort((a, b) => b.at - a.at).forEach(x => {
    const p = new URLSearchParams(x.q), c = window.SRMAKE(p); if (!c || seen.has(c.key)) return;
    seen.add(c.key); if (p.get('x') === '1') { window.SRGONE = (window.SRGONE || []).concat(c.key); return; }
    if (Date.now() - Date.parse(c.deadline) < 14 * 864e5) L.push(c); // 截止超過兩週的不列
  });
  L.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
})();

// 網址有 ?r=代號 就開那一場；沒有就開「還沒截止、最快要打」的那場，全部截止了就開最近一場
window.SRCFG = (function(){
  const L = window.SRLIST, t = x => Date.parse(x.deadline), q = new URLSearchParams(location.search), k = q.get('r');
  const hit = L.find(x => x.key === k); if (hit) return hit;
  if (k) { // 清單沒有的代號：設定要從網址讀；網址缺東西就當作不能預約，不要跳到別團
    const c = window.SRMAKE(q);
    const gone = (window.SRGONE || []).includes(k);
    if (c && !gone) { L.unshift(c); return c; }
    return { key: k, bad: true, title: gone ? '這團取消了' : '連結不完整', titleEn: gone ? 'Cancelled' : 'Broken link', deadline: '2000-01-01T00:00:00Z', deadlineText: '請跟團長要完整的連結', deadlineEn: 'ask the raid leader for the full link', limit: 1, raids: [], hard: [] };
  }
  if (!L.length) return { key: '-', bad: true, title: '目前沒有開放預約的團', titleEn: 'No open raids', deadline: '2000-01-01T00:00:00Z', deadlineText: '等團長開團', deadlineEn: 'wait for the raid leader', limit: 1, raids: [], hard: [] };
  return L.filter(x => t(x) > Date.now()).sort((a, b) => t(a) - t(b))[0] || L.slice().sort((a, b) => t(b) - t(a))[0];
})();
