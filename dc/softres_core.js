// 裝備預約共用：職業、裝備判斷
window.SRX = (function(){
  const RL = window.RL || {items: [], bosses: {}, order: []}, CFG = window.SRCFG;
  const CLS = [['Warrior','戰士'],['Paladin','聖騎士'],['Hunter','獵人'],['Rogue','盜賊'],['Priest','牧師'],['Shaman','薩滿'],['Mage','法師'],['Warlock','術士'],['Druid','德魯伊']];
  const CLSZ = Object.fromEntries(CLS), CLSE = Object.fromEntries(CLS.map(a => [a[1], a[0]]));
  const SLOTS = [['', '全部'], ['Head','頭'], ['Neck','頸'], ['Shoulder','肩'], ['Back','披風'], ['Chest','胸'], ['Wrist','手腕'], ['Hands','手'], ['Waist','腰'], ['Legs','腿'], ['Feet','腳'], ['Finger','戒指'], ['Trinket','飾品'], ['W','武器'], ['O','副手／盾'], ['R','遠程／聖物'], ['T','套裝兌換物']];
  const SLOTZ = {Head:'頭部',Neck:'頸部',Shoulder:'肩部',Back:'背部',Chest:'胸部',Wrist:'手腕',Hands:'手',Waist:'腰部',Legs:'腿部',Feet:'腳',Finger:'手指',Trinket:'飾品','One-Hand':'單手','Two-Hand':'雙手','Main Hand':'主手','Off Hand':'副手','Held In Off-hand':'副手物品',Ranged:'遠程',Thrown:'投擲',Relic:'聖物'};
  const TYZ = {Cloth:'布甲',Leather:'皮甲',Mail:'鎖甲',Plate:'板甲',Shield:'盾牌',Sword:'劍',Axe:'斧',Mace:'錘',Dagger:'匕首','Fist Weapon':'拳套',Polearm:'長柄武器',Staff:'法杖',Bow:'弓',Gun:'槍',Crossbow:'弩',Thrown:'投擲武器',Wand:'魔杖',Libram:'聖契',Idol:'塑像',Totem:'圖騰'};
  const SLOTE = {'':'All',Head:'Head',Neck:'Neck',Shoulder:'Shoulder',Back:'Back',Chest:'Chest',Wrist:'Wrist',Hands:'Hands',Waist:'Waist',Legs:'Legs',Feet:'Feet',Finger:'Ring',Trinket:'Trinket',W:'Weapon',O:'Off-hand',R:'Ranged/Relic',T:'Tier token'};
  const AR = ['Cloth','Leather','Mail','Plate'];
  const ARMOR = {Warrior:3,Paladin:3,Hunter:2,Shaman:2,Rogue:1,Druid:1,Priest:0,Mage:0,Warlock:0};
  const W1 = {Sword:'Warrior Paladin Hunter Rogue Mage Warlock',Axe:'Warrior Paladin Hunter Shaman',Mace:'Warrior Paladin Rogue Priest Shaman Druid',Dagger:'Warrior Hunter Rogue Priest Shaman Mage Warlock Druid','Fist Weapon':'Warrior Hunter Rogue Shaman Druid',Bow:'Warrior Hunter Rogue',Gun:'Warrior Hunter Rogue',Crossbow:'Warrior Hunter Rogue',Thrown:'Warrior Hunter Rogue',Wand:'Priest Mage Warlock',Shield:'Warrior Paladin Shaman',Libram:'Paladin',Idol:'Druid',Totem:'Shaman',Polearm:'Warrior Paladin Hunter',Staff:'Warrior Hunter Priest Shaman Mage Warlock Druid'};
  const W2 = {Sword:'Warrior Paladin Hunter',Axe:'Warrior Paladin Hunter Shaman',Mace:'Warrior Paladin Shaman Druid'};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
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
    if (s === 'T') return token(it);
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
  const bossOf = it => it.b ? (RL.bosses[it.b] || it.b) : '還沒確認哪隻王掉 (boss unknown)';
  const sub = it => [SLOTZ[it.s] || (token(it) ? '套裝兌換物' : ''), TYZ[it.ty] || '', (it.c || []).map(c => CLSZ[c] || c).join('、')].filter(Boolean).join('・');
  const subEn = it => [it.s || (token(it) ? 'Tier token' : ''), it.ty !== it.s ? it.ty || '' : '', (it.c || []).join('/')].filter(Boolean).join(' ');
  const name = it => it.zh && it.zh !== it.en ? it.zh + ' (' + it.en + ')' : it.en;
  const icon = it => 'https://wow.zamimg.com/images/wow/icons/medium/' + esc(it.i || 'inv_misc_questionmark') + '.jpg';
  const nameKey = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
  // 場次切換：只有一場就不顯示；預約頁只列還沒截止的
  function tabs(el, page, openOnly){
    const L = window.SRLIST.filter(x => x === CFG || !openOnly || Date.parse(x.deadline) > Date.now());
    el.hidden = L.length < 2;
    el.innerHTML = L.map(x => '<a href="' + page + '?' + esc(x.query || 'r=' + encodeURIComponent(x.key)) + '"' + (x === CFG ? ' class="on" aria-current="page"' : '') + '>' + esc(x.title) + '<span class="en">' + esc(x.titleEn) + '</span></a>').join('');
  }
  const link = page => page + '?' + (CFG.query || 'r=' + encodeURIComponent(CFG.key));
  return { EXTRA, tabs, link, RL, CFG, CLS, CLSZ, CLSE, SLOTS, esc, usable, ownArmor, slotOk, pool, byId, bossOf, sub, subEn, name, SLOTE, icon, nameKey };
})();
