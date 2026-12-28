// 云南移动天天大转盘 自动签到+抽奖 · Loon 版
// 凭证来自抓参脚本 cmcc_yn_turn_capture.js（store: cmcc_yn_turn_cookie / cmcc_yn_turn_bodies）
const BASE = 'https://wap.yn.10086.cn';
const PAGE = BASE + '/act2020/act/1425turn/index?actCode=1425';
const ck = $persistentStore.read('cmcc_yn_turn_cookie') || '';

function notify(sub, body) { $notification.post('天天大转盘', sub, body || ''); }
function log(s) { console.log('[天天大转盘] ' + s); }

function sessionVals() {
  // constId/ipCode 从抓参记录的 lottery 请求体里取（页面会话值，可能过期）
  try {
    const bodies = JSON.parse($persistentStore.read('cmcc_yn_turn_bodies') || '[]');
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = String(bodies[i]);
      const c = b.match(/constId=([^&"]+)/), p = b.match(/ipCode=([^&"]+)/);
      if (c && p) return { constId: decodeURIComponent(c[1]), ipCode: decodeURIComponent(p[1]) };
    }
  } catch (e) {}
  return { constId: '', ipCode: '' };
}

function post(path, body) {
  return new Promise(resolve => {
    $httpClient.post({
      url: BASE + path,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': ck,
        'Referer': PAGE,
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15'
      },
      body: body, timeout: 15000, 'auto-cookie': false
    }, (err, resp, data) => {
      let json = null;
      try { json = JSON.parse(data || ''); } catch (e) {}
      resolve({ status: resp && resp.status, json: json, raw: String(data || '').slice(0, 300) });
    });
  });
}
const act = (method, extra) =>
  post('/act/action.do', 'reqUrl=daily2020S2&method=' + method + '&actCode=1425' + (extra || ''));

async function riskToken() {
  const r = await post('/act/risk/generate.do', '');
  return (r.json && r.json.resultObj) || '';
}

(async () => {
  const lines = [];
  try {
    if (!ck) { notify('未抓参', '请打开天天大转盘页面一次抓参'); $done({}); return; }
    const sv = sessionVals();

    // 签到状态
    const sd = await act('showSignedDays');
    const sdo = (sd.json && sd.json.resultObj) || {};
    const today = String(new Date(Date.now() + 28800000).getUTCDate());
    const signed = Array.isArray(sdo.days) && sdo.days.map(String).includes(today);
    log('签到状态 signTimes=' + sdo.signTimes + ' days=' + JSON.stringify(sdo.days) + ' todaySigned=' + signed);
    if (!signed) {
      const rt = await riskToken();
      const si = await act('signIn',
        '&constId=' + encodeURIComponent(sv.constId) +
        '&riskToken=' + encodeURIComponent(rt) +
        '&ipCode=' + encodeURIComponent(sv.ipCode));
      log('signIn status=' + si.status + ' code=' + (si.json && si.json.resultCode) + ' msg=' + (si.json && si.json.resultMsg));
      lines.push(si.json && String(si.json.resultCode) === '0' ? '签到成功' : '签到未成功（' + ((si.json && si.json.resultMsg) || si.status) + '）');
    } else {
      lines.push('今日已签到（累计' + (sdo.signTimes || '?') + '天）');
    }

    // 抽奖次数
    const init = await act('init');
    const user = (init.json && init.json.resultObj && init.json.resultObj.user) || {};
    let avail = Number(user.availChance || 0);
    log('availChance=' + avail + ' used=' + user.usedChance + ' total=' + user.totalChance);
    if (!init.json || String(init.json.resultCode) !== '0') {
      notify('查询失败', '凭证可能失效，请打开天天大转盘页面重新抓参');
      $done({}); return;
    }
    if (avail <= 0) {
      lines.push('今日抽奖次数已用完');
    }
    let draws = 0;
    while (avail > 0 && draws < 5) {
      const rt = await riskToken();
      const body = 'inviter=&channel=&means=&constId=' + encodeURIComponent(sv.constId) +
        '&riskToken=' + encodeURIComponent(rt) +
        '&ipCode=' + encodeURIComponent(sv.ipCode) +
        '&reqUrl=daily2020S2&method=lottery&actCode=1425';
      const r = await post('/act/action.do', body);
      const o = (r.json && r.json.resultObj) || {};
      log('lottery status=' + r.status + ' code=' + (r.json && r.json.resultCode) +
          ' msg=' + (r.json && r.json.resultMsg) + ' gift=' + (o.giftName || o.prizeName || ''));
      draws++;
      if (r.json && String(r.json.resultCode) === '0') {
        lines.push('抽奖：' + (o.giftName || o.prizeName || o.msg || '已抽'));
        avail = Number(o.avail != null ? o.avail : avail - 1);
      } else {
        lines.push('抽奖未成功（' + ((r.json && r.json.resultMsg) || r.status) + '）');
        break;
      }
    }
    notify(lines[0] || '运行完成', lines.slice(1).join('\n'));
  } catch (e) {
    log('异常 ' + e);
    notify('运行异常', String(e));
  }
  $done({});
})();
