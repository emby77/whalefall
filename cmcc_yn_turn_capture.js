const req = typeof $request !== 'undefined' ? $request : null;
if (req) {
  const u = req.url || '';
  if (/wap\.yn\.10086\.cn/.test(u)) {
    const h = req.headers || {};
    const ck = h.Cookie || h.cookie || '';
    if (ck) $persistentStore.write(ck, 'cmcc_yn_turn_cookie');
    let paths = [];
    try { paths = JSON.parse($persistentStore.read('cmcc_yn_turn_paths') || '[]'); } catch (e) {}
    const entry = (req.method || 'GET') + ' ' + u.split('?')[0].replace('https://wap.yn.10086.cn', '');
    if (!paths.includes(entry)) { paths.push(entry); $persistentStore.write(JSON.stringify(paths.slice(-50)), 'cmcc_yn_turn_paths'); }
    console.log('[YN] ' + entry);
  }
} else {
  const saved = $persistentStore.read('cmcc_yn_turn_cookie');
  $notification.post('天天大转盘', saved ? '已抓参' : '未抓参', saved ? '凭证已保存' : '请打开天天大转盘页面一次抓参');
}
$done({});
