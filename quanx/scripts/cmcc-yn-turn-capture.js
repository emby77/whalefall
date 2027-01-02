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
// 云南移动天天大转盘抓参 · 多账号（按 yn_cid 哈希区分，存 cmcc_yn_turn_accounts）
function ynHash(s) {
  let h1 = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = ((h2 * 33) ^ c) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
function ynCookieVal(ck, name) {
  const parts = String(ck || '').split(';');
  for (const p of parts) {
    const i = p.indexOf('=');
    if (i > 0 && p.slice(0, i).trim() === name) return p.slice(i + 1).trim();
  }
  return '';
}
function ynAccountKey(ck) {
  const id = ynCookieVal(ck, 'yn_cid') || ynCookieVal(ck, 'gdp_user_id') ||
    ynCookieVal(ck, 'JSESSIONID') || ynCookieVal(ck, 'SESSION') || '';
  // 无身份 cookie 时用整串 cookie 哈希兜底，不再静默丢弃抓参（旧版 key='' 什么都不存）
  return id ? ynHash(id) : (ck ? ynHash(ck) : '');
}
function ynLoadAccounts() {
  try {
    const o = JSON.parse($persistentStore.read('cmcc_yn_turn_accounts') || '{}');
    return o && typeof o === 'object' ? o : {};
  } catch (e) { return {}; }
}
function ynMigrate(accounts) {
  // 兼容旧单账号：cmcc_yn_turn_cookie 迁为第一个账号
  if (Object.keys(accounts).length) return accounts;
  const old = $persistentStore.read('cmcc_yn_turn_cookie') || '';
  if (!old) return accounts;
  const key = ynAccountKey(old) || 'legacy';
  let constId = '', ipCode = '';
  try {
    const bodies = JSON.parse($persistentStore.read('cmcc_yn_turn_bodies') || '[]');
    for (let i = bodies.length - 1; i >= 0; i--) {
      const c = String(bodies[i]).match(/constId=([^&"]+)/), p = String(bodies[i]).match(/ipCode=([^&"]+)/);
      if (c && p) { constId = decodeURIComponent(c[1]); ipCode = decodeURIComponent(p[1]); break; }
    }
  } catch (e) {}
  accounts[key] = { cookie: old, constId: constId, ipCode: ipCode, updatedAt: Date.now() };
  $persistentStore.write(JSON.stringify(accounts), 'cmcc_yn_turn_accounts');
  return accounts;
}


// 把 Set-Cookie（字符串或数组）或另一串 Cookie 合并进 ck：同名字段新值覆盖，其余字段保留不丢（保活缓存）
function ynMergeCookie(ck, setCookie) {
  const map = {}, order = [];
  const put = (k, v) => {
    if (!k) return;
    if (v === '') { delete map[k]; return; }
    if (!(k in map)) order.push(k);
    map[k] = v;
  };
  String(ck || '').split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) put(part.slice(0, i).trim(), part.slice(i + 1).trim());
  });
  const list = Array.isArray(setCookie) ? setCookie : (setCookie ? [setCookie] : []);
  list.forEach(sc => {
    String(sc).split(/,(?=\s*[^;,=]+=[^;,]*)/).forEach(one => {
      const first = one.split(';')[0];
      const i = first.indexOf('=');
      if (i > 0) put(first.slice(0, i).trim(), first.slice(i + 1).trim());
    });
  });
  return order.filter(k => k in map).map(k => k + '=' + map[k]).join('; ');
}
function ynSetCookieOf(headers) {
  const h = headers || {};
  return h['Set-Cookie'] || h['set-cookie'] || h['Set-cookie'] || '';
}

