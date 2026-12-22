// ===== 裝備預約：每次開團前改這裡就好（softres.html 和 softres_result.html 共用） =====
window.SRCFG = {
  key: '1227',                              // 場次代號，換一團就換一個，舊的預約自動不算
  title: '海加爾山 12/27（日）',
  titleEn: 'Hyjal Summit, Sun Dec 27',
  when: '12/27（日）晚上 21 點到凌晨 1 點',
  deadline: '2026-12-27T20:30:00+08:00',    // 截止後不能再送出
  deadlineText: '12/27（日）20:30 截止',
  deadlineEn: 'closes Dec 27, 7:30 AM ET / 4:30 AM PT',
  limit: 2,                                 // 每人可以預約幾件
  raids: ['hs', ''],                        // hs＝海加爾山、bd＝地深獸穴、ony＝奧妮克希亞、''＝還沒確認哪隻王掉的
  hard: [{ id: 16665, zh: '秘典：寧神射擊', en: 'Tome of Tranquilizing Shot', who: '團隊獵人', whoEn: 'raid hunters' }]  // 團長保留，不能預約
};
