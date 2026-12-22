// ===== 裝備預約的場次：每開一團就在清單最上面加一場，舊的留著（還看得到當時的名單） =====
// key 是場次代號，不能重複，開始收單後不要改；連結是 softres.html?r=代號
window.SRLIST = [{
  key: '1227',                              // 場次代號：20 人團用日期 1227，10 人團用 10-1226 這種
  title: '海加爾山 12/27（日）',
  titleEn: 'Hyjal Summit, Sun Dec 27',
  when: '12/27（日）晚上 21 點到凌晨 1 點',
  deadline: '2026-12-27T20:30:00+08:00',    // 截止後不能再送出
  deadlineText: '12/27（日）20:30 截止',
  deadlineEn: 'closes Dec 27, 7:30 AM ET / 4:30 AM PT',
  limit: 2,                                 // 每人可以預約幾件
  raids: ['hs', ''],                        // hs＝海加爾山、bd＝地深獸穴、ony＝奧妮克希亞、''＝還沒確認哪隻王掉的
  hard: [{ id: 16665, zh: '秘典：寧神射擊', en: 'Tome of Tranquilizing Shot', who: '團隊獵人', whoEn: 'raid hunters' }]  // 團長保留，不能預約
}];

// 網址有 ?r=代號 就開那一場；沒有就開「還沒截止、最快要打」的那場，全部截止了就開最近一場
window.SRCFG = (function(){
  const L = window.SRLIST, t = x => Date.parse(x.deadline), k = new URLSearchParams(location.search).get('r');
  return L.find(x => x.key === k) || L.filter(x => t(x) > Date.now()).sort((a, b) => t(a) - t(b))[0] || L.slice().sort((a, b) => t(b) - t(a))[0];
})();