const req = typeof $request !== 'undefined' ? $request : null;
const resp = typeof $response !== 'undefined' ? $response : null;
if (resp && req && /wap\.yn\.10086\.cn/.test(req.url || '')) {
  // 响应 Set-Cookie 合并回对应账号（按请求 cookie 的 yn_cid 定位），不覆盖丢字段
  const sc = ynSetCookieOf(resp.headers);
  if (sc) {
    const h = req.headers || {};
    const ck = h.Cookie || h.cookie || '';
    const accounts = ynMigrate(ynLoadAccounts());
    let key = ck ? ynAccountKey(ck) : '';
    if (key && accounts[key]) {
      const merged = ynMergeCookie(accounts[key].cookie || ck, sc);
      if (merged !== accounts[key].cookie) {
        accounts[key].cookie = merged;
        accounts[key].updatedAt = Date.now();
        $persistentStore.write(JSON.stringify(accounts), 'cmcc_yn_turn_accounts');
        console.log('[YN] set-cookie merged account ' + (Object.keys(accounts).indexOf(key) + 1));
      }
    }
  }
} else if (req) {
  const u = req.url || '';
  if (/wap\.yn\.10086\.cn/.test(u)) {
    const h = req.headers || {};
    const ck = h.Cookie || h.cookie || '';
    const accounts = ynMigrate(ynLoadAccounts());
    let key = ck ? ynAccountKey(ck) : '';
    let isNew = false;
    if (ck && key) {
      isNew = !accounts[key];
      const prev = accounts[key] || {};
      accounts[key] = {
        cookie: ynMergeCookie(prev.cookie || '', ck),
        constId: prev.constId || '',
        ipCode: prev.ipCode || '',
        updatedAt: Date.now()
      };
      $persistentStore.write(accounts[key].cookie, 'cmcc_yn_turn_cookie');
    }
    // lottery/signIn 请求体里的 constId/ipCode 记到该账号
    if ((req.body && /constId=/.test(String(req.body))) || /constId=/.test(u)) { const src = String(req.body || '') + '&' + u;
      const c = String(req.body).match(/constId=([^&"]+)/), p = String(req.body).match(/ipCode=([^&"]+)/);
      if (key && accounts[key] && (c || p)) {
        if (c) accounts[key].constId = decodeURIComponent(c[1]);
        if (p) accounts[key].ipCode = decodeURIComponent(p[1]);
        accounts[key].updatedAt = Date.now();
      }
    }
    if (ck && key) {
      $persistentStore.write(JSON.stringify(accounts), 'cmcc_yn_turn_accounts');
      const n = Object.keys(accounts).length;
      if (isNew) $notification.post('天天大转盘', '抓参完成', '已抓 ' + n + ' 个号');
      console.log('[YN] account ' + (Object.keys(accounts).indexOf(key) + 1) + '/' + n + (isNew ? ' new' : ''));
    }
    let paths = [];
    try { paths = JSON.parse($persistentStore.read('cmcc_yn_turn_paths') || '[]'); } catch (e) {}
    const entry = (req.method || 'GET') + ' ' + u.split('?')[0].replace('https://wap.yn.10086.cn', '');
    if (!paths.includes(entry)) { paths.push(entry); $persistentStore.write(JSON.stringify(paths.slice(-50)), 'cmcc_yn_turn_paths'); }
    if (/action\.do|actionDispatcher|actCheck/.test(u) && req.body) {
      let bodies = [];
      try { bodies = JSON.parse($persistentStore.read('cmcc_yn_turn_bodies') || '[]'); } catch (e) {}
      const b = entry + ' body=' + String(req.body).slice(0, 500);
      if (!bodies.includes(b)) { bodies.push(b); $persistentStore.write(JSON.stringify(bodies.slice(-20)), 'cmcc_yn_turn_bodies'); }
    }
  }
} else {
  const accounts = ynMigrate(ynLoadAccounts());
  const n = Object.keys(accounts).length;
  $notification.post('天天大转盘', n ? '已抓参' : '未抓参',
    n ? '已抓 ' + n + ' 个号' : '请打开天天大转盘页面一次抓参');
}
$done({});
