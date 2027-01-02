// ===== Quantumult X 兼容垫片（whalefall quanx/ 版，由 Loon 版转换）=====
if (typeof $persistentStore === "undefined") {
  var $persistentStore = {
    read: function (k) { var v = $prefs.valueForKey(k); return v == null ? null : v; },
    write: function (v, k) { if (v == null) { $prefs.removeValueForKey(k); return true; } return $prefs.setValueForKey(String(v), k); }
  };
}
if (typeof $notification === "undefined") {
  var $notification = { post: function (t, s, b) { $notify(t, s || "", b || ""); } };
}
if (typeof $httpClient === "undefined") {
  var $httpClient = (function () {
    function call(method, opt, cb) {
      if (typeof opt === "string") opt = { url: opt };
      var o = { url: opt.url, method: method, headers: opt.headers || {} };
      if (opt.body != null) o.body = opt.body;
      o.opts = {};
      if (opt["auto-redirect"] === false) o.opts.redirection = false;
      $task.fetch(o).then(function (r) {
        cb(null, { status: r.statusCode, statusCode: r.statusCode, headers: r.headers || {} }, r.body || "");
      }, function (e) { cb(String((e && e.error) || e || "fetch error")); });
    }
    return {
      get: function (o, cb) { call("GET", o, cb); },
      post: function (o, cb) { call("POST", o, cb); },
      put: function (o, cb) { call("PUT", o, cb); },
      delete: function (o, cb) { call("DELETE", o, cb); },
      head: function (o, cb) { call("HEAD", o, cb); }
    };
  })();
}
// ===== 以下为原脚本逻辑（Loon 版同源）=====
// 汽水音乐净化（Jard1n + 可莉 + sooyaabo + 奶思四家合并，whalefall 本地版）
// 开屏/弹窗/播放器推广/视频流/会员弹窗
(function () {
  if (typeof $response === "undefined" || !$response.body) return $done({});
  var url = ($request && $request.url) || "";
  var body;
  try { body = JSON.parse($response.body); } catch (e) { return $done({}); }
  var changed = false;

  function del(obj, key) { if (obj && typeof obj === "object" && key in obj) { delete obj[key]; changed = true; } }
  // 递归过滤红果短剧/听歌报告/免费时长推广条目
  function stripPromo(node) {
    if (Array.isArray(node)) {
      var before = node.length;
      for (var i = node.length - 1; i >= 0; i--) {
        var it = node[i];
        if (it && typeof it === "object") {
          var s = "";
          try { s = JSON.stringify(it); } catch (e) {}
          if (/红果|hongguo|听歌报告|listen[_-]?report/i.test(s)) { node.splice(i, 1); continue; }
          stripPromo(it);
        }
      }
      if (node.length !== before) changed = true;
    } else if (node && typeof node === "object") {
      Object.keys(node).forEach(function (k) {
        if (/hongguo|listen[_-]?report|report[_-]?float|float[_-]?ball/i.test(k)) { delete node[k]; changed = true; }
        else stripPromo(node[k]);
      });
    }
  }
  // 递归过滤商城/购物类条目，保留福利/签到
  function stripMall(node) {
    if (Array.isArray(node)) {
      var before = node.length;
      for (var i = node.length - 1; i >= 0; i--) {
        var it = node[i];
        if (it && typeof it === "object") {
          var label = String(it.title || it.name || it.label || it.text || "");
          var type = String(it.type || it.key || it.id || "");
          if (/商城|购物|mall|shop|commerce/i.test(label) || /^(mall|shop|commerce)/i.test(type)) { node.splice(i, 1); continue; }
          stripMall(it);
        }
      }
      if (node.length !== before) changed = true;
    } else if (node && typeof node === "object") {
      Object.keys(node).forEach(function (k) { stripMall(node[k]); });
    }
  }

  // 关闭 HTTPDNS/QUIC 调度（可莉）
  if (/zijieapi\.com\/get_domains\//.test(url)) {
    if (body.data) {
      ["opaque_data_enabled", "ttnet_http_dns_enabled", "ttnet_quic_enabled", "ttnet_tt_http_dns"].forEach(function (k) {
        if (body.data[k] !== 0) { body.data[k] = 0; changed = true; }
      });
      if (Array.isArray(body.data.ttnet_dispatch_actions)) {
        var n = body.data.ttnet_dispatch_actions.length;
        body.data.ttnet_dispatch_actions = body.data.ttnet_dispatch_actions.filter(function (a) {
          return a && a.action !== "dispatch" && a.action !== "tc";
        });
        if (body.data.ttnet_dispatch_actions.length !== n) changed = true;
      }
    }
  }
  // 我的页面看视频免费听歌横幅（可莉/奶思）
  else if (/\/luna\/me\?/.test(url)) { del(body, "reward_ad_banner"); stripPromo(body); }
  // 播放页视频流（可莉）
  else if (/\/luna\/feed\/song-tab/.test(url)) {
    if (Array.isArray(body.items)) {
      var m = body.items.length;
      body.items = body.items.filter(function (it) { return !it || (it.type !== "video_track_mix" && it.type === "track"); });
      if (body.items.length !== m) changed = true;
    }
  }
  else if (/\/luna\/me\/recently-played-media/.test(url)) {
    if (Array.isArray(body.media)) {
      var m2 = body.media.length;
      body.media = body.media.filter(function (it) { return !it || it.type !== "video"; });
      if (body.media.length !== m2) changed = true;
    }
  }
  // 播放器提示语/关注的人喜欢了（可莉/奶思）
  else if (/\/luna\/card(\?|$)/.test(url)) {
    del(body, "preview_guide"); stripPromo(body);
    if (Array.isArray(body.card_items)) {
      body.card_items.forEach(function (it) {
        if (it && "priority_display" in it) { it.priority_display = false; it.is_show = false; changed = true; }
      });
    }
  }
  // 歌曲详情热门视频（可莉/奶思）
  else if (/\/luna\/more-panel/.test(url)) {
    if (Array.isArray(body.blocks)) {
      var b = body.blocks.length;
      body.blocks = body.blocks.filter(function (it) { return !it || it.type !== "related_video"; }); stripPromo(body);
      if (body.blocks.length !== b) changed = true;
    }
  }
  // 开屏广告配置剥离，保留激励视频（合并版）
  else if (/\/luna\/ads\/config/.test(url)) {
    (function stripAds(node) {
      if (Array.isArray(node)) node.forEach(stripAds);
      else if (node && typeof node === "object") {
        Object.keys(node).forEach(function (k) {
          if (/splash|popup|open_?screen|interstitial/i.test(k)) { delete node[k]; changed = true; }
          else stripAds(node[k]);
        });
      }
    })(body);
  }
  // 开屏弹窗开关关闭（合并版）
  else if (/\/luna\/user\/settings/.test(url)) {
    (function off(node) {
      if (Array.isArray(node)) node.forEach(off);
      else if (node && typeof node === "object") {
        Object.keys(node).forEach(function (k) {
          if (/splash|popup|ad/i.test(k) && typeof node[k] === "boolean" && node[k]) { node[k] = false; changed = true; }
          else off(node[k]);
        });
      }
    })(body);
  }
  // 全局设置/福利页/兜底：商城过滤，保留福利（合并版）
  else if (/\/luna\/search-block/.test(url)) { del(body, "search_chart_block"); stripPromo(body); }
  else { stripMall(body); stripPromo(body); }

  $done(changed ? { body: JSON.stringify(body) } : {});
})();
