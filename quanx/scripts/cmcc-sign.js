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
// 中国移动签到 Loon 版（多账号，含分身）v2.5.24
// 基于 ZenMoFiShi cmcc_sign 1.0.1-multi 适配 Loon。抓参：每个号（含分身）冷启动 App 后进签到页一次；
// 灵犀「发口令 抢红包」另需进活动页一次抓 componentId、跟灵犀说一次话抓对话模板（见 runLxWord）；
// 灵犀福利官每日打卡另需进灵犀福利官页点一次「立即打卡」抓参（见 runLxWelfare）；
// 周六游戏中心/周日追剧幸运抽奖机另需进各自抽奖页一次抓 componentId（见 diyAutoDraw）。

if (typeof $prefs === "undefined" && typeof $persistentStore !== "undefined") {
  var $prefs = {
    valueForKey: function (k) { return $persistentStore.read(k); },
    setValueForKey: function (v, k) { return $persistentStore.write(v, k); }
  };
}
if (typeof $notify === "undefined" && typeof $notification !== "undefined") {
  var $notify = function (t, s, b) { $notification.post(t, s || "", b || ""); };
}
if (typeof $task === "undefined" && typeof $httpClient !== "undefined") {
  var $task = {
    fetch: function (opt) {
      return new Promise(function (resolve, reject) {
        var method = String(opt.method || "GET").toLowerCase();
        var req = { url: opt.url, headers: opt.headers || {}, timeout: opt.timeout || 30000, "auto-cookie": false };
        if (opt.body != null) req.body = opt.body;
        var cb = function (err, resp, body) {
          if (err) { reject(new Error(String(err))); return; }
          resolve({ statusCode: resp && resp.status ? resp.status : 200, headers: (resp && resp.headers) || {}, body: body || "" });
        };
        if (method === "post") $httpClient.post(req, cb); else $httpClient.get(req, cb);
      });
    }
  };
}


function cmHex(s) {
  var o = new Uint8Array(s.length / 2);
  for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
  return o;
}

var CM_AES = (function () {
  var S = new Uint8Array(256), I = new Uint8Array(256), d = new Uint8Array(256);
  var i, x = 0, xi = 0;
  for (i = 0; i < 256; i++) d[i] = i < 128 ? i << 1 : (i << 1) ^ 0x11b;
  for (i = 0; i < 256; i++) {
    var s = xi ^ (xi << 1) ^ (xi << 2) ^ (xi << 3) ^ (xi << 4);
    s = (s >>> 8) ^ (s & 255) ^ 0x63;
    S[x] = s;
    I[s] = x;
    var x2 = d[x], x4 = d[x2], x8 = d[x4];
    if (!x) { x = xi = 1; } else { x = x2 ^ d[d[d[x8 ^ x2]]]; xi ^= d[d[xi]]; }
  }
  var T = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  var U = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (i = 0; i < 256; i++) {
    var a = S[i], a2 = d[a], a3 = a2 ^ a;
    var t = ((a2 << 24) | (a << 16) | (a << 8) | a3) >>> 0;
    T[0][i] = t; T[1][i] = ((t >>> 8) | (t << 24)) >>> 0; T[2][i] = ((t >>> 16) | (t << 16)) >>> 0; T[3][i] = ((t >>> 24) | (t << 8)) >>> 0;
    var b = I[i], b2 = d[b], b4 = d[b2], b8 = d[b4];
    var m9 = b8 ^ b, mb = b8 ^ b2 ^ b, md = b8 ^ b4 ^ b, me = b8 ^ b4 ^ b2;
    var u = ((me << 24) | (m9 << 16) | (md << 8) | mb) >>> 0;
    U[0][i] = u; U[1][i] = ((u >>> 8) | (u << 24)) >>> 0; U[2][i] = ((u >>> 16) | (u << 16)) >>> 0; U[3][i] = ((u >>> 24) | (u << 8)) >>> 0;
  }
  function expand(k) {
    var w = new Uint32Array(44), r = 1;
    for (var n = 0; n < 4; n++) w[n] = ((k[n * 4] << 24) | (k[n * 4 + 1] << 16) | (k[n * 4 + 2] << 8) | k[n * 4 + 3]) >>> 0;
    for (n = 4; n < 44; n++) {
      var v = w[n - 1];
      if (n % 4 === 0) {
        v = ((S[(v >>> 16) & 255] << 24) | (S[(v >>> 8) & 255] << 16) | (S[v & 255] << 8) | S[v >>> 24]) ^ (r << 24);
        r = d[r] & 255;
      }
      w[n] = (w[n - 4] ^ v) >>> 0;
    }
    return w;
  }
  function invExpand(w) {
    var o = new Uint32Array(44);
    for (var r = 0; r <= 10; r++) {
      for (var c = 0; c < 4; c++) {
        var v = w[(10 - r) * 4 + c];
        o[r * 4 + c] = (r === 0 || r === 10) ? v : (U[0][S[v >>> 24]] ^ U[1][S[(v >>> 16) & 255]] ^ U[2][S[(v >>> 8) & 255]] ^ U[3][S[v & 255]]) >>> 0;
      }
    }
    return o;
  }
  function be(b, p) { return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; }
  function put(b, p, v) { b[p] = v >>> 24; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function encrypt(pt, key, iv) {
    var w = expand(key), pad = 16 - (pt.length % 16), n = pt.length + pad, out = new Uint8Array(n);
    out.set(pt);
    for (var i = pt.length; i < n; i++) out[i] = pad;
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3];
    for (var p = 0; p < n; p += 16) {
      var a = (be(out, p) ^ c0 ^ w[0]) >>> 0, b = (be(out, p + 4) ^ c1 ^ w[1]) >>> 0, c = (be(out, p + 8) ^ c2 ^ w[2]) >>> 0, e = (be(out, p + 12) ^ c3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = T0[a >>> 24] ^ T1[(b >>> 16) & 255] ^ T2[(c >>> 8) & 255] ^ T3[e & 255] ^ w[k++];
        var b1 = T0[b >>> 24] ^ T1[(c >>> 16) & 255] ^ T2[(e >>> 8) & 255] ^ T3[a & 255] ^ w[k++];
        var c1x = T0[c >>> 24] ^ T1[(e >>> 16) & 255] ^ T2[(a >>> 8) & 255] ^ T3[b & 255] ^ w[k++];
        var e1 = T0[e >>> 24] ^ T1[(a >>> 16) & 255] ^ T2[(b >>> 8) & 255] ^ T3[c & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      c0 = (((S[a >>> 24] << 24) | (S[(b >>> 16) & 255] << 16) | (S[(c >>> 8) & 255] << 8) | S[e & 255]) ^ w[k++]) >>> 0;
      c1 = (((S[b >>> 24] << 24) | (S[(c >>> 16) & 255] << 16) | (S[(e >>> 8) & 255] << 8) | S[a & 255]) ^ w[k++]) >>> 0;
      c2 = (((S[c >>> 24] << 24) | (S[(e >>> 16) & 255] << 16) | (S[(a >>> 8) & 255] << 8) | S[b & 255]) ^ w[k++]) >>> 0;
      c3 = (((S[e >>> 24] << 24) | (S[(a >>> 16) & 255] << 16) | (S[(b >>> 8) & 255] << 8) | S[c & 255]) ^ w[k++]) >>> 0;
      put(out, p, c0); put(out, p + 4, c1); put(out, p + 8, c2); put(out, p + 12, c3);
    }
    return out;
  }
  function decrypt(ct, key, iv) {
    if (!ct.length || ct.length % 16) return null;
    var w = invExpand(expand(key)), out = new Uint8Array(ct.length);
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var U0 = U[0], U1 = U[1], U2 = U[2], U3 = U[3];
    for (var p = 0; p < ct.length; p += 16) {
      var n0 = be(ct, p), n1 = be(ct, p + 4), n2 = be(ct, p + 8), n3 = be(ct, p + 12);
      var a = (n0 ^ w[0]) >>> 0, b = (n1 ^ w[1]) >>> 0, c = (n2 ^ w[2]) >>> 0, e = (n3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = U0[a >>> 24] ^ U1[(e >>> 16) & 255] ^ U2[(c >>> 8) & 255] ^ U3[b & 255] ^ w[k++];
        var b1 = U0[b >>> 24] ^ U1[(a >>> 16) & 255] ^ U2[(e >>> 8) & 255] ^ U3[c & 255] ^ w[k++];
        var c1x = U0[c >>> 24] ^ U1[(b >>> 16) & 255] ^ U2[(a >>> 8) & 255] ^ U3[e & 255] ^ w[k++];
        var e1 = U0[e >>> 24] ^ U1[(c >>> 16) & 255] ^ U2[(b >>> 8) & 255] ^ U3[a & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      var o0 = ((I[a >>> 24] << 24) | (I[(e >>> 16) & 255] << 16) | (I[(c >>> 8) & 255] << 8) | I[b & 255]) ^ w[k++];
      var o1 = ((I[b >>> 24] << 24) | (I[(a >>> 16) & 255] << 16) | (I[(e >>> 8) & 255] << 8) | I[c & 255]) ^ w[k++];
      var o2 = ((I[c >>> 24] << 24) | (I[(b >>> 16) & 255] << 16) | (I[(a >>> 8) & 255] << 8) | I[e & 255]) ^ w[k++];
      var o3 = ((I[e >>> 24] << 24) | (I[(c >>> 16) & 255] << 16) | (I[(b >>> 8) & 255] << 8) | I[a & 255]) ^ w[k++];
      put(out, p, (o0 ^ c0) >>> 0); put(out, p + 4, (o1 ^ c1) >>> 0); put(out, p + 8, (o2 ^ c2) >>> 0); put(out, p + 12, (o3 ^ c3) >>> 0);
      c0 = n0; c1 = n1; c2 = n2; c3 = n3;
    }
    var pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (var q = out.length - pad; q < out.length; q++) if (out[q] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }
  return { encrypt: encrypt, decrypt: decrypt };
})();

var CM_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function cmB64Dec(s) {
  s = s.replace(/\s+/g, "");
  if (!s.length || s.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(s)) return null;
  var map = cmB64Dec.m;
  if (!map) { map = cmB64Dec.m = new Uint8Array(256); for (var i = 0; i < 64; i++) map[CM_B64.charCodeAt(i)] = i; }
  var pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  var n = s.length / 4 * 3 - pad, o = new Uint8Array(n), p = 0;
  for (var j = 0; j < s.length; j += 4) {
    var v = (map[s.charCodeAt(j)] << 18) | (map[s.charCodeAt(j + 1)] << 12) | (map[s.charCodeAt(j + 2)] << 6) | map[s.charCodeAt(j + 3)];
    if (p < n) o[p++] = v >>> 16;
    if (p < n) o[p++] = (v >>> 8) & 255;
    if (p < n) o[p++] = v & 255;
  }
  return o;
}
function cmB64Enc(b) {
  var parts = [], cur = [], n = b.length;
  for (var i = 0; i < n; i += 3) {
    var a = b[i], c = i + 1 < n ? b[i + 1] : 0, e = i + 2 < n ? b[i + 2] : 0;
    cur.push(CM_B64.charAt(a >>> 2), CM_B64.charAt(((a & 3) << 4) | (c >>> 4)), i + 1 < n ? CM_B64.charAt(((c & 15) << 2) | (e >>> 6)) : "=", i + 2 < n ? CM_B64.charAt(e & 63) : "=");
    if (cur.length >= 8192) { parts.push(cur.join("")); cur = []; }
  }
  parts.push(cur.join(""));
  return parts.join("");
}
function cmUtf8Dec(b) {
  var parts = [], cur = [], i = 0, n = b.length;
  while (i < n) {
    var c = b[i++], u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else u = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (u > 0xffff) { u -= 0x10000; cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023)); } else cur.push(u);
    if (cur.length >= 4096) { parts.push(String.fromCharCode.apply(null, cur)); cur = []; }
  }
  parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}
function cmUtf8Enc(s) {
  var n = s.length, o = new Uint8Array(n * 3), p = 0;
  for (var i = 0; i < n; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < n) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) o[p++] = c;
    else if (c < 0x800) { o[p++] = 0xc0 | (c >> 6); o[p++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { o[p++] = 0xe0 | (c >> 12); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
    else { o[p++] = 0xf0 | (c >> 18); o[p++] = 0x80 | ((c >> 12) & 63); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
  }
  return o.subarray(0, p);
}
function cmMd5(str) {
  var b = cmUtf8Enc(str), n = b.length, words = ((n + 8) >>> 6) + 1, X = new Int32Array(words * 16), i;
  for (i = 0; i < n; i++) X[i >> 2] |= b[i] << ((i % 4) * 8);
  X[n >> 2] |= 0x80 << ((n % 4) * 8);
  X[words * 16 - 2] = n * 8;
  var K = cmMd5.K;
  if (!K) { K = cmMd5.K = new Int32Array(64); for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0; }
  var R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var A = 0x67452301, B = 0xefcdab89 | 0, C = 0x98badcfe | 0, D = 0x10325476;
  for (var o = 0; o < X.length; o += 16) {
    var a = A, c1 = B, c = C, d = D;
    for (i = 0; i < 64; i++) {
      var f, g, q = i >> 4;
      if (q === 0) { f = (c1 & c) | (~c1 & d); g = i; }
      else if (q === 1) { f = (d & c1) | (~d & c); g = (5 * i + 1) % 16; }
      else if (q === 2) { f = c1 ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (c1 | ~d); g = (7 * i) % 16; }
      var s = R[q * 4 + (i % 4)], t = (a + f + K[i] + X[o + g]) | 0, tmp = d;
      d = c; c = c1; c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0; a = tmp;
    }
    A = (A + a) | 0; B = (B + c1) | 0; C = (C + c) | 0; D = (D + d) | 0;
  }
  var out = "", arr = [A, B, C, D];
  for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = (arr[i] >>> (j * 8)) & 255; out += (v < 16 ? "0" : "") + v.toString(16); }
  return out;
}

const CMCC_STORE = "cmcc_sign_loon_v2_multi";
var CMCC_CUR = null; // current account key (phone or _pending)
var CMCC_NO_SAVE = false; // 并行抢券期间禁止写 store，防多号并发 cmccSave 串号/互相覆盖
const CMCC_BASE = "https://wx.10086.cn";
const CMCC_ACTIVITY = "1021122301";
const CMCC_CHANNEL = "P00000132551";
const CMCC_HUB = "qwhdhub";
const CMCC_H5_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148/wkwebview leadeon/12.5.9/CMCCIT";
const CMCC_APP_UA = "ChinaMobile/12.5.9 (iPhone; iOS 27.0.1; Scale/3.00)";
const CMCC_REQ_KEY = "tVkdaRWRY0ZkV1Vr";
const CMCC_REQ_IV = "VjFSQ1ZtVkQxRTlQ";
const CMCC_RESP_KEY = "RYV0hCV1lV25KYVJ";
const CMCC_TOK_KEY = "bAIgvwAuA4tbDr9d";
const CMCC_TOK_IV = "9791027341711819";
const CMCC_SALT = "Leadeon/SecurityOrganization";

function cmccError(err) {
    return (err && (err.message || err.error)) || String(err || "未知错误");
}

function cmccLog(text) {
    console.log("[中国移动签到] " + text);
}

function cmccMaskPhone(p) {
    var s = String(p || "").replace(/\D/g, "");
    if (s.length === 11) return s.slice(0, 3) + "****" + s.slice(7);
    return s || "";
}

function cmccStatePhone(st) {
    if (!st) return "";
    if (st.base && st.base.userCheckId) {
        var n = parseInt(String(st.base.userCheckId), 16);
        if (n && String(n).length === 11) return String(n);
    }
    if (st.phone) return String(st.phone);
    return "";
}

function cmccNotifyFor(mask, subtitle, body) {
    var sub = (mask ? mask + " · " : "") + (subtitle || "");
    try { $notify("中国移动签到", sub, body || ""); } catch (e) {}
}

function cmccNotify(subtitle, body) {
    var st = cmccLoad();
    var ph = cmccMaskPhone(cmccStatePhone(st));
    var sub = (ph ? ph + " · " : "") + (subtitle || "");
    try { $notify("中国移动签到", sub, body || ""); } catch (e) {}
}

function cmccCaptureNotify(detail) {
    var st = cmccLoad();
    var now = Date.now();
    if (st.ckNotifyAt && now - Number(st.ckNotifyAt) < 120000) return;
    st.ckNotifyAt = now;
    cmccSave(st);
    cmccNotify("CK 已获取", detail || "之后会自动签到，也可先手动运行任务「中国移动签到」");
}

function cmccSleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}
function cmccHardTimeout(promise, ms, label) {
    return Promise.race([promise, new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error((label || "请求") + "硬超时" + Math.round(ms/1000) + "s")); }, ms);
    })]);
}

function cmccPad(n) {
    return n < 10 ? "0" + n : String(n);
}

function cmccToday() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    return String(d.getUTCFullYear()) + cmccPad(d.getUTCMonth() + 1) + cmccPad(d.getUTCDate());
}

function cmccBytes(s) {
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
}

function cmccAesEncStr(text, keyStr, ivStr) {
    return cmB64Enc(CM_AES.encrypt(cmUtf8Enc(text), cmccBytes(keyStr), cmccBytes(ivStr)));
}

function cmccAesDecStr(body, keyStr, ivStr) {
    if (typeof body !== "string") return null;
    var ct = cmB64Dec(body);
    if (!ct || !ct.length) return null;
    var pt = CM_AES.decrypt(ct, cmccBytes(keyStr), cmccBytes(ivStr));
    if (!pt) return null;
    return cmUtf8Dec(pt);
}

function cmccUuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.floor(Math.random() * 16);
        var v = c === "x" ? r : ((r & 3) | 8);
        return v.toString(16);
    });
}

function cmccHeader(headers, name) {
    var keys = Object.keys(headers || {});
    for (var i = 0; i < keys.length; i++) {
        if (keys[i].toLowerCase() === name.toLowerCase()) {
            var v = headers[keys[i]];
            return v == null ? "" : String(v);
        }
    }
    return "";
}

function cmccCookieList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map(function (x) { return String(x || ""); });
    return String(raw).split(/,(?=\s*[A-Za-z][A-Za-z0-9_\-]*=)/);
}

function cmccCookieMap(raw) {
    var list = cmccCookieList(raw), map = {};
    for (var i = 0; i < list.length; i++) {
        var seg = String(list[i] || "").trim().split(";")[0];
        var eq = seg.indexOf("=");
        if (eq < 1) continue;
        var k = seg.slice(0, eq).trim();
        var v = seg.slice(eq + 1).trim();
        if (k) map[k] = v;
    }
    return map;
}

function cmccAppTokenFromHeaders(headers) {
    var list = cmccCookieList(cmccHeader(headers, "set-cookie"));
    for (var i = 0; i < list.length; i++) {
        var sc = String(list[i] || "").trim();
        if (/(?:^|;\s*)JSESSIONID=/.test(sc)) return sc;
    }
    return "";
}

function cmccAll() {
    try { return JSON.parse($prefs.valueForKey(CMCC_STORE) || "{}") || {}; } catch (e) { return {}; }
}
function cmccLoad() {
    var all = cmccAll();
    if (CMCC_CUR) return all[CMCC_CUR] || {};
    // capture mode: return pending bucket (merged into phone account once known)
    return all._pending || {};
}
function cmccSave(state) {
    if (CMCC_NO_SAVE) return;
    var all = cmccAll();
    var phone = cmccStatePhone(state);
    var key = phone || CMCC_CUR || "_pending";
    if (phone && all._pending && key !== "_pending") {
        // 防错号合并（2027-01-02：2238 的福利官 cookie 落 _pending 后被并进 8708）：
        // 仅抓参上下文（CMCC_CUR 为空/_pending，即刚抓到参数、手机号刚被识别时）
        // 或 _pending 自带手机号与目标一致时才合并；定时任务按号运行时绝不吞 _pending。
        var pendPhone = cmccStatePhone(all._pending);
        var captureCtx = !CMCC_CUR || CMCC_CUR === "_pending";
        if (pendPhone === phone || (!pendPhone && captureCtx)) {
            state = Object.assign({}, all._pending, state);
            delete all._pending;
        }
    }
    var prev = all[key] || {};
    var merged = Object.assign({}, prev, state);
    if (prev.base && state.base) merged.base = Object.assign({}, prev.base, state.base);
    all[key] = merged;
    state = merged;
    CMCC_CUR = key;
    try { $prefs.setValueForKey(JSON.stringify(all), CMCC_STORE); } catch (e) {}
}

function cmccUpdate(patch) {
    var st = cmccLoad();
    var newPhone = patch && patch.phone ? String(patch.phone) : "";
    var oldPhone = cmccStatePhone(st);
    if (newPhone && oldPhone && newPhone !== oldPhone) st = {};
    var keys = Object.keys(patch || {});
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === "base" && patch.base && st.base) st.base = Object.assign({}, st.base, patch.base);
        else st[k] = patch[k];
    }
    cmccSave(st);
    return st;
}

function cmccPickParams(text, out) {
    if (!text) return;
    var s = String(text);
    var m = /\/qwhdmark\/(\d+)/.exec(s);
    if (m && m[1]) out.activityId = m[1];
    var c = /[?&]channelId=([A-Za-z0-9]+)/.exec(s);
    if (c && c[1]) out.channelId = c[1];
}

