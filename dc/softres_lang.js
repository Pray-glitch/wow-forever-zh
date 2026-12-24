// 語言切換（預約頁、名單頁共用，放在 <head> 先跑，畫面才不會先閃出兩種語言）
// 順序：網址 ?lang=zh／en（這個分頁有效）→ 自己按過的（localStorage softres_lang）→ 瀏覽器語言（zh 開頭＝中文，其他＝英文）
// 寫法：中文包 <span class="zh">、英文包 <span class="en">，softres.css 依 <html data-lang> 只顯示一種；輸入框提示用 data-zh／data-en
(function(){
  const H = document.documentElement, K = 'softres_lang', ok = x => x === 'zh' || x === 'en';
  const rd = s => { try { return window[s].getItem(K); } catch (e) { return null; } };
  const u = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
  if (ok(u)) try { sessionStorage.setItem(K, u); } catch (e) {}
  let l = [u, rd('sessionStorage'), rd('localStorage')].find(ok) || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en'), T = null;
  function show(){
    H.dataset.lang = l; H.lang = l === 'zh' ? 'zh-Hant' : 'en';
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
    document.querySelectorAll('[data-zh]').forEach(e => { const t = e.dataset[l]; if (e.placeholder !== undefined && e.tagName === 'INPUT') e.placeholder = t; e.setAttribute('aria-label', t); });
    if (T) document.title = T[l];
  }
  show(); document.addEventListener('DOMContentLoaded', show);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.lang button'); if (!b) return;
    l = b.dataset.l;
    try { localStorage.setItem(K, l); } catch (e) {}
    try { sessionStorage.removeItem(K); } catch (e) {}
    try { const x = new URL(location.href); if (x.searchParams.has('lang')) { x.searchParams.delete('lang'); history.replaceState(null, '', x); } } catch (e) {}
    show();
  });
  window.SRTITLE = (zh, en) => { T = { zh: zh, en: en }; document.title = T[l]; };
})();
