// 抖音极速版抓参 · 记录任务页请求路径/体，判断签到/宝箱/金币接口能否脚本化
// store: douyin_lite_paths / douyin_lite_bodies（各保留50条，敏感参数已脱敏）
var PATHS_KEY = 'douyin_lite_paths';
var BODIES_KEY = 'douyin_lite_bodies';
var NOTIFY_KEY = 'douyin_lite_notify_at';

function store() {
  if (typeof $persistentStore !== 'undefined') return $persistentStore;
  return null;
}
function readArr(key) {
  try {
    var v = store() ? store().read(key) : null;
    var a = v ? JSON.parse(v) : [];
    return Array.isArray(a) ? a : [];
  } catch (e) { return []; }
}
function writeArr(key, arr) {
  if (store()) store().write(JSON.stringify(arr.slice(-50)), key);
}
function notify(title, sub, body) {
  if (typeof $notification !== 'undefined') $notification.post(title, sub, body);
  else if (typeof $notify !== 'undefined') $notify(title, sub, body);
}
function redact(s) {
  return String(s || '')
    .replace(/((?:token|cookie|sign|signature|session|password|phone|mobile|uid|user_id|device_id|iid|cdid|openudid|idfa|idfv)[^=&]*=)[^&]*/gi, '$1***')
    .replace(/("(?:token|cookie|sign|signature|session|password|phone|mobile|uid|user_id|device_id|iid|cdid|openudid|idfa|idfv)[^"]*"\s*:\s*")[^"]*/gi, '$1***');
}

if (typeof $request === 'undefined' || !$request || !$request.url) {
  var paths = readArr(PATHS_KEY);
  var bodies = readArr(BODIES_KEY);
  var msg = '已抓路径 ' + paths.length + ' 条，请求体 ' + bodies.length + ' 条';
  console.log('[抖音极速版抓参] ' + msg);
  notify('抖音极速版抓参', paths.length ? '已抓到请求' : '还没抓到', msg + (paths.length ? '' : '，打开赚钱/任务页再试'));
  $done({});
} else {
  var url = String($request.url);
  var m = url.match(/^https:\/\/([^\/]+)(\/[^?]*)/);
  var host = m ? m[1] : '';
  var path = m ? m[2] : url.split('?')[0];
  var method = String($request.method || 'GET').toUpperCase();
  var entry = method + ' ' + host + path;
  var paths2 = readArr(PATHS_KEY);
  paths2.push(entry);
  writeArr(PATHS_KEY, paths2);
  var body = $request.body ? redact(String($request.body)).slice(0, 500) : '';
  if (body) {
    var bodies2 = readArr(BODIES_KEY);
    bodies2.push(entry + ' body=' + body);
    writeArr(BODIES_KEY, bodies2);
  }
  console.log('[抖音极速版抓参] ' + entry);
  var now = Date.now();
  var last = 0;
  try { last = parseInt(store().read(NOTIFY_KEY) || '0', 10) || 0; } catch (e) {}
  if (now - last > 60000) {
    if (store()) store().write(String(now), NOTIFY_KEY);
    notify('抖音极速版抓参', '抓到任务请求', entry + '（累计 ' + Math.min(paths2.length, 50) + ' 条）');
  }
  $done({});
}
