// 12/31：預約、調查的送出改走 Cloudflare Worker 轉發（程式在 dc/cf-worker/worker.js）。真正的 Discord webhook 只放在 Worker 的 Secret 和機器人資料夾的「團本調查webhook.txt」，不再寫在這裡。
window.RAID10_HOOK = "https://feibi-sr.godchinuin.workers.dev";
