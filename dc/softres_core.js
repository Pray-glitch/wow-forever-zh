// 裝備預約共用：職業、裝備判斷
window.SRX = (function(){
  const RL = window.RL || {items: [], bosses: {}, order: []}, CFG = window.SRCFG;
  const CLS = [['Warrior','戰士'],['Paladin','聖騎士'],['Hunter','獵人'],['Rogue','盜賊'],['Priest','牧師'],['Shaman','薩滿'],['Mage','法師'],['Warlock','術士'],['Druid','德魯伊']];
  const CLSZ = Object.fromEntries(CLS), CLSE = Object.fromEntries(CLS.map(a => [a[1], a[0]]));
  const SLOTS = [['', '全部'], ['Head','頭'], ['Neck','頸'], ['Shoulder','肩'], ['Back','披風'], ['Chest','胸'], ['Wrist','手腕'], ['Hands','手'], ['Waist','腰'], ['Legs','腿'], ['Feet','腳'], ['Finger','戒指'], ['Trinket','飾品'], ['W','武器'], ['O','副手／盾'], ['R','遠程／聖物'], ['T','兌換物／任務']];
  const SLOTZ = {Head:'頭部',Neck:'頸部',Shoulder:'肩部',Back:'背部',Chest:'胸部',Wrist:'手腕',Hands:'手',Waist:'腰部',Legs:'腿部',Feet:'腳',Finger:'手指',Trinket:'飾品','One-Hand':'單手','Two-Hand':'雙手','Main Hand':'主手','Off Hand':'副手','Held In Off-hand':'副手物品',Ranged:'遠程',Thrown:'投擲',Relic:'聖物'};
  const TYZ = {Cloth:'布甲',Leather:'皮甲',Mail:'鎖甲',Plate:'板甲',Shield:'盾牌',Sword:'劍',Axe:'斧',Mace:'錘',Dagger:'匕首','Fist Weapon':'拳套',Polearm:'長柄武器',Staff:'法杖',Bow:'弓',Gun:'槍',Crossbow:'弩',Thrown:'投擲武器',Wand:'魔杖',Libram:'聖契',Idol:'塑像',Totem:'圖騰'};
  const SLOTE = {'':'All',Head:'Head',Neck:'Neck',Shoulder:'Shoulder',Back:'Back',Chest:'Chest',Wrist:'Wrist',Hands:'Hands',Waist:'Waist',Legs:'Legs',Feet:'Feet',Finger:'Ring',Trinket:'Trinket',W:'Weapon',O:'Off-hand',R:'Ranged/Relic',T:'Tokens/Quest'};
  const AR = ['Cloth','Leather','Mail','Plate'];
  const ARMOR = {Warrior:3,Paladin:3,Hunter:2,Shaman:2,Rogue:1,Druid:1,Priest:0,Mage:0,Warlock:0};
  // 永恆版跟經典不同的地方（12/23 使用者確認）：盜賊可以用單手斧、德魯伊可以用長柄武器
  const W1 = {Sword:'Warrior Paladin Hunter Rogue Mage Warlock',Axe:'Warrior Paladin Hunter Rogue Shaman',Mace:'Warrior Paladin Rogue Priest Shaman Druid',Dagger:'Warrior Hunter Rogue Priest Shaman Mage Warlock Druid','Fist Weapon':'Warrior Hunter Rogue Shaman Druid',Bow:'Warrior Hunter Rogue',Gun:'Warrior Hunter Rogue',Crossbow:'Warrior Hunter Rogue',Thrown:'Warrior Hunter Rogue',Wand:'Priest Mage Warlock',Shield:'Warrior Paladin Shaman',Libram:'Paladin',Idol:'Druid',Totem:'Shaman',Polearm:'Warrior Paladin Hunter Druid',Staff:'Warrior Hunter Priest Shaman Mage Warlock Druid'};
  const W2 = {Sword:'Warrior Paladin Hunter',Axe:'Warrior Paladin Hunter Shaman',Mace:'Warrior Paladin Shaman Druid'};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // 中英兩種都寫進去，由 softres.css 依 <html data-lang> 只顯示一種（內容要先 esc）
  const T = (zh, en) => '<span class="zh">' + zh + '</span><span class="en">' + en + '</span>';
  const token = it => /^Corrupted /.test(it.en);
  // 能不能穿：比自己低階的護甲也算（例如神聖聖騎拿布甲）
  function usable(it, c){
    if (!c) return false;
    if (it.c && it.c.length) return it.c.includes(c);
    const ty = it.ty || '', sl = it.s || '', a = AR.indexOf(ty);
    if (a >= 0) return a <= ARMOR[c];
    if (sl === 'Held In Off-hand') return 'Paladin Priest Shaman Mage Warlock Druid'.includes(c);
    const t = (sl === 'Two-Hand' && W2[ty]) ? W2[ty] : W1[ty];
    return t ? t.split(' ').includes(c) : true;
  }
  const ownArmor = (it, c) => { const a = AR.indexOf(it.ty || ''); return a < 0 || a === ARMOR[c]; };
  function slotOk(it, s){
    if (!s) return true;
    const sl = it.s || '';
    if (s === 'T') return token(it) || quest(it);
    if (s === 'W') return ['One-Hand','Two-Hand','Main Hand'].includes(sl);
    if (s === 'O') return ['Off Hand','Held In Off-hand'].includes(sl);
    if (s === 'R') return ['Ranged','Thrown','Relic'].includes(sl);
    return sl === s && !token(it);
  }
  // 掉落清單沒有、但團長可能要保留的
  const EXTRA = { 16665: { id: 16665, zh: '秘典：寧神射擊', en: 'Tome of Tranquilizing Shot', i: 'inv_misc_book_11', who: '團隊獵人', whoEn: 'raid hunters' } };
  CFG.hard = CFG.hard.map(h => h.zh ? h : Object.assign({ zh: '物品 ' + h.id, en: '' }, RL.items.find(x => x.id === h.id), EXTRA[h.id]));
  const hardIds = new Set(CFG.hard.map(h => h.id));
  const pool = RL.items.filter(it => CFG.raids.includes(it.r || '') && !hardIds.has(it.id));
  const byId = Object.fromEntries(RL.items.map(it => [it.id, it]));
  // 王的順序：海加爾山照公會攻略頁的擊殺順序（一王～十三王），其餘照掉落表原本的順序接在後面
  const KILL = ['Bandalar', 'Ancient of Decay', 'Time-Lost Battalion', 'Sylvestris Dusksong', 'Anara Chillwind', 'Elder Minderel', 'Tracker Stillwind', 'Old Gloomlurker', 'Gharalis the Abyssal', 'Kathris the Haunted', 'Council of Thorns', 'Nythus the Dreambound', 'The Wild King'];
  // 王的縮圖：跟路線頁（raidloot/hyjal.html）用同一張 YouTube 影片封面
  const KPIC = ['vuK7mLmojIU', 'n9LejAhpqog', 'iXeeyC_istI', 'gD6K7Fdx82o', 'rVPAKdfnIIU', 'qFDftGMv_8A', 'YjE8fFRr7s4', '-Pp-q9v8fBA', 'uR1QkPrzsNo', 'wkiOBBLtROo', 'lhdXJECPwfc', 'cSLtlLSzKek', 'BxL1lmmMdKc'];
  const bossPic = b => { const n = KILL.indexOf(b); return n < 0 ? '' : 'https://i.ytimg.com/vi/' + KPIC[n] + '/mqdefault.jpg'; };
  const bossNo = b => KILL.indexOf(b) + 1;
  const bossOrder = () => KILL.filter(b => RL.order.includes(b)).concat(RL.order.filter(b => !KILL.includes(b)));
  const bossHead = b => { const n = KILL.indexOf(b) + 1; return b ? T((n ? n + '. ' : '') + esc(RL.bosses[b] || b), (n ? n + '. ' : '') + esc(b)) : ''; };
  const bossOf = it => it.b ? (RL.bosses[it.b] || it.b) : '還沒確認哪隻王掉 (Boss unknown)';
  const quest = it => !it.s && !it.ty && !token(it);
  const sub = it => [SLOTZ[it.s] || (token(it) ? '套裝兌換物' : quest(it) ? '任務物品' : ''), TYZ[it.ty] || '', (it.c || []).map(c => CLSZ[c] || c).join('、')].filter(Boolean).join('・');
  const subEn = it => [it.s || (token(it) ? 'Tier token' : quest(it) ? 'Quest item' : ''), it.ty !== it.s ? it.ty || '' : '', (it.c || []).join('/')].filter(Boolean).join(' ');
  const name = it => it.zh && it.zh !== it.en ? it.zh + ' (' + it.en + ')' : it.en;
  const nameH = it => it.zh && it.zh !== it.en ? T(esc(it.zh) + ' <span class="oi">' + esc(it.en) + '</span>', esc(it.en)) : '<span class="oi" style="font-size:inherit;font-weight:inherit;opacity:1">' + esc(it.en) + '</span>'; // 中文版：中文名＋小字英文；英文版：只有英文
  const icon = it => 'https://wow.zamimg.com/images/wow/icons/medium/' + esc(it.i || 'inv_misc_questionmark') + '.jpg';
  // 角色名：寫出去用 cleanName（單一空格的 First Last，大小寫照原樣），比對用 nameKey（再加不分大小寫）。機器人 softres.go softresNameKey 是同一套
  const cleanName = s => String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ').replace(/^([^\s-]+)-([^\s-]+)$/, '$1 $2');
  const nameKey = s => cleanName(s).toLowerCase();
  // 場次切換：只有一場就不顯示；預約頁只列還沒截止的
  function tabs(el, page, openOnly){
    const L = window.SRLIST.filter(x => x === CFG || !openOnly || Date.parse(x.deadline) > Date.now());
    el.hidden = L.length < 2;
    el.innerHTML = L.map(x => '<a href="' + page + '?' + esc(x.query || 'r=' + encodeURIComponent(x.key)) + '"' + (x === CFG ? ' class="on" aria-current="page"' : '') + '>' + T(esc(x.title), esc(x.titleEn)) + '</a>').join('');
  }
  const link = page => page + '?' + (CFG.query || 'r=' + encodeURIComponent(CFG.key));
  // 天賦 → 位置（t 坦、h 補、c 法系輸出、p 物理輸出）
  const SPECS = {
    Warrior: [['防護','Protection','t'],['狂怒','Fury','p'],['武器','Arms','p']], Paladin: [['防護','Protection','t'],['神聖','Holy','h'],['懲戒','Retribution','p']],
    Hunter: [['野獸控制','Beast Mastery','p'],['射擊','Marksmanship','p'],['生存','Survival','p']], Rogue: [['戰鬥','Combat','p'],['刺殺','Assassination','p'],['敏銳','Subtlety','p']],
    Priest: [['神聖','Holy','h'],['戒律','Discipline','h'],['暗影','Shadow','c']], Shaman: [['恢復','Restoration','h'],['元素','Elemental','c'],['增強','Enhancement','p']],
    Mage: [['冰霜','Frost','c'],['火焰','Fire','c'],['秘法','Arcane','c']], Warlock: [['痛苦','Affliction','c'],['惡魔學識','Demonology','c'],['毀滅','Destruction','c']],
    Druid: [['恢復','Restoration','h'],['平衡','Balance','c'],['野性（貓）','Feral (Cat)','p'],['野性（熊坦）','Feral (Bear)','t']] };
  // 職業、天賦圖示（Wowhead 圖庫的遊戲圖示）
  const SPI = {
    Warrior: { '防護': 'inv_shield_06', '狂怒': 'ability_warrior_innerrage', '武器': 'ability_rogue_eviscerate' }, Paladin: { '防護': 'spell_holy_devotionaura', '神聖': 'spell_holy_holybolt', '懲戒': 'spell_holy_auraoflight' },
    Hunter: { '野獸控制': 'ability_hunter_beasttaming', '射擊': 'ability_marksmanship', '生存': 'ability_hunter_swiftstrike' }, Rogue: { '戰鬥': 'ability_backstab', '刺殺': 'ability_rogue_eviscerate', '敏銳': 'ability_stealth' },
    Priest: { '神聖': 'spell_holy_guardianspirit', '戒律': 'spell_holy_wordfortitude', '暗影': 'spell_shadow_shadowwordpain' }, Shaman: { '恢復': 'spell_nature_magicimmunity', '元素': 'spell_nature_lightning', '增強': 'spell_nature_lightningshield' },
    Mage: { '冰霜': 'spell_frost_frostbolt02', '火焰': 'spell_fire_firebolt02', '秘法': 'spell_holy_magicalsentry' }, Warlock: { '痛苦': 'spell_shadow_deathcoil', '惡魔學識': 'spell_shadow_metamorphosis', '毀滅': 'spell_shadow_rainoffire' },
    Druid: { '恢復': 'spell_nature_healingtouch', '平衡': 'spell_nature_starfall', '野性（貓）': 'ability_druid_catform', '野性（熊坦）': 'ability_racial_bearform' } };
  const pic = n => '<img class="ci" src="https://wow.zamimg.com/images/wow/icons/medium/' + n + '.jpg" alt="" width="24" height="24">';
  const clsPic = c => pic('classicon_' + c.toLowerCase());
  const spUrl = (c, z) => 'https://wow.zamimg.com/images/wow/icons/large/' + ((SPI[c] || {})[z] || 'classicon_' + String(c).toLowerCase()) + '.jpg'; // DC 訊息頭像用
  const spPic = (c, z) => (SPI[c] || {})[z] ? pic(SPI[c][z]) : clsPic(c);
  const specOf = (c, z) => (SPECS[c] || []).find(a => a[0] === z);
  // 看數值推測這件適不適合這個天賦：只提醒，不擋。看不出屬性的（兌換物、特效裝）一律當適合
  // 有「傷害和治療一樣多」那行的是法傷裝，就算另外有特定地區的治療加成
  const isHeal = h => !/造成的傷害和治療效果最多提高/.test(h) && /所造成的治療效果提高|治療效果最多提高\s*\d+\s*點，傷害最多/.test(h);
  const isSpell = h => /魔法法術和效果造成的(傷害和)?治療|系?法術和效果所造成的傷害|法術會穿透|法術和魔法效果對.{2,8}造成的傷害|施放有害法術/.test(h);
  const weapon = it => ['One-Hand','Two-Hand','Main Hand','Off Hand','Ranged','Thrown'].includes(it.s) && it.ty !== 'Shield' && it.ty !== 'Wand';
  function suits(it, c, z){
    const sp = specOf(c, z); if (!sp) return true;
    const h = String(it.h || '').replace(/<[^>]+>/g, ' ');
    const T = /防禦提高|格擋|使你閃躲攻擊的機率|使你招架攻擊的機率|威脅值提高/.test(h), H = isHeal(h);
    const C = isSpell(h) && !H, A = /\+[\d,]+ (力量|敏捷|遠程攻擊強度)|攻擊強度|被閃躲或招架/.test(h) || (weapon(it) && !C && !H && !T);
    const two = it.s === 'Two-Hand', shield = it.ty === 'Shield', sta = /\+[\d,]+ 耐力/.test(h), str = /\+[\d,]+ 力量/.test(h), agi = /\+[\d,]+ 敏捷/.test(h), int = /\+[\d,]+ 智力/.test(h);
    const melee = c === 'Warrior' || c === 'Paladin'; // 防戰、防騎：拿盾，不用雙手武器
    if (sp[2] === 't' && melee && (two || it.s === 'Held In Off-hand' || (it.s === 'Off Hand' && !shield))) return false;
    if (sp[2] === 'p' && shield) return false;
    // 弓、槍、弩只有獵人在射；戰士、盜賊是拿來吃屬性的，沒加任何屬性（只有傷害或射擊觸發效果）的就只算獵人的
    if (c !== 'Hunter' && it.s === 'Ranged' && ['Bow', 'Gun', 'Crossbow'].includes(it.ty) && !/\+[\d,]+ (力量|敏捷|耐力)|裝備：/.test(h)) return false;
    if (!T && !H && !C && !A) return true;
    if (sp[2] === 't') {
      if (T) return true;
      if (H) return false;
      if (c === 'Paladin' && C) return true;                       // 防騎靠法傷拉仇恨
      if (melee && agi && !str) return false;                      // 只有敏捷：獵人、盜賊的
      return A && (sta || ['One-Hand', 'Main Hand'].includes(it.s) || !/^(Head|Shoulder|Chest|Wrist|Hands|Waist|Legs|Feet)$/.test(it.s || ''));
    }
    if (sp[2] === 'h') return !T && (H || C) && !str && !agi;
    if (sp[2] === 'c') return !T && C && !str && !agi;
    if (T || !A) return false;
    if (c === 'Hunter' || c === 'Rogue') return agi || !str;       // 只有力量：戰士、懲戒的
    if ((c === 'Warrior' || c === 'Paladin') && agi && int && !str) return false; // 敏＋智：獵人、薩滿的
    return true;
  }
  // 裝備類型標籤：t 坦、h 治療、c 法傷、p 物理、空的＝看不出來
  function kind(it){ // 治療比傷害多的才算治療裝
    const h = String(it.h || '').replace(/<[^>]+>/g, ' ');
    if (/防禦提高|格擋|使你閃躲攻擊的機率|使你招架攻擊的機率|威脅值提高/.test(h)) return 't';
    if (isHeal(h)) return 'h';
    const c = isSpell(h), p = /\+\d+ (力量|敏捷)|攻擊強度/.test(h) || (weapon(it) && !c);
    return p && c && !/\+\d+ (力量|敏捷)/.test(h) ? '' : p ? 'p' : c ? 'c' : '';
  }
  const KIND = { t: ['坦', 'Tank'], h: ['治療', 'Healing'], c: ['法傷', 'Spell power'], p: ['物理', 'Physical'] };
  const tag = it => { const k = kind(it); return k ? '<span class="kd k' + k + '">' + T(KIND[k][0], KIND[k][1]) + '</span>' : ''; };
  // 選天賦後預設只列這些：比 suits 嚴，坦克只留坦裝（防禦、格擋、閃招、單手武器、盾；防騎再加法傷＋耐力）
  function core(it, c, z){
    if (!suits(it, c, z)) return false;
    const sp = specOf(c, z); if (!sp) return true;
    const h = String(it.h || '').replace(/<[^>]+>/g, ' ');
    if (sp[2] === 'h') return kind(it) !== 'c'; // 補師只列治療裝，法傷裝要勾「看其他」才出現
    if (sp[2] !== 't') return true;
    if (/防禦提高|格擋|使你閃躲攻擊的機率|使你招架攻擊的機率|威脅值提高/.test(h) || (it.c || []).length || (!it.s && !it.ty)) return true;
    const n = k => +((new RegExp('\\+(\\d+) ' + k).exec(h) || [])[1] || 0);
    if (c === 'Druid') return n('耐力') >= 12;
    if (it.ty === 'Shield' || it.s === 'One-Hand' || it.s === 'Main Hand' || it.s === 'Relic') return true;
    return c === 'Paladin' && n('耐力') >= 12 && /魔法法術和效果造成的(傷害和)?治療|神聖法術和效果所造成的傷害/.test(h);
  }
  // 裝備數值：點名稱展開，中文用掉落頁的，英文點開才去 Wowhead 抓；只留文字標籤和 class
  const EN = {};
  function clean(h){
    const d = new DOMParser().parseFromString(h, 'text/html');
    d.querySelectorAll('script,style,img,iframe,object,embed,svg,link,meta,form,input,video,audio,template,noscript').forEach(e => e.remove());
    d.body.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (a.name !== 'class') e.removeAttribute(a.name); }));
    return d.body.innerHTML;
  }
  async function loadEn(id){
    if (EN[id]) return;
    let h = '';
    try { h = clean((await (await fetch('https://nether.wowhead.com/forever/tooltip/item/' + id)).json()).tooltip || ''); } catch (e) {}
    if (h) EN[id] = h;
    document.querySelectorAll('[data-en="' + id + '"]').forEach(el => { el.innerHTML = h || 'Stats could not be loaded. Use the Wowhead link below.'; });
  }
  const tip = it => '<div class="tip zh">' + (it.h || '沒有資料') + '</div><div class="tip en" data-en="' + it.id + '">' + (EN[it.id] || 'Loading stats…') + '</div><p class="hint" style="margin:-4px 0 10px"><a class="zh" href="https://www.wowhead.com/forever/tw/item=' + it.id + '" target="_blank" rel="noopener">到 Wowhead 看這件</a><a class="en" href="https://www.wowhead.com/forever/item=' + it.id + '" target="_blank" rel="noopener">View on Wowhead</a></p>';
  // 即時名單：機器人寫在 DC 頻道一則固定訊息裡（id 在 softres_data.js 的 live），一行一筆「角色|場次|職業／天賦|id,id|時間」，場次設定是「R|設定」。
  // 回傳 { status, rows, raids }；讀不到或太長（FULL）時 rows 是 null。
  // 12/31：送 DC 的網址（raid10_hook.js 的 RAID10_HOOK）可以是 Discord Webhook，也可以是我們的 Cloudflare Worker 轉發網址；路徑規則一樣，頁面不用知道是哪一種
  const hookBase = () => { const h = String(window.RAID10_HOOK || '').trim().replace(/\/+$/, ''); return /^https:\/\/[\w.-]+(?:\/[\w.\/-]*)?$/.test(h) ? h : ''; };
  // 送一則（或改一則）。回 { ok, status, why, res }；why 是失敗原因代碼，顯示在「沒有送出去」下面，之後有人失敗看得出原因
  const hookSend = async (pay, opt) => {
    opt = opt || {}; const b = hookBase();
    if (!b) return { ok: false, status: 0, why: '沒有設定送出網址 no hook' };
    try {
      const r = await fetch(b + (opt.path || '') + (opt.wait ? '?wait=true' : ''), { method: opt.method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pay) });
      return { ok: r.ok, status: r.status, why: r.ok ? '' : 'HTTP ' + r.status, res: r };
    } catch (e) { return { ok: false, status: -1, why: navigator.onLine === false ? '沒有網路 offline' : '網路被擋 blocked' }; }
  };
  const liveGet = async id => {
    const hk = hookBase();
    id = id || (window.SOFTRES || {}).live;
    if (!hk || !id) return { status: 0, rows: null, raids: [], pity: [] };
    try {
      const q = await fetch(hk + '/messages/' + id, { cache: 'no-store' });
      if (!q.ok) return { status: q.status, rows: null, raids: [], pity: [] };
      const d = ((await q.json()).embeds || []).map(e => e.description || '').join('\n').trim();
      if (!d || d === 'FULL') return { status: 200, rows: null, raids: [], pity: [] };
      const L = d === 'EMPTY' ? [] : d.split('\n');
      return { status: 200, pity: L.filter(l => l.startsWith('P|')).map(l => l.split('|')).map(a => ({ pool: a[1], at: a[2], done: a[3].split(',').filter(Boolean), list: a[4].split(';').filter(Boolean) })), raids: L.filter(l => l.startsWith('R|')).map(l => l.slice(2)),
        rows: L.map(l => l.split('|')).filter(a => a.length === 5).map(a => ({ char: a[0], key: a[1], cls: a[2], ids: a[3].split(',').map(Number), at: a[4] })) };
    } catch (e) { return { status: -1, rows: null, raids: [], pity: [] }; }
  };
  // 即時名單裡有這一頁還不知道的場次設定（新開、改設定、取消）→ 記起來，回傳 true 讓頁面重新整理一次
  const liveRaids = raids => {
    const known = new Set(((window.SOFTRES || {}).raids || []).map(x => x.q));
    if (!raids.some(q => !known.has(q))) return false;
    const sig = raids.join('\n');
    try { if (sessionStorage.getItem('softres_lr') === sig) return false; sessionStorage.setItem('softres_lr', sig); } catch (e) { return false; }
    return true;
  };
  // 顯示用的天賦名稱（資料裡的「野性（貓）」不能改，會對不到已經送出的預約；只改畫面上的寫法）
  const spLabel = (c, z) => { const a = specOf(c, z); return a ? [a[0].replace('（', '－').replace('）', ''), a[1].replace(/[()]/g, '')] : [z || '', '']; };
  // ===== +15 許願保底（SR+）：規則只寫在這裡，畫面文案、結算、Gargul 匯出都用同一組數字 =====
  // 12/28：有預約來打的人結算時自動列入（不再分固定／外喊）；綁角色；公海裝不影響
  // 12/31 起綁裝備：每個角色、每件裝各存各的分數。全程出席 → 這場有預約但沒拿到的那幾件各 +15，封頂 +60；拿到的那件歸零，另一件不受影響；換約別件＝這場有預約、但沒約到的舊那幾件直接歸零（1/1 團長決定；整場沒預約或缺席的不算換約）
  // 缺席（算人）：連續第 1 場不扣（grace），之後每場每件都 -15，最低 +0；有出席（含沒全程、候補）就重新計算
  const PT = { step: 15, max: 60, grace: 1, decay: 15 };
  PT.levels = Array.from({ length: PT.max / PT.step + 1 }, (_, i) => i * PT.step);
  // 一個人的資料 a = { n 名字, it { 物品ID: 分數 }, miss 連續缺席 }。it[0]＝改制前綁人的舊分數：還沒綁到裝備，下次有預約來打時，他預約的那幾件都帶這個分數（只搬這一次）
  PT.bind = (it, ids) => { it = Object.assign({}, it); if (it[0] && ids.length) { ids.forEach(i => { it[i] = Math.max(it[i] || 0, it[0]); }); delete it[0]; } return it; };
  PT.at = (a, id) => a ? Math.max(a.it[id] || 0, a.it[0] || 0) : 0; // 這個人骰這件時的分數
  // 結算一個人：how = full 全程／part 未全程或候補／abs 缺席，ids = 這場預約的物品，won = 其中拿到的
  PT.next = (a, how, ids, won) => {
    ids = ids || []; won = won || [];
    if (how === 'abs') {
      const m = Math.min(99, (a.miss || 0) + 1), it = {};
      Object.keys(a.it).forEach(i => { const p = m > PT.grace ? a.it[i] - PT.decay : a.it[i]; if (p > 0) it[i] = p; });
      return { it: it, miss: m };
    }
    const it = PT.bind(a.it, ids);
    ids.forEach(i => { if (won.includes(i)) delete it[i]; else if (how === 'full') it[i] = Math.min(PT.max, (it[i] || 0) + PT.step); });
    if (ids.length) Object.keys(it).forEach(i => { if (!ids.includes(+i)) delete it[i]; }); // 換約別件：原本那件歸零
    return { it: it, miss: 0 };
  };
  // 存檔格式：名字=物品ID.分數,物品ID.分數，有缺席才加 :次數；沒有分數寫 名字=0。改制前的 名字=15 照讀（當成 it[0]），沒動過也照原樣寫回去
  PT.pack = a => { const k = Object.keys(a.it).filter(i => a.it[i] > 0); return a.n + '=' + (!k.length ? '0' : k.length === 1 && k[0] === '0' ? a.it[0] : k.map(i => i + '.' + a.it[i]).join(',')) + (a.miss ? ':' + a.miss : ''); };
  PT.parse = s => {
    const m = /^(.+)=([\d.,]+)(?::(\d{1,2}))?$/.exec(s); if (!m) return null;
    const it = {};
    if (/^\d+$/.test(m[2])) { if (!PT.levels.includes(+m[2])) return null; if (+m[2]) it[0] = +m[2]; }
    else for (const x of m[2].split(',')) { const q = /^(\d{1,7})\.(\d+)$/.exec(x); if (!q || !PT.levels.includes(+q[2])) return null; if (+q[2]) it[+q[1]] = +q[2]; }
    return { n: m[1], it: it, miss: +(m[3] || 0) };
  };
  PT.range = p => p ? (p + 1) + '–' + (p + 100) : '1–101'; // 有保底跟 Gargul 的 Boosted Roll 一樣（+15 是 16-115）；12/27 起 +0 的預約骰 1-101（/roll 101），跟 MS 的 1-100 分開
  PT.btn = p => 'SR+'; // 12/27：有預約的人不論保底多少都按 SR+（PrayGargulEN 1.6）
  PT.cmd = p => '/roll 101'; // 12/27：沒裝 Gargul 一律 /roll 101，有保底的由團長插件照第 1 骰加回
  // 固定名單收的名字：英文「名 姓」，或中文名
  PT.nameOk = n => /^(?:[A-Za-zÀ-ÖØ-öø-ÿ]{2,12} [A-Za-zÀ-ÖØ-öø-ÿ]{2,12}|[\u4e00-\u9fff]{2,12})$/.test(n);
  // 差一點點的名字（少打姓、打錯兩個字以內）→ 提醒團長，不自動當成同一個人
  PT.near = (a, b) => {
    a = nameKey(a); b = nameKey(b); if (a === b) return false;
    if (a.split(' ')[0] === b.split(' ')[0] || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
    let d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = e; }
    return Math.min(a.length, b.length) > 5 && d[b.length] <= 2;
  };
  let pit = { at: '', done: [], map: {} };
  // 收到新的保底名單就換上（只收這一場的池子、只收比手上新的）；有換回傳 true
  PT.set = L => {
    const x = CFG.pity && (L || []).filter(a => a.pool === CFG.z).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    if (!x || (pit.at && Date.parse(x.at) <= Date.parse(pit.at))) return false;
    const map = {};
    x.list.forEach(s => { const a = PT.parse(s); if (a) map[nameKey(a.n)] = a; });
    pit = { at: x.at, done: x.done || [], map: map }; return true;
  };
  PT.get = () => pit;
  // 某個角色骰某件裝的分數；id 不給就只問「在不在名單上」。all＝他存著的全部（it[0] 是還沒綁裝備的舊分數）
  PT.of = (n, id) => { const a = CFG.pity && pit.map[nameKey(n)]; return { core: !!a, p: a ? PT.at(a, id) : 0, all: a ? a.it : {} }; };
  PT.set((window.SOFTRES || {}).pity);
  // 規則說明：依這一場自動換
  PT.rules = () => CFG.bad || !CFG.z ? '' : !CFG.pity
    ? '<b>' + T('+15 許願保底 (SR+)：這一場沒有', 'SR+ bonus: not used in this raid') + '</b><p><span class="zh">' + esc(CFG.name) + '不累積保底，也不會用掉或歸零別的團本的保底。預約裝大家都骰 1–101（按 SR+ 或打 /roll 101）。</span><span class="en">No SR+ bonus in ' + esc(CFG.nameEn) + ' — it neither builds nor resets bonuses from other raids. Everyone rolls 1–101 on reserved items (SR+ button or /roll 101).</span></p>'
    : '<b>' + T('保底 (SR+) 跟著裝備算：哪件沒拿到，那件下次 +' + PT.step, 'SR+ bonus is per item: each reserve you miss gets +' + PT.step + ' next time') + '</b><ul>'
      + '<li><span class="zh"><b>累積</b>：有預約、全程打完、那件沒拿到 → <b>只有那一件</b>下次 <b>+' + PT.step + '</b>（' + PT.range(PT.step) + '），最高 <b>+' + PT.max + '</b>（' + PT.range(PT.max) + '）。預約 2 件就各存各的。</span><span class="en"><b>Build</b>: Reserve it, finish the raid, do not win it → <b>that item</b> gets <b>+' + PT.step + '</b> next time (' + PT.range(PT.step) + '), max <b>+' + PT.max + '</b> (' + PT.range(PT.max) + '). Two reserves are tracked separately.</span></li>'
      + '<li><span class="zh"><b>歸零</b>：拿到哪件，只有<b>那件歸零</b>（沒人搶、沒用保底也算），另一件的保底不受影響。</span><span class="en"><b>Reset</b>: Winning an item resets <b>only that item</b> to +0 (uncontested or no bonus used still counts). Your other item keeps its bonus.</span></li>'
      + '<li><span class="zh"><b>換預約</b>：改約別件，<b>原本那件的保底直接歸零</b>，新的那件從 +0 開始。想一直累積就每次都約同一件。</span><span class="en"><b>Switching</b>: If you reserve a different item, <b>the old item’s bonus is lost</b> and the new one starts at +0. Keep reserving the same item to keep building.</span></li>'
      + '<li><span class="zh"><b>按錯別重骰</b>：沒裝插件打 /roll 101 或誤按 MS，團長會自動加回那件的保底分。</span><span class="en"><b>Do not reroll</b>: If you type /roll 101 or hit MS by mistake, the raid leader adds that item’s bonus.</span></li></ul>'
      + '<details class="more"><summary><span class="zh">點我看詳細規定與骰點對照表（舊分數／缺席／中途離開／指令）</span><span class="en">More details &amp; roll table (old bonus, absences, leaving early, commands)</span></summary><ul>'
      + '<li><span class="zh"><b>之前累積的舊保底</b>：改成綁裝備後，你下一次有預約來打時，預約的每一件都帶著原本的分數，之後就各算各的。<b>只搬這一次。</b></span><span class="en"><b>Bonus from before this change</b>: The next time you reserve and attend, every item you reserved carries your old bonus. After that each item is tracked on its own. <b>This happens once.</b></span></li>'
      + '<li><span class="zh"><b>第一次來</b>：這場 +0；有預約且全程打完，沒拿到的那件<b>下一場直接 +15</b>，結算自動列入。</span><span class="en"><b>First raid</b>: +0 this time; reserve and finish the raid, and each item you did not win starts at <b>+15 next raid</b>. You are added automatically.</span></li>'
      + '<li><span class="zh"><b>缺席</b>：連缺第 1 場不扣，第 2 場起每場<b>每件 -' + PT.decay + '</b>（最低 +0），回來打就重算；休團或讓位候補不算。</span><span class="en"><b>Absences</b>: 1st miss is free; 2nd consecutive miss onward <b>-' + PT.decay + ' on every item</b> each (min +0). Attending resets it; cancelled raids/benching excluded.</span></li>'
      + '<li><span class="zh"><b>中途離開</b>：沒打完，沒拿到的那件保底不變；拿到的一樣歸零。</span><span class="en"><b>Leaving early</b>: Items you did not win keep their bonus; the one you won still resets.</span></li>'
      + '<li><span class="zh"><b>綁角色與團本</b>：不跟分身共用、各團本分開算（只用在' + esc(CFG.name) + '）。</span><span class="en"><b>Per character &amp; raid</b>: Not shared with alts; ' + esc(CFG.nameEn) + ' only.</span></li></ul>'
      + '<table class="pt"><tr><th><span class="zh">保底</span><span class="en">Bonus</span></th><th><span class="zh">骰點</span><span class="en">Roll</span></th><th><span class="zh">Gargul 按鈕</span><span class="en">Button</span></th><th><span class="zh">沒裝 Gargul</span><span class="en">No addon</span></th></tr>' + PT.levels.map(p => '<tr><td>+' + p + (p === PT.max ? T(' 封頂', ' (max)') : '') + '</td><td>' + PT.range(p) + '</td><td>' + PT.btn(p) + '</td><td>' + PT.cmd(p) + '</td></tr>').join('') + '</table><p><span class="zh">Gargul 請更新到最新版。密團長 <b>!sr</b> 查預約、<b>!br</b> 查保底。</span><span class="en">Update Gargul to the latest version. Whisper the raid leader <b>!sr</b> (reserves) or <b>!br</b> (roll range).</span></p></details>';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  // 兩頁共用的場次摘要：團本、開打與截止（台灣時間）、每人幾件
  const lead = () => CFG.bad || !CFG.sumZh ? '<span class="zh"><b>' + esc(CFG.title) + '</b>，' + esc(CFG.deadlineText) + '</span><span class="en" style="margin-top:4px"><b>' + esc(CFG.titleEn) + '</b>, ' + esc(CFG.deadlineEn) + '</span>'
    : '<span class="zh"><b>' + esc(CFG.name) + '</b>　' + esc(CFG.sumZh) + '・每人可選 ' + CFG.limit + ' 件</span><span class="en" style="margin-top:4px"><b>' + esc(CFG.nameEn) + '</b>. ' + esc(CFG.sumEn) + ' ' + plural(CFG.limit, 'item') + ' per player.</span>';
  return { bossOrder, bossHead, bossPic, bossNo, T, nameH, KIND, PT, spLabel, plural, lead, liveGet, liveRaids, hookBase, hookSend, clsPic, spPic, spUrl, tip, loadEn, SPECS, specOf, suits, core, tag, kind, EXTRA, tabs, link, RL, CFG, CLS, CLSZ, CLSE, SLOTS, esc, usable, ownArmor, slotOk, pool, byId, bossOf, sub, subEn, name, SLOTE, icon, nameKey, cleanName };
})();