function cmccLearnParams(url, referer) {
    var patch = {};
    function add(s) {
        if (!s) return;
        var str = String(s);
        cmccPickParams(str, patch);
        try {
            var dec = decodeURIComponent(str);
            if (dec !== str) cmccPickParams(dec, patch);
            var m = /[?&]actUrl=([^&#]+)/.exec(dec);
            if (m) {
                var au = decodeURIComponent(m[1]);
                cmccPickParams(au, patch);
                try { cmccPickParams(decodeURIComponent(au), patch); } catch (e) {}
            }
        } catch (e) {}
    }
    add(url);
    add(referer);
    if (Object.keys(patch).length) cmccUpdate(patch);
}

function cmccOnRequestHeader() {
    var url = ($request && $request.url) || "";
    var headers = ($request && $request.headers) || {};
    if (/\/qwhdhub\/api\/mark\//.test(url)) {
        var ck = cmccHeader(headers, "cookie");
        var m = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(ck);
        if (m) {
            var patch = { h5Token: m[1], h5At: Date.now(), h5Cookie: ck };
            var ref = cmccHeader(headers, "referer");
            if (/\/qwhdmark\//.test(ref)) patch.referer = ref;
            cmccUpdate(patch);
            cmccCaptureNotify("活动 CK 已获取");
        }
        cmccLearnParams(url, cmccHeader(headers, "referer"));
    }
}

function cmccOnRequestBody() {
    var url = ($request && $request.url) || "";
    var body = ($request && $request.body) || "";
    var headers = ($request && $request.headers) || {};
    if (/h\.app\.coc\.10086\.cn\/lingxi\/api\/v1\/chat/.test(url)) {
        lxChatCapture(url, headers, body);
        return;
    }
    if (/\/qwhdhub\/diyLottery\/(lotterySafely|period\/remain)\//.test(url) || /\/qwhdhub\/api\/diySaturdayGame\//.test(url)) {
        // 周六游戏中心/周日幸运抽奖机抓参：抽奖提交 GET diyLottery/lotterySafely/<componentId>，
        // 查剩余 POST diyLottery/period/remain/<componentId> {} -> data{remain,remainGameVal}；
        // diySaturdayGame/* 为周六游戏中心接口。componentId 按 Referer 活动页区分存，
        // 分不清时存列表，定时任务优先用抓到的、其次用 GAME_ACTS 默认值。
        var diyPatch = { diyAt: Date.now() };
        var diyCk = cmccHeader(headers, "cookie");
        if (diyCk) {
            diyPatch.diyCookie = diyCk;
            var diyM = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(diyCk);
            if (diyM) { diyPatch.h5Token = diyM[1]; diyPatch.h5At = Date.now(); diyPatch.h5Cookie = diyCk; }
        }
        var diyRef = cmccHeader(headers, "referer");
        if (diyRef) diyPatch.diyReferer = diyRef;
        var diyUa = cmccHeader(headers, "user-agent");
        if (diyUa) diyPatch.h5Ua = diyUa;
        var isSatGame = /\/qwhdhub\/api\/diySaturdayGame\//.test(url);
        var compM = /\/qwhdhub\/diyLottery\/(?:lotterySafely|period\/remain)\/([^/?#]+)/.exec(url);
        var compId = compM ? decodeURIComponent(compM[1]) : "";
        var refStr = diyRef || "";
        var kind = "";
        if (isSatGame || /diy-client\/1126086939/.test(refStr)) kind = "sat";
        else if (/diy-client\/1126082530/.test(refStr)) kind = "weekend";
        var cur = cmccLoad();
        if (compId) {
            var list = Array.isArray(cur.diyComponents) ? cur.diyComponents.slice() : [];
            if (list.indexOf(compId) < 0) list.push(compId);
            diyPatch.diyComponents = list.slice(-10);
            diyPatch.diyLastComponent = compId;
            if (kind === "sat") diyPatch.satGameComponent = compId;
            else if (kind === "weekend") diyPatch.weekendComponent = compId;
        }
        if (kind === "sat" && /\/qwhdhub\/diy-client\//.test(refStr)) diyPatch.satGameEntry = refStr;
        if (kind === "weekend" && /\/qwhdhub\/diy-client\//.test(refStr)) diyPatch.weekendEntry = refStr;
        var hadSat = !!(cur.satGameComponent || cur.diyCookie);
        cmccUpdate(diyPatch);
        cmccLearnParams(url, diyRef);
        if ((kind === "sat" || compId) && !hadSat) cmccCaptureNotify("游戏中心参数已获取，有次数且游戏币够就自动抽");
        return;
    }
    if (/\/qwhdhub\/api\/diyLxRedPacket\//.test(url)) {
        // 灵犀口令抓参：queryLxWord 请求体带 componentId，连同会话 Cookie/Referer/UA
        // 按账号存下，lxword 定时任务复用（会话失效时走 wedEstablish 重新换票）。
        var lxObj = null;
        try { lxObj = JSON.parse(body); } catch (e) {}
        var lxPatch = { lxAt: Date.now() };
        if (lxObj && lxObj.componentId) lxPatch.lxComponentId = String(lxObj.componentId);
        var lxCk = cmccHeader(headers, "cookie");
        if (lxCk) {
            lxPatch.lxCookie = lxCk;
            var lxM = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(lxCk);
            if (lxM) { lxPatch.h5Token = lxM[1]; lxPatch.h5At = Date.now(); lxPatch.h5Cookie = lxCk; }
        }
        var lxRef = cmccHeader(headers, "referer");
        if (lxRef) {
            lxPatch.lxReferer = lxRef;
            if (/\/qwhdhub\/diy-client\//.test(lxRef)) lxPatch.lxEntry = lxRef;
        }
        var lxUa = cmccHeader(headers, "user-agent");
        if (lxUa) lxPatch.h5Ua = lxUa;
        var hadLx = !!cmccLoad().lxComponentId;
        cmccUpdate(lxPatch);
        cmccLearnParams(url, lxRef);
        if (lxPatch.lxComponentId && !hadLx) cmccCaptureNotify("灵犀口令参数已获取，09:50 自动查口令/等开抢");
        return;
    }
    if (/\/qwhdhub\/api\/diyLxWelfareOfficer\//.test(url)) {
        // 灵犀福利官抓参：会话 Cookie/Referer/UA 按账号存下，lxwelfare 定时任务复用
        // （会话失效时走 wedEstablish 对 diy-client/1126095600 重新换票）。
        var wfPatch = { lxwAt: Date.now() };
        var wfCk = cmccHeader(headers, "cookie");
        if (wfCk) {
            wfPatch.lxwCookie = wfCk;
            var wfM = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(wfCk);
            if (wfM) { wfPatch.h5Token = wfM[1]; wfPatch.h5At = Date.now(); wfPatch.h5Cookie = wfCk; }
        }
        var wfRef = cmccHeader(headers, "referer");
        if (wfRef) {
            wfPatch.lxwReferer = wfRef;
            if (/\/qwhdhub\/diy-client\//.test(wfRef)) wfPatch.lxwEntry = wfRef;
        }
        var wfUa = cmccHeader(headers, "user-agent");
        if (wfUa) wfPatch.h5Ua = wfUa;
        // 扩抓参：记录 diyLxWelfareOfficer/* 全部请求的路径+参数名+非秘密参数值，
        // 用于还原「立即打卡」diyFinishClockIn 真实参数（token/cookie 只存会话不进日志）。
        try {
            var wfPath = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
            var wfQuery = {};
            var wfQs = url.split("?")[1] || "";
            wfQs.split("&").forEach(function (kv) {
                var i = kv.indexOf("=");
                if (i > 0) wfQuery[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
            });
            var wfBodyObj = null;
            try { wfBodyObj = JSON.parse(body); } catch (e) {}
            function wfClean(o) {
                if (!o || typeof o !== "object") return o == null ? null : String(o).slice(0, 80);
                var out = {};
                Object.keys(o).slice(0, 30).forEach(function (k) {
                    var v = o[k];
                    if (/token|cookie|session|phone|uid|ticket|auth|password/i.test(k)) out[k] = "[redacted len=" + String(v == null ? "" : v).length + "]";
                    else if (v && typeof v === "object") out[k] = wfClean(v);
                    else out[k] = String(v == null ? "" : v).slice(0, 120);
                });
                return out;
            }
            var wfLog = Array.isArray(cmccLoad().lxwReqLog) ? cmccLoad().lxwReqLog.slice() : [];
            wfLog.push({
                at: Date.now(), path: wfPath,
                query: wfClean(wfQuery), body: wfClean(wfBodyObj),
                bodyKeys: wfBodyObj ? Object.keys(wfBodyObj) : [],
                refererPath: wfRef ? wfRef.replace(/^https?:\/\/[^/]+/, "").split("?")[0] : ""
            });
            wfPatch.lxwReqLog = wfLog.slice(-30);
            if (/diyFinishClockIn/.test(wfPath)) wfPatch.lxwFinishCapture = wfLog[wfLog.length - 1];
        } catch (e) {}
        var hadWf = !!cmccLoad().lxwCookie;
        cmccUpdate(wfPatch);
        if (/diyFinishClockIn/.test(url)) cmccCaptureNotify("已抓到立即打卡请求参数");
        cmccLearnParams(url, wfRef);
        if (wfPatch.lxwCookie && !hadWf) cmccCaptureNotify("灵犀福利官参数已获取，每天自动打卡");
        return;
    }

    if (/dev\.coc\.10086\.cn\/coc3\/coc3-market-activity\/cmpp-manage\/(lottery\/|task\/(getTaskSignInfo|visit|accumulateSign|getTaskList))/.test(url) || /\/qwhdhub\/giveprize\//.test(url) || /dev\.coc\.10086\.cn\/coc\/activities\/(growth\/|user\/loginCheck)/.test(url) || /qqt\.cmicrwx\.cn\/2016tyjf\/xhmqqthy\/(checkLoginStatus|login\.action|sign\/(info|sign)|member\/func\/queryIndexReceive|luckBox\/(status|draw|receive|infoList)|normal\/)/.test(url)) {
        // 福利中心抓参（2027-01-01 抓包确认）：cmpp 通用抽奖
        // POST cmpp-manage/lottery/residueLotteryCount {activityId} -> data=剩余次数
        // POST cmpp-manage/lottery/currentLottery {activityId,scene:1} -> 仅资格检查(lotteryCheck/resultCode/resultMsg),不消耗次数
        // POST cmpp-manage/lottery/lottery {activityId,channelNo,referer,wtAc,wtAcId,manualReceive:true} -> 真抽奖,msg=您中奖了!,data.activitySales.salesUnitName/lotteryRecord
        // POST cmpp-manage/lottery/receivePrize {activityType:3,channelNo,referer,serialNumbers:[lotteryRecord],wtAc,wtAcId} -> 手动领奖
        // POST cmpp-manage/task/accumulateSign {taskId,channelCode,needLimit:0,wtAc,wtAcId} -> 签到提交,data=[{awardName,skuName}]
        // 抓包3832: 日日领好礼签到taskId=3370(抽2GB资格/抽流量话费券/抽话费+权益),18114首日2GB抽奖签到后residue仍0;
        // 岁末年初拆红包18007真抽+领奖确认,任务getTaskList{taskIdList:[3327,3328,3317,3269],scene:0};秒杀17918/17919需花AI豆不自动买。
        // 已确认活动:18114 日日领好礼首日2GB抽奖 / 18117 月月刮惊喜抽奖 / 17761 一豆赢惊喜抽奖
        // POST cmpp-manage/task/getTaskSignInfo {taskId,needLimit} -> signToday/accumulateCount
        // POST wx.10086.cn/qwhdhub/giveprize/award {withStatus:true} -> 领奖
        var wcObj=null; try{wcObj=JSON.parse(body);}catch(e){}
        var wcHdrs={}; Object.keys(headers||{}).forEach(function(k){ if(!/^(host|content-length|accept-encoding)$/i.test(k)) wcHdrs[k]=headers[k]; });
        var curW=cmccLoad(); var wcPatch={wcAt:Date.now()};
        // v2.5.1 抓包3829: 暖冬相伴=giveprize/1026112033, award{withStatus:true}->status/noTimesTip/commonPrize(月限已参加NO_OPPORTUNITY);
        // 网龄回馈 ageFeedbackV2+growth/query{touchCode,provinceCode}->data.level,无领取提交;
        // 全球通/星动 qqt sign/info/queryIndexReceive/luckBox,无领取提交; 萌新/瓜分仅dx短链/小程序无提交。
        if(/qqt\.cmicrwx/.test(url)){ wcPatch.wcQqtHeaders=wcHdrs; wcPatch.wcQqtAt=Date.now(); }
        else if(/growth\/|user\/loginCheck/.test(url)){ wcPatch.wcGrowthHeaders=wcHdrs; wcPatch.wcGrowthAt=Date.now(); }
        else if(/dev\.coc/.test(url)) wcPatch.wcHeaders=wcHdrs; else wcPatch.wcAwardHeaders=wcHdrs;
        if(wcObj&&wcObj.touchCode) wcPatch.wcGrowthTouchCode=String(wcObj.touchCode);
        var gpM=/\/qwhdhub\/giveprize\/(\d+)/.exec(url);
        if(gpM){ var gids=Array.isArray(curW.wcGiveprizeIds)?curW.wcGiveprizeIds.slice():[]; var gid=parseInt(gpM[1],10); if(gids.indexOf(gid)<0)gids.push(gid); wcPatch.wcGiveprizeIds=gids.slice(-20); }
        if(wcObj&&wcObj.activityId){ var ids=Array.isArray(curW.wcActivityIds)?curW.wcActivityIds.slice():[]; if(ids.indexOf(wcObj.activityId)<0)ids.push(wcObj.activityId); wcPatch.wcActivityIds=ids.slice(-20); }
        if(wcObj&&wcObj.taskId&&/task\/(getTaskSignInfo|accumulateSign)/.test(url)){ var tids=Array.isArray(curW.wcSignTaskIds)?curW.wcSignTaskIds.slice():[]; if(tids.indexOf(wcObj.taskId)<0)tids.push(wcObj.taskId); wcPatch.wcSignTaskIds=tids.slice(-20); }
        if(wcObj&&wcObj.taskId&&(wcObj.channelCode||wcObj.wtAc)){ var sm=(curW.wcSignMeta&&typeof curW.wcSignMeta==="object")?Object.assign({},curW.wcSignMeta):{}; sm[wcObj.taskId]={channelCode:wcObj.channelCode||"",wtAc:wcObj.wtAc||""}; wcPatch.wcSignMeta=sm; }
        if(wcObj&&wcObj.activityId&&(wcObj.channelNo||wcObj.referer||wcObj.wtAc)){ var am=(curW.wcActMeta&&typeof curW.wcActMeta==="object")?Object.assign({},curW.wcActMeta):{}; am[wcObj.activityId]={channelNo:wcObj.channelNo||"",referer:wcObj.referer||"",wtAc:wcObj.wtAc||""}; wcPatch.wcActMeta=am; }
        if(wcObj&&Array.isArray(wcObj.taskIdList)&&wcObj.scene===0){ var tls=Array.isArray(curW.wcTaskIdLists)?curW.wcTaskIdLists.slice():[]; var tkey=wcObj.taskIdList.join(","); if(!tls.some(function(x){return Array.isArray(x)&&x.join(",")===tkey;}))tls.push(wcObj.taskIdList.slice(0,20)); wcPatch.wcTaskIdLists=tls.slice(-10); }
        if(/task\/getTaskList/.test(url)){ wcPatch.lxwTaskUrl=url; wcPatch.lxwTaskHeaders=wcHdrs; wcPatch.lxwTaskBody=String(body||""); wcPatch.lxwTaskAt=Date.now(); }
        var hadWc=!!curW.wcHeaders;
        cmccUpdate(wcPatch);
        if(!hadWc) cmccCaptureNotify("福利中心参数已获取，每天自动抽奖/领奖");
        return;
    }
    if (/dev\.coc\.10086\.cn\/coc3\/coc3-market-activity\/cmpp-manage\/(task\/(insertSignRecord|getTaskList|getTaskSignInfo|visit|accumulateSign)|lottery\/)|\/qwhdhub\/giveprize\/award/.test(url)) {
        // 灵犀福利官打卡模板抓参：insertSignRecord 是疑似打卡提交接口（body 带
        // canvas SSO 流程下发的 token），连同 getTaskList 请求一并按账号存模板，
        // 定时任务重放；token 刷新方式未验证（见 runLxWelfare 的 TODO）。
        var wfHdrs = {};
        Object.keys(headers || {}).forEach(function (k) {
            if (/^(host|content-length|accept-encoding)$/i.test(k)) return;
            wfHdrs[k] = headers[k];
        });
        var isSign = /insertSignRecord/.test(url);
        var wfTpl = isSign
            ? { lxwSignUrl: url, lxwSignHeaders: wfHdrs, lxwSignBody: String(body || ""), lxwSignAt: Date.now() }
            : { lxwTaskUrl: url, lxwTaskHeaders: wfHdrs, lxwTaskBody: String(body || ""), lxwTaskAt: Date.now() };
        var hadSign = !!cmccLoad().lxwSignBody;
        cmccUpdate(wfTpl);
        if (isSign && !hadSign) cmccCaptureNotify("灵犀福利官打卡模板已获取，每天自动打卡");
        return;
    }
    if (/\/qwhdsso\/appTokenLogin/i.test(url)) {
        var obj = null;
        try { obj = JSON.parse(body); } catch (e) {}
        if (!obj) return;
        var patch = {};
        if (obj.token && /JSESSIONID=/.test(String(obj.token))) {
            patch.appToken = String(obj.token);
            patch.appTokenAt = Date.now();
        }
        if (obj.jwtToken) patch.jwt = String(obj.jwtToken);
        var base = {};
        ["provinceCode", "cityCode", "userCheckId", "carrierOperator", "appVersionCode"].forEach(function (k) {
            if (obj[k]) base[k] = String(obj[k]);
        });
        if (Object.keys(base).length) patch.base = base;
        var ua = cmccHeader(headers, "user-agent");
        if (ua) patch.h5Ua = ua;
        cmccUpdate(patch);
        cmccLearnParams(url, cmccHeader(headers, "referer"));
        if (patch.appToken || patch.base) cmccCaptureNotify("App CK 已保存，之后可自动签到");
        return;
    }
    if (/\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) {
        var plain = cmccAesDecStr(body, CMCC_REQ_KEY, CMCC_REQ_IV);
        if (!plain) return;
        var tpl = null;
        try { tpl = JSON.parse(plain); } catch (e) {}
        if (!tpl || !tpl.xk) return;
        var p = { tpl: plain, xk: String(tpl.xk), tplUrl: url, tplAt: Date.now() };
        var ua2 = cmccHeader(headers, "user-agent");
        if (ua2) p.tplUa = ua2;
        if (tpl.tel) p.phone = String(tpl.tel);
        var hadTpl = !!cmccLoad().tpl;
        cmccUpdate(p);
        if (!hadTpl) cmccCaptureNotify("自动登录模板已保存，可自动刷新 CK");
    }
}

function cmccOnResponse() {
    var headers = ($response && $response.headers) || {};
    var body = ($response && $response.body) || "";
    var map = cmccCookieMap(cmccHeader(headers, "set-cookie"));
    if (map.QWHD_SESSION_TOKEN) {
        var parts = [];
        if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
        if (map.yx) parts.push("yx=" + map.yx);
        parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
        var patch = { h5Token: map.QWHD_SESSION_TOKEN, h5At: Date.now(), h5Cookie: parts.join("; ") };
        var reqUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
        if (/\/qwhdmark\//.test(reqUrl)) patch.referer = reqUrl;
        cmccUpdate(patch);
        cmccCaptureNotify("活动 CK 已获取");
    }
    if (typeof body !== "string" || !body.length) return;
    var lxReqUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
    if (/\/diyLottery\/queryLxWord/.test(lxReqUrl) || /\/qwhdhub\/diyActivity\/info\//.test(lxReqUrl)) {
        try { lxCaptureResponse(lxReqUrl, body); } catch (e) {}
    }
    var obj = null;
    try { obj = JSON.parse(body); } catch (e) {}
    if (obj) {
        if (obj.code === "SUCCESS" && obj.data && obj.data.jwt) {
            cmccUpdate({ jwt: String(obj.data.jwt), jwtAt: Date.now() });
            cmccCaptureNotify("登录凭证已更新");
            if (obj.data.url) {
                try { cmccLearnParams("", decodeURIComponent(obj.data.url)); } catch (e) { cmccLearnParams("", obj.data.url); }
            }
        }
        return;
    }
    if (body.length > 200000 || !/^[A-Za-z0-9+/=\s]+$/.test(body)) return;
    var dec = cmccAesDecStr(body, CMCC_RESP_KEY, CMCC_REQ_IV);
    if (!dec) return;
    var d = null;
    try { d = JSON.parse(dec); } catch (e) {}
    if (d && String(d.retCode) === "000000") {
        var at = cmccAppTokenFromHeaders(headers);
        if (at) {
            var okPatch = { appToken: at, appTokenAt: Date.now() };
            if (d.rspBody && /^1\d{10}$/.test(String(d.rspBody.userName || ""))) okPatch.phone = String(d.rspBody.userName);
            cmccUpdate(okPatch);
            cmccCaptureNotify("App CK 已获取");
        }
    }
}

function cmccEnsureBase(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    var b = st.base || {};
    if (!b.provinceCode && tpl && tpl.prov) b.provinceCode = String(tpl.prov);
    if (!b.cityCode && tpl && tpl.city) b.cityCode = String(tpl.city);
    if (!b.userCheckId) {
        var ph = st.phone || (tpl && tpl.tel) || "";
        if (/^1\d{10}$/.test(String(ph))) b.userCheckId = parseInt(String(ph), 10).toString(16);
    }
    if (!b.appVersionCode && tpl && tpl.cv) b.appVersionCode = String(tpl.cv);
    if (!b.carrierOperator) b.carrierOperator = "002";
    if (!b.provinceCode) b.provinceCode = "571";
    if (!b.cityCode) b.cityCode = "0579";
    if (!b.appVersionCode) b.appVersionCode = "12.5.9";
    st.base = b;
    return b;
}

function cmccMintAllowed(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    if (!tpl || !st.xk) return false;
    if (st.base && st.base.userCheckId && tpl.tel) {
        var dec = String(parseInt(String(st.base.userCheckId), 16));
        if (dec !== String(tpl.tel)) st.base.userCheckId = parseInt(String(tpl.tel), 10).toString(16);
    }
    return true;
}

async function cmccGetLoginPage(st) {
    var activityId = st.activityId || CMCC_ACTIVITY;
    var channelId = st.channelId || CMCC_CHANNEL;
    var actUrl = CMCC_BASE + "/" + CMCC_HUB + "/qwhdmark/" + activityId + "?channelId=" + channelId;
    var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
    var res = await $task.fetch({
        url: loginUrl,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("登录页 HTTP " + res.statusCode);
    var html = String(res.body || "");
    var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(html);
    if (!m) m = /(\/appTokenLogin\?sid=[A-Za-z0-9]+)/.exec(html);
    if (!m) throw new Error("登录页未返回 sid");
    var p = m[1];
    if (p.charAt(0) !== "/") p = "/" + p;
    if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
    return { url: CMCC_BASE + p, actUrl: actUrl, loginUrl: loginUrl };
}

async function cmccPostLogin(st, lp, kind, value) {
    var base = cmccEnsureBase(st);
    var body = {
        jwtToken: kind === "jwt" ? value : null,
        token: kind === "jwt" ? "" : value,
        provinceCode: base.provinceCode,
        cityCode: base.cityCode,
        userCheckId: base.userCheckId,
        carrierOperator: base.carrierOperator || "002",
        appVersionCode: base.appVersionCode || "12.5.9",
        took: 60 + Math.floor(Math.random() * 300)
    };
    var res = await $task.fetch({
        url: lp.url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": lp.loginUrl,
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        },
        body: JSON.stringify(body)
    });
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("登录返回无法解析（HTTP " + res.statusCode + "）");
    return json;
}

async function cmccMint(st) {
    var now = Date.now();
    if (!cmccMintAllowed(st)) throw new Error("缺少可用的自动登录模板，请冷启动中国移动 App 一次");
    if (st.blockedUntil && Number(st.blockedUntil) > now) throw new Error("登录风控静默中，暂不自动刷新 CK");
    if (st.mintAt && now - Number(st.mintAt) < 10 * 60 * 1000) throw new Error("距上次自动刷新不足 10 分钟");
    var url = st.tplUrl || "https://client.app.coc.10086.cn/biz-orange/LN/uamrandcodelogin/autoLogin";
    var plain = String(st.tpl || "");
    var xk = String(st.xk || "");
    var ts = String(now);
    var nonce = String(10000000 + Math.floor(Math.random() * 90000000));
    var jsid = cmccUuid();
    var path = url.replace(/^https?:\/\/[^/]+/, "");
    var tok = cmB64Enc(CM_AES.encrypt(cmUtf8Enc(xk + "_" + path + "_" + ts + "_" + nonce), cmccBytes(CMCC_TOK_KEY), cmccBytes(CMCC_TOK_IV)));
    var xs = cmMd5(url + "_" + plain + "_" + CMCC_SALT);
    var sign = cmMd5(tok + "_" + ts + "_" + nonce + "_" + jsid);
    var payload = cmccAesEncStr(plain, CMCC_REQ_KEY, CMCC_REQ_IV);
    st.mintAt = now;
    cmccSave(st);
    var res = await $task.fetch({
        url: url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "xs": xs,
            "x-sign": sign,
            "x-nonce": nonce,
            "x-token": tok,
            "x-qen": "14",
            "x-time": ts,
            "Accept-Encoding": "deflate",
            "Accept-Language": "zh-Hans-CN;q=1",
            "Content-Type": "application/Json",
            "User-Agent": st.tplUa || CMCC_APP_UA,
            "Cookie": "JSESSIONID=" + jsid + "; UID=placeholder"
        },
        body: payload
    });
    var dec = cmccAesDecStr(res.body, CMCC_RESP_KEY, CMCC_REQ_IV);
    var obj = null;
    try { obj = JSON.parse(dec || ""); } catch (e) {}
    if (!obj) throw new Error("自动登录返回无法解密（HTTP " + res.statusCode + "）");
    var code = String(obj.retCode || "");
    if (code !== "000000") {
        var block = 0;
        if (code === "214100") block = 2 * 3600 * 1000;
        else if (code === "214103") block = 24 * 3600 * 1000;
        else if (code === "213245") block = 2 * 3600 * 1000;
        else if (code === "233031") block = 10 * 60 * 1000;
        else if (code === "420000") block = 2 * 3600 * 1000;
        if (block) {
            st.blockedUntil = Date.now() + block;
            st.blockedCode = code;
            cmccSave(st);
        }
        throw new Error("自动登录失败：" + code + " " + (obj.retDesc || ""));
    }
    var at = cmccAppTokenFromHeaders(res.headers);
    if (!at) throw new Error("自动登录未返回新的 App 会话");
    st.appToken = at;
    st.appTokenAt = Date.now();
    st.blockedUntil = 0;
    st.blockedCode = "";
    cmccSave(st);
    cmccLog("已自动刷新 App CK");
    return at;
}

async function cmccEstablish(st, force) {
    var now = Date.now();
    if (!force && st.h5Cookie && st.referer && now - Number(st.h5At || 0) < 20 * 60 * 1000) {
        return { cookie: st.h5Cookie, referer: st.referer };
    }
    var lp = await cmccGetLoginPage(st);
    var resp = null;
    if (st.jwt) {
        resp = await cmccPostLogin(st, lp, "jwt", st.jwt);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp && st.appToken) {
        resp = await cmccPostLogin(st, lp, "token", st.appToken);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp) {
        var fresh = await cmccMint(st);
        resp = await cmccPostLogin(st, lp, "token", fresh);
        if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
    }
    var data = resp.data || {};
    if (!data.url) throw new Error("登录响应缺少活动页地址");
    if (data.jwt) {
        st.jwt = String(data.jwt);
        st.jwtAt = now;
    }
    var res = await $task.fetch({
        url: data.url,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 400) throw new Error("活动页 HTTP " + res.statusCode);
    var map = cmccCookieMap(cmccHeader(res.headers, "set-cookie"));
    if (!map.QWHD_SESSION_TOKEN) throw new Error("活动会话未下发 QWHD_SESSION_TOKEN");
    var parts = [];
    if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
    if (map.yx) parts.push("yx=" + map.yx);
    parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
    st.h5Cookie = parts.join("; ");
    st.h5Token = map.QWHD_SESSION_TOKEN;
    st.h5At = now;
    st.referer = data.url;
    cmccSave(st);
    cmccLog("活动 CK 已刷新");
    cmccLearnParams("", data.url);
    return { cookie: st.h5Cookie, referer: data.url };
}

async function cmccMarkApi(st, session, path, body) {
    var res = await $task.fetch({
        url: CMCC_BASE + "/" + CMCC_HUB + "/api/mark/" + path,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": session.referer,
            "login-check": "1",
            "x-requested-with": "XMLHttpRequest",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA,
            "Cookie": session.cookie
        },
        body: JSON.stringify(body || {})
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("接口 HTTP " + res.statusCode);
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("接口返回无法解析");
    return json;
}

function cmccStoredSession(st) {
    if (st && st.h5Cookie && st.referer) return { cookie: st.h5Cookie, referer: st.referer };
    return null;
}

function cmccSignedToday(data, today) {
    var list = data && Array.isArray(data.markstatus) ? data.markstatus : [];
    for (var i = 0; i < list.length; i++) {
        if (String(list[i].date) === today && (String(list[i].status) === "1" || String(list[i].status) === "2")) return true;
    }
    return false;
}

function cmccMarkOk(mark) {
    return !!mark && (mark.code === "SUCCESS" || mark.status === "HAVE_MARKED" || /已签/.test(String(mark.msg || "")));
}

function cmccMarkError(mark) {
    if (!mark) return "无返回";
    return ((mark.code || "") + " " + (mark.status || "") + " " + (mark.msg || "")).trim() || "无返回";
}

async function cmccSafeMark(st, session, path, body) {
    try {
        return await cmccMarkApi(st, session, path, body);
    } catch (e) {
        var msg = cmccError(e);
        return { code: /HTTP (401|403)/.test(msg) ? "__AUTH__" : "__ERR__", msg: msg };
    }
}

async function cmccTaskOne() {
    var st = cmccLoad();
    cmccEnsureBase(st);
    if (!cmccStoredSession(st) && !st.jwt && !st.appToken && !st.tpl) {
        return ["尚未获取CK，请打开中国移动 App → 我的 → 签到有礼进入签到页抓参"];
    }
    var today = cmccToday();
    var lines = [];
    var session = null;
    var refreshed = false;

    async function refresh() {
        refreshed = true;
        session = await cmccEstablish(st, true);
        return session;
    }

    async function status() {
        if (!session) await refresh();
        return await cmccSafeMark(st, session, "mark31/markstatus", {});
    }

    function accOf(d) {
        return d && d.userinfo && d.userinfo.accumulateTimes != null ? d.userinfo.accumulateTimes : "?";
    }

    var stResp = await status();
    if (stResp && stResp.code === "__ERR__") throw new Error("查询签到状态失败：" + cmccMarkError(stResp));
    if (!stResp || stResp.code !== "SUCCESS") {
        if (!refreshed) {
            cmccLog("现有 CK 失效，刷新 CK 后重试");
            await refresh();
            stResp = await status();
        }
        if (!stResp || stResp.code !== "SUCCESS") throw new Error("查询签到状态失败：" + cmccMarkError(stResp));
    }
    var data = stResp.data || {};
    var acc = accOf(data);
    if (cmccSignedToday(data, today)) {
        lines.push("今日已签到（累计 " + acc + " 天）");
    } else {
        var mark = await cmccSafeMark(st, session, "mark31/domark", { date: today });
        if (!cmccMarkOk(mark)) {
            var probe = await cmccSafeMark(st, session, "mark31/markstatus", {});
            if (probe && probe.code === "SUCCESS") {
                data = probe.data || data;
                acc = accOf(data);
                if (cmccSignedToday(data, today)) {
                    mark = { code: "SUCCESS", status: "HAVE_MARKED", msg: "已签", data: data };
                } else {
                    throw new Error("签到失败：" + cmccMarkError(mark));
                }
            } else if (!refreshed && probe && probe.code !== "__ERR__") {
                cmccLog("签到失败且 CK 失效，刷新 CK 后重试");
                await refresh();
                var chk = await cmccSafeMark(st, session, "mark31/markstatus", {});
                if (chk && chk.code === "SUCCESS") {
                    data = chk.data || data;
                    acc = accOf(data);
                }
                if (cmccSignedToday(data, today)) {
                    mark = { code: "SUCCESS", status: "HAVE_MARKED", msg: "已签", data: data };
                } else {
                    mark = await cmccSafeMark(st, session, "mark31/domark", { date: today });
                }
            } else {
                throw new Error("签到失败：" + cmccMarkError(mark));
            }
        }
        if (!cmccMarkOk(mark)) throw new Error("签到失败：" + cmccMarkError(mark));
        var again = await cmccSafeMark(st, session, "mark31/markstatus", {});
        if (again && again.code === "SUCCESS") {
            data = again.data || data;
            acc = accOf(data);
        } else if (mark && mark.data && Array.isArray(mark.data.taskAwardChance)) {
            data.taskAwardChance = mark.data.taskAwardChance;
        }
        if (mark.status === "HAVE_MARKED") {
            lines.push("今日已签到（累计 " + acc + " 天）");
        } else {
            var prize = mark.data && mark.data.markPrize && mark.data.markPrize.name ? mark.data.markPrize.name : "";
            lines.push("签到成功（累计 " + acc + " 天）" + (prize ? "，获得：" + prize : ""));
        }
    }
    var chances = Array.isArray(data.taskAwardChance) ? data.taskAwardChance : [];
    if (!chances.length) lines.push("可领奖励：无");
    for (var j = 0; j < chances.length; j++) {
        var t = chances[j] || {};
        if (!t.id) continue;
        var r = await cmccSafeMark(st, session, "mark31/taskAward/" + encodeURIComponent(String(t.id)), {});
        var pn = r && r.data && r.data.prizeName ? r.data.prizeName : "";
        if (r && r.code === "SUCCESS" && pn) lines.push("领奖：" + pn);
        else lines.push("领奖 " + t.id + "：" + ((r && (r.msg || r.status || r.code)) || "失败"));
        await cmccSleep(1200);
    }
    st.lastRun = new Date().toISOString();
    st.lastDate = today;
    st.lastResult = lines.join("；");
    cmccSave(st);
    cmccLog(lines.join(" | "));
    return lines;
}

// ===== 周三充值日 + 周末拓展（移植 mli84/cmcc-auto-checkin）=====
var WED_ACT_URL = "https://wx.10086.cn/hlwyxhdhub/act-wedrecharge/1024101716?pageId=1849008675699650560&channelId=P00000093619";
var API_WED = CMCC_BASE + "/hlwyxhdhub/api/wedrecharge";
var TIER_NAMES = { dp1: "95折话费券", dp2: "9折话费券", dp3: "8折话费券" };
var PUZZLE_RECEIVE = { 1: "r6", 2: "r5", 3: "r4" };
var RECEIVE_LABELS = { r6: "95折话费券", r5: "9折话费券", r4: "8折话费券" };
var MANUAL_SKIP = { yqyh: "需邀请助力", czhf: "需真实充值", llym: "需App内浏览签到页", dlhd: "进页自动完成" };

async function wedEstablish(st, actUrl) {
    var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
    var res = await $task.fetch({ url: loginUrl, method: "GET", headers: { "Accept": "text/html,*/*;q=0.8", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "User-Agent": st.h5Ua || CMCC_H5_UA } });
    var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(String(res.body || ""));
    if (!m) throw new Error("登录页未返回 sid");
    var p = m[1]; if (p.charAt(0) !== "/") p = "/" + p;
    if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
    var lp = { url: CMCC_BASE + p, loginUrl: loginUrl };
    var resp = null;
    if (st.jwt) { resp = await cmccPostLogin(st, lp, "jwt", st.jwt); if (resp.code !== "SUCCESS") resp = null; }
    if (!resp && st.appToken) { resp = await cmccPostLogin(st, lp, "token", st.appToken); if (resp.code !== "SUCCESS") resp = null; }
    if (!resp) {
        var fresh = await cmccMint(st);
        resp = await cmccPostLogin(st, lp, "token", fresh);
        if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
    }
    var data = resp.data || {};
    if (!data.url) throw new Error("登录响应缺少活动页地址");
    if (data.jwt) { st.jwt = String(data.jwt); st.jwtAt = Date.now(); cmccSave(st); }
    // 手动跟随重定向合并 Set-Cookie：$task 自动跟随会丢掉中间跳的 SESSION_TOKEN（2027-01-02 实测）
    var map = {}, url = data.url;
    for (var hop = 0; hop < 5; hop++) {
        var r2 = await new Promise(function (resolve, reject) {
            $httpClient.get({ url: url, headers: { "Accept": "text/html,*/*;q=0.8", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "User-Agent": st.h5Ua || CMCC_H5_UA, "Cookie": Object.keys(map).map(function (k) { return k + "=" + map[k]; }).join("; ") }, timeout: 30000, "auto-cookie": false, "auto-redirect": false },
                function (err, resp2, body) { if (err) reject(new Error(String(err))); else resolve({ statusCode: resp2 && resp2.status, headers: (resp2 && resp2.headers) || {}, body: body || "" }); });
        });
        var hopMap = cmccCookieMap(cmccHeader(r2.headers, "set-cookie"));
        Object.keys(hopMap).forEach(function (k) { map[k] = hopMap[k]; });
        var loc = cmccHeader(r2.headers, "location");
        if (r2.statusCode >= 300 && r2.statusCode < 400 && loc) {
            url = loc.indexOf("http") === 0 ? loc : CMCC_BASE + loc;
            continue;
        }
        break;
    }
    var parts = [], hasToken = false;
    Object.keys(map).forEach(function (k) { parts.push(k + "=" + map[k]); if (/SESSION_TOKEN$/.test(k)) hasToken = true; });
    if (!hasToken) throw new Error("活动会话未下发 SESSION_TOKEN");
    return { cookie: parts.join("; "), referer: data.url };
}

async function wedApi(st, sess, method, url, body, extra) {
    var headers = { "Accept": "*/*", "Content-Type": "application/json;charset=UTF-8", "Origin": CMCC_BASE, "Referer": sess.referer, "login-check": "1", "x-requested-with": "XMLHttpRequest", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "User-Agent": st.h5Ua || CMCC_H5_UA, "Cookie": sess.cookie };
    if (extra) Object.keys(extra).forEach(function (k) { headers[k] = extra[k]; });
    var opt = { url: url, method: method, headers: headers };
    if (method !== "GET") opt.body = JSON.stringify(body || {});
    var res = await $task.fetch(opt);
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) return { code: "HTTP_" + res.statusCode, msg: "响应非JSON" };
    return json;
}

function puzzleComplete(pieces) {
    var ks = Object.keys(pieces || {});
    return ks.length > 0 && ks.every(function (k) { return parseInt(pieces[k], 10) >= 1; });
}
function puzzleLines(state) {
    var pics = state.pictureList || {}, lines = [];
    Object.keys(pics).sort(function (a, b) { return a - b; }).forEach(function (idx) {
        var pieces = pics[idx] || {}, ks = Object.keys(pieces);
        var have = ks.filter(function (k) { return parseInt(pieces[k], 10) >= 1; }).length;
        lines.push("拼图" + idx + "(" + (TIER_NAMES["dp" + idx] || "") + ")碎片" + have + "/" + ks.length + (ks.length && have === ks.length ? "✓集齐" : ""));
    });
    return lines;
}

async function wedHandshake(st, jump, jt) {
    var sep = jump.indexOf("?") >= 0 ? "&" : "?";
    var s2 = await wedEstablish(st, jump + sep + "jtToken=" + encodeURIComponent(jt));
    async function getCt() {
        var info = await wedApi(st, s2, "POST", CMCC_BASE + "/hlwyxhdhub/api/open/_pub/task/getOneTaskInfo", { jtToken: jt });
        return (info.data || {});
    }
    var d = await getCt();
    if (!d.cToken) return false;
    var fin = await wedApi(st, s2, "POST", CMCC_BASE + "/hlwyxhdhub/api/open/_pub/task/openFinish", { cToken: d.cToken });
    if (fin.code === "SUCCESS") return true;
    d = await getCt();
    if (!d.cToken) return false;
    await cmccSleep((parseInt(d.scanTime, 10) || 5) * 1000 + 1000);
    fin = await wedApi(st, s2, "POST", CMCC_BASE + "/hlwyxhdhub/api/open/_pub/task/openFinish", { cToken: d.cToken });
    return fin.code === "SUCCESS";
}

async function runWed(st) {
    // 活动已改版：拼图模块下线（isPictureShow=false），现为连续打卡模块。
    // 每日任务随连续天数轮换：querySignActInfo.taskList 的 order 即第几天，
    // signFinishTask 必须传当天任务的 taskId（第1天 llym、第2天 ljdk2……），
    // 写死 llym 会在第2天起报 160030。rdStatus=2 时 receiveSign 领取。
    var sess = await wedEstablish(st, WED_ACT_URL);
    async function api(path, body) {
        return await wedApi(st, sess, "POST", API_WED + "/" + path, body || {});
    }
    var act = await api("queryActivityInfo");
    var lines = [];
    if (act.data && act.data.isPictureShow) lines.push("拼图模块已恢复开放(脚本暂按打卡模块运行)");
    var r = await api("querySignActInfo");
    if (String(r.code) !== "0") throw new Error("querySignActInfo失败:" + r.code + " " + (r.msg || ""));
    var d = r.data || {};
    if (String(d.isTodaySign) === "1") {
        lines.push("周三充值日打卡:今日已打卡(连续" + (d.signTimes || "?") + "天)");
    } else {
        var nextDay = (parseInt(d.signTimes, 10) || 0) + 1;
        var tasks = Array.isArray(d.taskList) ? d.taskList : [];
        var todayTask = null;
        for (var ti = 0; ti < tasks.length; ti++) {
            if (parseInt(tasks[ti].order, 10) === nextDay) { todayTask = tasks[ti]; break; }
        }
        var taskId = todayTask && todayTask.taskId ? String(todayTask.taskId) : (nextDay === 1 ? "llym" : "ljdk" + nextDay);
        if (taskId === "yqyh" || taskId === "czhf") {
            lines.push("周三充值日打卡:第" + nextDay + "天任务需" + (taskId === "yqyh" ? "邀请本月未登录APP用户助力" : "单笔充值1元及以上") + ",脚本不代做,请在App内完成");
        } else {
            var fin = await api("signFinishTask", { taskId: taskId });
            if (String(fin.code) !== "0") {
                await cmccSleep(3000);
                fin = await api("signFinishTask", { taskId: taskId });
            }
            if (String(fin.code) === "0") {
                var r2 = await api("querySignActInfo");
                var d2 = r2.data || {};
                d = d2;
                lines.push("周三充值日打卡:" + (String(d2.isTodaySign) === "1" ? "成功(连续" + (d2.signTimes || "?") + "天)" : "已上报,状态待确认"));
            } else {
                lines.push("周三充值日打卡失败:第" + nextDay + "天任务" + taskId + " " + fin.code + " " + (fin.msg || ""));
            }
        }
    }
    var prize = (d.prizeInfo || {});
    if (String(d.rdStatus) === "2") {
        var rec = await api("receiveSign");
        lines.push("打卡奖励领取:" + (String(rec.code) === "0" ? "成功" : (rec.msg || rec.code)));
    } else if (prize.shortName || prize.name) {
        lines.push("打卡奖励:" + (prize.shortName || "") + (prize.name || "") + "(rdStatus=" + d.rdStatus + ",未到领取)");
    }
    return lines;
}

async function wedGrabPrepare(st) {
    // 周三08:00抢券（上游 cmcc_wed.py --seckill）：POST drawPrize，
    // 未开场160001、无库存160002、成功code=0且data.actPrizes带券。
    // queryDrawPrizeInfo带currentTime校准服务器时钟；_pub/rec_login下发场次/奖品。
    // 并行版：先逐号建好独立会话（$task.fetch shim 已 auto-cookie:false，
    // Cookie 显式按号传），再统一等到服务器08:00前0.3秒同时开火，
    // 避免串行时后号晚几十秒。非周三/距窗口>3分钟只查询不抢。
    var sess = await wedEstablish(st, WED_ACT_URL);
    async function api(path, body) {
        return await wedApi(st, sess, "POST", API_WED + "/" + path, body || {});
    }
    var lines = [];
    var info = await api("queryDrawPrizeInfo");
    var d = info.data || {};
    var serverMs = parseInt(d.currentTime, 10) || Date.now();
    var skew = serverMs - Date.now();
    var bj = new Date(serverMs + 8 * 3600 * 1000);
    var weekday = bj.getUTCDay(); // 3=周三（北京时间）
    var hh = bj.getUTCHours(), mm = bj.getUTCMinutes();
    lines.push("周三抢券:服务器时间周" + "日一二三四五六".charAt(weekday) + " " + cmccPad(hh) + ":" + cmccPad(mm) + (d.rdStatus !== undefined ? ",rdStatus=" + d.rdStatus : ""));
    try {
        var rec = await wedApi(st, sess, "GET", API_WED + "/_pub/rec_login");
        var rd = rec.data || {};
        var nfos = rd.Seckillnfos || [];
        if (nfos.length) lines.push("抢券奖品:" + nfos.map(function (p) { return (p.name || "") + (p.subTitle ? "(" + p.subTitle + ")" : ""); }).join("；"));
        if (rd.seckillTime) lines.push("场次:" + rd.seckillTime.join(",") + "点");
    } catch (e) {}
    var prep = { st: st, sess: sess, api: api, lines: lines, skew: skew, weekday: weekday, ready: false, targetBj: 0 };
    if (weekday !== 3) {
        lines.push("未到窗口(周三08:00开抢),本次只查询不抢");
        return prep;
    }
    prep.targetBj = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate(), 8, 0, 0) - 8 * 3600 * 1000;
    var waitMs = prep.targetBj - 300 - (Date.now() + skew);
    if (waitMs > 180000) {
        lines.push("未到窗口(距08:00还有" + Math.round(waitMs / 60000) + "分钟),本次不抢");
        return prep;
    }
    prep.ready = true;
    return prep;
}

async function wedGrabFire(prep) {
    var lines = prep.lines;
    if (!prep.ready) return lines;
    var waitMs = prep.targetBj - 300 - (Date.now() + prep.skew);
    if (waitMs > 0) {
        lines.push("等待开抢(" + Math.round(waitMs / 1000) + "秒)");
        await cmccSleep(waitMs);
    }
    var last = "", fired = 0, done = false;
    for (var i = 1; i <= 15; i++) {
        fired = i;
        var r = await prep.api("drawPrize");
        var code = String(r.code), msg = r.msg || "";
        cmccLog("周三抢券第" + i + "发:" + code + " " + msg);
        if (code === "0") {
            var prizes = (r.data || {}).actPrizes || [];
            lines.push("抢券成功" + (prizes.length ? ":" + prizes.map(function (p) { return (p.prizeName || p.shortName || "") + (p.subTitle ? "(" + p.subTitle + ")" : ""); }).join("；") : ""));
            done = true;
            break;
        }
        last = code + " " + msg;
        if (code === "160002") { lines.push("抢券停止:无库存(" + last + ")"); done = true; break; }
        if (i < 15) await cmccSleep(400);
    }
    if (!done && fired === 15 && last) lines.push("抢券15发未中,最后响应:" + last);
    lines.push("共尝试" + fired + "发");
    return lines;
}

async function runWedGrab(st) {
    return await wedGrabFire(await wedGrabPrepare(st));
}

async function runWedGrabAll(keys) {
    // 全部账号先并行建会话，再 Promise.all 同时开火；每号一条通知。
    // 并行期间禁止 cmccSave（jwt 刷新不落盘，下次签到运行会再刷），防串号。
    CMCC_NO_SAVE = true;
    try {
        var all = cmccAll();
        var preps = await Promise.all(keys.map(async function (key) {
            var mask = cmccMaskPhone(key);
            try {
                var st = all[key] || {};
                cmccEnsureBase(st);
                var prep = await wedGrabPrepare(st);
                prep.mask = mask;
                return prep;
            } catch (e) {
                return { mask: mask, ready: false, lines: ["周三抢券失败：" + cmccError(e)] };
            }
        }));
        var results = await Promise.all(preps.map(async function (prep) {
            try { return { mask: prep.mask, lines: await wedGrabFire(prep) }; }
            catch (e) { return { mask: prep.mask, lines: (prep.lines || []).concat(["周三抢券失败：" + cmccError(e)]) }; }
        }));
        results.forEach(function (r) {
            r.lines.forEach(function (l) { cmccLog((r.mask ? r.mask + " " : "") + l); });
            cmccNotifyFor(r.mask, r.lines[0] || "周三抢券完成", r.lines.slice(1).join("\n"));
        });
    } finally {
        CMCC_NO_SAVE = false;
    }
}

var GAME_ACTS = [
    { name: "周六游戏中心", entry: CMCC_BASE + "/qwhdhub/diy-client/1126086939?A_C_CODE=pXMkQhEmZ7&channelId=P00000119581",
      signDo: ["POST", "/qwhdhub/api/diySaturdayGame/clockIn"], signQuery: ["POST", "/qwhdhub/api/diySaturdayGame/getClockInStatus"],
      signed: function (d) { return !!d.signed || /已签到/.test(d.message || ""); },
      taskComponent: "50HQAg0-9YaSW4St7MDT",
      // 游戏中心不限周六：有剩余次数且游戏币>=10 就抽（用户周五手动可抽验证）。
      lottery: { kind: "sat", component: "50HQAg0-9YaSW4St7MDT", walletKey: "remainGameVal", cost: 10, countKey: "remain", label: "游戏币", stopOnMiss: false } },
    { name: "追剧领福利", entry: CMCC_BASE + "/qwhdhub/diy-client/1126082530?A_C_CODE=10hep1ZhkL&channelId=P00000119581",
      signDo: ["GET", "/qwhdhub/api/diyVideoDayRedesign/sign/doSign"], signQuery: ["GET", "/qwhdhub/api/diyVideoDayRedesign/sign/querySignStatus"],
      signed: function (d) { return d.todaySignFlag === "1"; },
      taskComponent: "4EC96l0-9btuobajC9Yu", videoDay: true,
      lottery: { kind: "weekend", component: "4EC96l0-9btuobajC9Yu", walletKey: "remain", cost: 1, countKey: null, weekday: 7, label: "次数", stopOnMiss: false } },
    { name: "玩游戏抽话费", entry: CMCC_BASE + "/qwhdhub/diy-client/1126090514?A_C_CODE=aEvxYYAV3C&channelId=P00000119581",
      signDo: null, taskComponent: "7M6vIq0-TFMj5T-ZGjks" }
];
var CMLIVE_BASE = "https://v.cmcc-cs.cn/cmlive/api";
var VIDEO_REFERER = "https://v.cmcc-cs.cn/cmlive/live/feed?id=102518&cmliveChannelId=203&belongChannelId=203&secondChannel=spr&openSelfResearch=1&tagId=157&jtCode=1";

async function runDiyTasks(st, sess, component) {
    var resp = await wedApi(st, sess, "GET", CMCC_BASE + "/qwhdhub/diyTask/list/" + component);
    var tasks = Array.isArray(resp.data) ? resp.data : [];
    if (!tasks.length && resp.code !== "SUCCESS") return "任务清单失败:" + resp.code + " " + (resp.msg || "");
    var todo = tasks.filter(function (t) { return t.taskStage === "UNDO"; });
    if (!todo.length) return "代币任务" + tasks.length + "个,待办0";
    var done = 0;
    for (var i = 0; i < todo.length; i++) {
        await wedApi(st, sess, "POST", CMCC_BASE + "/qwhdhub/diyTask/finish/" + todo[i].taskId, {});
        var chk = await wedApi(st, sess, "GET", CMCC_BASE + "/qwhdhub/diyTask/list/" + component);
        var cur = (Array.isArray(chk.data) ? chk.data : []).filter(function (x) { return x.taskId === todo[i].taskId; })[0];
        if (!cur || cur.taskStage === "DONE") done++;
        await cmccSleep(1000 + Math.random() * 1500);
    }
    return "代币任务待办" + todo.length + ",完成" + done;
}

function diyPrizeName(won) {
    if (!won || typeof won !== "object") return "";
    var keys = ["prizeName", "name", "shortName", "prizeTitle", "title", "awardName", "giftName", "rewardName", "couponName"];
    for (var i = 0; i < keys.length; i++) {
        var v = won[keys[i]];
        if (typeof v === "string" && v && v !== won.activityName) return v;
    }
    var nest = ["prize", "award", "gift", "reward", "prizeInfo", "coupon"];
    for (var j = 0; j < nest.length; j++) {
        var n = diyPrizeName(won[nest[j]]);
        if (n) return n;
    }
    return "";
}

async function diyRemain(st, sess, componentId) {
    // POST period/remain/<componentId> {} -> data{remain:剩余次数, remainGameVal:游戏币, winRemain}
    var r = await wedApi(st, sess, "POST", CMCC_BASE + "/qwhdhub/diyLottery/period/remain/" + componentId, {});
    if (!r || r.code !== "SUCCESS") return { ok: false, code: (r && r.code) || "", msg: (r && r.msg) || "" };
    var d = Array.isArray(r.data) ? (r.data[0] || {}) : (r.data || {});
    var remain = d.remain == null ? null : parseInt(d.remain, 10);
    var gameVal = d.remainGameVal == null ? null : parseInt(d.remainGameVal, 10);
    return { ok: true, remain: isNaN(remain) ? null : remain, gameVal: isNaN(gameVal) ? null : gameVal, raw: d };
}

// 自动抽奖：每抽前复查 remain（未知/0 不抽），上限 maxDraws（默认30）；
// 游戏中心每抽耗10游戏币，remainGameVal 已知且<10 时停。reportOnly 只汇报不消耗。
async function diyAutoDraw(st, sess, componentId, label, opts) {
    opts = opts || {};
    var maxDraws = Math.min(parseInt(opts.maxDraws, 10) || 30, 30);
    var cost = parseInt(opts.cost, 10) || 0;
    var head = label + "抽奖";
    if (!componentId) return head + ":尚未抓参，请进抽奖页一次";
    var first = await diyRemain(st, sess, componentId);
    if (!first.ok) return head + "余额失败:" + first.code + " " + first.msg;
    if (first.remain == null) return head + ":剩余次数未知，不抽";
    var bal = "剩余" + first.remain + "次" + (first.gameVal != null ? "/游戏币" + first.gameVal : "");
    if (opts.reportOnly) return head + bal + (opts.reportNote ? "，" + opts.reportNote : "");
    if (first.remain <= 0) return head + bal + "，不抽";
    var prizes = [], stopMsg = "", last = first;
    for (var i = 0; i < maxDraws; i++) {
        var cur = i === 0 ? first : await diyRemain(st, sess, componentId);
        if (!cur.ok) { stopMsg = "复查余额失败:" + cur.code + " " + cur.msg; break; }
        last = cur;
        if (cur.remain == null || cur.remain <= 0) break;
        if (cost > 0 && cur.gameVal != null && cur.gameVal < cost) { stopMsg = "游戏币不足" + cost; break; }
        var r = await wedApi(st, sess, "GET", CMCC_BASE + "/qwhdhub/diyLottery/lotterySafely/" + componentId);
        var won = r && Array.isArray(r.data) ? r.data[0] : (r && r.data && typeof r.data === "object" ? r.data : null);
        if (r && r.code === "SUCCESS") {
            prizes.push(diyPrizeName(won) || "已抽奖(奖品未识别)");
            cmccLog(head + "第" + prizes.length + "抽:" + prizes[prizes.length - 1]);
        } else if (r && (r.code === "NOT_WON" || r.code === "NO_WON")) {
            prizes.push("未中奖");
            if (opts.stopOnMiss) break;
        } else {
            stopMsg = "失败(" + ((r && r.code) || "") + " " + ((r && r.msg) || "") + ")";
            break;
        }
        if (i < maxDraws - 1) await cmccSleep(1000 + Math.random() * 1000);
    }
    try { last = await diyRemain(st, sess, componentId); } catch (e) {}
    var tail = last && last.ok && last.remain != null
        ? "，剩余" + last.remain + "次" + (last.gameVal != null ? "/游戏币" + last.gameVal : "") : "";
    return head + "抽" + prizes.length + "次" + (prizes.length ? ":" + prizes.join("/") : "") + tail + (stopMsg ? "，" + stopMsg : "");
}

async function runLottery(st, sess, cfg, drawOpts) {
    drawOpts = drawOpts || {};
    // 优先用抓参存下的 componentId（活动换期自动跟），没有才用 GAME_ACTS 默认值。
    var componentId = (cfg.kind === "sat" ? st.satGameComponent : cfg.kind === "weekend" ? st.weekendComponent : "") || cfg.component;
    var label = cfg.kind === "sat" ? "周六游戏中心" : cfg.kind === "weekend" ? "周日幸运抽奖机" : "抽奖[" + cfg.label + "]";
    if (sess && sess.cookie) { st.diyCookie = sess.cookie; if (sess.referer) st.diyReferer = sess.referer; cmccSave(st); }
    var now = new Date(Date.now() + 8 * 3600 * 1000);
    var isoDay = now.getUTCDay() === 0 ? 7 : now.getUTCDay();
    // 游戏中心（kind=sat，无 weekday）任何一天都抽：remain>0 且游戏币>=10 即可，
    // 每日签到与 draw 定时都走这里。幸运抽奖机周日限时开放、周一清零，
    // 只在周日真抽（周日签到/draw 定时），其余日子只汇报剩余、不消耗。
    var reportOnly = !!(cfg.weekday && isoDay !== cfg.weekday);
    return await diyAutoDraw(st, sess, componentId, label, {
        maxDraws: 30, cost: cfg.kind === "sat" ? (cfg.cost || 10) : 0,
        stopOnMiss: cfg.stopOnMiss, reportOnly: reportOnly,
        reportNote: reportOnly ? "周日限时开放，未到周日不消耗" : ""
    });
}

// 每日签到模式抽奖（sign 模式不跑 runGames 任务，这里单独抽）：
// 游戏中心任何一天有次数且游戏币>=10 就抽完；幸运抽奖机只在周日抽
// （非周日只汇报剩余）。走 wedEstablish 换票，与 draw 定时同一套
// runLottery/diyAutoDraw，每抽前复查 remain、上限30，不会超抽。
// 从未抓参的号静默跳过，避免拖慢每日签到。
async function diySignDraw(st, opts) {
    opts = opts || {};
    if (!st.diyCookie && !st.satGameComponent && !st.weekendComponent) return "";
    var parts = [];
    for (var i = 0; i < GAME_ACTS.length; i++) {
        var act = GAME_ACTS[i];
        if (!act.lottery) continue;
        var kind = act.lottery.kind;
        if (kind === "sat" && opts.satGame === false) continue;
        if (kind === "weekend" && opts.weekendDraw === false) continue;
        try {
            var sess = await wedEstablish(st, act.entry);
            parts.push(act.name + " " + await runLottery(st, sess, act.lottery, opts));
        } catch (e) {
            parts.push(act.name + "抽奖失败:" + cmccError(e));
        }
    }
    return parts.join("，");
}

async function runVideoDay(st, sess) {
    async function listTasks() {
        var r = await wedApi(st, sess, "GET", CMCC_BASE + "/qwhdhub/api/diyVideoDayRedesign/task/queryDiyVideoTask");
        if (r.code !== "SUCCESS") return null;
        var todo = ((r.data || {}).undoTodayTaskList || []).filter(function (t) {
            return t.taskStage === "UNDO" && parseInt(t.todayRemain, 10) > 0 && parseInt(t.earnOpportunity, 10) > 0;
        });
        var video = todo.filter(function (t) { return /视频/.test((t.name || "") + (t.description || "")) || /cmlive/.test(t.url || ""); });
        return video.length ? video : (todo.length === 1 ? todo : []);
    }
    var tasks = await listTasks();
    if (!tasks) return "视频任务清单失败";
    if (!tasks.length) return "视频任务今日已完成(或已到上限)";
    var tr = await wedApi(st, sess, "GET", CMCC_BASE + "/qwhdhub/user/getYDRZToken?targetSourceId=017027");
    var ydrz = typeof tr.data === "string" ? tr.data : "";
    if (!ydrz) return "视频任务失败:YDRZ取票为空";
    var login = await $task.fetch({ url: CMLIVE_BASE + "/user/auth/cmpassLoginByCmToken", method: "POST",
        headers: { "Accept": "application/json, text/plain, */*", "Content-Type": "application/json;charset=UTF-8", "Origin": "https://v.cmcc-cs.cn", "Referer": VIDEO_REFERER, "x-requested-with": "XMLHttpRequest", "User-Agent": st.h5Ua || CMCC_H5_UA },
        body: JSON.stringify({ cmpassToken: ydrz }) });
    var lj = null; try { lj = JSON.parse(login.body || ""); } catch (e) {}
    var jwt = lj && (typeof lj.object === "string" ? lj.object : (lj.object && lj.object.data && lj.object.data.jwt));
    if (!lj || String(lj.rtnCode) !== "0" || !jwt) return "视频任务失败:视频站登录被拒";
    async function cmliveGet(path, ref) {
        var r = await $task.fetch({ url: CMLIVE_BASE + path, method: "GET",
            headers: { "Accept": "application/json, text/plain, */*", "Origin": "https://v.cmcc-cs.cn", "Referer": ref, "x-requested-with": "XMLHttpRequest", "Authorization": jwt, "User-Agent": st.h5Ua || CMCC_H5_UA } });
        try { return JSON.parse(r.body || ""); } catch (e) { return { rtnCode: "HTTP_" + r.statusCode }; }
    }
    var results = [], okCount = 0;
    for (var i = 0; i < 5; i++) {
        tasks = await listTasks();
        if (!tasks || !tasks.length) break;
        var t = tasks[0], name = t.name || "看精彩视频";
        var jt = String(t.param || "");
        if (jt.indexOf("QWHD_") !== 0 && t.taskId) jt = "QWHD_" + t.taskId;
        if (!jt) { results.push("✗" + name + "缺少jtToken"); break; }
        if (t.url) { try { await wedApi(st, sess, "GET", t.url.indexOf("/") === 0 ? CMCC_BASE + t.url : t.url); } catch (e) {} }
        var ref = VIDEO_REFERER + "&jtToken=" + encodeURIComponent(jt);
        var info = await cmliveGet("/advert/lottery/getFiveMinuteTaskInfo?token=" + encodeURIComponent(jt), ref);
        var obj = info.object || {}, d = obj.data || {};
        if (String(info.rtnCode) !== "0" || obj.code !== "SUCCESS" || !d.status) { results.push("✗" + name + "领取失败"); break; }
        if (String(d.status) === "0") { results.push("✓" + name + "已完成"); okCount++; continue; }
        if (String(d.status) !== "1" || !d.cToken) { results.push("✗" + name + "状态异常"); break; }
        var fin = await cmliveGet("/advert/lottery/fiveMinuteTaskFinish?token=" + encodeURIComponent(d.cToken), ref);
        if (String(fin.rtnCode) !== "0" || !(fin.object || {}).data) { results.push("✗" + name + "上报失败"); break; }
        results.push("✓" + name + "完成"); okCount++;
        await cmccSleep(1000);
    }
    return "视频任务" + (okCount ? "完成" + okCount + "次:" : "") + results.join(";");
}

async function runGames(st, opts) {
    opts = opts || {};
    var lines = [];
    for (var i = 0; i < GAME_ACTS.length; i++) {
        var act = GAME_ACTS[i];
        try {
            var sess = await wedEstablish(st, act.entry);
            if (act.signDo) {
                var stResp = await wedApi(st, sess, act.signQuery[0], CMCC_BASE + act.signQuery[1], {});
                if (act.signed(stResp.data || {})) lines.push(act.name + ":今日已打卡");
                else {
                    var r = await wedApi(st, sess, act.signDo[0], CMCC_BASE + act.signDo[1], {});
                    lines.push(act.name + ":打卡" + ((r.code === "SUCCESS" || /已签/.test(r.msg || "")) ? "成功" : "失败 " + (r.msg || r.code)));
                }
            }
            if (act.taskComponent) lines.push(act.name + " " + await runDiyTasks(st, sess, act.taskComponent));
            if (act.videoDay) lines.push(act.name + " " + await runVideoDay(st, sess));
            if (act.lottery) {
                var kind = act.lottery.kind;
                if (kind === "sat" && opts.satGame === false) lines.push(act.name + "抽奖:开关已关");
                else if (kind === "weekend" && opts.weekendDraw === false) lines.push(act.name + "抽奖:周末拓展开关已关");
                else lines.push(act.name + " " + await runLottery(st, sess, act.lottery, opts));
            }
        } catch (e) {
            lines.push(act.name + ":失败 " + cmccError(e));
        }
        await cmccSleep(1500 + Math.random() * 2500);
    }
    return lines;
}


// ===== AI豆任务（mark/task 体系，移植 cmcc_extra.py run_mark_tasks）=====
// POST /qwhdhub/api/mark/task/taskList、taskInfo、finishTask、getTaskAward
// 跳转/浏览类任务走 hlwyxhdhub 开放平台握手（getOneTaskInfo -> openFinish）。
// 外部合作区任务不再整区跳过：taskInfo 带 cToken 的走开放平台 openFinish 完成，
// 报「无签名」的直接跳过标注；无 cToken 走 finishTask 逻辑。

var CMCC_OPEN_ENTRY = CMCC_BASE + "/hlwyxhdhub/act-wedrecharge/1024101716?pageId=1849008675699650560&channelId=P00000093619";

// 通用活动会话建立（任意 actUrl，含 hlwyxhdhub）：SSO 换票，jwt 优先，
// 其次 appToken，最后自动登录模板 mint。逻辑同签到脚本 wedEstablish。
async function cmccActEstablish(st, actUrl) {
    var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
    var res = await $task.fetch({
        url: loginUrl,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("登录页 HTTP " + res.statusCode);
    var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(String(res.body || ""));
    if (!m) m = /(\/appTokenLogin\?sid=[A-Za-z0-9]+)/.exec(String(res.body || ""));
    if (!m) throw new Error("登录页未返回 sid");
    var p = m[1];
    if (p.charAt(0) !== "/") p = "/" + p;
    if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
    var lp = { url: CMCC_BASE + p, loginUrl: loginUrl };
    var resp = null;
    if (st.jwt) {
        resp = await cmccPostLogin(st, lp, "jwt", st.jwt);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp && st.appToken) {
        resp = await cmccPostLogin(st, lp, "token", st.appToken);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp) {
        var fresh = await cmccMint(st);
        resp = await cmccPostLogin(st, lp, "token", fresh);
        if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
    }
    var data = resp.data || {};
    if (!data.url) throw new Error("登录响应缺少活动页地址");
    if (data.jwt) {
        st.jwt = String(data.jwt);
        st.jwtAt = Date.now();
        cmccSave(st);
    }
    var r2 = await $task.fetch({
        url: data.url,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (r2.statusCode < 200 || r2.statusCode >= 400) throw new Error("活动页 HTTP " + r2.statusCode);
    var map = cmccCookieMap(cmccHeader(r2.headers, "set-cookie"));
    var parts = [], hasToken = false;
    Object.keys(map).forEach(function (k) {
        parts.push(k + "=" + map[k]);
        if (/SESSION_TOKEN$/.test(k)) hasToken = true;
    });
    if (!hasToken) throw new Error("活动会话未下发 SESSION_TOKEN");
    return { cookie: parts.join("; "), referer: data.url };
}

// 通用活动 API（POST，path 以 / 开头）；网关偶发返回 HTML 时按失败结构返回，不抛异常。
async function cmccActApi(st, sess, path, body) {
    var res = null;
    try {
        res = await $task.fetch({
            url: CMCC_BASE + path,
            method: "POST",
            headers: {
                "Accept": "*/*",
                "Content-Type": "application/json;charset=UTF-8",
                "Origin": CMCC_BASE,
                "Referer": sess.referer,
                "login-check": "1",
                "x-requested-with": "XMLHttpRequest",
                "Accept-Language": "zh-CN,zh-Hans;q=0.9",
                "User-Agent": st.h5Ua || CMCC_H5_UA,
                "Cookie": sess.cookie
            },
            body: JSON.stringify(body || {})
        });
    } catch (e) {
        return { code: "NETWORK_ERROR", msg: cmccError(e) };
    }
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) return { code: "HTTP_" + res.statusCode, msg: "响应非JSON" };
    return json;
}

// 开放平台握手用的 hlwyxhdhub 会话，跨任务复用（cache 为 {sess}）。
// SSO 换票偶发失败（当日多次换票后限频），重试一次。
async function cmccOpenSession(st, cache) {
    if (cache.sess) return cache.sess;
    var lastErr = null;
    var waits = [0, 3000];
    for (var i = 0; i < waits.length; i++) {
        if (waits[i]) await cmccSleep(waits[i]);
        try {
            cache.sess = await cmccActEstablish(st, CMCC_OPEN_ENTRY);
            return cache.sess;
        } catch (e) {
            lastErr = e;
        }
    }
    throw lastErr;
}

// 开放平台任务握手：getOneTaskInfo 取 cToken -> openFinish。
// 先立即上报（实测可直接完成），失败再取新 cToken 并按客户端流程
// 等满 scanTime 重试，兼顾速度与成功率。
async function cmccOpenHandshake(st, cache, jtToken, scan) {
    try {
        var sess = await cmccOpenSession(st, cache);
        async function getCt() {
            var info = await cmccActApi(st, sess, "/hlwyxhdhub/api/open/_pub/task/getOneTaskInfo", { jtToken: jtToken });
            var d = info.data || {};
            return { ct: d.cToken || "", d: d };
        }
        var first = await getCt();
        if (!first.ct) return false;
        var fin = await cmccActApi(st, sess, "/hlwyxhdhub/api/open/_pub/task/openFinish", { cToken: first.ct });
        if (fin.code === "SUCCESS") return true;
        var second = await getCt();
        if (!second.ct) return false;
        var waitSec = parseInt(second.d.scanTime, 10) || scan || 0;
        await cmccSleep(waitSec * 1000 + 1000);
        fin = await cmccActApi(st, sess, "/hlwyxhdhub/api/open/_pub/task/openFinish", { cToken: second.ct });
        return fin.code === "SUCCESS";
    } catch (e) {
        cmccLog("开放平台握手失败：" + cmccError(e));
        return false;
    }
}

// 跳转类任务握手：jumpUrl 自带 taskToken -> 握手完成，成功后由调用方回主站 getTaskAward 领奖。
async function cmccOpenFinishTask(st, task, cache) {
    var ju = String(task.jumpUrl || "");
    var m = /taskToken=([^&]+)/.exec(ju);
    if (!m) return false;
    return await cmccOpenHandshake(st, cache, m[1], 0);
}

// 动态 URL 出网前的 SSRF 边界校验（移植 assert_safe_url）：仅 https，
// 拒绝内网/元数据主机名与非公网 IP 直填。
function cmccSafeJumpUrl(url) {
    var m = /^https:\/\/([^\/:?#]+)(?::\d+)?(?:[\/?#]|$)/i.exec(String(url || ""));
    if (!m) return false;
    var host = m[1].toLowerCase().replace(/\.$/, "");
    if (!host) return false;
    var local = ["localhost", "metadata.google.internal", "metadata", "instance-data"];
    if (local.indexOf(host) >= 0) return false;
    if (/\.(local|internal|lan|home)$/.test(host)) return false;
    var ip = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    if (ip) {
        var a = parseInt(ip[1], 10), b = parseInt(ip[2], 10);
        if (a > 255 || b > 255 || parseInt(ip[3], 10) > 255 || parseInt(ip[4], 10) > 255) return false;
        if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
        if (a === 169 && b === 254) return false;
        if (a === 172 && b >= 16 && b <= 31) return false;
        if (a === 192 && b === 168) return false;
        if (a === 100 && b >= 64 && b <= 127) return false;
        if (a === 198 && (b === 18 || b === 19)) return false;
    }
    if (host.indexOf(":") >= 0) return false; // IPv6 直填不放行
    return true;
}

function cmccJumpHost(url) {
    var m = /^https:\/\/([^\/:?#]+)/i.exec(String(url || ""));
    return m ? m[1].toLowerCase() : "";
}

// mark/task 接口的安全包装：可覆盖 Referer（finishTask 需带目标页 Referer），
// 异常按失败结构返回。
async function cmccSafeMarkTask(st, session, path, body, refererOverride) {
    try {
        var sess = refererOverride ? { cookie: session.cookie, referer: refererOverride } : session;
        return await cmccMarkApi(st, sess, path, body);
    } catch (e) {
        return { code: "__ERR__", msg: cmccError(e) };
    }
}

function cmccTaskClass(t) {
    return String(t.taskClasifiName || t.taskClassifyName || "");
}

async function cmccRunMarkTasks(st) {
    var begun = Date.now();
    var lines = [];
    var session = await cmccEstablish(st, false);
    var tl = await cmccSafeMarkTask(st, session, "task/taskList", {});
    if (!tl || tl.code !== "SUCCESS") {
        // 缓存会话可能已被服务端作废，强制刷新后重试一次
        session = await cmccEstablish(st, true);
        tl = await cmccSafeMarkTask(st, session, "task/taskList", {});
    }
    if (!tl || tl.code !== "SUCCESS") {
        throw new Error("AI豆任务清单失败：" + ((tl && tl.code) || "") + " " + ((tl && tl.msg) || ""));
    }
    var tasks = (tl.data && Array.isArray(tl.data.tasks)) ? tl.data.tasks : [];
    // 全部 status=0 都做（含外部合作区，靠 cToken/openFinish 完成）
    var todo = tasks.filter(function (t) { return Number(t.status) === 0; });

    var openCache = {};
    var got = 0, skipped = 0, beans = 0;

    // 上次运行握手中断/未领取的遗留（status=1 已完成待领奖）先补领
    var pending = tasks.filter(function (t) { return Number(t.status) === 1; });
    for (var pi = 0; pi < pending.length; pi++) {
        var pt = pending[pi];
        var ptid = String(pt.taskId || "");
        if (!ptid) continue;
        var paw = await cmccSafeMarkTask(st, session, "task/getTaskAward", { taskId: ptid });
        if (paw.code === "SUCCESS") {
            var pn = (paw.data || {}).awardNum;
            lines.push("补领 " + (pt.taskName || ptid) + " +" + pn + "豆");
            beans += parseFloat(pn) || 0;
            got++;
        } else {
            lines.push("补领 " + (pt.taskName || ptid) + " 失败：" + (paw.code || "") + " " + (paw.msg || ""));
        }
        await cmccSleep(200 + Math.random() * 300);
    }

    if (!todo.length) {
        var emptySummary = "AI豆任务 " + tasks.length + " 个，待办 0 个"
            + (got ? "，补领 " + got + " 个共 " + beans + " 豆" : "");
        lines.push(emptySummary);
        return lines;
    }

    async function finish(tid, ttype, hdrReferer) {
        return await cmccSafeMarkTask(st, session, "task/finishTask",
            { taskId: tid, taskType: ttype }, hdrReferer);
    }

    for (var i = 0; i < todo.length; i++) {
        var t = todo[i];
        var tid = String(t.taskId || "");
        if (!tid) continue;
        var name = t.taskName || tid;
        var ju = String(t.jumpUrl || "");
        var info = await cmccSafeMarkTask(st, session, "task/taskInfo", { taskId: tid });
        var d = info.data || {};
        // taskType/scanTime 取自 taskInfo（taskList 的 taskType 是另一套枚举，不可混用）
        var taskType = String(d.taskType == null ? "" : d.taskType);
        var scan = parseInt(d.scanTime, 10) || 0;
        var taskToken = d.taskToken || "";

        var done = false;
        var r = null;
        if (d.cToken) {
            // 开放平台 cToken 任务（含外部合作区）：hlwyxhdhub 会话 openFinish，成功回主站领奖
            try {
                var osess = await cmccOpenSession(st, openCache);
                r = await cmccActApi(st, osess, "/hlwyxhdhub/api/open/_pub/task/openFinish", { cToken: d.cToken });
            } catch (e) {
                r = { code: "__ERR__", msg: cmccError(e) };
            }
            if (r && r.code === "SUCCESS") {
                done = true;
            } else if (r && String(r.msg || "").indexOf("无签名") >= 0) {
                // 无签名伙伴任务不直接放弃：停留浏览/视频时长后走 finishTask+跳目标页兜底（Ruom:几秒/看视频类也自动做）
                await cmccSleep(Math.min(Math.max(scan, 3), 15) * 1000);
            }
            // 其它失败落到下面 finishTask 逻辑再试
        }
        if (!done && taskToken) {
            // 开放平台任务（视频/浏览类）：握手即完成，无需 finishTask
            done = await cmccOpenHandshake(st, openCache, taskToken, scan);
        }
        if (!done) {
            r = await finish(tid, taskType);
            var msg = (r && r.msg) || "";
            if (r.code !== "SUCCESS" && msg.indexOf("公众号") >= 0) {
                // finishTask 对外部伙伴任务统一回公众号提示（2027-01-02停留6s实测19个全如此），需外部App/签名无法代做
                skipped++;
                lines.push(name + " 跳过（需外部App完成）");
                await cmccSleep(200 + Math.random() * 300);
                continue;
            }
            // 访问目标页后带目标页 Referer 重试：先立即试，失败再停留
            // scanTime 重试（服务端若已登记到访，立即重试即可过）
            if (r.code !== "SUCCESS" && ju.indexOf("https://") === 0) {
                try {
                    if (!cmccSafeJumpUrl(ju)) throw new Error("目标页地址不安全");
                    var jheaders = {
                        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                        "Accept-Language": "zh-CN,zh-Hans;q=0.9",
                        "Referer": session.referer,
                        "User-Agent": st.h5Ua || CMCC_H5_UA
                    };
                    // 会话 cookie 只发回移动自有域名，不外泄给合作方站点
                    if (cmccJumpHost(ju) === "wx.10086.cn") jheaders["Cookie"] = session.cookie;
                    await $task.fetch({ url: ju, method: "GET", headers: jheaders });
                    r = await finish(tid, taskType, ju);
                    if (r.code !== "SUCCESS" && (scan || /视频|浏览|看|逛|刷/.test(name))) {
                        await cmccSleep(Math.min(Math.max(scan, 6), 15) * 1000 + 1000);
                        r = await finish(tid, taskType, ju);
                    }
                } catch (e) {}
                msg = (r && r.msg) || "";
            }
            // 提示特殊处理：jumpUrl 自带 taskToken 的走握手
            if (r.code !== "SUCCESS" && (msg.indexOf("特殊处理") >= 0 || msg.indexOf("openFinish") >= 0)) {
                done = await cmccOpenFinishTask(st, t, openCache);
                if (done) r = { code: "SUCCESS" };
            }
        }

        if (done || (r && r.code === "SUCCESS")) {
            var aw = await cmccSafeMarkTask(st, session, "task/getTaskAward", { taskId: tid });
            var n = aw.code === "SUCCESS" ? (aw.data || {}).awardNum : "?";
            beans += parseFloat(n) || 0;
            lines.push(name + " +" + n + "豆"
                + (aw.code === "SUCCESS" ? "" : "（领奖失败：" + (aw.code || "") + " " + (aw.msg || "") + "）"));
            got++;
        } else {
            skipped++;
            var why = ((r && (r.msg || r.code)) || "握手失败");
            lines.push(name + " 跳过（" + String(why).slice(0, 80) + "）");
        }
        await cmccSleep(200 + Math.random() * 400);
    }

    var cost = Math.round((Date.now() - begun) / 1000);
    lines.push("AI豆任务 " + todo.length + " 个待办，完成 " + got + " 个，跳过 " + skipped
        + " 个，共领 " + beans + " 豆，耗时 " + cost + "s");
    return lines;
}

// ===== 入口：遍历全部账号逐个跑，日志掩码 =====
async function cmccTasksRunOne() {
    var st = cmccLoad();
    cmccEnsureBase(st);
    if (!cmccStoredSession(st) && !st.jwt && !st.appToken && !st.tpl) {
        return ["尚未获取CK，请打开中国移动 App → 我的 → 签到有礼进入签到页抓参"];
    }
    var lines = await cmccRunMarkTasks(st);
    var st2 = cmccLoad();
    st2.lastAiRun = new Date().toISOString();
    st2.lastAiResult = lines.join("；");
    cmccSave(st2);
    return lines;
}


// ===== 中国移动「AI豆兑换话费券」=====
// 移植自上游 Python cmcc_gold.py。接口：wx.10086.cn/qwhdhub/api/mark/task 下
//   POST task/getExchangeList  余额 + 商品列表（{"channel":"app"}）
//   POST task/checkStock       库存预检 {"prizeId"}（stock<=100 视为已抢光）
//   POST task/exchange         兑换 {"prizeId"}；FAILED 时 data=错误码
// 策略：只兑话费券，按 5元 → 2元 → 1.5元 → 1元 从高到低顶格兑；
//       0.5 元档与「充值加赠券」一律不兑。每兑一张重取余额与状态，
//       直到没有可兑档位。商品每期限兑一次（兑过显示 USED），
//       AI豆不足/当日抢光/已兑过均安全跳过，重复运行幂等。
//
// ⚠️ 兑换开关：默认关闭 = dry-run，只查 AI豆余额和可兑档位，绝不真的兑换。
//    兑换不可逆，须经 Rue 确认后才可把下面这行改成 true。
var CMCC_GOLD_EXCHANGE_ENABLED = false;

var GOLD_TIER_NAMES = ["5元话费券", "2元话费券", "1.5元话费券", "1元话费券"];
var GOLD_MIN_STOCK = 100;   // 前端同款判定：剩余 <=100 即视为已抢光
var GOLD_MAX_ROUNDS = 8;    // 单商品每期限兑一次，轮次上限仅作兜底

function goldNum(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
}

function goldFmt(v) {
    var n = goldNum(v);
    return String(Math.round(n * 100) / 100);
}

// 日志/通知里绝不出现完整手机号（服务端 msg 也过一遍）
function goldSanitize(text) {
    return String(text == null ? "" : text).replace(/1\d{10}/g, function (m) {
        return cmccMaskPhone(m);
    });
}

function goldLog(masked, text) {
    cmccLog("[AI豆兑换] " + masked + " " + goldSanitize(text));
}

async function goldFetchState(st, session) {
    var resp = await cmccMarkApi(st, session, "task/getExchangeList", { channel: "app" });
    var data = (resp && resp.data) || {};
    var prizes = Array.isArray(data.prizes) ? data.prizes : null;
    if (!prizes) {
        throw new Error("getExchangeList 失败：" +
            ((resp && resp.code) || "") + " " + ((resp && resp.msg) || "无商品列表"));
    }
    return { balance: goldNum(data.currentFee), data: data, prizes: prizes };
}

// 按 GOLD_TIER_NAMES 顺序选第一个可兑档：在架、库存充足、AI豆足够。
// excluded：本轮已确认抢光/兑换失败的档位，不再重复尝试（改看下一档）。
function goldPickTarget(prizes, balance, excluded) {
    var byName = {};
    for (var i = 0; i < prizes.length; i++) {
        if (prizes[i] && prizes[i].name) byName[prizes[i].name] = prizes[i];
    }
    for (var j = 0; j < GOLD_TIER_NAMES.length; j++) {
        var p = byName[GOLD_TIER_NAMES[j]];
        if (!p || p.status !== "WITHOUT") continue;  // USED 已兑过 / IN_QUEUE 发货中 / 下架
        if (excluded && excluded[String(p.id != null ? p.id : p.name)]) continue;
        if (goldNum(p.stock) <= GOLD_MIN_STOCK) continue;
        if (goldNum(p.cost) > balance) continue;
        return p;
    }
    return null;
}

function goldTierLines(state) {
    var data = state.data;
    var lines = ["[余额] AI豆 " + goldFmt(state.balance) +
        "（累计 " + goldFmt(data.totalFee) + "，已兑 " + goldFmt(data.exchangeFee) + "）"];
    for (var i = 0; i < GOLD_TIER_NAMES.length; i++) {
        var name = GOLD_TIER_NAMES[i], p = null;
        for (var j = 0; j < state.prizes.length; j++) {
            if (state.prizes[j] && state.prizes[j].name === name) { p = state.prizes[j]; break; }
        }
        if (!p) {
            lines.push("[档位] " + name + " 未返回（未上架）");
            continue;
        }
        var stock = Math.floor(goldNum(p.stock));
        var label;
        if (p.status === "WITHOUT" && stock <= GOLD_MIN_STOCK) label = "已抢光";
        else if (p.status === "WITHOUT" && goldNum(p.cost) > state.balance) label = "库存充足但AI豆不足";
        else if (p.status === "WITHOUT") label = "可兑";
        else if (p.status === "USED") label = "已兑过";
        else if (p.status === "IN_QUEUE") label = "发货中";
        else label = String(p.status || "?");
        lines.push("[档位] " + name + " " + goldFmt(p.cost) + "豆 库存 " + stock + "（" + label + "）");
    }
    return lines;
}

async function goldRunOne(dryRun) {
    var st = cmccLoad();
    cmccEnsureBase(st);
    var masked = cmccMaskPhone(cmccStatePhone(st) || CMCC_CUR || "");
    if (!cmccStoredSession(st) && !st.jwt && !st.appToken && !st.tpl) {
        return "AI豆兑换：尚未获取CK";
    }

    // 建立会话 + 查余额/档位；失败重试一次（同上游 exchange_session 两次尝试）
    var session = null, state = null, lastErr = null;
    for (var attempt = 1; attempt <= 2; attempt++) {
        try {
            session = await cmccEstablish(st, true);
            state = await goldFetchState(st, session);
            lastErr = null;
            break;
        } catch (e) {
            lastErr = e;
            if (attempt === 1) {
                goldLog(masked, "会话建立/查询失败，重试一次：" + cmccError(e));
                await cmccSleep(1000);
            }
        }
    }
    if (lastErr) throw lastErr;

    var lines = goldTierLines(state);
    lines.forEach(function (l) { goldLog(masked, l); });

    if (dryRun) {
        var target = goldPickTarget(state.prizes, state.balance, null);
        if (target) return "AI豆" + goldFmt(state.balance) + "，可兑" + target.name + "（兑换开关未开）";
        var gap = null;
        (state.prizes || []).forEach(function (p) {
            if (!p || GOLD_TIER_NAMES.indexOf(p.name) < 0 || p.status !== "WITHOUT" || goldNum(p.stock) <= GOLD_MIN_STOCK) return;
            var c = goldNum(p.cost);
            if (c > state.balance && (gap == null || c < gap)) gap = c;
        });
        return "AI豆" + goldFmt(state.balance) + (gap != null ? "，距下一档还差" + goldFmt(gap - state.balance) + "豆" : "，暂无可兑档位");
    }

    var exchanged = [], failed = [], excluded = {};
    for (var round = 0; round < GOLD_MAX_ROUNDS; round++) {
        state = await goldFetchState(st, session);
        var t = goldPickTarget(state.prizes, state.balance, excluded);
        if (!t) break;
        var key = String(t.id != null ? t.id : t.name);

        var stockResp = await cmccMarkApi(st, session, "task/checkStock", { prizeId: t.id });
        var left = stockResp && stockResp.data ? stockResp.data.stock : null;
        if (typeof left !== "number" || left <= GOLD_MIN_STOCK) {
            goldLog(masked, t.name + " 库存不足（" + left + "），看下一档");
            excluded[key] = true;
            continue;
        }

        var resp = await cmccMarkApi(st, session, "task/exchange", { prizeId: t.id });
        if (resp && resp.code === "SUCCESS") {
            exchanged.push(t.name);
            lines.push("[兑换] " + t.name + " 成功，去 App「我的奖品」核销");
            goldLog(masked, "[兑换] " + t.name + " 成功，去 App「我的奖品」核销");
            await cmccSleep(1000);
            continue;
        }
        var err = resp ? resp.data : null;
        var reason = err === 1 ? "内部员工不在兑换范围"
            : (err === 2 || err === 3) ? "今日已抢光"
            : "未知错误码 " + err;
        lines.push("[兑换] " + t.name + " 失败：" + reason);
        goldLog(masked, "[兑换] " + t.name + " 失败：" + reason);
        failed.push(t.name);
        excluded[key] = true;
        if (err === 1) break;
    }

    if (!exchanged.length && !failed.length) {
        goldLog(masked, "[兑换] 本次无可兑档位（AI豆不足/已兑过/已抢光）");
    }
    var out = [];
    if (exchanged.length) out.push("已兑换" + exchanged.join("、"));
    if (failed.length) out.push("兑换失败" + failed.join("、"));
    if (!out.length) out.push("无可兑档位");
    return "AI豆" + goldFmt(state.balance) + "，" + out.join("，");
}


var SEED_LOGIN_URL = "https://dev.coc.10086.cn/coc3/gr/login/ssoRights/userLoginV2";
var SEED_PAGE_URL = "https://dev.coc.10086.cn/coc3/canvas/rightsmarket-h5-canvas/online/2026dmycj?pageRecorded=true";
var SEED_PAGE_KEY = "2026dmycj";
var SEED_ACTIVITY_ID = 17692;
var SEED_TASK_LIST_ID = 55;
var SEED_SIGN_TASK_ID = 3115;
var SEED_CHANNEL = "P00000011939";
var SEED_WTAC = "P00000008211_";
var SEED_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148/wkwebview leadeon/12.5.2/CMCCIT";
var SEED_SKIP = { 3: "需真实办理/订购", 4: "需进活动页手动做", 5: "需进活动页手动做", 6: "需真实好友助力", 15: "需进活动页手动做", 16: "需进活动页手动做" };

function seedHeaders(token) {
    var h = {
        "User-Agent": SEED_UA,
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json;charset=utf-8",
        "Origin": "https://dev.coc.10086.cn",
        "Referer": SEED_PAGE_URL,
        "Accept-Language": "zh-CN,zh-Hans;q=0.9"
    };
    if (token) h["phone"] = token;
    return h;
}

// ticket -> userLoginV2 换 token。成功 {token, mobileMask}，失败 {error}
async function seedLogin(ticket) {
    var body = {
        ticket: ticket, ticketType: 11, businessType: "RIGHTS_MARKET",
        wxoaType: "", m1: "", m2: "", s1: "", s2: "", from: "", jsid: ticket
    };
    var res;
    try {
        res = await $task.fetch({ url: SEED_LOGIN_URL, method: "POST", headers: seedHeaders(""), body: JSON.stringify(body) });
    } catch (e) {
        return { error: "换 token 请求失败：" + cmccError(e) };
    }
    var resp = null;
    try { resp = JSON.parse(res.body || ""); } catch (e) {}
    var data = (resp && resp.data) || {};
    if (!data.token) {
        var msg = resp ? ((resp.resultCode != null ? resp.resultCode : resp.code) + " " + (resp.msg || resp.message || "")) : ("HTTP " + res.statusCode + " 非 JSON");
        return { error: "换 token 未成功（" + String(msg).trim().slice(0, 120) + "）" };
    }
    return { token: String(data.token), mobileMask: String(data.mobileMask || "") };
}

async function seedPost(token, path, body) {
    var last = null;
    for (var attempt = 1; attempt <= 2; attempt++) {
        try {
            var res = await $task.fetch({ url: "https://dev.coc.10086.cn/coc3/coc3-market-activity" + path, method: "POST", headers: seedHeaders(token), body: JSON.stringify(body || {}) });
            var json = null;
            try { json = JSON.parse(res.body || ""); } catch (e) {}
            if (!json) return { resultCode: "HTTP_" + res.statusCode, msg: "响应非 JSON" };
            return json;
        } catch (e) {
            last = e;
            if (attempt === 1) await cmccSleep(1000);
        }
    }
    return { resultCode: "NETWORK_ERROR", msg: cmccError(last) };
}

function seedGrowth(token) {
    return seedPost(token, "/api/activity/slgCredits/queryGrowthValue", { activityId: SEED_ACTIVITY_ID });
}
async function seedGrowthVal(token) {
    var r = await seedGrowth(token);
    if (r.resultCode !== 0) return null;
    var v = (r.data || {}).growthValue;
    return v == null ? null : v;
}
// 凭证失效探测：返回失效原因，正常返回空串
async function seedAuthErr(token) {
    var r = await seedGrowth(token);
    var msg = String(r.msg || "");
    if (r.resultCode === -516 || msg.indexOf("登录") >= 0) return msg || "登录已失效";
    return "";
}

function seedTargetKey(task) {
    // 取 unfinishRedirectUrl 路径最后一段（去 query、去尾斜杠）：
    // /online/zero->zero、/ageFeedbackV2/->ageFeedbackV2、diy-client/1126082530->1126082530
    var url = String((task && task.unfinishRedirectUrl) || "").split(/[?#]/)[0].replace(/\/+$/, "");
    if (!url) return "";
    var seg = url.split("/");
    return seg.length ? seg[seg.length - 1] : "";
}

function seedToday() {
    var t = cmccToday(); // YYYYMMDD（北京时间）
    return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8);
}

async function seedRunSign(token, st) {
    var info = await seedPost(token, "/cmpp-manage/task/getTaskSignInfo",
        { taskId: SEED_SIGN_TASK_ID, needQyCredits: 1, needLimit: 0 });
    if (info.resultCode !== 0) return "签到信息获取失败: " + info.resultCode + " " + (info.msg || "");
    var count = parseInt((info.data || {}).accumulateCount, 10) || 0;
    var today = seedToday();
    var lastDate = st.seedLastSignDate || "";
    var lastCount = st.seedLastSignCount;

    if (lastDate === today) return "今日已签到（本地记录），跳过";
    if (lastCount != null && count > Number(lastCount)) {
        st.seedLastSignDate = today; st.seedLastSignCount = count; cmccSave(st);
        return "今日已签到（签到天数已增加），跳过";
    }
    if (lastCount == null && count > 0) {
        st.seedLastSignDate = today; st.seedLastSignCount = count; cmccSave(st);
        return "检测到已有签到记录，今日不重复签到（累计 " + count + " 天）";
    }

    var body = { taskId: SEED_SIGN_TASK_ID, channelCode: SEED_CHANNEL, needLimit: 0, wtAc: SEED_WTAC, wtAcId: cmccUuid() };
    var resp = await seedPost(token, "/cmpp-manage/task/accumulateSign", body);
    var awards = resp.data;
    if (resp.resultCode === 0 && Array.isArray(awards) && awards.length) {
        var names = awards.map(function (a) { return String(a.awardName || "奖励"); }).join("、");
        st.seedLastSignDate = today; st.seedLastSignCount = count + 1; cmccSave(st);
        return "签到成功：" + names;
    }
    var msg = String(resp.msg || ""), code = resp.resultCode;
    if (code === 500 || code === 502 || msg.indexOf("已签") >= 0 || msg.indexOf("重复") >= 0) {
        st.seedLastSignDate = today; st.seedLastSignCount = count; cmccSave(st);
        return "今日已签到（" + (msg || code) + "），跳过";
    }
    return "签到失败: " + code + " " + msg;
}

async function seedDoTask(token, task) {
    if (task.taskType === 2) {
        return seedPost(token, "/cmpp-manage/task/share",
            { channelCode: SEED_CHANNEL, visitUrl: SEED_PAGE_KEY, taskId: task.taskId });
    }
    return seedPost(token, "/cmpp-manage/task/visit",
        { channelCode: SEED_CHANNEL, visitUrl: seedTargetKey(task), taskId: task.taskId });
}

async function seedRunTasks(token) {
    var r = await seedPost(token, "/cmpp-manage/task/getGrowthTaskList", { taskListId: SEED_TASK_LIST_ID });
    if (r.resultCode !== 0) return { lines: ["任务清单获取失败: " + r.resultCode + " " + (r.msg || "")], done: 0 };
    var tasks = Array.isArray(r.data) ? r.data : [];
    var todo = tasks.filter(function (t) { return t.isFinish === 0 && Number(t.needShow) !== 0; });
    var lines = [], done = 0, accepted = {};
    for (var i = 0; i < todo.length; i++) {
        var t = todo[i];
        var title = t.taskMainTitle || ("任务" + t.taskId);
        var ttype = t.taskType;
        // 只做 type1 visit / type2 share；type4/5/3/6/15/16 等直接标注跳过，不发 visit
        if (ttype !== 1 && ttype !== 2) { lines.push("· " + title + "（" + (SEED_SKIP[ttype] || ("类型 " + ttype + " 需手动做")) + "，跳过）"); continue; }
        if (ttype === 1 && !seedTargetKey(t)) { lines.push("· " + title + "（缺少目标页，跳过）"); continue; }

        var resp = await seedDoTask(token, t);
        if ((typeof resp.data === "string" && resp.data.indexOf("频繁") >= 0) || String(resp.msg || "").indexOf("频繁") >= 0) {
            await cmccSleep(5500);
            resp = await seedDoTask(token, t);
        }
        if (resp.resultCode !== 0) {
            lines.push("✗ " + title + "：" + (resp.msg || resp.resultCode));
        } else if (resp.data == null || resp.data === true) {
            lines.push("✓ " + title + " 已上报");
            accepted[t.taskId] = true;
            done++;
        } else {
            lines.push("· " + title + "：" + resp.data);
        }
        await cmccSleep(5200 + Math.floor(Math.random() * 800)); // visit 间隔 ≥5s
    }
    if (Object.keys(accepted).length) {
        await cmccSleep(2000);
        var chk = await seedPost(token, "/cmpp-manage/task/getGrowthTaskList", { taskListId: SEED_TASK_LIST_ID });
        if (chk.resultCode === 0 && Array.isArray(chk.data)) {
            var still = chk.data.filter(function (t) { return accepted[t.taskId] && t.isFinish !== 1; });
            if (still.length) lines.push("· 复查：" + still.length + " 个任务状态待刷新");
        }
    }
    if (!lines.length) lines.push("任务已全部完成");
    return { lines: lines, done: done };
}

async function seedClaimAll(token) {
    var r = await seedPost(token, "/api/activity/slgCredits/getSlgCreditsHomePage", { activityId: SEED_ACTIVITY_ID });
    if (r.resultCode !== 0) return { lines: ["待领阳光值获取失败: " + r.resultCode + " " + (r.msg || "")], got: 0 };
    var records = ((r.data || {}).unreceivedCreditsVOList) || [];
    if (!records.length) return { lines: ["待领阳光值：无"], got: 0 };
    var lines = [], got = 0;
    for (var i = 0; i < records.length; i++) {
        var rec = records[i];
        var resp = await seedPost(token, "/api/activity/slgCredits/getGrowthBubble", {
            activityId: SEED_ACTIVITY_ID, creditsRecordId: rec.recordId,
            referer: SEED_PAGE_KEY, channelNo: SEED_CHANNEL
        });
        var name = rec.showName || "阳光值";
        var num = parseInt(rec.showNum, 10) || 0;
        if (resp.resultCode === 0) { lines.push("✓ 领取 " + name + " +" + num); got += num; }
        else lines.push("✗ 领取 " + name + " 失败: " + (resp.msg || resp.resultCode));
        await cmccSleep(500);
    }
    return { lines: lines, got: got };
}

// 拿可用 token：先存量 appToken 换签，失败/失效再 autoLogin 现签后换签。
// 返回 {token, via} 或 {error}
async function seedToken(st, phone) {
    var errs = [];
    async function tryTicket(ticket, via) {
        var r = await seedLogin(ticket);
        if (r.error) { errs.push(via + "：" + r.error); return null; }
        // 防串号：换签返回的掩码尾号必须和当前账号一致
        var tail = String(r.mobileMask || "").replace(/\D/g, "").slice(-4);
        if (tail && phone && tail !== String(phone).slice(-4)) {
            errs.push(via + "：换签账号尾号 " + tail + " 与当前账号不一致，已中止防串号");
            return null;
        }
        var authErr = await seedAuthErr(r.token);
        if (authErr) { errs.push(via + "：活动接口登录失效（" + authErr + "）"); return null; }
        return { token: r.token, via: via };
    }
    if (st.appToken) {
        var a = await tryTicket(String(st.appToken), "存量 appToken");
        if (a) return a;
    } else {
        errs.push("存量 appToken：无");
    }
    try {
        var fresh = await cmccMint(st);
        var b = await tryTicket(String(fresh), "autoLogin 现签");
        if (b) return b;
    } catch (e) {
        errs.push("autoLogin 现签：" + cmccError(e));
    }
    return { error: errs.join("；") };
}

async function seedRunOne() {
    var st = cmccLoad();
    var phone = cmccStatePhone(st);
    var mask = cmccMaskPhone(phone) || cmccMaskPhone(CMCC_CUR);
    if (!st.appToken && !st.tpl) {
        return "尚未获取CK";
    }
    var tk = await seedToken(st, phone);
    if (tk.error) return "登录失败：" + tk.error;
    cmccLog(mask + " 登录成功（" + tk.via + "）");
    st = cmccLoad(); // cmccMint 可能已更新 store，重新取当前账号状态

    var growthBefore = await seedGrowthVal(tk.token);
    var signLine = await seedRunSign(tk.token, st);
    var taskRes = await seedRunTasks(tk.token);
    var claimRes = await seedClaimAll(tk.token);
    var growthAfter = await seedGrowthVal(tk.token);
    var lagged = claimRes.got && growthBefore != null && growthAfter != null && growthAfter < growthBefore + claimRes.got;

    var lines = ["[签到] " + signLine].concat(taskRes.lines, claimRes.lines);
    lines.push("[阳光值] " + (growthBefore == null ? "?" : growthBefore) + " → " + (growthAfter == null ? "?" : growthAfter)
        + (claimRes.got ? "（本次领取 +" + claimRes.got + "）" : "")
        + (lagged ? "（入账延迟，请以活动页余额为准）" : ""));
    lines.forEach(function (l) { cmccLog(mask + " " + l); });
    return lines.join("；");
}


// 中国移动「限时秒杀」Loon 版（独立文件，未上架）
// 上面 760 行为 cmcc_sign_loon.js 的 shim+会话核心（原样复用，
// 凭证 store 同为 cmcc_sign_loon_v2_multi，4 号遍历、互不串号）。
// 活动逻辑移植自上游 Python cmcc_seckill.py：
//   POST /qwhdhub/api/mark/markSeckill/sysTime        服务器时间/校时
//   POST /qwhdhub/api/mark/markSeckill/secConfig      场次/奖品/库存
//   POST /qwhdhub/api/mark/markSeckill/todayMarkStatus 当日签到=资格
//   POST /qwhdhub/api/mark/markSeckill/redeem         抢券 {secId,prizeId}
//
// ★ 安全开关：默认只查状态，不抢券、不补签、不等待开抢。
//   确认要抢时把下面开关改 true（届时才会：未签先 domark 补签、
//   等到开抢时刻、循环 redeem、盯库存停手）。改前请先看场次时间，
//   定时任务需在开抢前几分钟触发，本脚本会自行等到开抢点。
// ============================================================

var CMCC_SECKILL_REDEEM_ENABLED = false; // 默认关：只查活动/场次/奖品/资格
var CMCC_SECKILL_MAX_ATTEMPTS = 6;       // redeem 最大发数（上游默认 6）
var CMCC_SECKILL_INTERVAL_MS = 350;      // redeem 重试间隔（上游 0.35s）
var CMCC_SECKILL_LEAD_MS = 400;          // 提前开火抵消 RTT（上游 0.4s）
var CMCC_SECKILL_KEEPALIVE_MS = 480 * 1000; // 长等时会话心跳（上游 480s）

// 触达即终态的 redeem status：不再浪费请求（上游 STOP_STATUSES）
var CMCC_SECKILL_STOP = {
    "PRIZE_NO_STOCK": "券已抢完",
    "ZONE_TODAY_COMPLETE": "今日已完成中奖（无需再抢）",
    "PRIZE_LIMIT_DAY": "当日中奖次数已用完",
    "PRIZE_LIMIT_MONTH": "当月中奖次数已用完",
    "PRIZE_RESTRIC_LIMIT": "活动期间中奖次数已达上限",
    "WORK_ORDER_RESTRIC_LIMIT": "工单限流（黑名单/风控）"
};

function secLog(text) {
    console.log("[中国移动秒杀] " + text);
}

function secSanitize(text) {
    // 日志脱敏：11 位手机号、长 token 串一律打码
    return String(text == null ? "" : text)
        .replace(/1\d{10}/g, function (m) { return cmccMaskPhone(m); })
        .replace(/[A-Za-z0-9_\-]{32,}/g, "***");
}

function secFmtTime(ms) {
    // 北京时间 MM-DD HH:MM:SS
    var d = new Date(Number(ms) + 8 * 3600 * 1000);
    return cmccPad(d.getUTCMonth() + 1) + "-" + cmccPad(d.getUTCDate()) + " " +
        cmccPad(d.getUTCHours()) + ":" + cmccPad(d.getUTCMinutes()) + ":" + cmccPad(d.getUTCSeconds());
}

function secRespText(resp) {
    if (!resp) return "无返回";
    return secSanitize(((resp.code || "") + " " + (resp.status || "") + " " + (resp.msg || "")).trim() || "无返回");
}

async function secSafe(st, session, path, body) {
    try {
        return await cmccMarkApi(st, session, path, body || {});
    } catch (e) {
        var msg = cmccError(e);
        return { code: /HTTP (401|403)/.test(msg) ? "__AUTH__" : "__ERR__", msg: msg };
    }
}

// 建立/复用活动会话；stored CK 失效时强制刷新一次（同签到脚本策略）
async function secSession(st) {
    var stored = cmccStoredSession(st);
    var session = stored || await cmccEstablish(st, false);
    var probe = await secSafe(st, session, "markSeckill/sysTime", {});
    if ((!probe || probe.code !== "SUCCESS") && stored) {
        secLog("现有活动 CK 失效（" + secRespText(probe) + "），刷新后重试");
        session = await cmccEstablish(st, true);
        probe = await secSafe(st, session, "markSeckill/sysTime", {});
    }
    return { session: session, sysTimeResp: probe };
}

function secZonesOf(resp) {
    var data = resp && resp.data;
    var skd = (data && typeof data === "object") ? data.secKillData : null;
    var zones = (skd && typeof skd === "object") ? skd.secKillZones : null;
    return Array.isArray(zones) ? zones : null;
}

function secPickZone(zones, nowMs) {
    for (var i = 0; i < zones.length; i++) {
        if (Number(zones[i].startTime) <= nowMs && nowMs <= Number(zones[i].endTime)) {
            return { zone: zones[i], active: true };
        }
    }
    var upcoming = zones.filter(function (z) { return Number(z.startTime) > nowMs; })
        .sort(function (a, b) { return Number(a.startTime) - Number(b.startTime); });
    return { zone: upcoming.length ? upcoming[0] : null, active: false };
}

function secStockText(prize) {
    if (!prize || prize.leaveStock == null) return "库存未知";
    var n = Number(prize.leaveStock);
    if (isNaN(n)) return "库存未知";
    return n > 0 ? "剩 " + n : "已抢完(0)";
}

async function secQueryStock(st, session, secId) {
    var resp = await secSafe(st, session, "markSeckill/secConfig", {});
    var zones = secZonesOf(resp) || [];
    for (var i = 0; i < zones.length; i++) {
        if (String(zones[i].id) === String(secId)) {
            var v = zones[i].prize && zones[i].prize.leaveStock;
            var n = Number(v);
            return (v == null || isNaN(n)) ? null : n;
        }
    }
    return null;
}

// 资格：当日已签到。只查模式不补签；抢券模式未签先 domark 再复查（上游 ensure_eligible）
async function secEligible(st, session, allowDomark) {
    var resp = await secSafe(st, session, "markSeckill/todayMarkStatus", {});
    var marked = !!(resp && resp.data && typeof resp.data === "object" && resp.data.markStatus === "marked");
    if (marked || !allowDomark) return { marked: marked, resp: resp };
    secLog("今日未签到，先补签获取秒杀资格...");
    var mark = await secSafe(st, session, "mark31/domark", { date: cmccToday() });
    secLog("补签响应: " + secRespText(mark));
    resp = await secSafe(st, session, "markSeckill/todayMarkStatus", {});
    marked = !!(resp && resp.data && typeof resp.data === "object" && resp.data.markStatus === "marked");
    return { marked: marked, resp: resp };
}

async function secWaitUntil(targetLocalMs, st, session) {
    while (true) {
        var remain = targetLocalMs - Date.now();
        if (remain <= 0) return;
        await cmccSleep(Math.min(remain, CMCC_SECKILL_KEEPALIVE_MS));
        if (targetLocalMs - Date.now() > 60000) {
            var hb = await secSafe(st, session, "markSeckill/todayMarkStatus", {});
            secLog("会话心跳 " + (hb && hb.code === "SUCCESS" ? "ok" : secRespText(hb)) +
                "，距开抢还有 " + ((targetLocalMs - Date.now()) / 60000).toFixed(1) + " 分钟");
        }
    }
}

// 抢券主循环（仅开关开启时调用）：被拒后盯 leaveStock，没货立刻停手
async function secFireRedeem(st, session, zone, endSrvMs, offsetMs) {
    var payload = { secId: String(zone.id), prizeId: String(zone.prize.id) };
    secLog("开始抢购: " + (zone.prize.name || "") + " (secId=" + payload.secId + " prizeId=" + payload.prizeId + ")");
    var lastStockCheck = Date.now();
    for (var attempt = 1; attempt <= CMCC_SECKILL_MAX_ATTEMPTS; attempt++) {
        if (Date.now() + offsetMs > endSrvMs) return { resp: null, reason: "场次窗口已结束" };
        var resp = await secSafe(st, session, "markSeckill/redeem", payload);
        secLog("第" + attempt + "发: " + secRespText(resp));
        if (resp && resp.code === "SUCCESS") return { resp: resp, reason: "SUCCESS" };
        if (resp && CMCC_SECKILL_STOP[resp.status]) return { resp: resp, reason: resp.status };
        // NOT_TIME_IN（打早了）密集重试；其他未知错误按间隔重试
        if (Date.now() - lastStockCheck >= 2000) {
            lastStockCheck = Date.now();
            var stock = await secQueryStock(st, session, payload.secId);
            secLog("库存核对: " + (stock == null ? "未知" : "剩 " + stock));
            if (stock === 0) return { resp: null, reason: "库存已抢完（leaveStock=0），停手" };
        }
        await cmccSleep(resp && resp.status === "NOT_TIME_IN" ? 50 : CMCC_SECKILL_INTERVAL_MS);
    }
    var finalStock = await secQueryStock(st, session, payload.secId);
    if (finalStock === 0) return { resp: null, reason: "库存已抢完（leaveStock=0）" };
    if (finalStock == null) return { resp: null, reason: "连续 " + CMCC_SECKILL_MAX_ATTEMPTS + " 发未中（库存未知）" };
    return { resp: null, reason: "连续 " + CMCC_SECKILL_MAX_ATTEMPTS + " 发未中（剩余库存 " + finalStock + "）" };
}

async function secRunOne() {
    var st = cmccLoad();
    cmccEnsureBase(st);
    var mask = cmccMaskPhone(cmccStatePhone(st)) || cmccMaskPhone(CMCC_CUR);
    if (!cmccStoredSession(st) && !st.jwt && !st.appToken && !st.tpl) {
        return " 尚未获取CK，请打开中国移动 App 进签到页抓参";
    }

    var got = await secSession(st);
    var session = got.session;

    // 1) 服务器时间 / 时钟偏移
    var srvMs = got.sysTimeResp && got.sysTimeResp.data && Number(got.sysTimeResp.data.sysTime);
    if (!srvMs || isNaN(srvMs)) {
        return " sysTime 异常: " + secRespText(got.sysTimeResp) +
            " data=" + secSanitize(JSON.stringify(got.sysTimeResp && got.sysTimeResp.data)).slice(0, 160);
    }
    var offsetMs = srvMs - Date.now();
    secLog(mask + " 服务器时间 " + secFmtTime(srvMs) + "，本机偏移 " + (offsetMs >= 0 ? "+" : "") + Math.round(offsetMs) + "ms");

    // 2) 场次配置
    var cfgResp = await secSafe(st, session, "markSeckill/secConfig", {});
    var zones = secZonesOf(cfgResp);
    if (!zones || !zones.length) {
        var eligNone = await secEligible(st, session, false);
        secLog(mask + " 秒杀资格（当日签到）: " + (eligNone.marked ? "已具备" : "未具备（未签到）") +
            " todayMarkStatus=" + secRespText(eligNone.resp) +
            " markStatus=" + secSanitize(eligNone.resp && eligNone.resp.data && eligNone.resp.data.markStatus));
        return " 无秒杀场次（活动未配置/已结束）: " + secRespText(cfgResp) +
            " data=" + secSanitize(typeof (cfgResp && cfgResp.data) === "string" ? cfgResp.data : JSON.stringify(cfgResp && cfgResp.data)).slice(0, 200) +
            " 资格:" + (eligNone.marked ? "已签到" : "未签到");
    }
    secLog(mask + " 共 " + zones.length + " 个场次:");
    zones.forEach(function (z) {
        var p = z.prize || {};
        secLog("  场次" + z.id + " " + secFmtTime(z.startTime) + " ~ " + secFmtTime(z.endTime).slice(6) +
            "  " + (p.name || "?") + " (prizeId=" + (p.id || "?") + ", " + secStockText(p) +
            (String(p.status) === "1" ? ", 本场已中奖" : "") + ")");
    });

    var picked = secPickZone(zones, srvMs);
    var zone = picked.zone;
    if (!zone) {
        // 全部已结束：仍查资格，给出完整状态
        var elig0 = await secEligible(st, session, false);
        return " 场次全部已结束（共" + zones.length + "场）；今日签到资格: " +
            (elig0.marked ? "已签到" : "未签到") + "（" + secRespText(elig0.resp) + "）";
    }
    var prize = zone.prize || {};
    var startMs = Number(zone.startTime), endMs = Number(zone.endTime);
    secLog(mask + " 选定场次" + zone.id + "：" + secFmtTime(startMs) + " 开抢（" +
        (picked.active ? "进行中" : "距开始 " + Math.round((startMs - srvMs) / 1000) + " 秒") + "）" +
        " 奖品=" + (prize.name || "?") + " " + secStockText(prize));

    // 3) 资格（只查模式不补签）
    var elig = await secEligible(st, session, CMCC_SECKILL_REDEEM_ENABLED);
    secLog(mask + " 秒杀资格（当日签到）: " + (elig.marked ? "已具备" : "未具备（未签到）") +
        " todayMarkStatus=" + secRespText(elig.resp) +
        " markStatus=" + secSanitize(elig.resp && elig.resp.data && elig.resp.data.markStatus));

    var summary = mask + " 场次" + zone.id + " " + secFmtTime(startMs) + (picked.active ? "(进行中)" : "(未开始)") +
        " " + (prize.name || "?") + " " + secStockText(prize) +
        " 资格:" + (elig.marked ? "已签到" : "未签到") +
        (String(prize.status) === "1" ? " 本场已中奖" : "");

    if (!CMCC_SECKILL_REDEEM_ENABLED) {
        secLog(mask + " [只查模式] redeem 开关关闭，不抢券");
        return summary + " [只查，未抢]";
    }

    // ---- 以下仅开关开启时执行 ----
    if (String(prize.status) === "1") return summary + " 本场已抢到，无需重复抢";
    if (Number(prize.leaveStock) === 0) return summary + " 库存为0，不发起抢购";
    if (!elig.marked) return summary + " 资格缺失（补签失败），无法参与";
    if (!picked.active) {
        await secWaitUntil(startMs - offsetMs - CMCC_SECKILL_LEAD_MS, st, session);
    }
    var fired = await secFireRedeem(st, session, zone, endMs, offsetMs);
    if (fired.reason === "SUCCESS") return summary + " 秒杀成功！去 App「我的奖品」核销";
    if (fired.reason === "ZONE_TODAY_COMPLETE") return summary + " 今日已完成中奖，无需重复抢";
    return summary + " 未抢到: " + (CMCC_SECKILL_STOP[fired.reason] || fired.reason);
}


// ===== 灵犀「发口令 抢红包」口令抢券（活动至 2027-01-16，至高 9 元充值券）=====
// 流程：识别到本期口令后，脚本自动向灵犀对话发口令句（如「口令是小寒寻梅去」，
// 仅为示例，每期口令不同、识别到什么发什么）拿提前入场资格；到点（如 1月5日
// 10:00，09:50 提前入场）输口令抢券。脚本做：抓对话模板 -> 识别口令 -> 自动发
// 口令拿资格 -> 查下期口令时间 -> 窗口内等到开抢 -> 开场后轮询 queryLxWord 并
// 汇报返回的口令/奖品字段 + queryHisWinRecord 中奖记录。
// 自动发口令依赖抓参：进活动页抓 componentId/口令，并跟灵犀说一次话抓对话模板
// （POST h.app.coc.10086.cn/lingxi/api/v1/chat 的请求头/请求体/消息字段路径）。
// 已抓包确认（2027-01-01）：
//   POST /qwhdhub/api/diyLxRedPacket/diyLottery/queryLxWord {componentId}
//     未开场返回 {code:"HAVE_NEW_OUT_TIME", msg/data:"01月05日10:00:00", success:false}
//     已获提前入场资格返回 {code:"CAN_ADVANCE", msg/data:"01月05日09:50:00", success:false}
//   POST /qwhdhub/api/diyLxRedPacket/diyLottery/queryHisWinRecord {}
//     返回 {code:"SUCCESS", data:[]}（中奖记录列表）
//   活动页 GET /qwhdhub/diy-client/1126037461（会话失效时 SSO 换票入口）
// 抢券提交（2027-01-02 扒活动配置规则确认）：周二/四 10:00-23:59 在灵犀对话
// 输入正确口令即抢红包（提前资格 09:50），无独立 HTTP 提交接口；猜口令赢抢先
// 在非周二/四发「猜口令赢抢先」拿线索，猜对得提前资格，每日限猜 1 次。
// 注意：口令只认 queryLxWord 开场返回/显式「口令是X」抓参，防误提取活动名
// （曾误存「周六游戏日」并消耗三号当日猜次，2027-01-02）。
var LX_API = CMCC_BASE + "/qwhdhub/api/diyLxRedPacket/diyLottery";
var LX_ENTRY = CMCC_BASE + "/qwhdhub/diy-client/1126037461";

function lxParseNext(text) {
    // "01月05日10:00:00" -> 北京时间时间戳；已过则按明年算（跨年活动兜底）
    var m = /(\d{1,2})月(\d{1,2})日\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(text || ""));
    if (!m) return 0;
    var bj = new Date(Date.now() + 8 * 3600 * 1000);
    var t = Date.UTC(bj.getUTCFullYear(), Number(m[1]) - 1, Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5] || 0)) - 8 * 3600 * 1000;
    if (t < Date.now() - 12 * 3600 * 1000) t = Date.UTC(bj.getUTCFullYear() + 1, Number(m[1]) - 1, Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5] || 0)) - 8 * 3600 * 1000;
    return t;
}

function lxPickFields(data) {
    // 开场后 data 形态未验证：浅层挑口令/奖品相关字段汇报，不猜结构
    var out = [];
    function scan(o, depth) {
        if (!o || typeof o !== "object" || depth > 2) return;
        Object.keys(o).forEach(function (k) {
            var v = o[k];
            if (/word|kouling|password|prize|award|coupon|amount|name|title/i.test(k) && (typeof v === "string" || typeof v === "number") && String(v)) {
                out.push(k + "=" + String(v).slice(0, 60));
            } else if (v && typeof v === "object") scan(v, depth + 1);
        });
    }
    if (typeof data === "string" && data) out.push(data.slice(0, 80));
    else scan(data, 0);
    return out;
}


function lxCleanWord(text) {
    var w = String(text || "").trim().replace(/^[【\["'“”‘’\s]+/, "").replace(/[】\]"'“”‘’\s。！!？?，,；;：:]+$/, "").trim();
    if (!w || w.length < 2 || w.length > 20) return "";
    if (/^\d+$/.test(w)) return "";
    if (/\d{1,2}月|\d{1,2}日|\d{1,2}:\d{2}|提前入场|开抢|下期|资格|红包|充值券|成功|失败/.test(w)) return "";
    if (/^(SUCCESS|HAVE_NEW_OUT_TIME|CAN_ADVANCE|true|false|null)$/i.test(w)) return "";
    if (/灵犀|周[一二三四五六日天]|游戏日|爱购日|追剧|福利官|猜口令|抢先|视频日/.test(w)) return "";
    return w;
}

function lxWordFromText(text) {
    var t = String(text || "");
    var m = /口令(?:是|为)?\s*[:：]?\s*【?([^【】\s，。！!？?；;]{2,20})】?/.exec(t);
    if (m) { var w = lxCleanWord(m[1]); if (w) return w; }
    return "";
}

function lxExtractWord(data) {
    // 从 queryLxWord / diyActivity/info 响应里识别本期口令：优先口令类字段名，
    // 其次「口令是X」/【X】文本模式；日期时间类内容会被 lxCleanWord 排除。
    var found = "";
    function scan(o, depth) {
        if (found || !o || depth > 5) return;
        if (typeof o === "string") { found = lxWordFromText(o); return; }
        if (typeof o !== "object") return;
        var keys = Object.keys(o);
        for (var i = 0; i < keys.length && !found; i++) {
            var k = keys[i], v = o[k];
            if (typeof v === "string" && /(^|_)(lx)?word$|kouling|pass(word|phrase)|secret|answer|口令/i.test(k)) {
                found = lxCleanWord(v) || lxWordFromText(v);
            }
        }
        for (var j = 0; j < keys.length && !found; j++) scan(o[keys[j]], depth + 1);
    }
    scan(data, 0);
    return found;
}

function lxNextTextFrom(data) {
    var found = "";
    function scan(o, depth) {
        if (found || !o || depth > 5) return;
        if (typeof o === "string") {
            var m = /\d{1,2}月\d{1,2}日\s*\d{1,2}:\d{2}(?::\d{2})?/.exec(o);
            if (m) found = m[0];
            return;
        }
        if (typeof o !== "object") return;
        Object.keys(o).forEach(function (k) { scan(o[k], depth + 1); });
    }
    scan(data, 0);
    return found;
}

function lxStoreWord(st, word, nextText) {
    var changed = false;
    if (word && st.lxWord !== word) { st.lxWord = word; st.lxWordAt = Date.now(); changed = true; }
    if (nextText) { st.lxNext = nextText; st.lxNextAt = lxParseNext(nextText); }
    if (changed || nextText) cmccSave(st);
    return changed;
}

function lxCaptureResponse(url, body) {
    var data = null;
    try { data = JSON.parse(body); } catch (e) { data = body; }
    var st = cmccLoad();
    var word = lxExtractWord(data);
    var nextText = lxNextTextFrom(data);
    if (lxStoreWord(st, word, nextText) && word) {
        cmccCaptureNotify("灵犀口令已识别【" + word + "】，将自动发给灵犀拿资格");
    }
}

function lxFindMsgField(o, path, depth, best) {
    if (!o || typeof o !== "object" || depth > 5) return best;
    Object.keys(o).forEach(function (k) {
        var v = o[k], p = path.concat([k]);
        if (typeof v === "string" && v) {
            var score = 0;
            if (/口令/.test(v)) score += 10;
            if (/content|message|msg|text|query|question|input|prompt/i.test(k)) score += 5;
            if (v.length >= 2 && v.length <= 200) score += 1;
            if (score >= 6 && (!best || score > best.score)) best = { path: p, score: score, value: v };
        } else if (v && typeof v === "object") {
            best = lxFindMsgField(v, p, depth + 1, best);
        }
    });
    return best;
}

function lxChatCapture(url, headers, body) {
    var had = !!cmccLoad().lxChatBody;
    var hdrs = {};
    Object.keys(headers || {}).forEach(function (k) {
        if (/^(host|content-length|accept-encoding)$/i.test(k)) return;
        hdrs[k] = headers[k];
    });
    var patch = { lxChatUrl: url, lxChatHeaders: hdrs, lxChatBody: String(body || ""), lxChatAt: Date.now(), lxChatMsgPath: "" };
    var obj = null;
    try { obj = JSON.parse(body); } catch (e) {}
    if (obj && typeof obj === "object") {
        var hit = lxFindMsgField(obj, [], 0, null);
        if (hit) {
            patch.lxChatMsgPath = JSON.stringify(hit.path);
            var w = /口令是/.test(hit.value) ? lxWordFromText(hit.value) : "";
            if (w) { patch.lxWord = w; patch.lxWordAt = Date.now(); patch.lxWordOk = true; }
        }
    }
    // 非 JSON 请求体：只存原文，自动发送时尝试替换「口令是…」片段，替换不了会通知。
    cmccUpdate(patch);
    if (!had) cmccCaptureNotify("灵犀对话模板已获取，识别到口令后自动发送拿资格");
}

function lxSetPath(o, path, value) {
    var cur = o;
    for (var i = 0; i < path.length - 1; i++) {
        if (!cur[path[i]] || typeof cur[path[i]] !== "object") return false;
        cur = cur[path[i]];
    }
    cur[path[path.length - 1]] = value;
    return true;
}


function lxChatTexts(body) {
    var reply = String(body || "").replace(/https:[^"\\ ]+/g, "<url>");
    var texts = [], re = /"(?:content|text|msg|answer|reply)"\s*:\s*"([^"]{2,400})"/g, m;
    while ((m = re.exec(reply)) && texts.length < 10) {
        var t = m[1].replace(/\\n/g, " ").trim();
        if (t && t !== "ok" && !/内容由AI生成/.test(t)) texts.push(t);
    }
    return texts;
}
function lxBjWeekday() { return new Date(Date.now() + 8 * 3600 * 1000).getUTCDay(); } // 0周日..6周六
function lxBjDateStr() { var d = new Date(Date.now() + 8 * 3600 * 1000); return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate(); }

// 猜口令赢抢先（规则实测 2027-01-02）：非周二/四在灵犀对话发「猜口令赢抢先」
// 拿线索猜下期口令，猜对得下个活动日 09:50 提前资格，每日限猜 1 次。
// 脚本每日自动发一次拿线索存档并推送线索原文；已锁定资格则标记。
async function lxGuessFlow(st) {
    var wd = lxBjWeekday();
    if (wd === 2 || wd === 4) return ["灵犀口令:今日活动日，等开抢输口令"];
    var today = lxBjDateStr();
    if (st.lxGuessDate === today) {
        return ["灵犀口令:今日猜口令已参与" + (st.lxClue ? "，线索【" + st.lxClue + "】" : "")];
    }
    var chat = await lxChatSend(st, "猜口令赢抢先");
    if (chat.err) return ["灵犀口令:猜口令发送失败 " + chat.err];
    var texts = lxChatTexts(chat.body);
    var joined = texts.join(" ");
    st.lxGuessDate = today;
    if (/已锁定|抢先资格|提前.*资格/.test(joined) && !/没有猜中|未猜中/.test(joined)) {
        st.lxSentOk = true; cmccSave(st);
        return ["灵犀口令:已锁定下期提前抢券资格"];
    }
    var clue = texts.filter(function (t) { return /线索|提示|口令|猜/.test(t); }).join("；") || joined;
    st.lxClue = clue.slice(0, 200);
    cmccSave(st);
    return ["灵犀口令:猜口令线索【" + st.lxClue + "】，猜出口令后发「口令是×××」得提前资格"];
}

async function lxAutoSend(st) {
    if (!st.lxWord) {
        var all = cmccAll();
        var ks = Object.keys(all);
        for (var i = 0; i < ks.length; i++) {
            if (ks[i].charAt(0) !== "_" && all[ks[i]] && all[ks[i]].lxWord && all[ks[i]].lxWordOk && lxCleanWord(all[ks[i]].lxWord)) { st.lxWord = all[ks[i]].lxWord; st.lxWordOk = true; if (!st.lxNext) st.lxNext = all[ks[i]].lxNext || ""; cmccSave(st); break; }
        }
    }
    var word = lxCleanWord(st.lxWord || "");
    if (!word || !st.lxWordOk) {
        if (st.lxWord && !word) { delete st.lxWord; delete st.lxWordOk; cmccSave(st); }
        return await lxGuessFlow(st);
    }
    var period = String(st.lxNext || "") + "|" + word;
    if (st.lxSentFor === period) return ["灵犀口令:【" + word + "】已自动发过" + (st.lxSentOk ? "，提前入场资格已确认" : "（未确认资格，如未到账请手动发一次）")];
    var text = "口令是" + word;
    var chat = await lxChatSend(st, text);
    if (chat.err) return ["灵犀口令:自动发送【" + word + "】失败 " + chat.err + "，下次运行重试"];
    var resp = { statusCode: chat.status, body: chat.body };
    var reply = String((resp && resp.body) || "");
    if (/鉴权异常|"code":401/.test(reply)) return ["灵犀口令:已识别【" + word + "】但灵犀对话鉴权过期（现构造与模板均失败），请在 App 里跟灵犀说一次话后自动发送"];
    var ok = /提前入场|资格|太准/.test(reply);
    var status = Number((resp && resp.statusCode) || 0);
    if (status >= 200 && status < 300) {
        st.lxSentFor = period;
        st.lxSentOk = ok;
        st.lxSentAt = Date.now();
        cmccSave(st);
    }
    if (ok) return ["灵犀口令:已自动发送【" + word + "】，提前入场资格已确认"];
    return ["灵犀口令:已自动发送【" + word + "】(HTTP " + status + ")，回复未确认资格，请留意灵犀对话"];
}

async function lxQuery(st, sess) {
    return await wedApi(st, sess, "POST", LX_API + "/queryLxWord", { componentId: st.lxComponentId });
}

function lxAuthLike(r) {
    if (!r) return true;
    if (/^HTTP_(401|403)$/.test(String(r.code || ""))) return true;
    return /未登录|登录失效|需要去登录|去登录|会话|session|token|GOTO_LOGIN|LOGIN/i.test(String(r.msg || "") + " " + String(r.code || ""));
}

async function lxGrabAttempt(st, sess, first) {
    // 抢券提交（活动规则 2027-01-02 实测确认）：周二/四 10:00-23:59（提前资格
    // 09:50）在灵犀对话输入正确口令即抢红包，无独立 HTTP 提交接口，queryLxWord
    // 只查状态。开场后轮询 queryLxWord 识别口令，识别到立刻对话发「口令是×××」，
    // 以回复+中奖记录核对。每日至多尝试 5 次，脚本每期只发 1 次防浪费次数。
    var lines = [];
    var r = first;
    for (var i = 0; i < 10; i++) {
        var word = lxExtractWord(r) || (st.lxWordOk ? lxCleanWord(st.lxWord || "") : "");
        var fields = lxPickFields(r && r.data);
        cmccLog("灵犀口令开场轮询第" + (i + 1) + "发:" + ((r && r.code) || "") + " " + ((r && r.msg) || "") + (fields.length ? " " + fields.join("；") : ""));
        if (word) {
            var period = lxBjDateStr() + "|" + word;
            if (st.lxGrabFor === period) { lines.push("灵犀口令:本期已发口令抢券【" + word + "】"); return lines; }
            var chat = await lxChatSend(st, "口令是" + word);
            if (chat.err) { lines.push("灵犀口令:抢券发送失败 " + chat.err); return lines; }
            var texts = lxChatTexts(chat.body);
            st.lxGrabFor = period; st.lxGrabAt = Date.now(); cmccSave(st);
            lines.push("灵犀口令:已发口令抢券【" + word + "】" + (texts.length ? "，灵犀回复【" + texts.join("；").slice(0, 200) + "】" : ""));
            return lines;
        }
        if (r && r.success) {
            lines.push("灵犀口令:已开场(code=" + (r.code || "") + ")，返回无口令字段，请在App内输口令抢券");
            return lines;
        }
        await cmccSleep(1000);
        r = await lxQuery(st, sess);
    }
    lines.push("灵犀口令:开场轮询10发未见口令字段，最后响应 " + ((r && r.code) || "") + " " + ((r && r.msg) || ""));
    return lines;
}

async function runLxWord(st) {
    var lines = [];
    if (!st.lxComponentId) {
        // 未抓参号自建会话：进已知入口换票，从 diyActivity/info 取 componentId 存下再查
        try {
            var sess0 = await wedEstablish(st, LX_ENTRY);
            var info = await wedApi(st, sess0, "GET", CMCC_BASE + "/qwhdhub/diyActivity/info/1126037461", null);
            var pm = ((info.data || {}).playMethodInfos) || [];
            for (var pi = 0; pi < pm.length; pi++) {
                var cid = pm[pi] && pm[pi].actPlayMethod && pm[pi].actPlayMethod.componentId;
                if (cid) { st.lxComponentId = String(cid); break; }
            }
            if (st.lxComponentId) { st.lxCookie = sess0.cookie; st.lxReferer = sess0.referer; cmccSave(st); }
        } catch (e) { cmccLog("灵犀口令自建会话失败：" + cmccError(e)); }
        if (!st.lxComponentId) {
            lines.push("灵犀口令:自建会话未取到 componentId，请打开中国移动 App 进「发口令抢红包」活动页一次");
            lines = lines.concat(await lxAutoSend(st));
            return lines;
        }
    }
    var sess = st.lxCookie ? { cookie: st.lxCookie, referer: st.lxReferer || st.lxEntry || LX_ENTRY } : null;
    var r = null;
    if (sess) {
        try { r = await lxQuery(st, sess); } catch (e) { r = null; }
        if (lxAuthLike(r)) { sess = null; r = null; }
    }
    if (!sess) {
        sess = await wedEstablish(st, st.lxEntry || LX_ENTRY);
        st.lxCookie = sess.cookie;
        st.lxReferer = sess.referer;
        cmccSave(st);
        r = await lxQuery(st, sess);
        if (lxAuthLike(r)) {
            sess = await wedEstablish(st, LX_ENTRY);
            st.lxCookie = sess.cookie; st.lxReferer = sess.referer; cmccSave(st);
            r = await lxQuery(st, sess);
        }
    }
    if (r) lxStoreWord(st, lxExtractWord(r), lxNextTextFrom(r));
    if (r && r.code === "CAN_ADVANCE") {
        // 已获提前入场资格（如 01月05日09:50:00 提前入场，10:00 开抢），不是失败。
        var advText = String(r.data || r.msg || "");
        var advTarget = lxParseNext(advText);
        st.lxNext = advText;
        st.lxNextAt = advTarget;
        st.lxAdvance = advText;
        st.lxSentOk = true;
        cmccSave(st);
        lines.push("灵犀口令:已获提前入场资格【" + advText + "】，开抢时输口令抢券");
        var advWait = advTarget - Date.now();
        if (advTarget && advWait > 0 && advWait <= 15 * 60 * 1000) {
            lines.push("灵犀口令:距提前入场约" + Math.ceil(advWait / 60000) + "分钟，等到入场再查");
            await cmccSleep(advWait + 300);
            r = await lxQuery(st, sess);
            if (r) lxStoreWord(st, lxExtractWord(r), lxNextTextFrom(r));
            if (r && (r.success || r.code === "SUCCESS")) {
                lines = lines.concat(await lxGrabAttempt(st, sess, r));
            } else {
                lines.push("灵犀口令:提前入场后查询 " + ((r && r.code) || "") + " " + ((r && r.msg) || "") + "，请在App内等开抢输口令");
            }
        }
    } else if (r && r.code === "HAVE_NEW_OUT_TIME") {
        var nextText = String(r.data || r.msg || "");
        var target = lxParseNext(nextText);
        st.lxNext = nextText;
        st.lxNextAt = target;
        cmccSave(st);
        lines.push("灵犀口令:下期【" + nextText + "】开抢（提前10分钟入场）");
        lines = lines.concat(await lxAutoSend(st));
        var waitMs = target - Date.now();
        if (target && waitMs > 0 && waitMs <= 15 * 60 * 1000) {
            lines.push("灵犀口令:距开抢约" + Math.ceil(waitMs / 60000) + "分钟，等到开抢再查");
            await cmccSleep(waitMs + 300);
            r = await lxQuery(st, sess);
            if (r) lxStoreWord(st, lxExtractWord(r), lxNextTextFrom(r));
            if (r && r.code === "HAVE_NEW_OUT_TIME") {
                lines.push("灵犀口令:到点仍未开场(" + String(r.data || r.msg || "") + ")");
            } else {
                lines = lines.concat(await lxGrabAttempt(st, sess, r));
            }
        }
    } else if (r && (r.success || r.code === "SUCCESS")) {
        lines = lines.concat(await lxAutoSend(st));
        lines = lines.concat(await lxGrabAttempt(st, sess, r));
    } else {
        lines.push("灵犀口令:查询失败 " + ((r && r.code) || "") + " " + ((r && r.msg) || ""));
        lines = lines.concat(await lxAutoSend(st));
    }
    try {
        var his = await wedApi(st, sess, "POST", LX_API + "/queryHisWinRecord", {});
        var wins = his && Array.isArray(his.data) ? his.data : null;
        if (wins && wins.length) {
            var names = wins.map(function (w) {
                var f = lxPickFields(w);
                return f.length ? f.join("/") : "奖品";
            });
            lines.push("灵犀口令中奖记录" + wins.length + "条:" + names.join("；"));
        } else if (wins) {
            lines.push("灵犀口令中奖记录:暂无");
        }
    } catch (e) {}
    st.lxLastRun = new Date().toISOString();
    cmccSave(st);
    return lines;
}


// ===== 灵犀福利官（每日打卡，打卡3/5/7次领话费券）=====
// 已抓包确认（2027-01-01，进灵犀福利官页）：
//   活动页 GET /qwhdhub/diy-client/1126095600（会话失效时 SSO 换票入口）
//   POST /qwhdhub/api/diyLxWelfareOfficer/diyQueryClockInRecordList {}
//     -> {code:"SUCCESS", data:[{weekData:"MONDAY",status:false} x7], success:true}
//   GET  /qwhdhub/api/diyLxWelfareOfficer/diyQueryAllPrize
//     -> data:[{name:"0.5元话费兑换券",level:1,pool:"灵犀福利官1期",...} x3]
//   POST /qwhdhub/api/diyLxWelfareOfficer/diyQueryPrizeList {} -> data:[]（已领奖品）
//   POST dev.coc.10086.cn/coc3/coc3-market-activity/cmpp-manage/task/insertSignRecord
//     {token:"<canvas SSO 下发的长 token>"} -> {resultCode:0,msg:"success"}
//     疑似真正的打卡提交接口；同域 getTaskList {taskIdList,scene,moduleSource,queryType}
//     为打卡任务查询。两者都靠抓参存模板重放。
// TODO(未验证)：insertSignRecord 的 token 刷新方式未知——它来自 dev.coc canvas
// SSO 流程（codeEncryptPhone/userLoginV2 等），脚本暂不伪造刷新；重放失败时
// 通知用户进灵犀福利官页手动点一次「立即打卡」重新抓模板。需抓一次完整的
// 「点立即打卡」流程确认 token 来源/有效期后，再补自动刷新。
var LXW_API = CMCC_BASE + "/qwhdhub/api/diyLxWelfareOfficer";
var LXW_ENTRY = CMCC_BASE + "/qwhdhub/diy-client/1126095600";
var LXW_TIERS = [{ n: 3, name: "0.5元话费兑换券" }, { n: 5, name: "2元话费加赠券" }, { n: 7, name: "3元话费加赠券" }];

function lxwTodayKey() {
    var bj = new Date(Date.now() + 8 * 3600 * 1000);
    return ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][bj.getUTCDay()];
}

function lxwParseRecords(r) {
    var list = r && Array.isArray(r.data) ? r.data : null;
    if (!list) return null;
    var today = lxwTodayKey(), count = 0, todayDone = false;
    list.forEach(function (d) {
        if (d && d.status) count++;
        if (d && String(d.weekData || "").toUpperCase() === today) todayDone = !!d.status;
    });
    return { count: count, todayDone: todayDone, total: list.length };
}

async function lxwReplay(url, headers, body) {
    var hdrs = {};
    Object.keys(headers || {}).forEach(function (k) {
        if (/^(host|content-length)$/i.test(k)) return;
        hdrs[k] = headers[k];
    });
    var resp = await $task.fetch({ url: url, method: "POST", headers: hdrs, body: String(body || "") });
    var json = null;
    try { json = JSON.parse(resp.body || ""); } catch (e) {}
    return { status: Number(resp.statusCode || 0), json: json, body: String(resp.body || "") };
}

async function lxChatSendTpl(st, text) {
    // 旧路径兜底：用抓参对话模板发一句话（刷新 requestId、关视频流缩短响应），返回回复全文
    if (!st.lxChatUrl || !st.lxChatBody || !st.lxChatMsgPath) return { err: "缺对话模板" };
    var obj = null;
    try { obj = JSON.parse(st.lxChatBody); } catch (e) {}
    if (!obj || !lxSetPath(obj, JSON.parse(st.lxChatMsgPath), text)) return { err: "模板无消息字段" };
    if (obj.requestId) obj.requestId = cmccUuid().replace(/-/g, "").slice(0, 20);
    if ("videoEnabled" in obj) obj.videoEnabled = false;
    var headers = {};
    Object.keys(st.lxChatHeaders || {}).forEach(function (k) {
        if (/^(host|content-length)$/i.test(k)) return;
        headers[k] = st.lxChatHeaders[k];
    });
    try {
        var resp = await cmccHardTimeout($task.fetch({ url: st.lxChatUrl, method: "POST", headers: headers, body: JSON.stringify(obj), timeout: 20000 }), 25000, "灵犀对话");
        return { status: Number(resp.statusCode || 0), body: String(resp.body || "") };
    } catch (e) { return { err: cmccError(e) }; }
}

function lxRandStr(n) {
    var chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    var out = "";
    for (var i = 0; i < n; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
}

// appToken 是 Set-Cookie 串（JSESSIONID=...; UID=...; ticketId=...），拆出灵犀换票字段
function lxAppTokenFields(st) {
    // appToken 是 Set-Cookie 串：JSESSIONID=..; UID=..; Comment=..; ticketID=..，
    // 必须逐段解析（cmccCookieMap 只取第一段会丢 UID/ticketID，2027-01-02 实测
    // 导致灵犀换票全失败、误报对话鉴权过期）。
    var lower = {};
    String((st && st.appToken) || "").split(";").forEach(function (seg) {
        var i = seg.indexOf("=");
        if (i > 0) lower[seg.slice(0, i).trim().toLowerCase()] = seg.slice(i + 1).trim();
    });
    return {
        jsessionid: lower.jsessionid || "",
        uid: lower.uid || "",
        ticketId: lower.ticketid || lower.ticket || ""
    };
}

// 现换灵犀 authCode：POST wx.10086.cn/api/nguac/model/sso/jsession
// content-type text/plain，origin/referer h.app.coc.10086.cn，带 h5Cookie，
// body {jsessionid,uid,comment:"SessionServer-unity",path:"/",ticketId}（字段拆自 appToken 串）。
// 返回 {authCode, jsessionid} 或 {err}。
async function lxMintAuthCode(st) {
    var f = lxAppTokenFields(st);
    if ((!f.jsessionid || !f.uid || !f.ticketId) && st.tpl) {
        try { await cmccMint(st); f = lxAppTokenFields(st); } catch (e) {}
    }
    if (!f.jsessionid) return { err: "appToken 缺 jsessionid，请冷启动中国移动 App 一次刷新 CK" };
    var ck = st.h5Cookie || "";
    if (!ck) {
        try {
            var sess = await wedEstablish(st, LX_ENTRY);
            ck = sess.cookie;
        } catch (e) {
            return { err: "无 h5Cookie 且会话建立失败：" + cmccError(e) };
        }
    }
    var resp;
    try {
        resp = await $task.fetch({
            url: CMCC_BASE + "/api/nguac/model/sso/jsession",
            method: "POST",
            headers: {
                "Accept": "*/*",
                "Content-Type": "text/plain",
                "Origin": "https://h.app.coc.10086.cn",
                "Referer": "https://h.app.coc.10086.cn/",
                "Accept-Language": "zh-CN,zh-Hans;q=0.9",
                "User-Agent": st.h5Ua || CMCC_H5_UA,
                "Cookie": ck
            },
            body: JSON.stringify({
                jsessionid: f.jsessionid,
                uid: f.uid,
                comment: "SessionServer-unity",
                path: "/",
                ticketId: f.ticketId
            })
        });
    } catch (e) {
        return { err: "换 authCode 请求失败：" + cmccError(e) };
    }
    var body = String((resp && resp.body) || "");
    var authCode = "";
    var j = null;
    try { j = JSON.parse(body); } catch (e) {}
    if (j) {
        var d = (j.data && typeof j.data === "object") ? j.data : {};
        var bean = (j.bean && typeof j.bean === "object") ? j.bean : {};
        authCode = String(j.authCode || j.authcode || bean.authCode || d.authCode || d.authcode || d.token || (typeof j.data === "string" ? j.data : "") || (typeof j.bean === "string" ? j.bean : "") || "");
    } else if (body && body.length < 512 && !/[<>]/.test(body)) {
        authCode = body.trim();
    }
    if (!authCode) return { err: "换 authCode 未成功（HTTP " + ((resp && resp.statusCode) || "?") + "）" };
    return { authCode: authCode, jsessionid: f.jsessionid };
}

// 灵犀对话现构造发送（2027-01-02 实测构造）；401 现换票重试一次；
// 现构造失败才落旧模板路径兜底。返回 {status, body, via} 或 {err}。
async function lxChatSend(st, text) {
    var mint = await lxMintAuthCode(st);
    if (mint.err) {
        var tpl0 = await lxChatSendTpl(st, text);
        if (!tpl0.err) { tpl0.via = "模板"; return tpl0; }
        return { err: mint.err + "；模板兜底也失败：" + tpl0.err };
    }
    async function sendOnce(authCode, jsessionid) {
        var pageUrl = "https://wx.10086.cn/website/largemodel/h5new/assistant/index.html";
        var obj = {
            sessionId: lxRandStr(32),
            requestId: lxRandStr(16),
            tokenId: jsessionid,
            type: "2",
            videoEnabled: false,
            inputType: "CardTouch",
            extInfo: {
                callId: "lingxi" + lxRandStr(28),
                device: { osType: "ios", appVersion: "12.5.9", phoneBrand: "apple" },
                scene: {
                    brand: "iPhone",
                    initPageUrl: pageUrl,
                    latestPageUrl: pageUrl,
                    pageTitle: "灵犀",
                    pageType: "1",
                    ext: { entranceType: "前置触点-tab", messageType: "floattab" }
                },
                productExplain: [],
                orderExplain: [],
                location: {},
                uiState: "FullScreen"
            },
            msg: text
        };
        var resp = await cmccHardTimeout($task.fetch({
            timeout: 20000,
            url: st.lxChatUrl || "https://h.app.coc.10086.cn/lingxi/api/v1/chat",
            method: "POST",
            headers: {
                "Accept": "text/event-stream",
                "Content-Type": "application/json;charset=UTF-8",
                "Origin": "https://wx.10086.cn",
                "Referer": "https://wx.10086.cn/",
                "Accept-Language": "zh-CN,zh-Hans;q=0.9",
                "User-Agent": st.h5Ua || CMCC_H5_UA,
                "authtoken": authCode,
                "sdkappkey": "zgydAppSDK"
            },
            body: JSON.stringify(obj)
        }), 25000, "灵犀对话");
        return { status: Number(resp.statusCode || 0), body: String(resp.body || "") };
    }
    async function sendRetry(authCode, jsessionid) {
        try { return await sendOnce(authCode, jsessionid); }
        catch (e) {
            cmccLog("灵犀对话失败重试一次: " + cmccError(e));
            await cmccSleep(2000);
            return await sendOnce(authCode, jsessionid);
        }
    }
    try {
        var r = await sendRetry(mint.authCode, mint.jsessionid);
        if (r.status === 401 || /鉴权异常|"code":401/.test(r.body)) {
            var mint2 = await lxMintAuthCode(st);
            if (!mint2.err) r = await sendRetry(mint2.authCode, mint2.jsessionid);
        }
        if (r.status >= 200 && r.status < 300 && !/鉴权异常|"code":401/.test(r.body)) {
            r.via = "现构造";
            return r;
        }
        var tpl = await lxChatSendTpl(st, text);
        if (!tpl.err) { tpl.via = "模板"; return tpl; }
        r.via = "现构造";
        return r;
    } catch (e) {
        var tpl2 = await lxChatSendTpl(st, text);
        if (!tpl2.err) { tpl2.via = "模板"; return tpl2; }
        return { err: cmccError(e) + "；模板兜底也失败：" + tpl2.err };
    }
}

// 当日活动 channelName（lingxiFloat SDK rn 表实测：周二/三/六/日；一/四/五同规律）
var LXW_CHANNELS = {
    MONDAY: "MONDAY_ACTIVITY", TUESDAY: "TUESDAY_ACTIVITY",
    WEDNESDAY: "WEDNESDAY_ACTIVITY", THURSDAY: "THURSDAY_ACTIVITY",
    FRIDAY: "FRIDAY_ACTIVITY", SATURDAY: "SATURDAY_ACTIVITY",
    SUNDAY: "SUNDAY_ACTIVITY"
};

async function lxwChatClockIn(st, sess) {
    // 福利官打卡真流程（2027-01-02 扒 lingxiFloat SDK + 8708 实测打通）：
    // 灵犀对话拿「去打卡」卡片（lingxi_sign_token）-> 进当日活动页停留6秒 ->
    // POST diyFinishClockIn?enableSessionTokenTrust=true
    //   {lxParam: signToken, channelName: 当日活动} -> {code:SUCCESS,data:{status:true}}
    // 福利官页「立即打卡」只是拉起灵犀，无独立提交接口。
    var chat = await lxChatSend(st, "灵犀福利官");
    if (chat.err) return "对话发送失败(" + chat.err + ")";
    if (/鉴权异常|"code":401/.test(chat.body || "")) return "灵犀对话鉴权过期";
    var urls = (String(chat.body || "").match(/https:[^"\\ ]+/g) || []).map(function (u) {
        return u.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
    });
    var url = "";
    urls.forEach(function (u) { if (/lingxi_sign_token/.test(u)) url = u; });
    if (!url) return "灵犀回复未带打卡入口卡片";
    var tokM = /[?&]lingxi_sign_token=([^&]+)/.exec(url);
    var signToken = tokM ? decodeURIComponent(tokM[1]) : "";
    if (!signToken) return "打卡卡片缺 lingxi_sign_token";
    var s2 = await wedEstablish(st, url);
    // 1) 当日活动页停留6秒完成浏览
    await cmccSleep(6500);
    var notes = [];
    // 2) 提交打卡
    var channelName = LXW_CHANNELS[lxwTodayKey()] || "";
    var fr = await wedApi(st, s2, "POST",
        LXW_API + "/diyFinishClockIn?enableSessionTokenTrust=true",
        { lxParam: signToken, channelName: channelName });
    cmccLog("灵犀福利官 diyFinishClockIn channel=" + channelName +
        " code=" + (fr && fr.code) + " msg=" + ((fr && fr.msg) || "") +
        " status=" + (fr && fr.data && fr.data.status));
    var rec = lxwParseRecords(await wedApi(st, sess, "POST", LXW_API + "/diyQueryClockInRecordList", {}));
    if (rec && rec.todayDone) return notes.length ? ("（" + notes.join("，") + "）") : "";
    return "打卡提交未确认(code=" + ((fr && fr.code) || "") + " " + ((fr && fr.msg) || "") + ")";
}

// 档位奖品领取：diyLotterySafely {level,batchFlag}（福利官组件 JS 实测）
async function lxwClaimTiers(st, sess, rec) {
    var lines = [];
    if (!rec) return lines;
    var prizes = await wedApi(st, sess, "POST", LXW_API + "/diyQueryPrizeList", {});
    var won = prizes && Array.isArray(prizes.data) ? prizes.data : [];
    for (var i = 0; i < LXW_TIERS.length; i++) {
        var t = LXW_TIERS[i];
        if (rec.count < t.n) continue;
        var already = won.some(function (w) {
            return Number(w && (w.level || w.prizeLevel)) === i + 1 ||
                String((w && (w.name || w.prizeName)) || "").indexOf(t.name.slice(0, 3)) >= 0;
        });
        if (already) continue;
        try {
            var r = await wedApi(st, sess, "POST", LXW_API + "/diyLotterySafely",
                { level: i + 1, batchFlag: false });
            cmccLog("灵犀福利官 领奖 level=" + (i + 1) + " code=" + (r && r.code) +
                " msg=" + ((r && r.msg) || "") + " data=" + JSON.stringify(r && r.data).slice(0, 200));
            if (r && r.code === "SUCCESS") lines.push("灵犀福利官领奖:" + t.name);
        } catch (e) {}
    }
    return lines;
}

async function runLxWelfare(st) {
    var lines = [];
    var sess = (st.lxwCookie || st.lxCookie)
        ? { cookie: st.lxwCookie || st.lxCookie, referer: st.lxwReferer || st.lxwEntry || LXW_ENTRY } : null;
    var r = null;
    if (sess) {
        try { r = await wedApi(st, sess, "POST", LXW_API + "/diyQueryClockInRecordList", {}); } catch (e) { r = null; }
        if (lxAuthLike(r) || !lxwParseRecords(r)) { sess = null; r = null; }
    }
    if (!sess) {
        // LXW_ENTRY 换票不下发 SESSION_TOKEN（实测），用口令活动入口同域会话查记录
        try {
            sess = await wedEstablish(st, LX_ENTRY);
        } catch (e) {
            lines.push("灵犀福利官:会话建立失败(" + cmccError(e) + ")，请打开中国移动 App 进「灵犀福利官」页一次");
            return lines;
        }
        st.lxwCookie = sess.cookie;
        st.lxwReferer = sess.referer;
        cmccSave(st);
        r = await wedApi(st, sess, "POST", LXW_API + "/diyQueryClockInRecordList", {});
    }
    var rec = lxwParseRecords(r);
    if (!rec) {
        lines.push("灵犀福利官:打卡记录查询失败 " + ((r && r.code) || "") + " " + ((r && r.msg) || ""));
        return lines;
    }
    if (rec.todayDone) {
        lines.push("灵犀福利官:今日已打卡");
    } else {
        var fail = "";
        try { fail = await lxwChatClockIn(st, sess); }
        catch (e) { fail = "打卡流程异常(" + cmccError(e) + ")"; }
        try {
            var rec2 = lxwParseRecords(await wedApi(st, sess, "POST", LXW_API + "/diyQueryClockInRecordList", {}));
            if (rec2) rec = rec2;
        } catch (e) {}
        if (rec.todayDone) lines.push("灵犀福利官:今日打卡成功" + (fail && fail.charAt(0) === "（" ? fail : ""));
        else lines.push("灵犀福利官:今日未打卡，" + (fail || "打卡未确认"));
    }
    var tierText = LXW_TIERS.map(function (t) {
        return rec.count >= t.n ? (t.n + "次✓" + t.name) : (t.n + "次" + t.name + "还差" + (t.n - rec.count) + "天");
    }).join("；");
    lines.push("灵犀福利官:本周已打卡" + rec.count + "天（" + tierText + "）");
    try { lines = lines.concat(await lxwClaimTiers(st, sess, rec)); } catch (e) {}
    try {
        var prizes = await wedApi(st, sess, "POST", LXW_API + "/diyQueryPrizeList", {});
        var won = prizes && Array.isArray(prizes.data) ? prizes.data : null;
        if (won && won.length) {
            lines.push("灵犀福利官已领奖品" + won.length + "件:" + won.map(function (w) {
                var f = lxPickFields(w);
                return f.length ? f.join("/") : "奖品";
            }).join("；"));
        } else if (won) {
            lines.push("灵犀福利官已领奖品:暂无");
        }
    } catch (e) {}
    st.lxwLastRun = new Date().toISOString();
    st.lxwCount = rec.count;
    cmccSave(st);
    return lines;
}


// 福利中心活动（cmpp 通用抽奖/签到/领奖，多账号循环内每号跑）
var WC_ACTS=[{id:17765,name:"周周有好礼拆红包",cap:15,channelNo:"P00000125599",referer:"zzcj3",wtAc:"P00000125599_"},{id:16096,name:"网龄惊喜礼",cap:3,channelNo:"P00000122499",referer:"wljxmh",wtAc:"P00000122499_"},{id:18114,name:"日日领好礼首日抽奖",cap:10,channelNo:"P00000131250",referer:"271rrlhlbld",wtAc:"P00000131250_"},{id:18115,name:"日日领好礼第二日抽奖",cap:3,channelNo:"P00000131250",referer:"271rrlhlbld",wtAc:"P00000131250_"},{id:18116,name:"日日领好礼第三日抽奖",cap:3,channelNo:"P00000131250",referer:"271rrlhlbld",wtAc:"P00000131250_"},{id:18091,name:"幸运三日签砸金蛋",cap:3,channelNo:"P00000131250",referer:"271rrlhlbld",wtAc:"P00000131250_"},{id:18007,name:"岁末年初拆红包",cap:5,channelNo:"P00000152630",referer:"271rrlhlbld&26smncld",wtAc:"P00000131250_"},{id:18117,name:"月月刮惊喜",cap:10},{id:17761,name:"一豆赢惊喜",cap:3,channelNo:"P00000136672",referer:"ydyjx",wtAc:"P00000136672_",payOrder:true}];
var WC_SIGN_DEFS={3370:{name:"日日领好礼签到",channelCode:"P00000131250",wtAc:"P00000131250_"}};
async function wcApi(st,path,body){
    // 优先抓参模板；无模板/失效时用豆苗同款 dev.coc SSO 自登录（seedToken->phone头），不再依赖进页抓参
    async function once(headers){
        var res=await $task.fetch({url:"https://dev.coc.10086.cn/coc3/coc3-market-activity/cmpp-manage/"+path,method:"POST",headers:headers,body:JSON.stringify(body||{})});
        var j=null; try{j=JSON.parse(res.body||"");}catch(e){return {code:"HTTP_"+res.statusCode,msg:"响应非JSON"};}
        // lottery 系接口外层 {code:"200",data:{resultCode:-516,...}}，归一化到内层，
        // 否则 authBad 认不出 -516、自登录兜底永不触发（2027-01-02 实测抽奖全灭根因）
        if(j&&j.data&&typeof j.data==="object"&&!Array.isArray(j.data)&&"resultCode" in j.data) return j.data;
        return j;
    }
    function authBad(r){ return !r||r.resultCode===-516||/未登录|登录已失效|登录失效/.test(String(r.msg||"")); }
    var headers={"Accept":"*/*","Content-Type":"application/json;charset=UTF-8","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":st.h5Ua||CMCC_H5_UA};
    if(st.wcHeaders) Object.keys(st.wcHeaders).forEach(function(k){headers[k]=st.wcHeaders[k];});
    else if(st.wcToken) headers.phone=st.wcToken;
    var r=await once(headers);
    if(authBad(r)&&(st.appToken||st.tpl)){
        try{
            var tk=await seedToken(st,cmccStatePhone(st));
            if(tk&&tk.token){ st.wcToken=tk.token; if(st.wcHeaders)st.wcHeaders.phone=tk.token; cmccSave(st); headers.phone=tk.token; delete headers.Cookie; delete headers.cookie; r=await once(headers); }
        }catch(e){}
    }
    return r;
}
var CMCC_ZHOUZHOU=true; // 周周有好礼独立开关(arg21)，旧数组缺省开
async function runWelfareCenter(st,zzOnly){
    var lines=[];
    // 1) 累计签到(日日领好礼等):未签先签,签到给抽奖资格,再走下面兑换抽奖
    var tids=Array.isArray(st.wcSignTaskIds)&&st.wcSignTaskIds.length?st.wcSignTaskIds.slice():[3370];
    if(tids.indexOf(3370)<0)tids.unshift(3370);
    for(var t=0;!zzOnly&&t<tids.length;t++){
        var def=WC_SIGN_DEFS[tids[t]]||{name:"福利中心签到任务"+tids[t],channelCode:"P00000131250",wtAc:"P00000131250_"};
        var meta=(st.wcSignMeta||{})[tids[t]]||{};
        try{
            var si=await wcApi(st,"task/getTaskSignInfo",{taskId:tids[t],needLimit:0});
            var sd=si.data||{};
            if(si.resultCode!==0&&!sd.taskId){ lines.push(def.name+":查签到失败("+(si.resultCode||"")+" "+(si.msg||"")+")，进活动页抓参"); continue; }
            var count=parseInt(sd.accumulateCount,10)||0;
            if(sd.signToday){ lines.push(def.name+":今日已签，累计"+count+"次"); continue; }
            var sr=await wcApi(st,"task/accumulateSign",{taskId:tids[t],channelCode:meta.channelCode||def.channelCode,needLimit:0,wtAc:meta.wtAc||def.wtAc,wtAcId:cmccUuid()});
            if(sr.resultCode===0){
                var awards=Array.isArray(sr.data)?sr.data:[];
                var names=awards.map(function(a){return a.awardName||a.skuName||"奖励";}).join("/");
                var si2=await wcApi(st,"task/getTaskSignInfo",{taskId:tids[t],needLimit:0});
                var c2=parseInt((si2.data||{}).accumulateCount,10);
                lines.push(def.name+":签到成功"+(names?(" "+names):"")+"，累计"+(isNaN(c2)?count+1:c2)+"次");
            }else if(sr.resultCode===-9014||/已签到/.test(sr.msg||"")){ lines.push(def.name+":今日已签（服务端确认），累计"+count+"次"); }
            else lines.push(def.name+":签到失败("+(sr.resultCode||"")+" "+(sr.msg||"")+")");
        }catch(e){ lines.push(def.name+"失败:"+cmccError(e)); }
    }
    // 1.5) 周周有好礼浏览任务组(3144-3151,全是浏览类):visit做掉赚拆红包机会,再走下面抽奖
    if(CMCC_ZHOUZHOU||zzOnly) try{
        var zzIds=[3146,3144,3145,3151,3148,3150,3149,3147];
        var ztl=await wcApi(st,"task/getTaskList",{taskIdList:zzIds,scene:0,moduleSource:0,queryType:0});
        var zvos=((ztl.data||{}).taskQueryTimeVOS)||[];
        if(zvos.length){
            var ztodo=zvos.filter(function(v){return (v.completedNum||0)<(v.totalNum||1);});
            for(var zv=0;zv<ztodo.length;zv++){
                var zr=await wcApi(st,"task/visit",{channelCode:"P00000125599",visitUrl:"zzcj3",taskId:ztodo[zv].taskId});
                if(/访问过于频繁/.test(JSON.stringify(zr||{}))){ await cmccSleep(20000); zr=await wcApi(st,"task/visit",{channelCode:"P00000125599",visitUrl:"zzcj3",taskId:ztodo[zv].taskId}); }
                if(zv<ztodo.length-1) await cmccSleep(5200);
            }
            if(ztodo.length){ await cmccSleep(2000); ztl=await wcApi(st,"task/getTaskList",{taskIdList:zzIds,scene:0,moduleSource:0,queryType:0}); zvos=((ztl.data||{}).taskQueryTimeVOS)||zvos; }
            var zdone=zvos.filter(function(v){return (v.completedNum||0)>=(v.totalNum||1);}).length;
            lines.push("周周有好礼浏览任务:已完成"+zdone+"/"+zvos.length);
        }
    }catch(e){ lines.push("周周有好礼任务失败:"+cmccError(e)); }
    // 2) cmpp抽奖:查次数->currentLottery资格检查->lottery真抽->receivePrize领奖(抓包3832确认,旧版误把检查当抽奖)
    var acts=WC_ACTS.filter(function(a){ return zzOnly ? a.id===17765 : (CMCC_ZHOUZHOU || a.id!==17765); });
    (zzOnly?[]:(Array.isArray(st.wcActivityIds)?st.wcActivityIds:[])).forEach(function(id){ if((CMCC_ZHOUZHOU||id!==17765)&&!acts.some(function(a){return a.id===id;})) acts.push({id:id,name:"福利中心活动"+id,cap:10}); });
    for(var i=0;i<acts.length;i++){
        var act=acts[i];
        var ameta=(st.wcActMeta||{})[act.id]||{};
        var channelNo=ameta.channelNo||act.channelNo||"P00000131250";
        var referer=ameta.referer||act.referer||"271rrlhlbld";
        var wtAc=ameta.wtAc||act.wtAc||"P00000131250_";
        try{
            var prizes=[],stopMsg="";
            for(var d=0;d<act.cap;d++){
                var r=await wcApi(st,"lottery/residueLotteryCount",{activityId:act.id});
                var remain=typeof r.data==="number"?r.data:parseInt(r.data,10);
                if(isNaN(remain)){ stopMsg="查次数失败("+(r.code||"")+" "+(r.msg||"")+")，进活动页抓参"; break; }
                if(remain<=0){ if(!prizes.length)stopMsg="剩余0次"; break; }
                var chk=await wcApi(st,"lottery/currentLottery",{activityId:act.id,scene:1});
                var cd=(chk.data&&typeof chk.data==="object")?chk.data:chk; // wcApi归一化后lotteryCheck可能在顶层
                if(!cd.lotteryCheck){ stopMsg=cd.resultMsg||chk.msg||"无抽奖资格"; break; }
                var drawBody={activityId:act.id,channelNo:channelNo,referer:referer,wtAc:wtAc,wtAcId:cmccUuid(),manualReceive:true};
                if(act.payOrder){
                    var remRec=await wcApi(st,"lottery/getRemainLotteryRecord",{activityId:act.id});
                    var oidList=remRec.data&&remRec.data.orderIdList;
                    if(oidList&&oidList.length) drawBody.orderId=String(oidList[0]);
                    else { stopMsg="剩余"+remain+"次，需1AI豆下单兑换抽奖资格（自动下单未通：mixedOrder支付金额校验）"; break; }
                }
                var dr=await wcApi(st,"lottery/lottery",drawBody);
                var dd=(dr.data&&typeof dr.data==="object")?dr.data:dr; // 归一化后activitySales可能在顶层
                var sales=dd.activitySales||{};
                var pname=sales.salesUnitName||sales.showName||diyPrizeName(dd)||"";
                if(pname||/中奖/.test(dr.msg||"")){
                    var label=pname||"已抽奖(奖品未识别)";
                    if(dd.lotteryRecord){
                        var rp=await wcApi(st,"lottery/receivePrize",{activityType:3,channelNo:channelNo,referer:referer,serialNumbers:[String(dd.lotteryRecord)],wtAc:wtAc,wtAcId:cmccUuid()});
                        label+=(rp.resultCode===0?"(已领)":"(领奖失败:"+(rp.msg||rp.resultCode)+")");
                    }
                    prizes.push(label);
                }else{ stopMsg=dr.msg||dd.resultMsg||"抽奖失败"; break; }
                await cmccSleep(1000);
            }
            if(prizes.length){ // 奖品名进推送汇总并存档，推送副标题已带掩码号
                var plog=Array.isArray(st.wcPrizeLog)?st.wcPrizeLog:[];
                plog.push({at:new Date().toISOString(),act:act.name,prizes:prizes});
                st.wcPrizeLog=plog.slice(-30); cmccSave(st);
                cmccLog(cmccMaskPhone(cmccStatePhone(st))+" "+act.name+"抽中:"+prizes.join("/"));
            }
            lines.push(act.name+(prizes.length?("抽"+prizes.length+"次，抽中:"+prizes.join("/")):(":"+stopMsg))+(prizes.length&&stopMsg?("，"+stopMsg):""));
        }catch(e){ lines.push(act.name+"失败:"+cmccError(e)); }
    }
    if(zzOnly) return lines;
    // 3) 岁末年初任务组(getTaskList scene:0):未完成先share再visit(间隔≥5s,频繁等20s重试一次)后复查
    var tls=Array.isArray(st.wcTaskIdLists)&&st.wcTaskIdLists.length?st.wcTaskIdLists.slice():[];
    if(!tls.some(function(x){return Array.isArray(x)&&x.indexOf(3327)>=0;})) tls.push([3327,3328,3317,3269]);
    for(var q=0;q<tls.length;q++){
        if(tls[q].indexOf(3146)>=0) continue; // 周周组已在1.5做
        try{
            var tl=await wcApi(st,"task/getTaskList",{taskIdList:tls[q],scene:0,moduleSource:0,queryType:0});
            var vos=((tl.data||{}).taskQueryTimeVOS)||[];
            if(!vos.length) continue;
            if(vos.every(function(v){return v.completedNum==null&&v.totalNum==null;})){ lines.push("岁末年初任务:任务未开放/无库存（服务端返回空进度）"); continue; }
            var todo=vos.filter(function(v){return (v.completedNum||0)<(v.totalNum||1);});
            async function smCall(path,taskId){
                var rr=await wcApi(st,path,{channelCode:"P00000152630",visitUrl:"26smncld",taskId:taskId});
                if(/访问过于频繁/.test(JSON.stringify(rr||{}))){ await cmccSleep(20000); rr=await wcApi(st,path,{channelCode:"P00000152630",visitUrl:"26smncld",taskId:taskId}); }
                return rr;
            }
            // 26smncld layout确认:3327访问一豆页/3328分享可自动;3317订购权益商品/3269邀请好友需真实操作,不发无效visit
            var smManual={3317:"订购权益商品",3269:"邀请好友参与",3268:"邀请好友参与"};
            var smTodo=todo.filter(function(v){return !smManual[v.taskId];});
            for(var v2=0;v2<smTodo.length;v2++){
                if(smTodo[v2].taskId===3328) await smCall("task/share",smTodo[v2].taskId);
                else { await cmccSleep(6000); await smCall("task/visit",smTodo[v2].taskId); }
                if(v2<smTodo.length-1) await cmccSleep(5200);
            }
            if(smTodo.length){ await cmccSleep(2000); tl=await wcApi(st,"task/getTaskList",{taskIdList:tls[q],scene:0,moduleSource:0,queryType:0}); vos=((tl.data||{}).taskQueryTimeVOS)||vos; }
            var done=vos.filter(function(v){return (v.completedNum||0)>=(v.totalNum||1);}).length;
            lines.push("岁末年初任务:已完成"+done+"/"+vos.length+(done<vos.length?"（剩余为订购/邀请类，需真实操作）":""));
        }catch(e){}
    }
    // giveprize 按活动领取(暖冬相伴等,月限已参加返回NO_OPPORTUNITY不重复领)
    // 抓参头过期时 award 返回 HTML 登录页：用 wedEstablish 主 CK 自登录换 wx 会话再领
    var gpActs=[{id:1026112033,name:"暖冬相伴"},{id:1026050700,name:"福利中心giveprize活动"}];
    (Array.isArray(st.wcGiveprizeIds)?st.wcGiveprizeIds:[]).forEach(function(id){ if(!gpActs.some(function(a){return a.id===id;})) gpActs.push({id:id,name:"giveprize活动"+id}); });
    async function gpAward(act,cookie){
        var ah={"Accept":"*/*","Content-Type":"application/json;charset=UTF-8","User-Agent":st.h5Ua||CMCC_H5_UA,"Referer":CMCC_BASE+"/qwhdhub/giveprize/"+act.id};
        if(cookie) ah.Cookie=cookie;
        else if(st.wcAwardHeaders) Object.keys(st.wcAwardHeaders).forEach(function(k){ah[k]=st.wcAwardHeaders[k];});
        else if(st.h5Cookie) ah.Cookie=st.h5Cookie;
        ah.Referer=CMCC_BASE+"/qwhdhub/giveprize/"+act.id;
        var aw=await $task.fetch({url:CMCC_BASE+"/qwhdhub/giveprize/award",method:"POST",headers:ah,body:JSON.stringify({withStatus:true})});
        var aj=null; try{aj=JSON.parse(aw.body||"");}catch(e){}
        return {status:aw.statusCode,json:aj};
    }
    for(var g=0;g<gpActs.length;g++){
        try{
            var gr2=await gpAward(gpActs[g],null);
            if(!gr2.json||gr2.json.code==="GOTO_LOGIN"||/登录/.test((gr2.json&&gr2.json.msg)||"")){
                try{
                    var sess=await wedEstablish(st,CMCC_BASE+"/qwhdhub/diy-client/1126037461");
                    gr2=await gpAward(gpActs[g],sess.cookie);
                }catch(e){ lines.push(gpActs[g].name+"自登录失败:"+cmccError(e)); continue; }
            }
            var aj=gr2.json;
            if(aj&&aj.code==="SUCCESS"){ var ad=aj.data||{}; var won=(ad.addPrize||[]).concat(ad.commonPrize||[]);
                lines.push(gpActs[g].name+":"+(ad.status||"")+(ad.noTimesTip?(" "+ad.noTimesTip):"")+(won.length?(" 奖品:"+won.map(function(w){return diyPrizeName(w)||"奖品";}).join("/")):"")); }
            else lines.push(gpActs[g].name+":"+(aj?("领奖失败("+aj.code+" "+(aj.msg||"")+")"):"活动页跳转受限页（活动已结束或不在参与范围）"));
        }catch(e){ lines.push(gpActs[g].name+"失败:"+cmccError(e)); }
    }
    // 网龄回馈：无抓参头时用 seedToken phone 头查（dev.coc 同域）
    try{
        var gh={"Accept":"*/*","Content-Type":"application/json;charset=UTF-8","User-Agent":st.h5Ua||CMCC_H5_UA};
        if(st.wcGrowthHeaders) Object.keys(st.wcGrowthHeaders).forEach(function(k){gh[k]=st.wcGrowthHeaders[k];});
        else if(st.wcHeaders) Object.keys(st.wcHeaders).forEach(function(k){gh[k]=st.wcHeaders[k];});
        else if(st.wcToken) gh.phone=st.wcToken;
        var gTouch=st.wcGrowthTouchCode||"P00000001067";
        var gBody=JSON.stringify({touchCode:gTouch,provinceCode:String((st.base&&st.base.provinceCode)||"871")});
        var gr=await $task.fetch({url:"https://dev.coc.10086.cn/coc/activities/growth/query",method:"POST",headers:gh,body:gBody});
        var gj=null; try{gj=JSON.parse(gr.body||"");}catch(e){}
        if(!(gj&&gj.code==0)&&(st.appToken||st.tpl)){
            try{ var gtk=await seedToken(st,cmccStatePhone(st));
                if(gtk&&gtk.token){ gh.phone=gtk.token; delete gh.Cookie; delete gh.cookie;
                    gr=await $task.fetch({url:"https://dev.coc.10086.cn/coc/activities/growth/query",method:"POST",headers:gh,body:gBody});
                    try{gj=JSON.parse(gr.body||"");}catch(e){} }
            }catch(e){}
        }
        if(gj&&gj.code==0){
            lines.push("网龄成长计划:等级"+(((gj.data||{}).level)||"?"));
            // 月月领权益1GB流量月包券(activityId5):templatePrize领取,已领服务端拒绝不重复
            try{
                var tp=await $task.fetch({url:"https://dev.coc.10086.cn/coc/activities/prize/templatePrize",method:"POST",headers:gh,body:JSON.stringify({activityId:"1920407540822495232",provinceCode:String((st.base&&st.base.provinceCode)||"871"),jsonExtParam:JSON.stringify({touchCode:gTouch})})});
                var tj=null; try{tj=JSON.parse(tp.body||"");}catch(e){}
                if(tj&&tj.code==0) lines.push("网龄月月领:1GB流量月包券领取成功");
                else lines.push("网龄月月领1GB:"+(((tj&&(tj.message||tj.msg))||("code "+(tj&&tj.code)))||"").slice(0,40));
            }catch(e){ lines.push("网龄月月领失败:"+cmccError(e)); }
            // 惊喜礼剩余次数(16096,canvas盲盒;cmpp次数为0时以此为准报数)
            try{
                var rq=await $task.fetch({url:"https://dev.coc.10086.cn/coc/activities/prize/remainingQueryTimes",method:"POST",headers:gh,body:JSON.stringify({activityIds:["16096"]})});
                var rj=null; try{rj=JSON.parse(rq.body||"");}catch(e){}
                var remainNum=((((rj||{}).data||{}).contractRoot||{}).body||{}).data;
                remainNum=remainNum&&remainNum[0]&&remainNum[0].remainNum;
                if(remainNum!=null) lines.push("网龄惊喜礼:剩余"+remainNum+"次机会");
            }catch(e){}
            // 生日礼:生日月才可领
            try{
                var ui=await $task.fetch({url:"https://dev.coc.10086.cn/coc/activities/common/queryUserInfo",method:"POST",headers:gh,body:"{}"});
                var uj=null; try{uj=JSON.parse(ui.body||"");}catch(e){}
                if(uj&&uj.code==0&&uj.data) lines.push("网龄生日礼:"+(uj.data.isBirthMonth?"本月可领取，进网龄页领":"本月不可领取"));
            }catch(e){}
        }
        else if(gj&&gj.code==40) lines.push("网龄成长计划:会话过期，进网龄页一次刷新");
        else lines.push("网龄成长计划:查询失败("+((gj&&(gj.code||gj.resultCode))||gr.statusCode)+" "+((gj&&gj.msg)||"")+")");
    }catch(e){ lines.push("网龄回馈失败:"+cmccError(e)); }
    if(st.wcQqtHeaders){
        try{
            var qh={"Accept":"*/*","User-Agent":st.h5Ua||CMCC_H5_UA};
            Object.keys(st.wcQqtHeaders).forEach(function(k){qh[k]=st.wcQqtHeaders[k];});
            var QQT="https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/";
            async function qqtCall(method,path,body){
                var hh=Object.assign({},qh);
                var opt={url:QQT+path,method:method,headers:hh};
                if(method==="POST"){ hh["Content-Type"]="application/json;charset=UTF-8"; opt.body=JSON.stringify(body||{}); }
                var rr=await $task.fetch(opt);
                var jj=null; try{jj=JSON.parse(rr.body||"");}catch(e){}
                return {status:rr.statusCode,json:jj};
            }
            function qqtSigned(jj){
                if(!jj) return false;
                var dd=jj.data||jj;
                if(dd&&(dd.signToday||dd.todaySign||dd.isSign||dd.signed)) return true;
                return /已签/.test(String(jj.msg||jj.message||""));
            }
            var qi=await qqtCall("GET","sign/info");
            var qqtIneligible=!!(qi.json&&/仅全球通|银卡|普卡/.test(String(qi.json.msg||qi.json.message||"")));
            if(qqtIneligible) lines.push("全球通星动日:云南需银卡及以上，当前不参与");
            else if(qi.json&&/请登录|未登录/.test(String(qi.json.msg||qi.json.message||""))) lines.push("全球通/星动:会话过期，进星动页一次刷新");
            else if(!qi.json) lines.push("全球通/星动:查询失败(HTTP "+qi.status+")，进星动页一次抓会话");
            else if(qqtSigned(qi.json)) lines.push("全球通/星动:今日已签");
            else{
                var qs=await qqtCall("POST","sign/sign",{sspid:"66013"});
                var qi2=await qqtCall("GET","sign/info");
                if(qqtSigned(qi2.json)) lines.push("全球通/星动:签到成功");
                else lines.push("全球通/星动:签到未确认("+(((qs.json&&(qs.json.msg||qs.json.message||qs.json.code))||qs.status))+")");
            }
            if(!qqtIneligible&&!(qi.json&&/请登录|未登录/.test(String(qi.json.msg||qi.json.message||"")))){
            var lb=await qqtCall("GET","luckBox/status?channelCode=75728&type=1");
            var ld=(lb.json&&lb.json.data)||lb.json||{};
            var remain=parseInt(ld.drawRemain!=null?ld.drawRemain:(ld.remainTimes!=null?ld.remainTimes:ld.drawTimes),10);
            if(isNaN(remain)) lines.push("全球通幸运盒:查剩余失败("+(((lb.json&&(lb.json.msg||lb.json.code))||lb.status))+")");
            else if(remain<=0) lines.push("全球通幸运盒:剩余0次");
            else{
                var dr2=await qqtCall("POST","luckBox/draw",{channelCode:"75728",type:1});
                var dd2=(dr2.json&&dr2.json.data)||{};
                var recId=dd2.id||dd2.recordId||dd2.lotteryRecord||dd2.drawId||"";
                var prize=dd2.prizeName||dd2.giftName||dd2.awardName||diyPrizeName(dd2)||"";
                var rcvBody={channelCode:"75728",type:1};
                if(recId) rcvBody.id=recId;
                var rc=await qqtCall("POST","luckBox/receive",rcvBody);
                var rcOk=rc.json&&(rc.json.code==0||rc.json.success||/成功|已领/.test(String(rc.json.msg||"")));
                lines.push("全球通幸运盒:抽奖"+(prize?(" "+prize):"")+(rcOk?"(已领)":"(领取未确认:" + (((rc.json&&(rc.json.msg||rc.json.code))||rc.status)) + ")"));
            }
            var ir=await qqtCall("GET","member/func/queryIndexReceive.do");
            var ij=ir.json;
            if(ij) lines.push("全球通可领次数:"+(((ij.data||ij).enjoycollectabletimes)||0));
            }
        }catch(e){ lines.push("全球通/星动失败:"+cmccError(e)); }
    } else {
        lines.push("全球通星动日:云南需银卡及以上，未抓到会话（不 eligible 时忽略）");
    }
    return lines;
}

// 一次运行顺序跑完签到+周三+周末+AI豆任务+兑换+豆苗+秒杀，每个号只发一条汇总通知
async function cmccRunOne(opts) {
    var st = cmccLoad();
    cmccEnsureBase(st);
    var sections = [];
    if (opts.wedgrabOnly) {
        try { sections.push((await runWedGrab(cmccLoad())).join("，")); }
        catch (e) { sections.push("周三抢券失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "周三抢券完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.lxwordOnly) {
        try { sections.push((await runLxWord(cmccLoad())).join("，")); }
        catch (e) { sections.push("灵犀口令失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "灵犀口令完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.signOnlyTask) {
        try { sections.push((await cmccTaskOne()).join("，")); }
        catch (e) { sections.push("签到失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "签到完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.wedOnly) {
        try { sections.push((await runWed(cmccLoad())).join("，")); }
        catch (e) { sections.push("周三充值日失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "周三充值日完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.gamesOnly) {
        try { sections.push((await runGames(cmccLoad(), opts)).join("，")); }
        catch (e) { sections.push("周末拓展失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "周末拓展完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.aibeanOnly) {
        try { sections.push("AI豆任务：" + (await cmccTasksRunOne()).join("，")); }
        catch (e) { sections.push("AI豆任务失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "AI豆任务完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.seedOnly) {
        try { sections.push("AI豆苗：" + await seedRunOne()); }
        catch (e) { sections.push("AI豆苗失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "AI豆苗完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.zhouzhouOnly) {
        try { sections.push((await runWelfareCenter(cmccLoad(), true)).join("，")); }
        catch (e) { sections.push("周周有好礼失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "周周有好礼完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.welfareOnly) {
        try { sections.push((await runWelfareCenter(cmccLoad())).join("，")); }
        catch (e) { sections.push("福利中心失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "福利中心完成", sections.slice(1).join("\n"));
        return;
    }
    if (opts.lxwelfareOnly) {
        try { sections.push((await runLxWelfare(cmccLoad())).join("，")); }
        catch (e) { sections.push("灵犀福利官失败：" + cmccError(e)); }
        sections.forEach(function (l) { cmccLog(l); });
        cmccNotify(sections[0] || "灵犀福利官完成", sections.slice(1).join("\n"));
        return;
    }
    if (!opts.drawOnly) { try { sections.push((await cmccTaskOne()).join("，")); }
    catch (e) { sections.push("签到失败：" + cmccError(e)); } }
    if (opts.wed) {
        try { sections.push((await runWed(cmccLoad())).join("，")); }
        catch (e) { sections.push("周三充值日失败：" + cmccError(e)); }
    }
    if (opts.games) {
        try { sections.push((await runGames(cmccLoad(), opts)).join("，")); }
        catch (e) { sections.push("周末拓展失败：" + cmccError(e)); }
    }
    if (opts.aiTasks) {
        try { sections.push("AI豆任务：" + (await cmccTasksRunOne()).join("，")); }
        catch (e) { sections.push("AI豆任务失败：" + cmccError(e)); }
    }
    if (!opts.drawOnly) { try { sections.push(await goldRunOne(!opts.gold)); }
    catch (e) { sections.push("AI豆兑换失败：" + cmccError(e)); } }
    if (opts.seed) {
        try { sections.push("AI豆苗：" + await seedRunOne()); }
        catch (e) { sections.push("AI豆苗失败：" + cmccError(e)); }
    }
    // 每日签到时也抽：游戏中心不限星期，幸运抽奖机仅周日（见 diySignDraw）。
    // draw 模式已在 runGames 里抽过，这里不重复。
    if (!opts.drawOnly && !opts.games) {
        try { var diyRep = await diySignDraw(cmccLoad(), opts); if (diyRep) sections.push(diyRep); } catch (e) { sections.push("抽奖失败：" + cmccError(e)); }
    }
    if (opts.lxword && !opts.drawOnly) {
        try { sections.push((await runLxWord(cmccLoad())).join("，")); }
        catch (e) { sections.push("灵犀口令失败：" + cmccError(e)); }
    }
    if (opts.lxwelfare && !opts.drawOnly) {
        try { sections.push((await runLxWelfare(cmccLoad())).join("，")); }
        catch (e) { sections.push("灵犀福利官失败：" + cmccError(e)); }
    }
    if (opts.welfare && !opts.drawOnly) {
        try { sections.push((await runWelfareCenter(cmccLoad())).join("，")); }
        catch (e) { sections.push("福利中心失败：" + cmccError(e)); }
    }
    CMCC_SECKILL_REDEEM_ENABLED = !!opts.seckill;
    if (!opts.drawOnly) { try { sections.push("限时秒杀：" + await secRunOne()); }
    catch (e) { sections.push("限时秒杀失败：" + cmccError(e)); } }
    sections.forEach(function (l) { cmccLog(l); });
    cmccNotify(sections[0] || "完成", sections.slice(1).join("\n"));
}

// ===== 云南移动天天大转盘（并入每日打卡，v2.5.4）=====
// 凭证来自抓参脚本 cmcc_yn_turn_capture.js（store: cmcc_yn_turn_accounts，按 yn_cid 哈希区分）
// 登录态保活：运行前 GET 页面 + POST /ssoapi/checkSsoLogin 刷新，Set-Cookie 合并回存；
// 另有每 6 小时 ynkeep 保活 cron 只刷新不签到不抽奖，尽量避免每天手动打开页面。
var YN_BASE = "https://wap.yn.10086.cn";
var YN_PAGE = YN_BASE + "/act2020/act/1425turn/index?actCode=1425";
var YN_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15";

function ynNotify(sub, body) { try { $notify("天天大转盘", sub || "", body || ""); } catch (e) {} }
function ynLog(s) { console.log("[天天大转盘] " + s); }

function ynHash(s) {
    var h1 = 0x811c9dc5, h2 = 5381;
    for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
        h2 = ((h2 * 33) ^ c) >>> 0;
    }
    return ("0000000" + h1.toString(16)).slice(-8) + ("0000000" + h2.toString(16)).slice(-8);
}
function ynCookieVal(ck, name) {
    var parts = String(ck || "").split(";");
    for (var i = 0; i < parts.length; i++) {
        var j = parts[i].indexOf("=");
        if (j > 0 && parts[i].slice(0, j).trim() === name) return parts[i].slice(j + 1).trim();
    }
    return "";
}
// 把 Set-Cookie（字符串或数组）或另一串 Cookie 合并进 ck：同名字段新值覆盖，其余字段保留不丢
function ynMergeCookie(ck, setCookie) {
    var map = {}, order = [];
    function put(k, v) {
        if (!k) return;
        if (v === "") { delete map[k]; return; }
        if (!(k in map)) order.push(k);
        map[k] = v;
    }
    String(ck || "").split(";").forEach(function (p) {
        var i = p.indexOf("=");
        if (i > 0) put(p.slice(0, i).trim(), p.slice(i + 1).trim());
    });
    var list = Array.isArray(setCookie) ? setCookie : (setCookie ? [setCookie] : []);
    list.forEach(function (sc) {
        // 一条 Set-Cookie 头可能拼了多个 cookie，按「逗号+name=」切（expires 里的逗号不误切）
        String(sc).split(/,(?=\s*[^;,=]+=[^;,]*)/).forEach(function (one) {
            var first = one.split(";")[0];
            var i = first.indexOf("=");
            if (i > 0) put(first.slice(0, i).trim(), first.slice(i + 1).trim());
        });
    });
    return order.filter(function (k) { return k in map; })
        .map(function (k) { return k + "=" + map[k]; }).join("; ");
}
function ynSetCookieOf(resp) {
    var h = (resp && resp.headers) || {};
    return h["Set-Cookie"] || h["set-cookie"] || h["Set-cookie"] || "";
}
function ynLoadAccounts() {
    var accounts = {};
    try {
        var o = JSON.parse($persistentStore.read("cmcc_yn_turn_accounts") || "{}");
        if (o && typeof o === "object") accounts = o;
    } catch (e) {}
    if (!Object.keys(accounts).length) {
        // 兼容旧单账号迁移
        var old = $persistentStore.read("cmcc_yn_turn_cookie") || "";
        if (old) {
            var id = ynCookieVal(old, "yn_cid") || ynCookieVal(old, "gdp_user_id");
            var key = id ? ynHash(id) : "legacy";
            var constId = "", ipCode = "";
            try {
                var bodies = JSON.parse($persistentStore.read("cmcc_yn_turn_bodies") || "[]");
                for (var i = bodies.length - 1; i >= 0; i--) {
                    var c = String(bodies[i]).match(/constId=([^&"]+)/), p = String(bodies[i]).match(/ipCode=([^&"]+)/);
                    if (c && p) { constId = decodeURIComponent(c[1]); ipCode = decodeURIComponent(p[1]); break; }
                }
            } catch (e) {}
            accounts[key] = { cookie: old, constId: constId, ipCode: ipCode, updatedAt: Date.now() };
            ynSaveAccounts(accounts);
        }
    }
    return accounts;
}
function ynSaveAccounts(accounts) {
    try { $persistentStore.write(JSON.stringify(accounts), "cmcc_yn_turn_accounts"); } catch (e) {}
}
// 回存单个账号合并后的 cookie（只动 cookie/updatedAt，不丢 constId/ipCode）
function ynStoreCookie(key, ck) {
    var accounts = ynLoadAccounts();
    if (!accounts[key]) return false;
    if (accounts[key].cookie === ck) return false;
    accounts[key].cookie = ck;
    accounts[key].updatedAt = Date.now();
    ynSaveAccounts(accounts);
    return true;
}

function ynHttp(method, ck, url, body) {
    return new Promise(function (resolve) {
        var req = {
            url: url,
            headers: { "Cookie": ck, "Referer": YN_PAGE, "User-Agent": YN_UA },
            timeout: 15000, "auto-cookie": false
        };
        if (method === "POST") {
            req.headers["Content-Type"] = "application/x-www-form-urlencoded";
            req.body = body || "";
        }
        var cb = function (err, resp, data) {
            var json = null;
            try { json = JSON.parse(data || ""); } catch (e) {}
            resolve({
                status: resp && resp.status, json: json,
                raw: String(data || ""), setCookie: ynSetCookieOf(resp)
            });
        };
        if (method === "POST") $httpClient.post(req, cb); else $httpClient.get(req, cb);
    });
}
function ynStoreAcc(key, acc) {
    var accounts = ynLoadAccounts();
    if (!accounts[key]) return false;
    accounts[key].cookie = acc.cookie;
    if (acc.phoneMask) accounts[key].phoneMask = acc.phoneMask;
    accounts[key].updatedAt = Date.now();
    ynSaveAccounts(accounts);
    return true;
}
// 响应里若带 shadowPhone/phone/mobile，取出校验防串号（无则返回空）
function ynShadowPhone(obj, depth) {
    if (!obj || typeof obj !== "object" || (depth || 0) > 3) return "";
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (/^(shadowPhone|phone|mobile|msisdn)$/i.test(k) && obj[k]) {
            var dig = String(obj[k]).replace(/\D/g, "");
            if (dig.length >= 7) return dig;
        }
    }
    for (var j = 0; j < keys.length; j++) {
        var v = ynShadowPhone(obj[keys[j]], (depth || 0) + 1);
        if (v) return v;
    }
    return "";
}
function ynPost(ck, path, body) { return ynHttp("POST", ck, YN_BASE + path, body); }
function ynAct(ck, method, extra) {
    return ynPost(ck, "/act/action.do", "reqUrl=daily2020S2&method=" + method + "&actCode=1425" + (extra || ""));
}
// 保活刷新：GET 页面 + checkSsoLogin，Set-Cookie 合并回存；返回 {cookie, flag}
async function ynRefreshSession(key, acc) {
    var ck = acc.cookie || "";
    var flag = null;
    try {
        var page = await ynHttp("GET", ck, YN_PAGE);
        if (page.setCookie) ck = ynMergeCookie(ck, page.setCookie);
        var sso = await ynPost(ck, "/ssoapi/checkSsoLogin", "");
        if (sso.setCookie) ck = ynMergeCookie(ck, sso.setCookie);
        if (sso.json && typeof sso.json.flag !== "undefined") flag = !!sso.json.flag;
    } catch (e) {
        ynLog("保活刷新异常 " + cmccError(e));
    }
    // flag=false 时页面下发的是匿名会话 cookie，合并回存会覆盖掉原登录态（失效越保越快），只在登录有效时回存
    if (flag === true && ck && ck !== acc.cookie) {
        acc.cookie = ck;
        if (key) ynStoreCookie(key, ck);
    }
    if (flag === false) ck = acc.cookie || ck;
    return { cookie: ck, flag: flag };
}
async function ynEnsureParams(ck, sv) {
    if (sv.constId && sv.ipCode) return sv;
    var page = await ynHttp("GET", ck, YN_PAGE);
    var html = page.raw || "";
    var c = html.match(/constId["'=: ]+([A-Za-z0-9_-]+)/), p = html.match(/ipCode["'=: ]+([A-Za-z0-9_-]+)/);
    if (c && !sv.constId) sv.constId = c[1];
    if (p && !sv.ipCode) sv.ipCode = p[1];
    ynLog("页面取参 constId=" + (sv.constId ? "有" : "无") + " ipCode=" + (sv.ipCode ? "有" : "无"));
    return sv;
}
async function ynRiskToken(ck) {
    var r = await ynPost(ck, "/act/risk/generate.do", "");
    return (r.json && r.json.resultObj) || "";
}


// 用移动主 CK 铸造云南站登录态（2027-01-02 实测新链）：
// 主号 h5Cookie（或 wedEstablish 会话）GET wx.10086.cn/qwhdhub/user/getYDRZToken?targetSourceId=022010
// 取 data（一次性）-> POST wap.yn.10086.cn/sso_unified_auth_jttoken.do form token=...
// flag=true 后 Set-Cookie 合并回存+phoneMask，成败以 checkSsoLogin flag=true 为准。
// 云南号与主号同序对应（idx）；有 phoneMask 只试对应号，响应带 shadowPhone 时校验防串号。
// 旧 loginByToken 降级为兜底（新链全失败才试）。
async function ynMintByMainCk(label, key, acc, idx) {
    var all = cmccAll();
    var phones = Object.keys(all).filter(function (k) { return k.charAt(0) !== "_"; });
    var cands;
    if (acc.phoneMask) cands = phones.filter(function (k) { return cmccMaskPhone(k) === acc.phoneMask; });
    else if (idx != null && phones[idx]) cands = [phones[idx]];
    else cands = phones;
    for (var i = 0; i < cands.length; i++) {
        var phone = cands[i];
        var st = all[phone];
        var prevCur = CMCC_CUR;
        CMCC_CUR = phone; // wedEstablish/cmccMint 回存按当前号，防串号
        try {
            var minted = await ynMintYdrz(label, key, acc, st, phone);
            if (minted) return minted;
            minted = await ynMintLoginByToken(label, key, acc, st, phone);
            if (minted) return minted;
        } catch (e) {
            ynLog(label + " 主CK铸造异常 " + cmccMaskPhone(phone) + " " + cmccError(e));
        } finally {
            CMCC_CUR = prevCur;
        }
    }
    return null;
}

function ynShadowMatch(shadow, phone) {
    var a = String(shadow || "").replace(/\D/g, ""), b = String(phone || "").replace(/\D/g, "");
    if (!a || !b) return true;
    return a.slice(0, 3) === b.slice(0, 3) && a.slice(-4) === b.slice(-4);
}
async function ynMintYdrz(label, key, acc, st, phone) {
    async function getYdToken(ck) {
        var res = await $task.fetch({
            url: CMCC_BASE + "/qwhdhub/user/getYDRZToken?targetSourceId=022010",
            method: "GET",
            headers: {
                "Accept": "*/*",
                "Accept-Language": "zh-CN,zh-Hans;q=0.9",
                "Referer": CMCC_BASE + "/",
                "User-Agent": st.h5Ua || CMCC_H5_UA,
                "Cookie": ck
            }
        });
        var j = null;
        try { j = JSON.parse(res.body || ""); } catch (e) {}
        if (!j) return "";
        if (typeof j.data === "string") return j.data;
        if (j.data && typeof j.data === "object") return String(j.data.token || j.data.ydrzToken || j.data.jtToken || "");
        return "";
    }
    var sources = [];
    if (st.h5Cookie) sources.push(["h5Cookie", st.h5Cookie]);
    for (var sIdx = 0; sIdx <= sources.length; sIdx++) {
        var srcName, srcCk;
        if (sIdx < sources.length) {
            srcName = sources[sIdx][0]; srcCk = sources[sIdx][1];
        } else {
            // h5Cookie 缺失/取不到 token 时 wedEstablish 现建会话再取
            try {
                var sess = await wedEstablish(st, CMCC_BASE + "/qwhdhub/qwhdmark/" + (st.activityId || CMCC_ACTIVITY) + "?channelId=" + (st.channelId || CMCC_CHANNEL));
                srcName = "wedEstablish"; srcCk = sess.cookie;
            } catch (e) {
                ynLog(label + " YDRZ wedEstablish 失败 " + cmccMaskPhone(phone) + " " + cmccError(e));
                return null;
            }
        }
        var tok = "";
        try { tok = await getYdToken(srcCk); } catch (e) { ynLog(label + " YDRZ 取token异常 " + srcName + " " + cmccError(e)); }
        if (!tok) { ynLog(label + " YDRZ 取token为空 " + cmccMaskPhone(phone) + " " + srcName); continue; }
        var r = await ynPost(acc.cookie || "", "/sso_unified_auth_jttoken.do", "token=" + encodeURIComponent(tok));
        var ck = acc.cookie || "";
        if (r.setCookie) ck = ynMergeCookie(ck, r.setCookie);
        var authFlag = !!(r.json && (r.json.flag === true || r.json.flag === "true"));
        var sso = await ynPost(ck, "/ssoapi/checkSsoLogin", "");
        if (sso.setCookie) ck = ynMergeCookie(ck, sso.setCookie);
        var flag = !!(sso.json && (sso.json.flag === true || sso.json.flag === "true"));
        var shadow = ynShadowPhone(r.json) || ynShadowPhone(sso.json);
        ynLog(label + " YDRZ铸造 " + cmccMaskPhone(phone) + " " + srcName + " status=" + r.status + " authFlag=" + authFlag + " flag=" + flag + (shadow ? " shadow=" + cmccMaskPhone(shadow) : ""));
        if (shadow && !ynShadowMatch(shadow, phone)) {
            ynLog(label + " YDRZ shadowPhone 与主号不一致，中止防串号");
            return null;
        }
        if (flag) {
            acc.cookie = ck; acc.phoneMask = cmccMaskPhone(phone);
            ynStoreAcc(key, acc);
            return { cookie: ck, flag: true };
        }
    }
    return null;
}

// 旧链兜底：loginByToken 试 appToken/seedToken（此前实测未铸通，保留尝试）
async function ynMintLoginByToken(label, key, acc, st, phone) {
    var tokens = [];
    if (st.appToken) tokens.push(["appToken", st.appToken]);
    try {
        var tk = await seedToken(st, phone);
        if (tk && tk.token) tokens.push(["seedToken", tk.token]);
    } catch (e) {}
    for (var t = 0; t < tokens.length; t++) {
        try {
            var body = "reqUrl=loginJt&funNum=loginByToken&token=" + encodeURIComponent(tokens[t][1]) + "&userInformation=";
            var r = await ynPost(acc.cookie || "", "/actionDispatcher.do?ynrlpd=loginJt", body);
            var ck = acc.cookie || "";
            if (r.setCookie) ck = ynMergeCookie(ck, r.setCookie);
            var sso = await ynPost(ck, "/ssoapi/checkSsoLogin", "");
            var flag = !!(sso.json && (sso.json.flag === true || sso.json.flag === "true"));
            var shadow = ynShadowPhone(r.json) || ynShadowPhone(sso.json);
            ynLog(label + " loginByToken兜底 " + cmccMaskPhone(phone) + " " + tokens[t][0] + " status=" + r.status + " code=" + (r.json && r.json.resultCode) + " flag=" + flag);
            if (shadow && !ynShadowMatch(shadow, phone)) {
                ynLog(label + " loginByToken shadowPhone 与主号不一致，中止防串号");
                return null;
            }
            if (flag) {
                acc.cookie = ck; acc.phoneMask = cmccMaskPhone(phone);
                ynStoreAcc(key, acc);
                return { cookie: ck, flag: true };
            }
        } catch (e) { ynLog(label + " loginByToken兜底异常 " + cmccError(e)); }
    }
    return null;
}

async function ynRunAccount(label, key, acc, idx) {
    var lines = [];
    if (!acc.cookie) { ynNotify(label + " 未抓参", "请打开天天大转盘页面一次抓参"); return; }
    var refreshed = await ynRefreshSession(key, acc);
    var ck = refreshed.cookie;
    ynLog(label + " 保活 flag=" + refreshed.flag);
    if (refreshed.flag === false && (!acc.ynMintAt || Date.now() - Number(acc.ynMintAt) > 20 * 3600 * 1000)) {
        acc.ynMintAt = Date.now();
        var minted = await ynMintByMainCk(label, key, acc, idx);
        if (minted) { ck = minted.cookie; refreshed = minted; }
    }
    var sv = await ynEnsureParams(ck, { constId: acc.constId || "", ipCode: acc.ipCode || "" });

    var sd = await ynAct(ck, "showSignedDays");
    var sdo = (sd.json && sd.json.resultObj) || {};
    var today = String(new Date(Date.now() + 28800000).getUTCDate());
    var signed = Array.isArray(sdo.days) && sdo.days.map(String).indexOf(today) >= 0;
    ynLog(label + " 签到状态 signTimes=" + sdo.signTimes + " todaySigned=" + signed);
    if (!signed) {
        var rt = await ynRiskToken(ck);
        var si = await ynAct(ck, "signIn",
            "&constId=" + encodeURIComponent(sv.constId) +
            "&riskToken=" + encodeURIComponent(rt) +
            "&ipCode=" + encodeURIComponent(sv.ipCode));
        ynLog(label + " signIn status=" + si.status + " code=" + (si.json && si.json.resultCode) + " msg=" + (si.json && si.json.resultMsg));
        if (si.setCookie) { ck = ynMergeCookie(ck, si.setCookie); acc.cookie = ck; ynStoreCookie(key, ck); }
        lines.push(si.json && String(si.json.resultCode) === "0" ? "签到成功" : "签到未成功（" + ((si.json && si.json.resultMsg) || si.status) + "）");
    } else {
        lines.push("今日已签到（累计" + (sdo.signTimes || "?") + "天）");
    }

    var init = await ynAct(ck, "init");
    if (init.setCookie) { ck = ynMergeCookie(ck, init.setCookie); acc.cookie = ck; ynStoreCookie(key, ck); }
    var user = (init.json && init.json.resultObj && init.json.resultObj.user) || {};
    var avail = Number(user.availChance || 0);
    ynLog(label + " availChance=" + avail + " used=" + user.usedChance + " total=" + user.totalChance);
    if (!init.json || String(init.json.resultCode) !== "0" || !init.json.resultObj || !init.json.resultObj.user) {
        ynNotify(label + " 凭证失效", "登录态过期且保活续不上，请在该号打开天天大转盘页面一次刷新");
        return;
    }
    if (avail <= 0) lines.push("今日抽奖次数已用完");
    var wonIds = {};
    ((init.json.resultObj || {}).giftMonList || []).forEach(function (g) { if (g && g.id) wonIds[g.id] = true; });
    var draws = 0;
    while (avail > 0 && draws < 5) {
        var rt2 = await ynRiskToken(ck);
        var body = "inviter=&channel=&means=&constId=" + encodeURIComponent(sv.constId) +
            "&riskToken=" + encodeURIComponent(rt2) +
            "&ipCode=" + encodeURIComponent(sv.ipCode) +
            "&reqUrl=daily2020S2&method=lottery&actCode=1425";
        var r = await ynPost(ck, "/act/action.do", body);
        if (r.setCookie) { ck = ynMergeCookie(ck, r.setCookie); acc.cookie = ck; ynStoreCookie(key, ck); }
        var o = (r.json && r.json.resultObj) || {};
        var giftName = o.giftName || o.prizeName || o.awardName ||
            (o.gift && (o.gift.giftName || o.gift.prizeName)) || "";
        if (!giftName && r.json && String(r.json.resultCode) === "0") {
            var again = await ynAct(ck, "init");
            var won = ((again.json && again.json.resultObj) || {}).giftMonList || [];
            var fresh = won.filter(function (g) { return g && !wonIds[g.id]; });
            fresh.forEach(function (g) { wonIds[g.id] = true; });
            if (fresh.length) giftName = fresh.map(function (g) { return g.giftName; }).filter(Boolean).join("、");
        }
        ynLog(label + " lottery status=" + r.status + " code=" + (r.json && r.json.resultCode) +
            " msg=" + (r.json && r.json.resultMsg) + " gift=" + giftName);
        draws++;
        if (r.json && String(r.json.resultCode) === "0") {
            lines.push("抽中：" + (giftName || o.msg || (r.json && r.json.resultMsg) || "已抽"));
            avail = Number(o.avail != null ? o.avail : avail - 1);
        } else {
            lines.push("抽奖未成功（" + ((r.json && r.json.resultMsg) || r.status) + "）");
            break;
        }
    }
    ynNotify(label + " " + (lines[0] || "运行完成"), lines.slice(1).join("\n"));
}

// 每日打卡后跑全部转盘号（sign 模式 / ynturn 验证模式）
async function ynTurnRunAll() {
    var accounts = ynLoadAccounts();
    var keys = Object.keys(accounts);
    if (!keys.length) { ynNotify("未抓参", "请打开天天大转盘页面一次抓参"); return; }
    ynLog("共 " + keys.length + " 个号");
    for (var i = 0; i < keys.length; i++) {
        try {
            await ynRunAccount("账号" + (i + 1), keys[i], accounts[keys[i]], i);
        } catch (e) {
            ynLog("账号" + (i + 1) + " 异常 " + cmccError(e));
            ynNotify("账号" + (i + 1) + " 运行异常", cmccError(e));
        }
        if (i < keys.length - 1) await cmccSleep(1000);
    }
}

// 保活 cron（ynkeep）：只刷新回存，不签到不抽奖；静默，失效才通知一次（6 小时内同号不重复报）
async function ynKeepAliveAll() {
    var accounts = ynLoadAccounts();
    var keys = Object.keys(accounts);
    if (!keys.length) { ynLog("保活：未抓参，跳过"); return; }
    ynLog("保活共 " + keys.length + " 个号");
    var changed = false;
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i], acc = accounts[key];
        var label = "账号" + (i + 1);
        if (!acc.cookie) { ynLog(label + " 保活跳过：未抓参"); continue; }
        try {
            var before = acc.cookie;
            var refreshed = await ynRefreshSession(key, acc);
            ynLog(label + " 保活 flag=" + refreshed.flag + " cookieUpdated=" + (refreshed.cookie !== before));
            if (refreshed.flag === false) {
                var now = Date.now();
                if (!acc.ynDeadNotifyAt || now - Number(acc.ynDeadNotifyAt) > 6 * 3600 * 1000) {
                    acc.ynDeadNotifyAt = now;
                    changed = true;
                    ynNotify(label + " 凭证失效", "保活续不上，请在该号打开天天大转盘页面一次刷新");
                }
            } else if (refreshed.flag === true && acc.ynDeadNotifyAt) {
                delete acc.ynDeadNotifyAt;
                changed = true;
            }
        } catch (e) {
            ynLog(label + " 保活异常 " + cmccError(e));
        }
        if (i < keys.length - 1) await cmccSleep(1000);
    }
    if (changed) {
        // ynRefreshSession 已回存 cookie，这里只补 ynDeadNotifyAt 标记，别覆盖刚回存的 cookie
        var latest = ynLoadAccounts();
        keys.forEach(function (k) {
            if (!latest[k]) return;
            if (accounts[k].ynDeadNotifyAt) latest[k].ynDeadNotifyAt = accounts[k].ynDeadNotifyAt;
            else delete latest[k].ynDeadNotifyAt;
        });
        ynSaveAccounts(latest);
    }
}

async function cmccTask(opts) {
    var all = cmccAll();
    var keys = Object.keys(all).filter(function (k) { return k.charAt(0) !== "_"; });
    if (!keys.length) keys = ["_pending"];
    if (opts.wedgrabOnly) { await runWedGrabAll(keys); return; }
    if (opts.ynturnOnly) { await ynTurnRunAll(); return; }
    if (opts.ynkeepOnly) { await ynKeepAliveAll(); return; }
    for (var i = 0; i < keys.length; i++) {
        CMCC_CUR = keys[i];
        try { await cmccRunOne(opts); }
        catch (err) {
            var msg = cmccError(err);
            cmccLog("任务失败 " + cmccMaskPhone(keys[i]) + "：" + msg);
            cmccNotify("失败", msg.slice(0, 200));
        }
        if (i < keys.length - 1) await cmccSleep(3000);
    }
    // 天天大转盘并入每日打卡：sign 模式跑完所有移动号后跑转盘全部号（draw/wedgrab/lxword/lxwelfare 的 opts 无 ynTurn，不跑）
    if (opts.ynTurn) {
        try { await ynTurnRunAll(); }
        catch (err) { ynLog("转盘段失败：" + cmccError(err)); ynNotify("运行异常", cmccError(err)); }
    }
}

function cmccRewrite() {
    if (typeof $response !== "undefined" && $response) {
        cmccOnResponse();
        return;
    }
    if (typeof $request !== "undefined" && $request) {
        var url = $request.url || "";
        if (/\/qwhdsso\/appTokenLogin/i.test(url) || /\/biz-orange\/LN\/.+\/autoLogin/i.test(url) || /\/qwhdhub\/api\/diyLxRedPacket\//.test(url) || /h\.app\.coc\.10086\.cn\/lingxi\/api\/v1\/chat/.test(url) || /\/qwhdhub\/api\/diyLxWelfareOfficer\//.test(url) || /dev\.coc\.10086\.cn\/coc3\/coc3-market-activity\/cmpp-manage\/(task\/(insertSignRecord|getTaskList|getTaskSignInfo|visit|accumulateSign)|lottery\/)|\/qwhdhub\/giveprize\/|dev\.coc\.10086\.cn\/coc\/activities\/(growth\/|user\/loginCheck)|qqt\.cmicrwx\.cn\/2016tyjf\/xhmqqthy\//.test(url) || /\/qwhdhub\/diyLottery\/(lotterySafely|period\/remain)\//.test(url) || /\/qwhdhub\/api\/diySaturdayGame\//.test(url)) cmccOnRequestBody();
        else if (/\/qwhdhub\/api\/mark\//.test(url)) cmccOnRequestHeader();
    }
}

if (typeof $request === "undefined" && typeof $response === "undefined") {
    var __opts = { wed: true, games: true, aiTasks: true, gold: false, seed: true, seckill: false, lxword: true, lxwelfare: true, satGame: true, weekendDraw: true, welfare: true, ynTurn: true };
    if (typeof $argument !== "undefined" && $argument && typeof $argument === "object") {
        var __on = function (v, dflt) { return v === undefined || v === null ? dflt : (v !== false && String(v) !== "false"); };
        var __a = Array.isArray($argument) ? { arg4: $argument[0], arg5: $argument[1], arg6: $argument[2], arg7: $argument[3], arg8: $argument[4], arg9: $argument[5], arg15: $argument[6], arg17: $argument[7], arg19: $argument[8], arg20: $argument[9], mode: $argument[10], arg13: $argument[11], arg21: $argument[12] } : $argument;
        if (__a.mode === undefined && typeof __a.arg20 === "string") { __a.mode = __a.arg20; __a.arg20 = undefined; } // v2.4.2 插件 argument 兼容
        if (__a.mode === undefined && typeof __a.arg19 === "string") { __a.mode = __a.arg19; __a.arg19 = undefined; } // v2.4.0 插件 argument 兼容
        if (__a.mode === undefined && typeof __a.arg17 === "string") { __a.mode = __a.arg17; __a.arg17 = undefined; } // v2.3.9 插件 argument 兼容
        if (__a.mode === undefined && typeof __a.arg15 === "string") { __a.mode = __a.arg15; __a.arg15 = undefined; } // 更旧版插件 argument 兼容
        __opts.wed = __on(__a.arg4, true);
        __opts.games = __on(__a.arg5, true);
        __opts.aiTasks = __on(__a.arg6, true);
        __opts.gold = __on(__a.arg7, false);
        __opts.seed = __on(__a.arg8, true);
        __opts.seckill = __on(__a.arg9, false);
        __opts.lxword = __on(__a.arg15, true);
        __opts.lxwelfare = __on(__a.arg17, true);
        __opts.satGame = __on(__a.arg19, true);
        __opts.welfare = __on(__a.arg20, true);
        __opts.weekendDraw = __opts.games;
        __opts.ynTurn = __on(__a.arg13, true); // 天天大转盘开关，旧数组无此位时缺省开
        CMCC_ZHOUZHOU = __on(__a.arg21, true); // 周周有好礼开关，旧数组无此位时缺省开
        if (__a.mode === 'draw') { __opts = { wed:false, games:true, aiTasks:false, gold:false, seed:false, seckill:false, drawOnly:true, satGame: __opts.satGame, weekendDraw: __opts.weekendDraw }; }
        if (__a.mode === 'wedgrab') { __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, wedgrabOnly:true }; }
        if (__a.mode === 'lxword') { __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, lxwordOnly:true }; }
        if (__a.mode === 'lxwelfare') { __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, lxwelfareOnly:true }; }
        if (__a.mode === 'welfare') { __opts = { welfareOnly:true }; }
        if (__a.mode === 'signonly') { __opts = { signOnlyTask:true }; }
        if (__a.mode === 'wed') { __opts = { wedOnly:true }; }
        if (__a.mode === 'games') { __opts = { gamesOnly:true, satGame: __opts.satGame, weekendDraw: __opts.weekendDraw }; }
        if (__a.mode === 'aibean') { __opts = { aibeanOnly:true }; }
        if (__a.mode === 'seed') { __opts = { seedOnly:true }; }
        if (__a.mode === 'zhouzhou') { __opts = { zhouzhouOnly:true }; }
        if (__a.mode === 'ynturn') { __opts = { ynturnOnly:true, ynTurn:true }; }
        if (__a.mode === 'ynkeep') { __opts = { ynkeepOnly:true, ynTurn:true }; }
        if (__a.mode === 'sign') { /* 每日签到也跑周末拓展任务/抽奖（代币任务是每日的），不再关 games */ }
    } else if (typeof $argument !== "undefined" && $argument) {
        var __mode = String($argument);
        if (__mode === "sign") __opts = { wed: false, games: false, aiTasks: false, gold: false, seed: false, seckill: false, ynTurn: true };
        else if (__mode === "wed") __opts = { wedOnly:true };
        else if (__mode === "games") __opts = { gamesOnly:true, satGame:true, weekendDraw:true };
        else if (__mode === "signonly") __opts = { signOnlyTask:true };
        else if (__mode === "aibean") __opts = { aibeanOnly:true };
        else if (__mode === "seed") __opts = { seedOnly:true };
        else if (__mode === "zhouzhou") __opts = { zhouzhouOnly:true };
        else if (__mode === "draw") __opts = { wed:false, games:true, aiTasks:false, gold:false, seed:false, seckill:false, drawOnly:true, satGame:true, weekendDraw:true };
        else if (__mode === "wedgrab") __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, wedgrabOnly:true };
        else if (__mode === "lxword") __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, lxwordOnly:true };
        else if (__mode === "lxwelfare") __opts = { wed:false, games:false, aiTasks:false, gold:false, seed:false, seckill:false, lxwelfareOnly:true };
        else if (__mode === "welfare") __opts = { welfareOnly:true };
        else if (__mode === "ynturn") __opts = { ynturnOnly:true, ynTurn:true };
        else if (__mode === "ynkeep") __opts = { ynkeepOnly:true, ynTurn:true };
    }
    cmccTask(__opts).catch(function (err) {
        cmccLog("任务失败：" + cmccError(err));
    }).then(function () { $done(); }, function () { $done(); });
} else {
    try { cmccRewrite(); } catch (e) { cmccLog("CK 捕获失败：" + cmccError(e)); }
    $done({});
}
