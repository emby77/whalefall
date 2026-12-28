const req = typeof $request !== 'undefined' ? $request : null;
if (req) {
  const u = req.url || '';
  if (/wap\.yn\.10086\.cn/.test(u)) {
    const h = req.headers || {};
    const ck = h.Cookie || h.cookie || '';
    if (ck) { $persistentStore.write(ck, 'cmcc_yn_turn_cookie'); $notification.post('天天大转盘', '抓参完成', '凭证已保存'); }
    console.log('[YN] ' + u.split('?')[0]);
  }
} else {
  const saved = $persistentStore.read('cmcc_yn_turn_cookie');
  $notification.post('天天大转盘', saved ? '已抓参' : '未抓参', saved ? '凭证已保存，待写自动抽奖' : '请打开天天大转盘页面一次抓参');
}
$done({});
