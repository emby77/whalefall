// Quantumult X 参数包装器（whalefall quanx/）：预置 $argument 后拉取主脚本运行
var $argument = [true,"https://sub-store.vercel.app,http://substore.stash,https://substore.stash,https://sub.xream.eu.org"];
$task.fetch({ url: "https://raw.githubusercontent.com/emby77/whalefall/main/cron-sync-artifacts.min.js" }).then(function (r) {
  try { eval(r.body); } catch (e) { console.log("quanx wrapper error: " + e); $done(); }
}, function (e) { console.log("quanx wrapper fetch error: " + e); $done(); });
