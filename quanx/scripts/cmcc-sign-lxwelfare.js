// Quantumult X 参数包装器（whalefall quanx/）：预置 $argument 后拉取主脚本运行
var $argument = [true,true,true,false,true,false,true,true,true,true,"lxwelfare",true,true];
$task.fetch({ url: "https://raw.githubusercontent.com/emby77/whalefall/main/quanx/scripts/cmcc-sign.js" }).then(function (r) {
  try { eval(r.body); } catch (e) { console.log("quanx wrapper error: " + e); $done(); }
}, function (e) { console.log("quanx wrapper fetch error: " + e); $done(); });
