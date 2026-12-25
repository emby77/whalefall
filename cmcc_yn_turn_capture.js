const u=$request.url||'';
if(/wap\.yn\.10086\.cn/.test(u)){
  const h=$request.headers||{};
  const ck=h.Cookie||h.cookie||'';
  if(ck){$persistentStore.write(ck,'cmcc_yn_turn_cookie');$notification.post('天天大转盘','抓参完成','凭证已保存');}
  console.log('[YN] '+u.split('?')[0]);
}
$done({});
