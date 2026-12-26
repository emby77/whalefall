// 打电话领话费活动抓参：记录活动页请求路径与凭证存在性，不保存完整 cookie 值到日志
(function () {
  try {
    var url = ($request && $request.url) || "";
    var headers = ($request && $request.headers) || {};
    var cookie = headers.Cookie || headers.cookie || "";
    var key = "cmcc_call_capture_v1";
    var store = {};
    try { store = JSON.parse($persistentStore.read(key) || "{}"); } catch (e) { store = {}; }
    var path = url.split("?")[0];
    if (!store[path]) {
      store[path] = { cookie: cookie, ua: headers["User-Agent"] || headers["user-agent"] || "", referer: headers.Referer || headers.referer || "", t: Date.now() };
      $persistentStore.write(JSON.stringify(store), key);
      console.log("[打电话领话费抓参] " + path + " cookie=" + (cookie ? "有" : "无"));
      $notification.post("打电话领话费", "抓参完成", path.replace(/^https?:\/\//, ""));
    }
  } catch (e) { console.log("[打电话领话费抓参] 失败 " + e); }
  $done({});
})();
