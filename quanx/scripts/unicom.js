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
// 中国联通签到+活动 —— Loon 多账号脚本 v1.2.1
// 来源: 上游 xiaotaiye88/qx-jd-scripts unicom10010.js（签到/月签/任务/通通乡村/onLine续期）
//       aliezencore/qingLongScripts china-unicom/chinaUnicom.py v1.0.5（天天领现金/联通祝福/权益超市/话费券）
//       KevinMX/AutoSignMachine（签到加流量 addFlow stepflag）
// 抓参: 打开中国联通 App 首页/签到页一次（onLine.htm + activity/act 域名 Cookie），多号依次登录重复。
// 抓包校准 2027-01-02 (3851): onLine.htm 请求含 token_online/reqtime, 响应 code=0 含 token_online+ecs_token+t3_token; App 版本 iphone_c@12.1300; openPlatLineNew/uphone getTokenByTicket 入口实证。3852 无联通请求。活动提交接口本次未出现。
// v1.1.5 青龙全量移植: 云盘/安全管家/爱听/阅读/沃云手机/区域专区/会员中心积分（纯JS AES/HMAC）。未验证: 全部接口未经真机运行验证。
var H5UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.1300}";
var APPUA = "ChinaUnicom4.x/12.13 (com.chinaunicom.mobilebusiness; build:26; iOS 17.0.0) Alamofire/4.7.3 unicom{version:iphone_c@12.1300}";
var SIGN_REF = "https://img.client.10010.com/SigininApp/index.html?cdncachetime=2994640&channel=";
var K_ACCOUNTS = "unicom10010_accounts"; // 与上游同键，旧抓参直接沿用
function pget(k){var v=null;try{v=$persistentStore.read(k);}catch(e){}if(v==null||v===""){try{var w=$prefs.valueForKey(k);if(w&&String(w).length>60)v=w;}catch(e){}}return v;}
function pset(k,v){v=String(v);try{$prefs.setValueForKey(v,k);}catch(e){}try{$persistentStore.write(v,k);}catch(e){}}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function notify(t,s,b){try{if(typeof $notification!=="undefined")$notification.post(t,s,b);else if(typeof $notify==="function")$notify(t,s,b);}catch(e){}}
function log(m){console.log("[unicom] "+m);}
function headerOf(h,n){n=n.toLowerCase();for(var k in (h||{}))if(k.toLowerCase()===n)return h[k];return "";}
function parseCk(s){var m={};String(s||"").split(";").forEach(function(p){var i=p.indexOf("=");if(i>0)m[p.slice(0,i).trim()]=p.slice(i+1).trim();});return m;}
function serCk(m){return Object.keys(m).map(function(k){return k+"="+m[k];}).join("; ");}
function mergeCk(base,sc){var m=parseCk(base);var items=Array.isArray(sc)?sc:String(sc||"").split(/,\s*(?=[^;\s=]+=[^;]*)/);items.forEach(function(it){var f=String(it).split(";")[0],i=f.indexOf("=");if(i>0){var n=f.slice(0,i).trim(),v=f.slice(i+1).trim();if(n&&v!=="deleted")m[n]=v;}});return serCk(m);}
function ckVal(s,n){return parseCk(s)[n]||"";}
function acctId(ck){return ckVal(ck,"c_mobile")||ckVal(ck,"u_account")||ckVal(ck,"c_id")||"";}
function mask(s){s=String(s||"");return /^1\d{10}$/.test(s)?s.slice(0,3)+"****"+s.slice(7):(s||"未知账号");}
function randStr(n,chars){chars=chars||"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";var s="";for(var i=0;i<n;i++)s+=chars[Math.floor(Math.random()*chars.length)];return s;}
function b64encode(str){var c="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";var bytes=[];for(var i=0;i<str.length;i++){var ch=str.charCodeAt(i);if(ch<128)bytes.push(ch);else if(ch<2048){bytes.push(192|(ch>>6),128|(ch&63));}else{bytes.push(224|(ch>>12),128|((ch>>6)&63),128|(ch&63));}}var out="";for(var j=0;j<bytes.length;j+=3){var a=bytes[j],b=j+1<bytes.length?bytes[j+1]:0,d=j+2<bytes.length?bytes[j+2]:0;out+=c[a>>2]+c[((a&3)<<4)|(b>>4)]+(j+1<bytes.length?c[((b&15)<<2)|(d>>6)]:"=")+(j+2<bytes.length?c[d&63]:"=");}return out;}
function b64decodeToStr(s){s=String(s||"").replace(/-/g,"+").replace(/_/g,"/").replace(/[^A-Za-z0-9+/=]/g,"");while(s.length%4)s+="=";var c="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";var bytes=[];for(var i=0;i<s.length;i+=4){var n=(c.indexOf(s[i])<<18)|(c.indexOf(s[i+1])<<12)|((s[i+2]==="="?0:c.indexOf(s[i+2]))<<6)|(s[i+3]==="="?0:c.indexOf(s[i+3]));bytes.push((n>>16)&255);if(s[i+2]!=="=")bytes.push((n>>8)&255);if(s[i+3]!=="=")bytes.push(n&255);}var out="";for(var j=0;j<bytes.length;){var b=bytes[j++];if(b<128)out+=String.fromCharCode(b);else if(b>191&&b<224)out+=String.fromCharCode(((b&31)<<6)|(bytes[j++]&63));else out+=String.fromCharCode(((b&15)<<12)|((bytes[j++]&63)<<6)|(bytes[j++]&63));}return out;}
// ---- MD5 / SHA256 / HMAC（联通祝福、权益超市签名用）----
function md5hex(input){function rl(n,c){return (n<<c)|(n>>>(32-c));}function add(x,y){var l=(x&65535)+(y&65535);return (((x>>16)+(y>>16)+(l>>16))<<16)|(l&65535);}var bytes=[];for(var i=0;i<input.length;i++){var ch=input.charCodeAt(i);if(ch<128)bytes.push(ch);else if(ch<2048)bytes.push(192|(ch>>6),128|(ch&63));else bytes.push(224|(ch>>12),128|((ch>>6)&63),128|(ch&63));}var origLen=bytes.length;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);var bits=origLen*8;for(var b=0;b<8;b++)bytes.push(Math.floor(bits/Math.pow(2,b*8))%256);var S=[7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];var K=[];for(var k=0;k<64;k++)K[k]=Math.floor(Math.abs(Math.sin(k+1))*4294967296);var a0=1732584193,b0=-271733879,c0=-1732584194,d0=271733878;for(var off=0;off<bytes.length;off+=64){var M=[];for(var j=0;j<16;j++)M[j]=bytes[off+j*4]|(bytes[off+j*4+1]<<8)|(bytes[off+j*4+2]<<16)|(bytes[off+j*4+3]<<24);var A=a0,B=b0,C=c0,D=d0;for(var t=0;t<64;t++){var F,g;if(t<16){F=(B&C)|(~B&D);g=t;}else if(t<32){F=(D&B)|(~D&C);g=(5*t+1)%16;}else if(t<48){F=B^C^D;g=(3*t+5)%16;}else{F=C^(B|~D);g=(7*t)%16;}var tmp=D;D=C;C=B;B=add(B,rl(add(add(A,F),add(K[t],M[g])),S[t]));A=tmp;}a0=add(a0,A);b0=add(b0,B);c0=add(c0,C);d0=add(d0,D);}function hex(n){var s="";for(var i=0;i<4;i++){var v=(n>>(i*8))&255;s+=(v<16?"0":"")+v.toString(16);}return s;}return hex(a0)+hex(b0)+hex(c0)+hex(d0);}
function sha256bytes(input){var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];var bytes=typeof input==="string"?utf8(input):input.slice();var bitLen=bytes.length*8;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);for(var i=7;i>=0;i--)bytes.push(Math.floor(bitLen/Math.pow(2,i*8))%256);function rr(x,n){return (x>>>n)|(x<<(32-n));}for(var off=0;off<bytes.length;off+=64){var w=[];for(var t=0;t<16;t++)w[t]=(bytes[off+t*4]<<24)|(bytes[off+t*4+1]<<16)|(bytes[off+t*4+2]<<8)|bytes[off+t*4+3];for(t=16;t<64;t++){var s0=rr(w[t-15],7)^rr(w[t-15],18)^(w[t-15]>>>3);var s1=rr(w[t-2],17)^rr(w[t-2],19)^(w[t-2]>>>10);w[t]=(w[t-16]+s0+w[t-7]+s1)|0;}var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];for(t=0;t<64;t++){var S1=rr(e,6)^rr(e,11)^rr(e,25);var ch=(e&f)^(~e&g);var t1=(h+S1+ch+K[t]+w[t])|0;var S0=rr(a,2)^rr(a,13)^rr(a,22);var maj=(a&b)^(a&c)^(b&c);var t2=(S0+maj)|0;h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;}H=[(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];}var out=[];H.forEach(function(n){out.push((n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255);});return out;}
function utf8(s){var b=[];for(var i=0;i<s.length;i++){var ch=s.charCodeAt(i);if(ch<128)b.push(ch);else if(ch<2048)b.push(192|(ch>>6),128|(ch&63));else b.push(224|(ch>>12),128|((ch>>6)&63),128|(ch&63));}return b;}
function hmacSha256B64(key,msg){var k=utf8(key);if(k.length>64)k=sha256bytes(k);while(k.length<64)k.push(0);var ipad=k.map(function(x){return x^54;}),opad=k.map(function(x){return x^92;});var inner=sha256bytes(ipad.concat(utf8(msg)));var outer=sha256bytes(opad.concat(inner));var bin="";outer.forEach(function(x){bin+=String.fromCharCode(x);});return b64encode(bin);}
// ---- 账号存储（兼容上游 unicom10010_accounts）----
function loadAccounts(){var list=[];try{var raw=pget(K_ACCOUNTS);var p=typeof raw==="string"?JSON.parse(raw||"[]"):raw;if(Array.isArray(p))list=p;else if(p&&typeof p==="object")list=Object.keys(p).map(function(k){var a=p[k];if(typeof a==="string")a={cookie:a};a=a||{};if(!a.id)a.id=k;return a;});else if(typeof raw==="string"&&raw.indexOf("ecs_token=")>=0)list=[{id:"default",cookie:raw}];}catch(e){}return list.filter(function(a){return a&&(a.cookie||a.onlineBody);});}
function saveAccounts(list){pset(K_ACCOUNTS,JSON.stringify(list));}
function upsert(patch){var list=loadAccounts();var id=patch.id||acctId(patch.cookie||"");var tok=ckVal(patch.cookie||"","ecs_token");var t=null;list.forEach(function(a){if(!t&&id&&a.id===id)t=a;});if(!t&&tok)list.forEach(function(a){if(!t&&ckVal(a.cookie||"","ecs_token")===tok)t=a;});if(!t&&!id)t=list.filter(function(a){return a.id==="default";})[0]||(list.length===1?list[0]:null);var isNew=!t;if(!t){t={id:id||"default",cookie:"",onlineUrl:"",onlineBody:"",appUa:"",imei:""};list.push(t);}if(patch.cookie)t.cookie=mergeCk(t.cookie||"",patch.cookie.split(";"));var rid=acctId(t.cookie||"")||id;if(rid){t.id=rid;t.name=mask(rid);}["onlineUrl","onlineBody","appUa","imei"].forEach(function(f){if(patch[f])t[f]=patch[f];});t.updatedAt=Date.now();saveAccounts(list);return {acct:t,isNew:isNew,total:list.length};}
// ---- HTTP（Loon $httpClient，兼容 $task.fetch）----
function http(opts){return new Promise(function(resolve,reject){var done=function(err,resp,body){if(err)reject(err);else resolve({status:(resp&&(resp.status||resp.statusCode))||0,headers:(resp&&resp.headers)||{},body:typeof body==="string"?body:((resp&&resp.body)||"")});};try{if(typeof $httpClient!=="undefined"){var m=(opts.method||"GET").toLowerCase();$httpClient[m]({url:opts.url,headers:opts.headers||{},body:opts.body||"",timeout:30000,"auto-redirect":!opts.noRedirect},done);}else{$task.fetch(opts).then(function(r){resolve({status:r.statusCode||r.status||0,headers:r.headers||{},body:r.body||""});},reject);}}catch(e){reject(e);}});}
async function httpJson(opts){var r=await http(opts);var d;try{d=JSON.parse(r.body);}catch(e){d={__raw:String(r.body||"").slice(0,200)};}return {resp:r,data:d};}
function actHeaders(ck){return {"User-Agent":H5UA,"Accept":"application/json, text/plain, */*","Origin":"https://img.client.10010.com","Referer":SIGN_REF,"Cookie":ck};}
// ---- onLine 续期（上游）----
async function refreshOnline(acct){if(!acct.onlineBody)return;var url=acct.onlineUrl||"https://loginxx.10010.com/mobileService/onLine.htm";var body=acct.onlineBody.replace(/(^|&)reqtime=\d+/,"$1reqtime="+Date.now());try{var r=await httpJson({url:url,method:"POST",headers:{"User-Agent":acct.appUa||APPUA,"Accept":"*/*","Content-Type":"application/x-www-form-urlencoded","Cookie":acct.cookie||""},body:body});var sc=headerOf(r.resp.headers,"set-cookie");if(sc)acct.cookie=mergeCk(acct.cookie||"",sc);if(r.data&&String(r.data.code)==="0"){if(r.data.ecs_token)acct.cookie=mergeCk(acct.cookie||"",["ecs_token="+r.data.ecs_token]);if(r.data.t3_token)acct.cookie=mergeCk(acct.cookie||"",["t3_token="+r.data.t3_token]);}if(r.data&&Array.isArray(r.data.list))acct.proNames=r.data.list.map(function(c){return c&&c.proName?String(c.proName):"";}).filter(Boolean);if(r.data&&String(r.data.code)==="0"&&r.data.token_online)acct.onlineBody=body.replace(/(^|&)token_online=[^&]*/,"$1token_online="+encodeURIComponent(r.data.token_online));}catch(e){log("onLine续期失败 "+e);}}
// ---- openPlatLineNew 换 ticket（青龙版）----
async function openPlat(acct,toUrl){try{var r=await http({url:"https://m.client.10010.com/mobileService/openPlatform/openPlatLineNew.htm?to_url="+encodeURIComponent(toUrl),method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":acct.cookie}});var loc=headerOf(r.headers,"location");if(!loc)return null;var tm=loc.match(/[?&]ticket=([^&]+)/),ty=loc.match(/[?&]type=([^&]+)/);return tm?{ticket:decodeURIComponent(tm[1]),type:ty?decodeURIComponent(ty[1]):"",loc:loc}:null;}catch(e){return null;}}
// ---- 每日签到/月签礼/签到任务（上游）----
async function signFlow(acct,lines){var q="https://activity.10010.com/sixPalaceGridTurntableLottery/signin/getContinuous?taskId=&channel=shouye&imei="+encodeURIComponent(acct.imei||"");var cont=(await httpJson({url:q,method:"GET",headers:actHeaders(acct.cookie)})).data;if(!cont||cont.code!=="0000"){lines.push("签到:Cookie可能失效("+(cont&&(cont.desc||cont.msg||cont.code)||"异常")+")，打开联通App刷新");return false;}var d=cont.data||{};var txt="今日已签";if(d.todayIsSignIn!=="y"){var sr=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/signin/daySign",method:"POST",headers:actHeaders(acct.cookie),body:""})).data;if(!sr||sr.code!=="0000"){var fb=(await httpJson({url:"https://act.10010.com/SigninApp/signin/daySign",method:"POST",headers:actHeaders(acct.cookie),body:""})).data;if(fb&&(fb.code==="0000"||fb.status==="0000"))sr=fb;}txt=sr&&(sr.code==="0000"||sr.status==="0000")?("签到成功"+(sr.data&&(sr.data.prizeName||sr.data.prizeCount)?"("+ (sr.data.prizeName||sr.data.prizeCount)+")":"")):("签到失败("+(sr&&(sr.desc||sr.msg||sr.code)||"未知")+")");}var integral="";try{var ig=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/signin/getIntegral",method:"GET",headers:actHeaders(acct.cookie)})).data;if(ig&&ig.code==="0000"&&ig.data)integral=ig.data.integralTotal;}catch(e){}lines.push(txt+((d.continueCountCur||d.continueCount)?" 连签"+(d.continueCountCur||d.continueCount)+"天":"")+(integral!==""&&integral!==undefined?" 积分"+integral:""));return true;}
async function monthSign(acct,lines){var res=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/floor/getMonthSign",method:"GET",headers:actHeaders(acct.cookie)})).data;if(!res||res.code!=="0000")return;var claimed=[];var list=(res.data&&res.data.taskList)||[];for(var i=0;i<list.length;i++){var it=list[i];if(String(it.taskStatus)==="1"&&it.taskId&&it.id){var rw=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/task/getTaskReward?taskId="+encodeURIComponent(it.taskId)+"&taskType=30&id="+encodeURIComponent(it.id),method:"GET",headers:actHeaders(acct.cookie)})).data;if(rw&&rw.code==="0000"&&rw.data)claimed.push((it.taskName||"月签礼")+":"+((rw.data.prizeName||"")+(rw.data.prizeNameRed||rw.data.prizeCount||"")||"已领取"));}}if(claimed.length)lines.push("月签有礼:"+claimed.join(","));}
async function dailyTasks(acct,lines){var map={};for(var ti=0;ti<2;ti++){try{var data=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/task/taskList?type="+ti,method:"GET",headers:actHeaders(acct.cookie)})).data;if(data&&data.code==="0000"&&data.data&&Array.isArray(data.data.taskList))data.data.taskList.forEach(function(t){if(t&&t.id)map[t.id]=t;});}catch(e){}}var tasks=Object.keys(map).map(function(k){return map[k];});if(!tasks.length)return;var rewards=[],done=0,external=[];for(var i=0;i<tasks.length;i++){var task=tasks[i],state=String(task.taskState||"");if(state==="3"){done++;continue;}try{var can=state==="0";if(state==="1"){if(String(task.taskType)==="8"||!task.url||task.url==="1"){external.push(task.taskName||"外部任务");continue;}if(task.url){try{await http({url:task.url,method:"GET",headers:actHeaders(acct.cookie)});}catch(e){}}var comp=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/task/completeTask?taskId="+encodeURIComponent(task.id)+"&orderId=&systemCode=QDQD",method:"GET",headers:actHeaders(acct.cookie)})).data;if(comp&&comp.code==="0000"){can=true;await sleep(400);}}if(can){var rw=(await httpJson({url:"https://activity.10010.com/sixPalaceGridTurntableLottery/task/getTaskReward?taskId="+encodeURIComponent(task.id),method:"GET",headers:actHeaders(acct.cookie)})).data;if(rw&&rw.code==="0000"&&rw.data)rewards.push((rw.data.prizeName||"")+(rw.data.prizeNameRed||rw.data.prizeCount||"")||task.taskName||"已领");}}catch(e){}}lines.push("签到任务:"+(rewards.length?("新领"+rewards.length+"项("+rewards.slice(0,5).join(",")+") "):"")+("已完成"+done+"/"+tasks.length)+(external.length?(" 外部App任务需手动:"+external.join(",")):""));}
// 签到加流量（AutoSignMachine: addFlow stepflag 22看视频/23下载App）
async function addFlow(acct,lines){var got=[];for(var s=0;s<2;s++){var flag=s===0?"22":"23";try{var d=(await httpJson({url:"https://act.10010.com/SigninApp/mySignin/addFlow",method:"POST",headers:Object.assign(actHeaders(acct.cookie),{"Content-Type":"application/x-www-form-urlencoded"}),body:"stepflag="+flag})).data;if(d&&d.addNum)got.push("+"+d.addNum);}catch(e){}}if(got.length)lines.push("签到加流量:"+got.join(","));}
// 签到页楼层福利（2027-01-03抓包3881: floorData/getIntegralrize+floatingTask, 有可领才报）
async function floorWelfare(acct,lines){try{var names=[];var eps=["floorData/getIntegralrize","floatingTask/getFloatingTask"];for(var i=0;i<eps.length;i++){var d=(await httpJson({url:"https://act.10010.com/SigninApp/"+eps[i],method:"POST",headers:Object.assign(actHeaders(acct.cookie),{"Content-Type":"application/x-www-form-urlencoded"}),body:"imei="+encodeURIComponent(acct.imei||"")})).data;var tl=d&&d.data&&d.data.taskList;if(Array.isArray(tl))tl.forEach(function(t){if(t&&(t.title||t.taskName))names.push(t.title||t.taskName);});}if(names.length)lines.push("签到页福利:"+names.join(","));}catch(e){}}
// 话费券兑换（青龙版 sign_grabCoupon，默认关，开关开才真兑；只兑含5元/5话费且有库存的）
async function grabCoupon(acct,lines){var res=(await httpJson({url:"https://act.10010.com/SigninApp/new_convert/prizeList",method:"GET",headers:actHeaders(acct.cookie)})).data;var list=(res&&res.data&&(res.data.prizeList||res.data.list))||(res&&Array.isArray(res.data)?res.data:[]);var cand=null;list.forEach(function(p){var name=String(p.prizeName||p.name||"");if(!cand&&/5元|5话费/.test(name))cand=p;});if(!cand){lines.push("话费券兑换:无5元券可兑");return;}var body="prizeId="+encodeURIComponent(cand.prizeId||cand.id||"")+"&prizeName="+encodeURIComponent(cand.prizeName||cand.name||"");var r=(await httpJson({url:"https://act.10010.com/SigninApp/convert/prizeConvert",method:"POST",headers:Object.assign(actHeaders(acct.cookie),{"Content-Type":"application/x-www-form-urlencoded"}),body:body})).data;lines.push("话费券兑换:"+(r&&(r.code==="0000"||r.status==="0000")?("成功 "+(cand.prizeName||cand.name)):("失败 "+(r&&(r.desc||r.msg||r.code)||"未知"))));}
// ---- 通通乡村（上游，SSO+签到+分类+任务+收球+充能收获）----
async function ttVillage(acct,lines){var epayCk="";function eh(extra){var h={"User-Agent":H5UA,"Accept":"application/json, text/plain, */*","Origin":"https://epay.10010.com","Referer":"https://epay.10010.com/cu-ca-game-web/index.html","Cookie":epayCk};for(var k in (extra||{}))h[k]=extra[k];return h;}
var step1=await httpJson({url:"https://epay.10010.com/cu-ca-app-front/v1/login/ttGame?channel=225&rptId=",method:"POST",headers:eh({"Content-Type":"application/json"}),body:JSON.stringify({unicomTokenId:""})});epayCk=mergeCk(epayCk,headerOf(step1.resp.headers,"set-cookie"));
if(step1.data&&String(step1.data.code)==="4003"&&typeof step1.data.data==="string"){var lh=await http({url:step1.data.data,method:"GET",headers:{"User-Agent":H5UA,"Cookie":epayCk}});epayCk=mergeCk(epayCk,headerOf(lh.headers,"set-cookie"));var tm=String(lh.body||"").match(/var\s+token\s*=\s*["']([^"']+)["']/);if(!tm)throw new Error("woauth2无token");
var hop1=await http({url:"https://epay.10010.com/woauth2/after-collected-device-digest?deviceDigestTraceId=&deviceDigestTokenId=&token="+encodeURIComponent(tm[1])+"&source=app_sjyyt",method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":epayCk}});epayCk=mergeCk(epayCk,headerOf(hop1.headers,"set-cookie"));var loc1=headerOf(hop1.headers,"location");if(!loc1)throw new Error("woauth2 hop1无跳转");
var hop2=await http({url:loc1,method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":acct.cookie}});var loc2=headerOf(hop2.headers,"location");if(!loc2)throw new Error("openPlatLineNew无ticket(Cookie失效?)");
var hop3=await http({url:loc2,method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":epayCk}});epayCk=mergeCk(epayCk,headerOf(hop3.headers,"set-cookie"));var loc3=headerOf(hop3.headers,"location");if(!loc3)throw new Error("callback无跳转");
var hop4=await http({url:loc3,method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":epayCk}});epayCk=mergeCk(epayCk,headerOf(hop4.headers,"set-cookie"));
await httpJson({url:"https://epay.10010.com/cu-ca-app-front/v1/login/ttGame?channel=225&rptId=",method:"POST",headers:eh({"Content-Type":"application/json"}),body:JSON.stringify({unicomTokenId:""})});}
var login=await httpJson({url:"https://epay.10010.com/cu-ca-game-front/user/v1/login",method:"POST",headers:eh({"Content-Type":"application/json"}),body:JSON.stringify({channel:"225"})});var ld=login.data||{};if(ld.code!==0||!ld.data||!ld.token)throw new Error("通通乡村登录失败:"+(ld.msg||ld.code));
var userId=ld.data.userId,token=ld.token,carbon=Number((ld.data.chargeLevel||{}).carbonNum||0),landCount=Number((ld.data.chargeLevel||{}).land||4);
async function tt(path,payload){var body=Object.assign({userId:userId,channel:"225"},payload||{});return (await httpJson({url:"https://epay.10010.com/cu-ca-game-front"+path,method:"POST",headers:eh({"Content-Type":"application/json","Authorization":token}),body:JSON.stringify(body)})).data||{};}
async function runTasks(){var claimed=0,gain=0;var res=await tt("/client/v1/task/list");if(res.code!==0||!Array.isArray(res.data))return {claimed:claimed,gain:gain};for(var gi=0;gi<res.data.length;gi++){var tl=res.data[gi].taskList||[];for(var i=0;i<tl.length;i++){var t=tl[i];if(t.taskStatus==="UNDO"&&t.taskType==="GAME"&&t.jumpUrl){await tt("/client/v1/task/do",{taskId:t.taskCode});var fin=await tt("/client/v1/task/finish",{taskId:t.taskCode});if(fin.code===0){claimed++;gain+=Number(t.carbonEnergyAmount||0);}}else if(t.taskStatus==="UNCLA"){var fin2=await tt("/client/v1/task/finish",{taskId:t.taskCode});if(fin2.code===0){claimed++;gain+=Number(t.carbonEnergyAmount||0);}}}}return {claimed:claimed,gain:gain};}
var stats=[];
try{var si=await tt("/client/v1/sign/info");var code=si.data&&si.data.signinCode;if(code){var su=await tt("/client/v1/sign/user",{code:code});var last=su.data&&su.data.lastSigninTime;var today=new Date();var signed=last&&new Date(last).getFullYear()===today.getFullYear()&&new Date(last).getMonth()===today.getMonth()&&new Date(last).getDate()===today.getDate();if(signed)stats.push("签到✓");else{var sr=await tt("/client/v1/sign/signIn",{code:code});stats.push(sr.code===0?"签到🎉":"签到✗");}}}catch(e){}
try{var st=await tt("/user/v1/start");if(st.code===0&&st.data&&st.data.answerNo){var fn=await tt("/user/v1/finish",{answerNo:st.data.answerNo});if(fn.code===0)stats.push("分类+50g");}}catch(e){}
var totalClaimed=0;try{var t1=await runTasks();totalClaimed+=t1.claimed;carbon+=t1.gain;}catch(e){}
try{var balls=await tt("/plant/v1/chargeRecords",{land:-1});if(Array.isArray(balls.data)&&balls.data.some(function(b){return Number(b.status)===2;})){var ra=await tt("/plant/v1/recordAward",{land:-1});if(ra.code===0)stats.push("收球✓");}}catch(e){}
try{var landsRes=await tt("/plant/v1/user",{land:landCount});var lands=Array.isArray(landsRes.data)?landsRes.data:[];var harvested=0,grow=[];for(var li=0;li<lands.length;li++){var land=lands[li];if(Number(land.status)===2&&land.plant&&land.plant.plantId){var hv=await tt("/plant/v1/harvest",{landIndex:land.landIndex,plantId:land.plant.plantId});if(hv.code===0)harvested++;}else if(Number(land.status)===3&&land.plant&&land.plant.plantId)grow.push(land);}if(harvested)stats.push("收获"+harvested+"块");var charged=0;for(var ci=0;ci<12&&carbon>=50&&grow.length;ci++){var target=grow[ci%grow.length];var ch=await tt("/plant/v1/charge",{landIndex:target.landIndex,plantId:target.plant.plantId,mock:null});if(ch.code!==0)break;charged++;carbon-=50;}if(charged)stats.push("充能"+charged+"次");var t2=await runTasks();totalClaimed+=t2.claimed;carbon+=t2.gain;}catch(e){}
if(totalClaimed)stats.push("任务+"+totalClaimed);lines.push("通通乡村:"+(stats.length?stats.join(" | "):"已检查")+" 碳能量"+carbon+"g");}
// ---- 天天领现金（青龙版 ttlxj: openPlat->woauth2 authorize->auth/check->userDrawInfo->unifyDrawNew）----
async function ttlxj(acct,lines){var epayCk="";var rptId="";var auth={sessionId:"",tokenId:"",userId:""};
function bizInfo(){return JSON.stringify({bizChannelCode:"225",disriBiz:"party",unionSessionId:"",stType:"",stDesmobile:"",source:"",rptId:rptId,ticket:"",tongdunTokenId:"chinaunicom-"+randStr(32,"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"),xindunTokenId:randStr(32)});}
function authInfo(){return JSON.stringify({mobile:"",sessionId:auth.sessionId,tokenId:auth.tokenId,userId:""});}
async function authCheck(){var r=await httpJson({url:"https://epay.10010.com/ps-pafs-auth-front/v1/auth/check",method:"POST",headers:{"User-Agent":H5UA,"Content-Type":"application/json","bizchannelinfo":bizInfo(),"Cookie":epayCk},body:"{}"});epayCk=mergeCk(epayCk,headerOf(r.resp.headers,"set-cookie"));var d=r.data||{};if(d.code==="0000"){var ai=(d.data||{}).authInfo||{};auth.sessionId=ai.sessionId||"";auth.tokenId=ai.tokenId||"";auth.userId=ai.userId||"";return true;}if(d.code==="2101000100"&&(d.data||{}).woauth_login_url){var full=d.data.woauth_login_url+"https://epay.10010.com/ci-mcss-party-web/clockIn/?bizFrom=225&bizChannelCode=225";var lr=await http({url:full,method:"GET",noRedirect:true,headers:{"User-Agent":H5UA,"Cookie":epayCk}});epayCk=mergeCk(epayCk,headerOf(lr.headers,"set-cookie"));var loc=headerOf(lr.headers,"location");var m=loc&&loc.match(/[?&]rptid=([^&]+)/);if(m){rptId=decodeURIComponent(m[1]);return authCheck();}}return false;}
var ok=false;for(var attempt=0;attempt<3&&!ok;attempt++){var tr=await openPlat(acct,"https://epay.10010.com/ci-mps-st-web/ttlxj/");if(!tr)continue;var payload={response_type:"rptid",client_id:"73b138fd-250c-4126-94e2-48cbcc8b9cbe",redirect_uri:"https://epay.10010.com/ci-mps-st-web/",login_hint:{credential_type:"st_ticket",credential:tr.ticket,st_type:tr.type,force_logout:true,source:"app_sjyyt"},device_info:{token_id:"chinaunicom-pro-"+Date.now()+"-"+randStr(13),trace_id:randStr(32)}};var ar=await http({url:"https://epay.10010.com/woauth2/v2/authorize",method:"POST",headers:{"User-Agent":H5UA,"Content-Type":"application/json","Origin":"https://epay.10010.com","Referer":tr.loc,"Cookie":epayCk},body:JSON.stringify(payload)});epayCk=mergeCk(epayCk,headerOf(ar.headers,"set-cookie"));if(ar.status===200)ok=await authCheck();}
if(!ok){lines.push("天天领现金:授权失败");return;}
var hdrs={"User-Agent":H5UA,"Content-Type":"application/json","bizchannelinfo":bizInfo(),"authinfo":authInfo(),"Cookie":epayCk};
var info=(await httpJson({url:"https://epay.10010.com/ci-mcss-party-front/v1/ttlxj/userDrawInfo",method:"POST",headers:hdrs,body:"{}"})).data;
if(info&&info.code==="0000"){var dow=(info.data||{}).dayOfWeek;if(String((info.data||{})["day"+dow])==="1"){var drawType=new Date().getDay()===0?"C":"B";var dr=(await httpJson({url:"https://epay.10010.com/ci-mcss-party-front/v1/ttlxj/unifyDrawNew",method:"POST",headers:Object.assign({},hdrs,{"Content-Type":"application/x-www-form-urlencoded"}),body:"drawType="+drawType+"&bizFrom=225&activityId=TTLXJ20210330"})).data;lines.push("天天领现金:"+(dr&&dr.code==="0000"?("打卡抽奖 "+((dr.data||{}).prizeName||"成功")):("抽奖失败 "+(dr&&dr.msg||""))));}else lines.push("天天领现金:今日已打卡");}
var avail=(await httpJson({url:"https://epay.10010.com/ci-mcss-party-front/v1/ttlxj/queryAvailable",method:"POST",headers:hdrs,body:"{}"})).data;if(avail&&avail.code==="0000"){var amt=parseInt((avail.data||{}).availableAmount||"0",10);lines.push("立减金可用"+(amt/100).toFixed(2)+"元");}}
// ---- 联通祝福（青龙版 wocare: getToken->loginmbh->getDrawTask/completeTask->loadInit->luckDraw）----
async function wocare(acct,lines){var SVC="wocareMBHServiceLife1",APIKEY="beea1c7edf7c4989b2d3621c4255132f",ENC="f4cd4ffeb5554586acf65ba7110534f5";
function ts(){var d=new Date();function p(n,l){return String(n).padStart(l||2,"0");}return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+p(d.getMilliseconds(),3);}
async function api(code,data){var body={version:"1",apiCode:code,channelId:APIKEY,transactionId:ts()+randStr(6,"0123456789"),timeStamp:ts(),messageContent:b64encode(JSON.stringify(data||{}))};var parts=Object.keys(body).sort().map(function(k){return k+"="+body[k];});parts.push("sign="+ENC);body.sign=md5hex(parts.join("&"));var form=Object.keys(body).map(function(k){return k+"="+encodeURIComponent(body[k]);}).join("&");var r=(await httpJson({url:"https://wocare.unisk.cn/api/v1/"+code,method:"POST",headers:{"User-Agent":H5UA,"Content-Type":"application/x-www-form-urlencoded"},body:form})).data;if(r&&r.messageContent){try{var dec=JSON.parse(b64decodeToStr(r.messageContent));if(dec.data!==undefined)r.data=dec.data;else r.data=dec;if(dec.resultCode)r.resultCode=dec.resultCode;if(dec.resultMsg)r.resultMsg=dec.resultMsg;}catch(e){}}return r||{};}
var tr=await openPlat(acct,"https://wocare.unisk.cn/mbh/getToken?channelType="+SVC+"&homePage=home&duanlianjieabc=qAz2m");if(!tr){lines.push("联通祝福:获取Ticket失败");return;}
var mobile=acct.id&&/^1\d{10}$/.test(acct.id)?acct.id:"";var q="channelType="+SVC+"&type=02&ticket="+encodeURIComponent(tr.ticket)+"&version=android@11.0802&timestamp="+ts()+"&desmobile="+mobile+"&num=0&postage="+randStr(32)+"&homePage=home&duanlianjieabc=qAz2m&userNumber="+mobile;
var gr=null;for(var wa=0;wa<2&&!gr;wa++){try{gr=await http({url:"https://wocare.unisk.cn/mbh/getToken?"+q,method:"GET",noRedirect:true,headers:{"User-Agent":H5UA}});}catch(e){if(wa===0)await sleep(2000);else{lines.push("联通祝福:域名解析失败(Empty DNS Response，wocare.unisk.cn在当前DNS下无解析)，跳过");return;}}}
var loc=headerOf(gr.headers,"location");var sidM=loc&&loc.match(/[?&](?:sid|uuid)=([^&]+)/);if(!sidM){lines.push("联通祝福:无sid(status="+gr.status+")");return;}
var login=await api("loginmbh",{sid:decodeURIComponent(sidM[1]),channelType:SVC,apiCode:"loginmbh"});if(login.resultCode!=="0000"||!login.data||!login.data.token){lines.push("联通祝福:登录失败("+(login.resultMsg||login.resultCode||"")+")");return;}var token=login.data.token;
var acts=[{name:"星座配对",id:2},{name:"大转盘",id:3},{name:"盲盒抽奖",id:4}];
try{var banner=await api("getSpecificityBanner",{token:token,apiCode:"getSpecificityBanner"});if(banner.resultCode==="0000"&&Array.isArray(banner.data))banner.data.forEach(function(b){if(String(b.activityStatus)==="0"&&String(b.isDeleted)==="0"&&b.id)acts.push({name:b.name||("活动"+b.id),id:b.id});});}catch(e){}
var out=[];
for(var ai=0;ai<acts.length;ai++){var act=acts[ai];
try{var gt=await api("getDrawTask",{token:token,channelType:SVC,type:act.id,apiCode:"getDrawTask"});var tl=(gt.data&&gt.data.taskList)||[];for(var ti=0;ti<tl.length;ti++){var t=tl[ti];if(String(t.taskStatus)==="0"||!t.taskStatus){await api("completeTask",{token:token,channelType:SVC,task:t.id,taskStep:"1",type:act.id,apiCode:"completeTask"});await sleep(1000);await api("completeTask",{token:token,channelType:SVC,task:t.id,taskStep:"4",type:act.id,apiCode:"completeTask"});}}}catch(e){}
try{var init=await api("loadInit",{token:token,channelType:SVC,type:act.id,apiCode:"loadInit"});if(init.resultCode!=="0000")continue;var rd=init.data||{};var count=0;if(act.id===2)count=(rd.data&&rd.data.isPartake)?0:1;else if(act.id===3)count=parseInt(rd.raffleCountValue||0,10);else if(act.id===4)count=parseInt(rd.mhRaffleCountValue||0,10);else count=parseInt(rd.raffleCountValue||rd.mhRaffleCountValue||0,10);
var prizes=[];while(count>0){await sleep(1500);var dr=await api("luckDraw",{token:token,channelType:SVC,zActiveModuleGroupId:rd.zActiveModuleGroupId,type:act.id,apiCode:"luckDraw"});if(dr.resultCode!=="0000")break;var dd=dr.data||{};prizes.push(dd.prizeName||dd.awardName||dd.name||"已抽");count--;}
if(prizes.length)out.push(act.name+":"+prizes.join("/"));}catch(e){}}
lines.push("联通祝福:"+(out.length?out.join(" | "):"无可抽次数"));}
// ---- 权益超市（青龙版 market: ticket->userToken->浇花/浏览分享任务/抽奖）----
async function market(acct,lines){var tr=await openPlat(acct,"https://contact.bol.wo.cn/market");if(!tr){lines.push("权益超市:获取ticket失败");return;}
var login=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/auth/marketUnicomLogin?ticket="+encodeURIComponent(tr.ticket),method:"POST",headers:{"User-Agent":H5UA},body:""})).data;var userToken=login&&login.code===200&&login.data&&(login.data.token||login.data.userToken||login.data);if(!userToken||typeof userToken!=="string"){lines.push("权益超市:获取userToken失败");return;}
try{await marketMemberCenter(acct,userToken,lines);}catch(e){lines.push("会员中心积分异常:"+e);}
function mHeaders(extra){var h={"User-Agent":H5UA,"Authorization":"Bearer "+userToken,"Content-Type":"application/json","X-Requested-With":"com.sinovatech.unicom.ui","Origin":"https://contact.bol.wo.cn","Referer":"https://contact.bol.wo.cn/market"};for(var k in (extra||{}))h[k]=extra[k];return h;}
function jwtLoginId(){try{return JSON.parse(b64decodeToStr(userToken.split(".")[1])).loginId||"";}catch(e){return "";}}
function sigHeaders(qs,body){var loginId=jwtLoginId();var secret="";try{secret=JSON.parse(b64decodeToStr(userToken.split(".")[1])).appSecret||"";}catch(e){}var nonce=randStr(8,"0123456789abcdef")+"-"+randStr(4,"0123456789abcdef")+"-4"+randStr(3,"0123456789abcdef")+"-"+randStr(4,"89ab")+"-"+randStr(12,"0123456789abcdef");return {"X-User-Id":loginId,"X-Nonce":nonce,"X-Timestamp":String(Date.now()),"X-Signature":secret?hmacSha256B64(secret,loginId+secret+nonce+(qs||"")+(body||"")):""};}
var out=[];
// 浇花
try{var st=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/activityTask/getMultiCycleProcess?activityId=13",method:"GET",headers:mHeaders()})).data;if(st&&st.code===200){var d=st.data||{};var today=new Date();var ts2=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");if(Number(d.triggeredTime)>=Number(d.triggerTime))out.push("浇花已满待领");else if(String(d.createDate||"").slice(0,10)===ts2)out.push("浇花今日已浇("+d.triggeredTime+"/"+d.triggerTime+")");else{var loginId=jwtLoginId();var xbs="Y1mN8fNYktY0";var qs="xbsosjl="+xbs+"&timeVerRan="+Date.now()+"&diceid="+loginId;var msg="td:433:tp"+xbs+"td:334:et"+loginId+"td:334:et"+Date.now()+"td:334:et";var wr=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/activityTaskShare/checkWatering?"+qs,method:"POST",headers:mHeaders({"X-Signature":hmacSha256B64(loginId,msg)}),body:"{}"})).data;out.push(wr&&wr.code===200?"浇花成功":"浇花失败("+(wr&&wr.msg||"")+")");}}}catch(e){out.push("浇花异常");}
// 浏览/分享任务
try{var ecs=ckVal(acct.cookie,"ecs_token");var tl=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/activityTask/getAllActivityTasks?activityId=12",method:"GET",headers:mHeaders({"Cookie":"ecs_token="+ecs})})).data;var tasks=(tl&&tl.data&&tl.data.activityTaskUserDetailVOList)||[];var doneN=0;for(var i=0;i<tasks.length;i++){var t=tasks[i];if(/购买|秒杀/.test(t.name||""))continue;if(Number(t.triggeredTime)>=Number(t.triggerTime))continue;var url=/浏览|查看/.test(t.name||"")?"https://backward.bol.wo.cn/prod-api/promotion/activityTaskShare/checkView?checkKey="+encodeURIComponent(t.param1||""):(/分享/.test(t.name||"")?"https://backward.bol.wo.cn/prod-api/promotion/activityTaskShare/checkShare?checkKey="+encodeURIComponent(t.param1||""):"");if(!url)continue;var r=(await httpJson({url:url,method:"POST",headers:mHeaders(),body:"{}"})).data;if(r&&r.code===200)doneN++;await sleep(1000);}if(doneN)out.push("任务+"+doneN);}catch(e){}
// 抽奖（有次数就抽，不再等放水监测）
try{var qs2="id=12&channel=unicomTab&timeVerRan="+Date.now();var cnt=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/home/raffleActivity/getUserRaffleCountExt?"+qs2,method:"POST",headers:mHeaders(sigHeaders(qs2,"{}")),body:"{}"})).data;var count=0;if(cnt&&cnt.code===200)count=parseInt((cnt.data&&cnt.data.raffleCount)||cnt.data||0,10)||0;var prizes=[];while(count>0){var qs3="id=12&channel=unicomTab&timeVerRan="+Date.now();var dr=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/home/raffleActivity/userRaffle?"+qs3,method:"POST",headers:mHeaders(sigHeaders(qs3,"{}")),body:"{}"})).data;if(!dr||dr.code!==200)break;var dd=dr.data||{};prizes.push(dd.prizeName||dd.name||dd.awardName||"已抽");count--;await sleep(2000);}out.push(prizes.length?("抽奖:"+prizes.join("/")):"抽奖无次数");}catch(e){out.push("抽奖异常");}
lines.push("权益超市:"+out.join(" | "));}

// ---- 青龙移植: .unicom-parts/cloud.js ----
// ---- 联通云盘 (青龙 chinaUnicom.py v1.0.5 ltyp_task, L3725-6498 移植) ----
// 认证链: cookie ecs_token -> getTicketByNative(appId=edop_unicom_d67b3e30)
//   -> wohome/dispatcher HandheldHallAutoLoginV2 换 userToken
//   -> api-user/api/user/ticket 换 jf userticket -> userInfo 拿 _jea_id
//   -> jftask/getSecretKey -> dosign/toFinish 带 HMAC-SHA256(nonce+ts) 签名头
// 任务: taskDetail 逐个(签到/AI互动/1GB上传/通用toFinish+taskFinish/待领取popUp)
//   -> 家乡打卡抽奖(activityId=MjU=, 开启+活动上传+抽奖) -> 清理(见下安全说明)
// 安全: 重复清理只报告智能扫描结果, 不调用 batchClean 删用户重复文件;
//   仅当本次真上传过时, 删除根目录匹配 ^8648(\(\d+\))?(\.[^.]+)?$ 的自上传文件(源 upload_name 默认值)。
// 未移植/死代码: vote(源 ypid_list 从未赋值, 无候选 id 不臆造)、aiMoveFile/query(源未调用)、
//   微信/通讯录备份(源本身未适配跳过)。
// 上传: 源文件为 6376590 字节种子 jpg+零填充, 这里用字符串 body 手工 multipart;
//   Loon $httpClient 对含 \0/高位字节的字符串编码未经真机验证, 可能与 fileSize 不符。
var CLOUD_UPLOAD_BYTES = 6376590; // UNICOM_CLOUD_UPLOAD_PROGRESS_BYTES 默认值
var CLOUD_UPLOAD_NAME = "8648";   // UNICOM_CLOUD_UPLOAD_FILENAME 默认值
var CLOUD_URLS = {
  getTicketByNative: "https://m.client.10010.com/edop_ng/getTicketByNative",
  userticket: "https://panservice.mail.wo.cn/api-user/api/user/ticket",
  dispatcher: "https://panservice.mail.wo.cn/wohome/dispatcher",
  taskDetail: "https://m.jf.10010.com/jf-external-application/jftask/taskDetail",
  taskRecords: "https://m.jf.10010.com/jf-external-application/jftask/taskRecords",
  dosign: "https://m.jf.10010.com/jf-external-application/jftask/sign",
  upload2C: "https://tjupload.pan.wo.cn/openapi/client/upload2C",
  doPopUp: "https://m.jf.10010.com/jf-external-application/jftask/popUp",
  toFinish: "https://m.jf.10010.com/jf-external-application/jftask/toFinish",
  lottery: "https://panservice.mail.wo.cn/activity/lottery",
  openActivity: "https://panservice.mail.wo.cn/activity/openActivity",
  checkActivityStatus: "https://panservice.mail.wo.cn/activity/checkActivityStatus",
  userInfo: "https://m.jf.10010.com/jf-external-application/jftask/userInfo",
  aiQuery: "https://panservice.mail.wo.cn/wohome/ai/assistant/query",
  lotteryTimes: "https://panservice.mail.wo.cn/activity/lottery/lottery-times",
  activityUpload2C: "https://du.smartont.net:8443/openapi/client/upload2C",
  queryPhoneLocation: "https://panservice.mail.wo.cn/api-user/user/info/query",
  getScanState: "https://s.pan.wo.cn/wohome/intelligentClean/getScanStateAndResult",
  getCleanData: "https://s.pan.wo.cn/wohome/intelligentClean/getCleanData",
  vote: "https://panservice.mail.wo.cn/activity/activity-task/vote",
  secretKey: "https://m.jf.10010.com/jf-external-application/jftask/getSecretKey",
  taskFinish: "https://panservice.mail.wo.cn/activity/member-point/v1/task/finish",
  lotteryRecord: "https://panservice.mail.wo.cn/activity/lottery/recordList"
};
var CLOUD_UA_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.0301}";

// ---- 纯 JS AES-128-CBC (源 encrypt_data_cloud: key 右补空格截16, iv=wNSOYIB1k1DjY5lA, PKCS7, b64) ----
// 已知向量(已用 node crypto 核对): cloudAesEncrypt("hello cloud","0123456789abcdef") === "hRisyN76Yot5JVELB376uw=="
//   cloudAesDecrypt("hRisyN76Yot5JVELB376uw==","0123456789abcdef") === "hello cloud"
function cloudUtf8(s) { var b = []; s = String(s); for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 128) b.push(c); else if (c < 2048) b.push(192 | (c >> 6), 128 | (c & 63)); else if (c >= 55296 && c < 56320 && i + 1 < s.length) { var cp = 65536 + ((c - 55296) << 10) + (s.charCodeAt(++i) - 56320); b.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63)); } else b.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63)); } return b; }
function cloudUtf8Decode(b) { var out = ""; for (var i = 0; i < b.length;) { var c = b[i++]; if (c < 128) out += String.fromCharCode(c); else if (c > 191 && c < 224) out += String.fromCharCode(((c & 31) << 6) | (b[i++] & 63)); else if (c > 223 && c < 240) out += String.fromCharCode(((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63)); else { var cp = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63); cp -= 65536; out += String.fromCharCode(55296 + (cp >> 10), 56320 + (cp & 1023)); } } return out; }
var CLOUD_AES = (function () {
  var exp = [], log = [], x = 1, i;
  for (i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x ^= (x << 1) & 255 ^ ((x & 128) ? 27 : 0); x &= 255; }
  function mul(a, b) { return a && b ? exp[(log[a] + log[b]) % 255] : 0; }
  var sbox = [], invSbox = [];
  for (i = 0; i < 256; i++) { var inv = i ? exp[(255 - log[i]) % 255] : 0, s = inv ^ ((inv << 1 | inv >> 7) & 255) ^ ((inv << 2 | inv >> 6) & 255) ^ ((inv << 3 | inv >> 5) & 255) ^ ((inv << 4 | inv >> 4) & 255) ^ 99; sbox[i] = s & 255; invSbox[s & 255] = i; }
  var rcon = [1, 2, 4, 8, 16, 32, 64, 128, 27, 54];
  function expand(key) { var w = key.slice(); for (var n = 16; n < 176; n += 4) { var t = w.slice(n - 4, n); if (n % 16 === 0) t = [sbox[t[1]] ^ rcon[n / 16 - 1], sbox[t[2]], sbox[t[3]], sbox[t[0]]]; for (var j = 0; j < 4; j++) w.push(w[n - 16 + j] ^ t[j]); } return w; }
  function shift(s, inv) { var t = s.slice(); for (var r = 1; r < 4; r++) for (var c = 0; c < 4; c++) s[c * 4 + r] = t[((c + (inv ? 4 - r : r)) % 4) * 4 + r]; }
  function mix(s, inv) { for (var c = 0; c < 4; c++) { var a = s.slice(c * 4, c * 4 + 4); if (!inv) { s[c*4] = mul(a[0],2)^mul(a[1],3)^a[2]^a[3]; s[c*4+1] = a[0]^mul(a[1],2)^mul(a[2],3)^a[3]; s[c*4+2] = a[0]^a[1]^mul(a[2],2)^mul(a[3],3); s[c*4+3] = mul(a[0],3)^a[1]^a[2]^mul(a[3],2); } else { s[c*4] = mul(a[0],14)^mul(a[1],11)^mul(a[2],13)^mul(a[3],9); s[c*4+1] = mul(a[0],9)^mul(a[1],14)^mul(a[2],11)^mul(a[3],13); s[c*4+2] = mul(a[0],13)^mul(a[1],9)^mul(a[2],14)^mul(a[3],11); s[c*4+3] = mul(a[0],11)^mul(a[1],13)^mul(a[2],9)^mul(a[3],14); } } }
  function block(input, w, inv) { var s = input.slice(), r, i; function ark(rd) { for (i = 0; i < 16; i++) s[i] ^= w[rd * 16 + i]; }
    if (!inv) { ark(0); for (r = 1; r < 10; r++) { for (i = 0; i < 16; i++) s[i] = sbox[s[i]]; shift(s, false); mix(s, false); ark(r); } for (i = 0; i < 16; i++) s[i] = sbox[s[i]]; shift(s, false); ark(10); }
    else { ark(10); for (r = 9; r >= 1; r--) { shift(s, true); for (i = 0; i < 16; i++) s[i] = invSbox[s[i]]; ark(r); mix(s, true); } shift(s, true); for (i = 0; i < 16; i++) s[i] = invSbox[s[i]]; ark(0); }
    return s; }
  return { expand: expand, block: block };
})();
function cloudKeyBytes(key) { var k = String(key); while (k.length < 16) k += " "; return cloudUtf8(k.slice(0, 16)); }
function cloudB64Bytes(bytes) { var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", out = ""; for (var i = 0; i < bytes.length; i += 3) { var a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, d = i + 2 < bytes.length ? bytes[i + 2] : 0; out += c[a >> 2] + c[((a & 3) << 4) | (b >> 4)] + (i + 1 < bytes.length ? c[((b & 15) << 2) | (d >> 6)] : "=") + (i + 2 < bytes.length ? c[d & 63] : "="); } return out; } // 不用 b64encode: 主脚本版会 UTF-8 编码高位字节
function cloudBytesFromB64(s) { s = String(s || "").replace(/[^A-Za-z0-9+/=]/g, ""); var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", out = []; for (var i = 0; i < s.length; i += 4) { var n = (c.indexOf(s[i]) << 18) | (c.indexOf(s[i + 1]) << 12) | ((s[i + 2] === "=" ? 0 : c.indexOf(s[i + 2])) << 6) | (s[i + 3] === "=" ? 0 : c.indexOf(s[i + 3])); out.push((n >> 16) & 255); if (s[i + 2] !== "=") out.push((n >> 8) & 255); if (s[i + 3] !== "=") out.push(n & 255); } return out; }
function cloudAesEncrypt(data, key, iv) {
  var plain = cloudUtf8(data), pad = 16 - (plain.length % 16), i;
  for (i = 0; i < pad; i++) plain.push(pad);
  var w = CLOUD_AES.expand(cloudKeyBytes(key)), prev = cloudUtf8(iv || "wNSOYIB1k1DjY5lA").slice(0, 16), out = [];
  for (var off = 0; off < plain.length; off += 16) { var blk = []; for (i = 0; i < 16; i++) blk.push(plain[off + i] ^ prev[i]); prev = CLOUD_AES.block(blk, w, false); out = out.concat(prev); }
  return cloudB64Bytes(out);
}
function cloudAesDecrypt(b64, key, iv) {
  var cipher = cloudBytesFromB64(b64), w = CLOUD_AES.expand(cloudKeyBytes(key)), prev = cloudUtf8(iv || "wNSOYIB1k1DjY5lA").slice(0, 16), out = [];
  for (var off = 0; off + 16 <= cipher.length; off += 16) { var blk = cipher.slice(off, off + 16), dec = CLOUD_AES.block(blk, w, true); for (var i = 0; i < 16; i++) out.push(dec[i] ^ prev[i]); prev = blk; }
  var pad = out[out.length - 1]; if (pad > 0 && pad <= 16) out = out.slice(0, out.length - pad);
  return cloudUtf8Decode(out);
}
function cloudHmacHex(key, msg) { // 源 build_signature_headers_cloud: HMAC-SHA256(secret, nonce+ts).hexdigest
  var k = cloudUtf8(key); if (k.length > 64) k = sha256bytes(k); while (k.length < 64) k.push(0);
  var inner = sha256bytes(k.map(function (x) { return x ^ 54; }).concat(cloudUtf8(msg)));
  var outer = sha256bytes(k.map(function (x) { return x ^ 92; }).concat(inner));
  return outer.map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("");
}

async function cloudTask(acct, lines, opts) {
  var st = { ticket: "", userToken: "", userticket: "", jeaId: "", secretKey: "", uploaded: 0, knownIds: {}, initialAvail: null, avail: null, todayEarn: null, provinceCode: "", provinceName: "", lotteryTimes: null };
  var parts = [], prizes = [];
  var mobile = (/^1\d{10}$/.test(acct.id || "") ? acct.id : "") || ckVal(acct.cookie || "", "c_mobile") || "";
  function note(s) { log("云盘: " + s); }
  function done() { lines.push("联通云盘:" + (parts.length ? parts.join(" ") : "无变化") + (prizes.length ? " 奖品[" + prizes.join(",") + "]" : "") + (st.avail !== null && st.avail !== undefined ? " 可用积分" + st.avail : "")); }

  async function req(name, payload, isChanger, method, customHeaders) {
    var url = CLOUD_URLS[name], headers = { "User-Agent": CLOUD_UA_IOS, "Connection": "Keep-Alive", "Accept-Encoding": "gzip" }, k;
    for (k in (customHeaders || {})) headers[k] = customHeaders[k];
    if (["dosign", "userInfo", "doPopUp", "toFinish", "taskDetail", "taskRecords"].indexOf(name) >= 0) {
      if (!st.userticket) return { result: null, headers: {}, status: 0, body: "" };
      headers["ticket"] = st.userticket; headers["content-type"] = "application/json;charset=UTF-8";
      headers["partnersid"] = "1649"; headers["origin"] = "https://m.jf.10010.com";
      if (st.jeaId) headers["Cookie"] = "_jea_id=" + st.jeaId + ";";
      if (name === "dosign" || name === "toFinish") { var sig = await sigHeaders(); for (k in sig) headers[k] = sig[k]; }
      if (isChanger) {
        headers["clienttype"] = "yunpan_unicom_applet"; headers["x-requested-with"] = "com.sinovatech.unicom.ui";
        if (name === "toFinish") { headers["User-Agent"] = "Mozilla/5.0 (Linux; Android 12; Redmi K30 Pro Build/SKQ1.220303.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.39 Mobile Safari/537.36/woapp LianTongYunPan/4.0.4 (Android 12)"; headers["clienttype"] = "yunpan_android"; headers["x-requested-with"] = "com.chinaunicom.bol.cloudapp"; }
      } else { headers["clienttype"] = "yunpan_android"; headers["x-requested-with"] = "com.sinovatech.unicom.ui"; }
    } else if (name === "aiQuery") {
      var modelId = (payload && payload.modelId !== undefined) ? payload.modelId : 1;
      headers = { "accept": "text/event-stream", "X-YP-Access-Token": st.userToken, "X-YP-App-Version": "5.0.12", "X-YP-Client-Id": "1001000035", "User-Agent": "Mozilla/5.0 (Linux; Android 9; SM-N9810 Build/PQ3A.190705.11211540; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/91.0.4472.114 Mobile Safari/537.36/woapp LianTongYunPan/5.0.12 (Android 9)", "Content-Type": "application/json", "Origin": "https://panservice.mail.wo.cn", "X-Requested-With": "com.chinaunicom.bol.cloudapp", "Referer": "https://panservice.mail.wo.cn/h5/wocloud_ai/?modelType=" + modelId + "&clientId=1001000035&touchpoint=300300010001&token=" + st.userToken };
    } else if (name === "lotteryTimes") {
      method = "get"; headers["X-YP-Access-Token"] = st.userToken; headers["source-type"] = "woapi"; headers["clientId"] = "1001000165"; headers["token"] = st.userToken; headers["X-YP-Client-Id"] = "1001000165";
    }
    var isGet = String(method || "post").toLowerCase() === "get";
    if (isGet && payload && Object.keys(payload).length) url += "?" + Object.keys(payload).map(function (kk) { return encodeURIComponent(kk) + "=" + encodeURIComponent(payload[kk]); }).join("&");
    for (var attempt = 1; attempt <= 3; attempt++) {
      try {
        var r = await http({ url: url, method: isGet ? "GET" : "POST", headers: headers, body: isGet ? "" : JSON.stringify(payload || {}) });
        var data = null; try { data = JSON.parse(r.body); } catch (e) { data = r.body; }
        return { result: data, headers: r.headers, status: r.status, body: r.body };
      } catch (e) { if (attempt === 3) { note(name + "异常 " + e); return { result: null, headers: {}, status: 599, body: "" }; } await sleep(2000); }
    }
  }
  async function postJson(url, payload, headers) { var r = await httpJson({ url: url, method: "POST", headers: headers, body: JSON.stringify(payload || {}) }); return r.data; }
  async function getJson(url, headers) { var r = await httpJson({ url: url, method: "GET", headers: headers }); return r.data; }

  async function getNativeTicket() {
    var ecs = ckVal(acct.cookie || "", "ecs_token");
    if (!ecs) { parts.push("缺ecs_token跳过"); return ""; }
    for (var i = 0; i < 3; i++) {
      try {
        var d = await getJson(CLOUD_URLS.getTicketByNative + "?appId=edop_unicom_d67b3e30&token=" + encodeURIComponent(ecs), { "User-Agent": CLOUD_UA_IOS, "Connection": "Keep-Alive", "Accept-Encoding": "gzip" });
        if (d && d.ticket) { st.ticket = d.ticket; return d.ticket; }
        if (d && String(d.code) === "9999") note("getTicketByNative 票据失效/被拦截");
      } catch (e) { note("getTicketByNative异常 " + e); }
      await sleep(2000);
    }
    return "";
  }
  async function dispatcherLogin(ticket) {
    for (var i = 0; i < 3; i++) {
      try {
        var ts = String(Date.now()), rnd = String(123456 + Math.floor(Math.random() * (199999 - 123456 + 1)));
        var payload = { header: { key: "HandheldHallAutoLoginV2", resTime: ts, reqSeq: rnd, channel: "wohome", version: "", sign: md5hex("HandheldHallAutoLoginV2" + ts + rnd + "wohome") }, body: { clientId: "1001000003", ticket: ticket } };
        var d = await postJson(CLOUD_URLS.dispatcher, payload, { "User-Agent": "Dalvik/2.1.0 (Linux; U; Android 12; leijun Pro Build/SKQ1.22013.001);unicom{version:android@11.0702}", "Content-Type": "application/json" });
        var token = d && d.RSP && d.RSP.DATA && d.RSP.DATA.token;
        if (token) { st.userToken = token; return token; }
      } catch (e) { note("dispatcher登录异常 " + e); }
      await sleep(2000);
    }
    return "";
  }
  async function getUserticket(isChanger) {
    if (!st.userToken) return "";
    var headers = isChanger
      ? { "User-Agent": "LianTongYunPan/4.0.4 (Android 12)", "app-type": "liantongyunpanapp", "Client-Id": "1001000035", "App-Version": "yp-app/4.0.4", "Sys-Version": "Android/12", "X-YP-Client-Id": "1001000035", "X-YP-Access-Token": st.userToken, "Content-Type": "application/json" }
      : { "User-Agent": CLOUD_UA_IOS, "Content-Type": "application/json", "X-YP-Access-Token": st.userToken, "accesstoken": st.userToken, "token": st.userToken, "clientId": "1001000003", "X-YP-Client-Id": "1001000003", "source-type": "woapi", "app-type": "unicom" };
    for (var i = 0; i < 3; i++) {
      try {
        var d = await postJson(CLOUD_URLS.userticket, {}, headers);
        if (d && d.result && d.result.ticket) { st.userticket = d.result.ticket; return st.userticket; }
        note("get_userticket失败 " + JSON.stringify(d).slice(0, 160)); return "";
      } catch (e) { note("get_userticket异常 " + e); await sleep(2000); }
    }
    return "";
  }
  async function userInfo() {
    if (!await getUserticket(false)) return;
    var data = await req("userInfo", {}, false, "post");
    var sc = headerOf(data.headers, "set-cookie"), m = String(sc || "").match(/_jea_id=([^;]+)/);
    if (m) st.jeaId = m[1];
    var res = data.result;
    if (res && res.data) {
      st.avail = res.data.availableScore; st.todayEarn = res.data.todayEarnScore || 0;
      if (st.initialAvail === null) { st.initialAvail = st.avail; note("运行前 今日已赚" + st.todayEarn + " 可用" + st.avail); }
      else note("运行后 今日已赚" + st.todayEarn + " 可用" + st.avail + " 本次+" + (parseInt(st.avail, 10) - parseInt(st.initialAvail, 10)));
    }
  }
  async function secretKey() {
    if (st.secretKey) return st.secretKey;
    if (!st.userticket || !st.jeaId) return "";
    try {
      var d = await getJson(CLOUD_URLS.secretKey, { "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) LianTongYunPan/4.0.2 (iPhone; iOS 16.6)", "Accept-Encoding": "gzip, deflate, br", "Connection": "keep-alive", "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty", "Origin": "https://m.jf.10010.com", "Host": "m.jf.10010.com", "clienttype": "yunpan_iOS", "partnersid": "1649", "ticket": st.userticket, "Cookie": "_jea_id=" + st.jeaId + ";" });
      var secret = d && d.data && d.data.secretKey;
      if (d && d.code === "0000" && secret) { st.secretKey = secret; return secret; }
      note("getSecretKey失败 " + JSON.stringify(d).slice(0, 160));
    } catch (e) { note("getSecretKey异常 " + e); }
    return "";
  }
  async function sigHeaders() {
    var secret = await secretKey(); if (!secret) return {};
    var ts = String(Math.round(Date.now())), nonce = randStr(8, "0123456789abcdefghijklmnopqrstuvwxyz");
    return { "x-request-timestamp": ts, "x-request-nonce": nonce, "x-request-signature": cloudHmacHex(secret, nonce + ts) };
  }
  async function taskList() {
    if (!await getUserticket(false)) return [];
    var data = await req("taskDetail", {}, false, "post"), res = data.result;
    if (!res || typeof res !== "object") { note("taskDetail异常 status=" + data.status); return []; }
    var detail = res.data && res.data.taskDetail;
    return (detail && detail.taskList) || [];
  }
  async function taskRecords() {
    if (!await getUserticket(false)) return [];
    var data = await req("taskRecords", { cursor: "" }, false, "post"), res = data.result;
    return (res && typeof res === "object" && res.data) || [];
  }
  async function initRecords() { (await taskRecords()).forEach(function (it) { if (it && it.id) st.knownIds[String(it.id)] = 1; }); }
  async function matchRecord(taskName, before) {
    var records = await taskRecords(), found = null;
    records.forEach(function (it) {
      var id = String((it && it.id) || ""); if (!id || before[id]) return;
      if (it.taskName === taskName && !found) found = it;
      st.knownIds[id] = 1;
    });
    return found;
  }
  async function doPopUp(taskCode, taskName, isChanger) {
    if (!await getUserticket(isChanger)) return;
    var before = {}; Object.keys(st.knownIds).forEach(function (k) { before[k] = 1; });
    await sleep(5000);
    var res = (await req("doPopUp", {}, isChanger, "post")).result;
    if (!res || typeof res !== "object") res = {};
    var code = res.meta && res.meta.code;
    if (String(code) === "0000" || String(code) === "0" || String(res.code) === "0000" || String(res.code) === "0") {
      var record = await matchRecord(taskName, before);
      if (record) { parts.push(taskName + "✓+" + (record.earnScoreDesc || (res.data && res.data.score) || "")); prizes.push(taskName + ":" + (record.earnScoreDesc || "")); return; }
      var score = res.data && res.data.score;
      if (score !== undefined && String(score) !== "" && String(score) !== "0" && String(score) !== "0积分") { parts.push(taskName + "✓+" + score); prizes.push(taskName + ":" + score); }
      else parts.push(taskName + "✓");
    } else note("[" + taskName + "]领取失败 " + JSON.stringify(res).slice(0, 160));
  }
  async function toFinish(taskCode, taskName, isChanger) {
    if (!await getUserticket(isChanger)) return false;
    var res = (await req("toFinish", { taskCode: taskCode }, isChanger, "post")).result;
    return !!(res && res.code === "0000");
  }
  async function dosign(taskCode, taskName) {
    if (!await getUserticket(false)) return;
    var res = (await req("dosign", { taskCode: taskCode }, false, "post")).result;
    if (!res || typeof res !== "object") res = {};
    if (String(res.code).indexOf("0000") >= 0 && res.data && res.data.score) { parts.push(taskName + "✓+" + res.data.score); prizes.push(taskName + ":" + res.data.score); }
    else note("[" + taskName + "]签到失败 " + JSON.stringify(res).slice(0, 160));
  }
  async function aiInteraction(taskCode, taskName) {
    var payload = { input: "你好", platform: 2, modelId: 0, tag: 21, subTag: 210000, conversationId: "", knowledgeId: "", referFileInfo: [] };
    var data = await req("aiQuery", payload, false, "post"), body = data.body || "";
    if (body && (body.indexOf('"finish":1') >= 0 || body.indexOf("success") >= 0)) { note("[" + taskName + "]AI互动成功"); await doPopUp(taskCode, taskName, false); return true; }
    note("[" + taskName + "]AI互动失败"); return false;
  }

  // ---- 上传 (手工 multipart 字符串 body) ----
  var seedB64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxAQEBAQEBAPEA8PEA8QDw8PDw8QDw8QFREWFhURFRUYHSggGBolGxUVITEhJSkrLi4uFx8zODMsNygtLisBCgoKDg0OGxAQGy0lICYtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAgMBIgACEQEDEQH/xAAXAAADAQAAAAAAAAAAAAAAAAAAAQID/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6A//xAAXEAEAAwAAAAAAAAAAAAAAAAABAAIR/9oACAEBAAEFAkqf/8QAFBEBAAAAAAAAAAAAAAAAAAAAEP/aAAgBAwEBPwEf/8QAFBEBAAAAAAAAAAAAAAAAAAAAEP/aAAgBAgEBPwEf/8QAFBEBAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQAGPwJf/8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABPyFf/9k=";
  var uploadBodyCache = null;
  function uploadFileBody() {
    if (uploadBodyCache !== null) return uploadBodyCache;
    var bytes = cloudBytesFromB64(seedB64), bin = "", i;
    for (i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.slice(i, i + 8192));
    var zeros = ""; while (zeros.length < 65536) zeros += "\0";
    while (bin.length < CLOUD_UPLOAD_BYTES) bin += zeros.slice(0, Math.min(65536, CLOUD_UPLOAD_BYTES - bin.length));
    uploadBodyCache = bin.slice(0, CLOUD_UPLOAD_BYTES);
    return uploadBodyCache;
  }
  function multipart(fields, fileName, fileBody) {
    var boundary = "----WebKitFormBoundary" + randStr(16), out = "";
    fields.forEach(function (f) { out += "--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + f[0] + "\"\r\n\r\n" + f[1] + "\r\n"; });
    out += "--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"\r\nContent-Type: image/jpeg\r\n\r\n" + fileBody + "\r\n--" + boundary + "--\r\n";
    return { body: out, contentType: "multipart/form-data; boundary=" + boundary };
  }
  function ymd(withTime) { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; var s = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); return withTime ? s + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) : s; }
  async function doUpload(taskCode, taskName, notifyPop) {
    if (!st.userToken) return false;
    var fileSize = CLOUD_UPLOAD_BYTES;
    var headers = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36 Edg/135.0.0.0", "Accept-Encoding": "gzip, deflate, br, zstd", "Origin": "https://pan.wo.cn", "Referer": "https://pan.wo.cn/", "Accept-Language": "zh-CN,zh;q=0.9", "Sec-Fetch-Site": "same-site", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty" };
    for (var attempt = 1; attempt <= 2; attempt++) {
      var requestTime = String(Date.now());
      var fileInfo = cloudAesEncrypt(JSON.stringify({ spaceType: "0", directoryId: "0", batchNo: ymd(false), fileName: CLOUD_UPLOAD_NAME, fileSize: fileSize, fileType: "1" }), st.userToken);
      var mp = multipart([["uniqueId", requestTime + "_" + randStr(6, "abcdefghijklmnopqrstuvwxyz0123456789")], ["accessToken", st.userToken], ["fileName", CLOUD_UPLOAD_NAME], ["psToken", "undefined"], ["fileSize", String(fileSize)], ["totalPart", "1"], ["partSize", String(fileSize)], ["partIndex", "1"], ["channel", "wocloud"], ["directoryId", "0"], ["fileInfo", fileInfo]], CLOUD_UPLOAD_NAME, uploadFileBody());
      headers["Content-Type"] = mp.contentType;
      try {
        var r = await http({ url: CLOUD_URLS.upload2C, method: "POST", headers: headers, body: mp.body });
        var res = {}; try { res = JSON.parse(r.body); } catch (e) {}
        var metaCode = String((res.meta && res.meta.code) || ""), code = String(res.code || "");
        if (r.status === 200 && (!Object.keys(res).length || ["200", "0", "0000"].indexOf(metaCode) >= 0 || ["200", "0", "0000"].indexOf(code) >= 0)) {
          st.uploaded++; note("[" + taskName + "]上传成功");
          if (taskCode) { await sleep(1000); await doPopUp(taskCode, taskName, false); }
          return true;
        }
        if (attempt < 2 && r.status >= 500) { await sleep(2000); continue; }
        note("[" + taskName + "]上传失败 HTTP" + r.status + " " + String(r.body || "").slice(0, 200)); return false;
      } catch (e) { if (attempt < 2) { await sleep(2000); continue; } note("[" + taskName + "]上传异常 " + e); }
    }
    return false;
  }
  function parseSize(v) { var m = String(v || "").toUpperCase().match(/(\d+(?:\.\d+)?)\s*([KMGT])/); if (!m) return 0; return Math.floor(parseFloat(m[1]) * Math.pow(1024, { K: 1, M: 2, G: 3, T: 4 }[m[2]])); }
  function uploadTimes(task) {
    var list = (task.taskExtend && task.taskExtend.taskProgressVOList) || [], targets = [];
    list.forEach(function (it) { var s = parseSize(it && it.progressName); if (s > 0) targets.push(s); });
    var finished = Math.max(parseInt(task.finishCount || 0, 10) || 0, 0), stageGoal = finished + 1;
    if (targets.length) {
      stageGoal = Math.min(stageGoal, targets.length);
      var remaining = Math.max(targets[stageGoal - 1] - (finished > 0 ? targets[Math.min(finished, targets.length) - 1] : 0), 0);
      if (remaining <= 0) return { times: 0, stage: stageGoal };
      return { times: Math.max(Math.ceil(remaining / CLOUD_UPLOAD_BYTES), 1), stage: stageGoal };
    }
    var required = Math.max(parseInt(task.needCount || 0, 10) || 0, 0);
    if (required > 0) stageGoal = Math.min(stageGoal, required);
    return { times: Math.max(stageGoal - finished, 0), stage: stageGoal };
  }
  async function taskByCode(code) { var list = await taskList(); for (var i = 0; i < list.length; i++) if (list[i].taskCode === code) return list[i]; return null; }
  async function finalizeGeneric(taskCode, taskName) {
    var cur = await taskByCode(taskCode); if (!cur) return;
    var finished = parseInt(cur.finishCount || 0, 10) || 0, required = parseInt(cur.needCount || 0, 10) || 0;
    if (cur.finishText === "待领取") { await doPopUp(taskCode, taskName, false); return; }
    if (cur.finishText === "已完成" || cur.finishText === "已领取" || (required > 0 && finished >= required)) {
      var record = await matchRecord(taskName, st.knownIds);
      parts.push(taskName + "✓" + (record && record.earnScoreDesc ? "+" + record.earnScoreDesc : ""));
      if (record && record.earnScoreDesc) prizes.push(taskName + ":" + record.earnScoreDesc);
    } else note("[" + taskName + "]通用完成未达标 " + finished + "/" + required + " " + (cur.finishText || ""));
  }
  async function genericTask(taskCode, taskName) {
    await toFinish(taskCode, taskName, false);
    await sleep(2000);
    // handle_unknown_task_cloud: member-point task/finish
    try {
      var d = await postJson(CLOUD_URLS.taskFinish, { taskCode: taskCode, taskStatus: { isBackUp: "1" } },
        { "User-Agent": "LianTongYunPan/5.0.4 (iOS 16.3)", "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "Accept-Encoding": "br;q=1.0, gzip;q=0.9, deflate;q=0.8", "Access-Token": st.userToken, "X-YP-Access-Token": st.userToken, "Client-Id": "1001000035", "X-YP-Client-Id": "1001000035", "App-Version": "yp-app/5.0.4", "app-type": "liantongyunpanapp", "Sys-Version": "iOS/16.3", "Accept-Language": "zh-Hans-CN;q=1.0" });
      var mc = String(d && d.meta && d.meta.code);
      if (!(mc === "90003600" || mc === "200" || mc === "0" || ["200", "0", "0000"].indexOf(String(d && d.code)) >= 0)) note("[" + taskName + "]taskFinish失败 " + JSON.stringify(d).slice(0, 160));
    } catch (e) { note("[" + taskName + "]taskFinish异常 " + e); }
    await sleep(3000);
    await finalizeGeneric(taskCode, taskName);
  }
  async function runTaskList() {
    var list = await taskList();
    if (!list.length) { note("任务列表为空"); return; }
    note("任务列表(" + list.length + "): " + list.map(function (t) { return t.taskName || "?"; }).join(","));
    for (var i = 0; i < list.length; i++) {
      await sleep(500);
      var task = list[i], tName = task.taskName || "", tCode = task.taskCode;
      var finished = parseInt(task.finishCount || 0, 10) || 0, required = parseInt(task.needCount || 0, 10) || 0;
      if (task.finishText === "待领取") { await doPopUp(tCode, tName, false); continue; }
      if (task.finishText === "已完成" || task.finishText === "已领取" || task.finishState === true || (required > 0 && finished >= required)) { note("[" + tName + "]已完成"); continue; }
      note("开始 [" + tName + "] " + finished + "/" + required);
      try {
        if (tName.indexOf("签到") >= 0) { await toFinish(tCode, tName, false); await dosign(tCode, tName); }
        else if (tName.indexOf("与AI通通互动") >= 0) { await toFinish(tCode, tName, false); await aiInteraction(tCode, tName); }
        else if (tName.indexOf("微信备份") >= 0 || tName.indexOf("通讯录备份") >= 0) note("[" + tName + "]源未适配跳过");
        else if (tName.indexOf("当月上传容量满1GB") >= 0) {
          var ut = uploadTimes(task);
          if (ut.times <= 0) { note("[" + tName + "]本阶段已完成跳过上传"); continue; }
          var maxTimes = ut.times + Math.max(5, Math.floor((ut.times + 9) / 10));
          await toFinish(tCode, tName, false);
          note("1GB上传 目标阶段" + ut.stage + " 预计" + ut.times + "次 最多" + maxTimes + "次");
          var ok = 0;
          for (var u = 0; u < maxTimes; u++) {
            if (await doUpload(tCode, tName, false)) ok++;
            if (ok > 0 && ((u + 1) >= ut.times || ok % 5 === 0)) {
              var cur = await taskByCode(tCode);
              if (cur) {
                var cf = parseInt(cur.finishCount || 0, 10) || 0;
                note("[" + tName + "]阶段进度 " + cf + "/" + (cur.needCount || 0));
                if (cf >= ut.stage || cur.finishText === "已完成" || cur.finishText === "已领取") break;
              }
            }
            await sleep(2000);
          }
          var cur2 = await taskByCode(tCode), cf2 = cur2 ? (parseInt(cur2.finishCount || 0, 10) || 0) : finished;
          parts.push(tName + "上传" + ok + "次" + (cf2 >= ut.stage ? "✓本阶段完成" : "(未完成本阶段)"));
        }
        else await genericTask(tCode, tName);
      } catch (e) { note("[" + tName + "]异常 " + e); }
    }
  }

  // ---- wohome dispatcher (QueryAllFiles/DeleteFile, param AES 加密) ----
  async function wohome(key, param) {
    if (!st.userToken) return {};
    var ts = String(Date.now()), seq = String(10000 + Math.floor(Math.random() * 90000));
    var payload = { header: { key: key, resTime: ts, reqSeq: seq, channel: "wohome", version: "", sign: md5hex(key + ts + seq + "wohome").toUpperCase() }, body: { param: cloudAesEncrypt(JSON.stringify(param), st.userToken), secret: true } };
    try {
      return await postJson(CLOUD_URLS.dispatcher, payload, { "User-Agent": "LianTongYunPan/5.1.2 (Android 10)", "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "Access-Token": st.userToken, "accesstoken": st.userToken, "Client-Id": "1001000035" }) || {};
    } catch (e) { note("[" + key + "]请求失败 " + e); return {}; }
  }
  async function queryAllFiles(pageNum) {
    var res = await wohome("QueryAllFiles", { clientId: "1001000035", spaceType: "0", sortRule: "0", parentDirectoryId: "0", pageNum: String(pageNum), pageSize: 500 });
    var rsp = (res && res.RSP) || {};
    if (String(rsp.RSP_CODE) !== "0000" || !rsp.DATA) return {};
    try { return JSON.parse(cloudAesDecrypt(rsp.DATA, st.userToken)); } catch (e) { note("查询根目录解密失败 " + e); return {}; }
  }
  async function listUploadNamed() {
    var pattern = new RegExp("^" + CLOUD_UPLOAD_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\(\\d+\\))?(\\.[^.]+)?$");
    var matched = [], seen = {};
    for (var page = 0; page < 4; page++) {
      var data = await queryAllFiles(page), files = (data && data.files) || [];
      if (!files.length) break;
      files.forEach(function (it) { if (it && it.id && !seen[it.id] && pattern.test(String(it.name || "").trim())) { seen[it.id] = 1; matched.push(it); } });
      if (files.length < 500) break;
    }
    return matched;
  }
  async function deleteRootFiles(items) {
    var targets = (items || []).filter(function (it) { return it && String(it.id || "").trim(); })
      .map(function (it) { return { id: String(it.id).trim(), isDir: String(it.type === undefined ? "1" : it.type) === "0" }; });
    var deleted = 0;
    for (var off = 0; off < targets.length; off += 100) {
      var batch = targets.slice(off, off + 100);
      var res = await wohome("DeleteFile", { spaceType: "0", vipLevel: "0", dirList: batch.filter(function (t) { return t.isDir; }).map(function (t) { return t.id; }), fileList: batch.filter(function (t) { return !t.isDir; }).map(function (t) { return t.id; }), clientId: "1001000035" });
      var rsp = (res && res.RSP) || {};
      if (String(rsp.RSP_CODE) === "0000") { deleted += batch.length; note("根目录删除成功 " + batch.length + "个"); }
      else note("根目录删除失败 " + (rsp.RSP_DESC || JSON.stringify(res).slice(0, 160)));
      await sleep(1000);
    }
    return deleted;
  }
  async function cleanDuplicates() {
    if (!st.userToken) return;
    var headers = { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) LianTongYunPan/5.1.0 (iPhone; iOS 16.6)", "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "Accept-Encoding": "br;q=1.0, gzip;q=0.9, deflate;q=0.8", "Access-Token": st.userToken, "X-YP-Access-Token": st.userToken, "Client-Id": "1001000035", "X-YP-Client-Id": "1001000035", "App-Version": "yp-app/5.1.0", "app-type": "liantongyunpanapp", "Sys-Version": "iOS/16.6" };
    // 智能扫描仅报告(安全改造: 不调用 batchClean 删用户重复文件)
    try {
      var retry = st.uploaded > 0 ? 6 : 1, dupCount = 0;
      for (var attempt = 1; attempt <= retry; attempt++) {
        var res = await postJson(CLOUD_URLS.getScanState, { pathLevelList: [{ levelType: "space", levelName: "个人云", busId: "0" }] }, headers);
        if (!res || !res.meta || res.meta.code !== "200") { note("获取扫描状态失败"); break; }
        var taskId = "", subs = (res.result && res.result.subTaskList) || [];
        for (var i = 0; i < subs.length; i++) if (subs[i].taskId) { taskId = subs[i].taskId; break; }
        dupCount = 0;
        if (taskId) {
          var page = 1, maxPage = 1;
          while (page <= maxPage) {
            var pageRes = await postJson(CLOUD_URLS.getCleanData, { pageNum: page, taskId: taskId, type: 3, pageSize: 50 }, headers);
            if (!pageRes || !pageRes.meta || pageRes.meta.code !== "200") break;
            maxPage = (pageRes.result && pageRes.result.maxPageNum) || 1;
            ((pageRes.result && pageRes.result.fileGroupList) || []).forEach(function (g) {
              (g.fileList || []).forEach(function (f, fi) { if (fi > 0 && f.fileId) dupCount++; });
            });
            page++;
          }
        }
        if (dupCount) break;
        if (attempt < retry) await sleep(Math.min(5 + (attempt - 1) * 2, 12) * 1000);
      }
      if (dupCount) parts.push("重复文件" + dupCount + "个(仅报告未删)");
    } catch (e) { note("重复扫描异常 " + e); }
    // 仅清理本次自上传的 8648 系列根目录文件
    if (st.uploaded > 0) {
      var named = await listUploadNamed();
      if (named.length) {
        var deleted = await deleteRootFiles(named);
        if (deleted) parts.push("清理自上传文件" + deleted + "个");
        else note("自上传文件删除失败");
      }
      st.uploaded = 0;
    }
  }

  // ---- 家乡打卡抽奖 (activityId=MjU=) ----
  function lotteryHeaders() {
    return { "User-Agent": "Mozilla/5.0 (Linux; Android 10; MI 8 Build/QKQ1.190828.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.146 Mobile Safari/537.36/woapp LianTongYunPan/5.1.2 (Android 10)", "Accept": "application/json, text/plain, */*", "source-type": "woapi", "Sec-Fetch-Site": "same-origin", "clientId": "1001000165", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "token": st.userToken, "X-SH-Access-Token": "", "Sec-Fetch-Mode": "cors", "X-YP-Access-Token": st.userToken, "X-YP-Client-Id": "1001000165", "X-Requested-With": "com.chinaunicom.bol.cloudapp", "X-YP-GRAY-FLAG": "undefined", "Sec-Fetch-Dest": "empty" };
  }
  function hometownHeaders() {
    return { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) LianTongYunPan/5.1.0 (iPhone; iOS 16.6)", "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "Accept-Language": "zh-CN,zh-Hans;q=0.9", "source-type": "woapi", "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty", "clientId": "1001000165", "X-YP-Client-Id": "1001000165", "X-YP-Access-Token": st.userToken, "token": st.userToken, "X-SH-Access-Token": "", "X-YP-GRAY-FLAG": "undefined", "requestTime": String(Date.now()) };
  }
  function activityHeaders(activityId) {
    var h = { "User-Agent": "Mozilla/5.0 (Linux; Android 10; MI 8 Build/QKQ1.190828.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.146 Mobile Safari/537.36/woapp LianTongYunPan/5.1.2 (Android 10)", "Accept": "application/json, text/plain, */*", "Accept-Language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7", "source-type": "woapi", "clientId": "1001000165", "client-Id": "1001000165", "token": st.userToken, "accessToken": st.userToken, "access-token": st.userToken, "X-YP-Access-Token": st.userToken, "X-YP-Client-Id": "1001000165", "X-SH-Access-Token": "", "X-Requested-With": "com.chinaunicom.bol.cloudapp", "X-YP-GRAY-FLAG": "undefined", "Origin": "https://panservice.mail.wo.cn" };
    if (activityId === "MjU=" && st.ticket && mobile) {
      h["Referer"] = "https://panservice.mail.wo.cn/h5/activitymobile/fileUploadActive?touchpoint=300200030001&type=06&ticket=" + st.ticket + "&version=iphone_c%4012.0801&timestamp=" + Date.now() + "&desmobile=" + mobile + "&num=0&postage=01addda9786dc7eb5ca0eacd9acd664a&activityId=" + encodeURIComponent(activityId) + "&clientid=1001000003&userNumber=" + mobile;
    } else if (activityId) {
      h["Referer"] = "https://panservice.mail.wo.cn/h5/activitymobile/fileUploadActive?touchpoint=300300010005&activityId=" + encodeURIComponent(activityId) + "&token=" + st.userToken;
    }
    return h;
  }
  function drawCountOf(res) {
    var result = res && res.result;
    if (typeof result === "number") return result;
    if (!result || typeof result !== "object") return 0;
    var v = result.times;
    if (v === undefined || v === null) { var keys = ["lotteryTimes", "freeTimes", "drawTimes", "count"]; for (var i = 0; i < keys.length; i++) if (keys[i] in result) { v = result[keys[i]]; break; } }
    return parseInt(v || 0, 10) || 0;
  }
  async function phoneProvince() {
    if (st.provinceCode && st.provinceName) return true;
    if (!st.userToken || !mobile) return false;
    try {
      var d = await postJson(CLOUD_URLS.queryPhoneLocation, { mobile: cloudAesEncrypt(mobile, "CBWGjFHjZdhTf7h8") }, hometownHeaders());
      if (d && d.meta && String(d.meta.code) === "200" && d.result && d.result.provinceCode && d.result.provinceName) {
        st.provinceCode = String(d.result.provinceCode); st.provinceName = String(d.result.provinceName);
        note("家乡打卡归属地 " + st.provinceName + "(" + st.provinceCode + ")"); return true;
      }
      note("查询号码归属地失败 " + JSON.stringify(d).slice(0, 160));
    } catch (e) { note("查询号码归属地异常 " + e); }
    return false; // 源还有 city_info 兜底, Loon 侧无此数据
  }
  async function lotteryTimes(activityId, headers) {
    var h = headers || lotteryHeaders(); h["requestTime"] = String(Date.now());
    var d = await getJson(CLOUD_URLS.lotteryTimes + "?activityId=" + encodeURIComponent(activityId), h);
    st.lotteryTimes = d; return d;
  }
  async function ensureActivityOpen(activityId) {
    var headers = activityHeaders(activityId);
    try {
      var checkH = activityHeaders(activityId); checkH["requestTime"] = String(Date.now());
      var check = await getJson(CLOUD_URLS.checkActivityStatus + "?activityId=" + encodeURIComponent(activityId), checkH);
      if (check && check.meta && String(check.meta.code) === "200" && check.result && String(check.result.state) === "1") return true;
    } catch (e) { note("查询活动开启状态失败 " + e); }
    if (!await phoneProvince()) { note("开启抽奖活动失败 缺省份信息"); return false; }
    try {
      var openH = activityHeaders(activityId); openH["requestTime"] = String(Date.now()); openH["Content-Type"] = "application/json";
      var d = await postJson(CLOUD_URLS.openActivity, { activityId: activityId, provinceCode: st.provinceCode, provinceName: st.provinceName }, openH);
      if (d && d.meta && String(d.meta.code) === "200" && d.result && String(d.result.state) === "1") { note("家乡打卡开启成功"); return true; }
      note("家乡打卡开启结果 " + ((d && (d.msg || (d.meta && d.meta.message))) || JSON.stringify(d).slice(0, 160)));
    } catch (e) { note("开启抽奖活动异常 " + e); }
    return false;
  }
  async function activityUpload(activityId) {
    if (!st.userToken) return false;
    var fileSize = CLOUD_UPLOAD_BYTES;
    var fileInfo = cloudAesEncrypt(JSON.stringify({ batchNo: ymd(true), fileName: CLOUD_UPLOAD_NAME, fileSize: fileSize, fileType: 1, directoryId: "0", spaceType: "0" }), st.userToken);
    var headers = { "User-Agent": "Mozilla/5.0 (Linux; Android 10; MI 8 Build/QKQ1.190828.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.146 Mobile Safari/537.36/woapp LianTongYunPan/5.1.2 (Android 10)", "Accept": "*/*", "Accept-Language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7", "Origin": "https://panservice.mail.wo.cn", "Referer": "https://panservice.mail.wo.cn/h5/activitymobile/fileUploadActive?touchpoint=300300010005&activityId=" + encodeURIComponent(activityId) + "&token=" + st.userToken, "X-Requested-With": "com.chinaunicom.bol.cloudapp", "accessToken": st.userToken, "access-token": st.userToken, "client_id": "1001000165", "X-YP-GRAY-FLAG": "undefined", "requestTime": String(Date.now()) };
    var mp = multipart([["uniqueId", Date.now() + "_" + Math.random()], ["accessToken", st.userToken], ["psToken", "undefined"], ["totalPart", "1"], ["partSize", String(fileSize)], ["partIndex", "1"], ["channel", "wocloud"], ["directoryId", "0"], ["fileName", CLOUD_UPLOAD_NAME], ["fileSize", String(fileSize)], ["fileInfo", fileInfo]], CLOUD_UPLOAD_NAME, uploadFileBody());
    headers["Content-Type"] = mp.contentType;
    try {
      var r = await http({ url: CLOUD_URLS.activityUpload2C, method: "POST", headers: headers, body: mp.body });
      var res = {}; try { res = JSON.parse(r.body); } catch (e) {}
      if (r.status === 200 && (["200", "0", "0000"].indexOf(String(res.code || "")) >= 0 || ["200", "0", "0000"].indexOf(String((res.meta && res.meta.code) || "")) >= 0)) {
        st.uploaded++; note("家乡打卡上传成功"); return true;
      }
      note("家乡打卡上传失败 HTTP" + r.status + " " + String(r.body || "").slice(0, 200));
    } catch (e) { note("家乡打卡上传异常 " + e); }
    return false;
  }
  async function drawLottery() {
    var activityId = "MjU="; // 源默认(可被 UNICOM_CLOUD_LOTTERY_ACTIVITY_ID 覆盖, Loon 无此配置)
    var headers = lotteryHeaders();
    try {
      var checkH = lotteryHeaders(); checkH["requestTime"] = String(Date.now());
      var probe = await getJson(CLOUD_URLS.lotteryTimes + "?activityId=" + encodeURIComponent(activityId), checkH);
      var probeCode = String(probe && probe.meta && probe.meta.code);
      if (probeCode !== "200" && probeCode !== "90003603") { note("抽奖活动无效 " + JSON.stringify(probe).slice(0, 160)); parts.push("家乡打卡:活动无效"); return; }
      st.lotteryTimes = probe;
    } catch (e) { note("查询抽奖活动失败 " + e); return; }
    try {
      var timesRes = st.lotteryTimes;
      var timesCode = String(timesRes && timesRes.meta && timesRes.meta.code);
      var count = timesCode === "200" ? drawCountOf(timesRes) : 0;
      if (timesCode === "90003603" || count <= 0) {
        if (await ensureActivityOpen(activityId) && await activityUpload(activityId)) {
          for (var w = 0; w < 8; w++) { // wait_cloud_lottery_times
            await sleep(1000);
            try { var refreshed = await lotteryTimes(activityId, lotteryHeaders()); if (refreshed && refreshed.meta && String(refreshed.meta.code) === "200" && drawCountOf(refreshed) > 0) { timesRes = refreshed; break; } } catch (e) {}
          }
          timesRes = st.lotteryTimes; timesCode = String(timesRes && timesRes.meta && timesRes.meta.code);
          count = timesCode === "200" ? drawCountOf(timesRes) : 0;
        }
      }
      try { // 上次抽奖记录
        var rec = await getJson(CLOUD_URLS.lotteryRecord + "?activityId=" + encodeURIComponent(activityId), hometownHeaders());
        if (rec && rec.meta && String(rec.meta.code) === "200") note("家乡打卡上次抽奖 " + (((rec.result || [])[0] || {}).prizeName || "暂无抽奖记录"));
      } catch (e) {}
      if (timesCode === "90003603" || count <= 0) { parts.push("家乡打卡:无抽奖机会"); return; }
      if (timesCode !== "200") { note("查询抽奖次数失败 " + JSON.stringify(timesRes).slice(0, 160)); return; }
      for (var i = 0; i < count; i++) {
        var drawH = lotteryHeaders(); drawH["requestTime"] = String(Date.now()); drawH["Content-Type"] = "application/json";
        var d = await postJson(CLOUD_URLS.lottery, { activityId: activityId }, drawH);
        if (d && d.meta && d.meta.code === "92000017") { parts.push("家乡打卡:已抽奖"); return; }
        if (d && d.result) { var prize = d.result.prizeName || ""; parts.push("家乡打卡抽奖:" + prize); if (prize) prizes.push("家乡打卡:" + prize); continue; }
        note("抽奖无结果 " + JSON.stringify(d).slice(0, 160));
      }
    } catch (e) { note("抽奖失败 " + e); }
  }
  async function vote() { // 源 vote_cloud: ypid_list 从未赋值, 无候选 id 时不执行(不臆造)
    var ypidList = [];
    if (!st.userToken || !ypidList.length) return;
    var headers = { "Accept": "application/json, text/plain, */*", "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) LianTongYunPan/4.0.2 (iPhone; iOS 16.6)", "Sec-Fetch-Mode": "cors", "clientId": "1001000165", "Origin": "https://panservice.mail.wo.cn", "Sec-Fetch-Dest": "empty", "Sec-Fetch-Site": "same-origin", "X-YP-Access-Token": st.userToken, "token": st.userToken, "X-YP-Client-Id": "1001000165", "X-SH-Access-Token": "", "source-type": "woapi" };
    for (var i = 0; i < 3; i++) { try { await postJson(CLOUD_URLS.vote, { activityId: "MjQ=", id: ypidList[Math.floor(Math.random() * ypidList.length)] }, headers); } catch (e) { note("投票失败 " + e); } await sleep(1000); }
  }


  // ---- 云盘乘风破浪/披荆斩棘2026 (yang7758258 unicom_cmf.py 包装器移植; 原 lt_cmf2026.py 未公开) ----
  // 环节: 激活->第一关选角色 moveFile2Person(延迟轮询 levelProgress)->第二关每日打卡+15浪花值
  //       ->第三关芒果AI视频->抽奖; hangValue/userInfo 挂机值/排名只读。活动截止 2026-10-31。
  async function cmfTask() {
    if (!opts || !opts.cmf) return; // 乘风破浪2026已截止,开关已删
    if (Date.now() > new Date("2026-10-31T23:59:59+08:00").getTime()) { parts.push("乘风破浪2026:活动已结束(2026-10-31截止)"); return; }
    if (!st.userToken) return;
    var base = "https://panservice.mail.wo.cn/activity";
    async function actGet(path, qs) { var h = activityHeaders(""); h["requestTime"] = String(Date.now()); return await getJson(base + path + (qs ? "?" + qs : ""), h); }
    async function actPost(path, payload) { var h = activityHeaders(""); h["requestTime"] = String(Date.now()); h["Content-Type"] = "application/json";
      var r = await postJson(base + path, payload || {}, h);
      if (r && r.meta && String(r.meta.code) === "92000014") { note("乘风破浪云盘token失效,重登重试"); var t = await getNativeTicket(); if (t && await dispatcherLogin(t)) { h = activityHeaders(""); h["requestTime"] = String(Date.now()); h["Content-Type"] = "application/json"; r = await postJson(base + path, payload || {}, h); } }
      return r; }
    try {
      var status = await actGet("/checkActivityStatus", "");
      if (status && status.result && String(status.result.state) !== "1") { parts.push("乘风破浪2026:活动未开启/已结束"); return; }
      var lvRes = await actPost("/levelProgress", {});
      var lv = parseInt((lvRes && lvRes.result && (lvRes.result.maxPassLevel || lvRes.result.level)) || 0, 10) || 0;
      if (lv < 1) {
        var sel = await actPost("/moveFile2Person", {});
        if (sel && sel.meta && String(sel.meta.code) === "200") {
          for (var i = 0; i < 6 && lv < 1; i++) { await sleep(3000); lvRes = await actPost("/levelProgress", {}); lv = parseInt((lvRes && lvRes.result && (lvRes.result.maxPassLevel || lvRes.result.level)) || 0, 10) || 0; }
        }
        parts.push("乘风破浪选角色:" + (lv >= 1 ? "已过第一关" : "未确认"));
      }
      var ci = await actPost("/checkin", {});
      if (ci && ci.meta && String(ci.meta.code) === "200") parts.push("乘风破浪打卡:+15浪花值");
      else if (ci) note("乘风破浪打卡 " + JSON.stringify(ci).slice(0, 140));
      var hang = null;
      for (var k = 0; k < 3 && !hang; k++) { var hr = await actPost("/hangValue/userInfo", {}); if (hr && hr.result) hang = hr.result; else await sleep(3000); }
      if (hang) parts.push("挂机值" + (hang.hangValue || hang.value || "") + (hang.rank ? " 排名" + hang.rank : ""));
      var times = await actGet("/lottery/lottery-times", "");
      var count = drawCountOf(times);
      while (count > 0) { var d = await actPost("/lottery", {}); var prize = d && d.result && (d.result.prizeName || d.result.name); if (prize) { parts.push("乘风破浪抽奖:" + prize); prizes.push("乘风破浪:" + prize); } else break; count--; await sleep(1500); }
    } catch (e) { note("乘风破浪异常 " + e); }
  }

  // ---- 主流程 (源 ltyp_task) ----
  try {
    var ticket = await getNativeTicket();
    if (!ticket) { if (!parts.length) parts.push("获取ticket失败"); done(); return; }
    if (!await dispatcherLogin(ticket)) { parts.push("云盘登录失败"); done(); return; }
    await sleep(500);
    await userInfo();
    await initRecords();
    await sleep(500);
    await secretKey();
    await runTaskList();
    await sleep(500);
    await userInfo();
    if (st.initialAvail !== null && st.avail !== null) {
      var earned = parseInt(st.avail, 10) - parseInt(st.initialAvail, 10);
      if (earned > 0) parts.push("积分+" + earned);
    }
    await sleep(2000);
    await drawLottery();
    await cmfTask();
    await vote();
    await sleep(2000);
    await cleanDuplicates();
  } catch (e) {
    note("异常 " + e); parts.push("异常:" + String(e && e.message || e).slice(0, 60));
  }
  done();
}


// ---- 青龙移植: .unicom-parts/security-aiting.js ----
// ===== 安全管家 + 联通爱听（移植自 aliezencore/qingLongScripts chinaUnicom.py v1.0.5）=====
// 安全管家: L6501-7405 securityButlerTask；爱听: L7406-7557 + L8093-8980 aiting_task；常量 L310-326。
// 依赖主脚本 helpers: http/httpJson/openPlat(本片段未用)/md5hex/sha256bytes/b64encode/randStr/sleep/headerOf/ckVal/acctId/log。
// acct 字段: {cookie, imei, id, onlineBody?(含 token_online=，爱听沃阅读登录用)}。
// 安全说明: 黑名单/标记/同步通讯录按源码使用固定假号码 13088888888 / 13088330789(tagIds[26]) /
//   通讯录 [{13088888888,水水}]，不拉黑/标记真实号码、不上传真实通讯录；骚扰拦截按源码把
//   rings-once(响一声) content 置 "0"，会改动账号该项设置。
// 未真机验证。源码抓取中被脱敏的赋值按上下文还原并在下方标注（getTicketByNative 的 token=ecs_token、
//   sec_token 取 data、爱听 accesstoken/woread_token/biz_token），均做多形态兼容解析。

// ---- 通用小工具（sa 前缀防与主脚本/其它片段冲突）----
function saUtf8(s){var b=[];s=String(s);for(var i=0;i<s.length;i++){var ch=s.charCodeAt(i);if(ch<128)b.push(ch);else if(ch<2048)b.push(192|(ch>>6),128|(ch&63));else b.push(224|(ch>>12),128|((ch>>6)&63),128|(ch&63));}return b;}
function saHex(bytes,upper){var s="";for(var i=0;i<bytes.length;i++){var v=bytes[i].toString(16);s+=(v.length<2?"0":"")+v;}return upper?s.toUpperCase():s;}
function saUnquote(s){try{return decodeURIComponent(String(s||""));}catch(e){return String(s||"");}}
function saTs14(d){d=d||new Date();function p(n){return (n<10?"0":"")+n;}return ""+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
function saHmacSha256Hex(key,msg){var k=saUtf8(key);if(k.length>64)k=sha256bytes(k);while(k.length<64)k.push(0);var ip=k.map(function(x){return x^54;}),op=k.map(function(x){return x^92;});return saHex(sha256bytes(op.concat(sha256bytes(ip.concat(saUtf8(msg))))));}
function saJea(resp){var m=String(headerOf(resp&&resp.headers,"set-cookie")||"").match(/_jea_id=([^;,]+)/);return m?m[1]:"";}
function saMobile(acct){var id=acct.id&&/^1\d{10}$/.test(acct.id)?acct.id:acctId(acct.cookie||"");return /^1\d{10}$/.test(id||"")?id:"";}
function saTokenOnline(acct){if(acct.tokenOnline)return acct.tokenOnline;var m=String(acct.onlineBody||"").match(/(?:^|&)token_online=([^&]+)/);return m?saUnquote(m[1]):"";}

// ---- 纯 JS AES-128-CBC 加密（PKCS7），S 盒由 GF(2^8) 生成 ----
// 已知向量: key=000102..0f iv=0 明文 00112233..ff 首块密文 69c4e0d86a7b0430d8cdb78070b4c55a
var SA_SBOX=(function(){var p=1,q=1,s=[];do{p=p^(p<<1)^(p&128?27:0);p&=255;q^=q<<1;q^=q<<2;q^=q<<4;q&=255;if(q&128)q^=9;var x=q,y=((x<<1)|(x>>7))&255,z=((x<<2)|(x>>6))&255,w=((x<<3)|(x>>5))&255,v=((x<<4)|(x>>4))&255;s[p]=(x^y^z^w^v^99)&255;}while(p!==1);s[0]=99;return s;})();
var SA_RCON=[1,2,4,8,16,32,64,128,27,54];
function saAesBlock(input,key){ // input/key: 16 字节数组
  var w=key.slice(),i,j;
  for(i=4;i<44;i++){var t=w.slice((i-1)*4,i*4);if(i%4===0){t=[SA_SBOX[t[1]]^SA_RCON[i/4-1],SA_SBOX[t[2]],SA_SBOX[t[3]],SA_SBOX[t[0]]];}for(j=0;j<4;j++)w.push(w[(i-4)*4+j]^t[j]);}
  var s=[];for(i=0;i<16;i++)s.push(input[i]^w[i]);
  function xtime(a){return ((a<<1)^(a&128?27:0))&255;}
  for(var round=1;round<=10;round++){
    for(i=0;i<16;i++)s[i]=SA_SBOX[s[i]];
    var t2=s.slice(); // ShiftRows: state 按列优先 s[col*4+row]
    for(i=0;i<4;i++)for(j=0;j<4;j++)s[j*4+i]=t2[((j+i)%4)*4+i];
    if(round<10){for(j=0;j<4;j++){var a=s.slice(j*4,j*4+4);s[j*4]=xtime(a[0])^(xtime(a[1])^a[1])^a[2]^a[3];s[j*4+1]=a[0]^xtime(a[1])^(xtime(a[2])^a[2])^a[3];s[j*4+2]=a[0]^a[1]^xtime(a[2])^(xtime(a[3])^a[3]);s[j*4+3]=(xtime(a[0])^a[0])^a[1]^a[2]^xtime(a[3]);}}
    for(i=0;i<16;i++)s[i]^=w[round*16+i];
  }
  return s;
}
function saAesCbcB64Hex(text,key,iv,upper){ // 源码: AES-CBC/PKCS7 -> hex -> base64(hex 文本)
  var data=saUtf8(typeof text==="string"?text:JSON.stringify(text));
  var kb=saUtf8(key).slice(0,16),ib=saUtf8(iv).slice(0,16);
  while(kb.length<16)kb.push(0);while(ib.length<16)ib.push(0);
  var pad=16-(data.length%16);for(var i=0;i<pad;i++)data.push(pad);
  var prev=ib,out=[];
  for(var off=0;off<data.length;off+=16){var blk=[];for(i=0;i<16;i++)blk.push(data[off+i]^prev[i]);prev=saAesBlock(blk,kb);out=out.concat(prev);}
  return b64encode(saHex(out,upper));
}

// ================= 安全管家 =================
async function securityTask(acct,lines){
  var ecs=ckVal(acct.cookie||"","ecs_token"),mobile=saMobile(acct);
  if(!ecs){lines.push("安全管家:缺ecs_token，跳过");return;}
  var devId=randStr(32);
  var APP_UA="ChinaUnicom4.x/12.3.1 (com.chinaunicom.mobilebusiness; build:77; iOS 16.6.0) Alamofire/4.7.3 unicom{version:iphone_c@12.0301}";
  var H5_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.0301};ltst;OSVersion/16.6";
  var UCA_Q="product_line=uasp&entry_point=h5&entry_point_id=edop_unicom_3a6cc75a";
  var UCA_Q2="product_line=uasp&entry_point=h5&entry_point_id=wxdefbc1986dc757a6";
  var secToken="",jfTicket="",jeaId="",secretKey="",gained=0,doneNames=[],skipped=[];
  try{
    // 1) getTicketByNative_sec（token=ecs_token 为脱敏处按上下文还原；源码重试 3 次）
    var ticket1="";
    for(var attempt=0;attempt<3&&!ticket1;attempt++){
      try{
        var ck="PvSessionId="+saTs14()+devId+";c_mobile="+mobile+"; c_version=iphone_c@11.0800; city=036||90063345|-99;devicedId="+devId+"; ecs_token="+ecs+";t3_token=";
        var r1=await httpJson({url:"https://m.client.10010.com/edop_ng/getTicketByNative?token="+encodeURIComponent(ecs)+"&appId=edop_unicom_3a6cc75a",method:"GET",headers:{"Cookie":ck,"Accept":"*/*","Connection":"keep-alive","Content-Type":"application/x-www-form-urlencoded","User-Agent":APP_UA,"Accept-Language":"zh-Hans-CN;q=1.0"}});
        ticket1=(r1.data&&(r1.data.ticket||(r1.data.data&&r1.data.data.ticket)))||"";
        if(!ticket1)log("安全管家 getTicketByNative失败 "+JSON.stringify(r1.data).slice(0,120));
      }catch(e){log("安全管家 getTicketByNative异常 "+e);}
      if(!ticket1&&attempt<2)await sleep(2000);
    }
    if(!ticket1){lines.push("安全管家:获取ticket失败");return;}
    // 2) getAuthToken_sec -> sec_token（脱敏赋值，多形态兼容）
    var r2=await httpJson({url:"https://uca.wo116114.com/api/v1/auth/ticket?"+UCA_Q,method:"POST",headers:{"User-Agent":APP_UA,"Content-Type":"application/json","clientType":"uasp_unicom_applet"},body:JSON.stringify({productId:"",type:1,ticket:ticket1})});
    var d2=r2.data&&r2.data.data;
    secToken=typeof d2==="string"?d2:((d2&&(d2.access_token||d2.token||d2.authToken||d2.accessToken))||"");
    if(!secToken){lines.push("安全管家:获取auth token失败("+(r2.data&&(r2.data.msg||r2.data.code)||"无响应")+")");return;}
    // 3) getTicketForJF_sec -> 积分 ticket + page/query 预热两次取 _jea_id（源码即调两次）
    var r3=await httpJson({url:"https://uca.wo116114.com/api/v1/auth/getTicket?"+UCA_Q,method:"POST",headers:{"User-Agent":APP_UA,"Content-Type":"application/json","auth-sa-token":secToken,"clientType":"uasp_unicom_applet"},body:JSON.stringify({productId:"91311616",phone:mobile})});
    jfTicket=(r3.data&&r3.data.data&&r3.data.data.ticket)||"";
    if(!jfTicket){lines.push("安全管家:获取积分ticket失败");return;}
    function jfHeaders(extra){var h={"ticket":saUnquote(jfTicket),"User-Agent":H5_UA,"partnersid":"1702","clienttype":"uasp_unicom_applet","Content-Type":"application/json"};if(jeaId)h["Cookie"]="_jea_id="+jeaId+";";for(var k in (extra||{}))h[k]=extra[k];return h;}
    for(var q=0;q<2;q++){var rq=await httpJson({url:"https://m.jf.10010.com/jf-external-application/page/query",method:"POST",headers:jfHeaders(),body:JSON.stringify({activityId:"s747395186896173056",partnersId:"1702"})});jeaId=saJea(rq.resp)||jeaId;}
    async function userInfo(){var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/userInfo",method:"POST",headers:jfHeaders({"User-Agent":"Mozilla/5.0 (Linux; Android 9; ONEPLUS A5000 Build/PKQ1.180716.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/138.0.7204.179 Mobile Safari/537.36"}),body:"{}"});jeaId=saJea(r.resp)||jeaId;return r.data&&r.data.code==="0000"?r.data.data:null;}
    var before=await userInfo();
    // 4) getSecretKey + HMAC-SHA256(nonce+ts) hex 签名头
    var rs=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/getSecretKey",method:"GET",headers:jfHeaders({"Accept":"application/json, text/plain, */*","Origin":"https://m.jf.10010.com"})});
    secretKey=(rs.data&&rs.data.code==="0000"&&rs.data.data&&rs.data.data.secretKey)||"";
    function sigHeaders(){if(!secretKey)return{};var ts=String(Date.now()),nonce=randStr(8,"0123456789abcdefghijklmnopqrstuvwxyz");return {"x-request-timestamp":ts,"x-request-nonce":nonce,"x-request-signature":saHmacSha256Hex(secretKey,nonce+ts)};}
    function ucaHeaders(extra){var h={"User-Agent":APP_UA,"auth-sa-token":secToken,"clientType":"uasp_unicom_applet","Content-Type":"application/json"};for(var k in (extra||{}))h[k]=extra[k];return h;}
    async function ucaPost(url,body,extra){var r=await httpJson({url:url,method:"POST",headers:ucaHeaders(extra),body:JSON.stringify(body)});return r.data||{};}
    // 任务动作（号码/内容与源码一致，见文件头安全说明）
    async function operateBlacklist(phone,typeVal){var body={productId:"91015539",type:1,operationType:typeVal,contents:[{content:phone,contentTag:"",nickname:null,configTime:null}]};if(typeVal===0)body.blacklistSource=0;return ucaPost("https://uca.wo116114.com/sjgj/woAssistant/umm/configs/v1/config?"+UCA_Q2,body,{"token":secToken,"Cookie":"devicedId="+devId});}
    async function addBlacklist(){var phone="13088888888",ok=function(r){return r&&(String(r.code)==="0000"||String(r.code)==="0"||r.msg==="成功");};var res=await operateBlacklist(phone,0);if(ok(res))return true;
      if(res&&res.msg&&res.msg.indexOf("号码已存在")>=0){var del=await operateBlacklist(phone,1);if(del&&(String(del.code)==="0000"||String(del.code)==="0"||(del.msg&&/成功|不在黑名单/.test(del.msg)))){await sleep(2000);return ok(await operateBlacklist(phone,0));}}return false;}
    async function doAction(name){
      if(name==="联通助理-添加黑名单")return addBlacklist();
      if(name==="联通助理-号码标记"){await ucaPost("https://uca.wo116114.com/sjgj/unicomAssistant/uasp/configs/v1/addressBook/saveTagPhone?"+UCA_Q2,{tagPhoneNo:"13088330789",tagIds:[26],status:0,productId:"91311616"});return true;}
      if(name==="联通助理-同步通讯录"){await ucaPost("https://uca.wo116114.com/sjgj/unicomAssistant/uasp/configs/v1/addressBookBatchConfig?"+UCA_Q,{addressBookDTOList:[{addressBookPhoneNo:"13088888888",addressBookName:"水水"}],productId:"91311616",opType:"1"});return true;}
      if(name==="联通助理-骚扰拦截设置"){await ucaPost("https://uca.wo116114.com/sjgj/woAssistant/umm/configs/v1/config?"+UCA_Q2,{contents:[{name:"rings-once",contentTag:"8",contentName:"响一声",content:"0",icon:"alerting"}],operationType:0,type:3,productId:"91311616"});return true;}
      if(name==="联通助理-查看周报"){await ucaPost("https://uca.wo116114.com/sjgj/unicomAssistant/uasp/configs/v1/weeklySwitchStatus?"+UCA_Q2,{productId:"91311616"});await ucaPost("https://uca.wo116114.com/sjgj/unicomAssistant/uasp/report/v1/queryKeyData?"+UCA_Q2,{productId:"91311616"});await ucaPost("https://uca.wo116114.com/sjgj/unicomAssistant/uasp/report/v1/weeklySummary?"+UCA_Q2,{productId:"91311616"});return true;}
      return false;
    }
    async function receive(taskCode){var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/receive",method:"POST",headers:jfHeaders(sigHeaders()),body:JSON.stringify({taskCode:taskCode})});jeaId=saJea(r.resp)||jeaId;var sc=r.data&&r.data.data&&r.data.data.score;if(sc)gained+=Number(sc)||0;return sc||0;}
    // 5) executeAllTasks_sec
    var rd=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/taskDetail",method:"POST",headers:jfHeaders(),body:"{}"});
    jeaId=saJea(rd.resp)||jeaId;
    var taskList=(rd.data&&rd.data.data&&rd.data.data.taskDetail&&rd.data.data.taskDetail.taskList)||null;
    if(!taskList){lines.push("安全管家:任务列表获取失败("+(rd.data&&(rd.data.msg||rd.data.code)||"无响应")+")");return;}
    var known=["联通助理-添加黑名单","联通助理-号码标记","联通助理-同步通讯录","联通助理-骚扰拦截设置","联通助理-查看周报"];
    for(var ti=0;ti<taskList.length;ti++){
      var task=taskList[ti],name=task.taskName||"",isSign=name.indexOf("签到")>=0;
      if(known.indexOf(name)<0&&!isSign){if(Number(task.finishCount)!==Number(task.needCount))skipped.push(name);continue;}
      var remain=(Number(task.needCount)||0)-(Number(task.finishCount)||0);
      try{
        if(remain>0){
          for(var i=0;i<Math.min(remain,5);i++){
            await sleep(3000);
            if(isSign){var rsign=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/sign",method:"POST",headers:jfHeaders(sigHeaders()),body:JSON.stringify({taskCode:task.taskCode})});jeaId=saJea(rsign.resp)||jeaId;await receive(task.taskCode);doneNames.push(name);break;}
            var fh=jfHeaders(sigHeaders());fh["token"]=secToken;if(!jeaId)fh["Cookie"]="devicedId="+devId;
            await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/toFinish",method:"POST",headers:fh,body:JSON.stringify({taskCode:task.taskCode})});
            await doAction(name);
            await sleep(10000); // 源码领分前等待
            await receive(task.taskCode);
            doneNames.push(name);
          }
        }else if(task.finishText==="待领取"){await sleep(3000);await receive(task.taskCode);doneNames.push(name+"(领分)");}
      }catch(e){log("安全管家任务["+name+"]异常 "+e);}
    }
    var after=await userInfo();
    var pts=after?("积分"+after.availableScore+(before?"(+"+(Number(after.availableScore)-Number(before.availableScore))+")":"")+" 今日已赚"+(after.todayEarnScore||0)):("本次领分"+gained);
    lines.push("安全管家:"+(doneNames.length?("已做"+doneNames.join("/")+" "):"任务均已完成 ")+pts+(skipped.length?(" 跳过:"+skipped.join("/")):""));
  }catch(e){lines.push("安全管家:异常 "+e);}
}

// ================= 联通爱听 =================
var SA_AT_BASE="https://pcc.woread.com.cn";
var SA_AT_SIGN_APPKEY="7ZxQ9rT3wE5sB2dF",SA_AT_SIGN_API="woread!@#qwe1234",SA_AT_SIGN_REQ="46iCw24ewAZbNkK6";
var SA_AT_AES_KEY="j2K81755sxV12wFx",SA_AT_AES_IV="16-Bytes--String";
var SA_WOREAD_KEY="woreadst^&*12345",SA_ADDREAD_KEY="UNS#READDAY39COM";
function saAtSign(params,key){var s=Object.keys(params).sort().map(function(k){return k+"="+params[k];}).join("&");return md5hex(s+"&key="+key);}
function saAtNonce(){return String(100000+Math.floor(Math.random()*900000));}
function saAtImei(acct){if(acct.imei&&/^\d{15}$/.test(acct.imei))return acct.imei;var raw="";for(var i=0;i<14;i++)raw+=Math.floor(Math.random()*10);var sum=0;for(i=13;i>=0;i-=2){var d=Number(raw[i])*2;if(d>9)d-=9;sum+=d;}for(i=12;i>=0;i-=2)sum+=Number(raw[i]);return raw+((10-(sum%10))%10);}

async function aitingTask(acct,lines){
  var mobile=saMobile(acct);
  if(!mobile){lines.push("联通爱听:无手机号(id/c_mobile)，跳过");return;}
  var tokenOnline=saTokenOnline(acct);
  var woreadToken="",jwt="",bizToken="",baseUserid=mobile,bizTicket="",stats="",jeaId="",secretKey="";
  var popScore=0,doneNames=[],skipped=[];
  function reqHeaders(){var ts=String(Date.now()),nonce=saAtNonce();var p={jwt:jwt,nonestr:nonce,osversion:"Android12",terminalName:"Redmi",timestamp:ts};return {"AuthorizationClient":"Bearer "+jwt,"statisticsinfo":stats,"requerttime":ts,"nonestr":nonce,"requertid":saAtSign(p,SA_AT_SIGN_REQ)};}
  try{
    // 1) 沃阅读登录: 先 app/auth 取 accesstoken（源码 woread_auth L10159；爱听函数内 accesstoken
    //    脱敏，按此还原使爱听可独立运行），再 account/login（tokenOnline+phone AES 加密 sign）
    var accessToken=acct.woreadAccessToken||"";
    if(!accessToken){
      var pid="10000002",tsMs=String(Date.now());
      var authSign=saAesCbcB64Hex({timestamp:saTs14()},SA_WOREAD_KEY,SA_AT_AES_IV,false);
      var ra=await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/app/auth/"+pid+"/"+tsMs+"/"+md5hex(pid+"7k1HcDL8RKvc"+tsMs),method:"POST",headers:{"Content-Type":"application/json","User-Agent":"Dalvik/2.1.0 (Linux; U; Android 12; Mi 10 Pro MIUI/21.11.3);unicom{version:android@11.0802}"},body:JSON.stringify({sign:authSign})});
      accessToken=(ra.data&&ra.data.code==="0000"&&ra.data.data&&ra.data.data.accesstoken)||"";
    }
    var inner={};if(tokenOnline)inner.tokenOnline=saAesCbcB64Hex(tokenOnline,SA_WOREAD_KEY,SA_AT_AES_IV,false);
    inner.phone=saAesCbcB64Hex(mobile,SA_WOREAD_KEY,SA_AT_AES_IV,false);inner.timestamp=saTs14();
    var rl=await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/account/login",method:"POST",headers:{"User-Agent":"Mozilla/5.0 (Linux; Android 11; Redmi Note 10 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/92.0.4515.159 Mobile Safari/537.36","accesstoken":accessToken,"Content-Type":"application/json;charset=UTF-8","Origin":"https://10010.woread.com.cn"},body:JSON.stringify({sign:saAesCbcB64Hex(inner,SA_WOREAD_KEY,SA_AT_AES_IV,false)})});
    woreadToken=(rl.data&&rl.data.code==="0000"&&rl.data.data&&rl.data.data.token)||"";if(rl.data&&rl.data.data&&rl.data.data.userid)baseUserid=String(rl.data.data.userid);
    if(!woreadToken){lines.push("联通爱听:沃阅读登录失败("+(rl.data&&(rl.data.message||rl.data.code)||"无响应")+(tokenOnline?"":"，缺token_online需抓onLine")+")");return;}
    // 2) statisticsinfo + JWT(appkey) + 业务 ulogin
    var imei=saAtImei(acct);
    var clientconfirm=saAesCbcB64Hex("android"+mobile+imei,SA_AT_AES_KEY,SA_AT_AES_IV,true);
    var woid="WOA"+randStr(6)+(imei+"00000000").slice(0,8)+"LOT"+randStr(4)+"LV"+randStr(2);
    var sp={channelid:"28015001",sid:randStr(20,"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-"),eid:randStr(20,"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_"),osversion:"Android12",clientallid:"000000100000000000058.0.2.1225",display:"2400_1080",ip:"192.168.3.24",nettypename:"wifi",version:"802",versionname:"8.0.2",terminalName:"Redmi",terminalType:"Redmi_K30_Pro",udid:"null",woid:woid,useraccount:mobile,userid:mobile,clientconfirm:clientconfirm};
    stats=Object.keys(sp).map(function(k){return k+"="+sp[k];}).join("&");
    var jts=String(Date.now());
    var rj=await httpJson({url:SA_AT_BASE+"/oauth/client/appkey",method:"POST",headers:{"Skip-Authorization-Check":"true","statisticsinfo":stats,"User-Agent":"Dalvik/2.1.0 (Linux; U; Android 12; Redmi K30 Pro Build/SKQ1.220303.001)","Content-Type":"application/json"},body:JSON.stringify({clientSource:"3",clientId:b64encode("395DEDE9C1D6FE11B7C9C0D82B353E74"),source:"3",timestamp:jts,sign:saAtSign({clientSource:"3",clientId:"android",source:"3",timestamp:jts},SA_AT_SIGN_APPKEY)})});
    jwt=(rj.data&&rj.data.code==="0000"&&rj.data.key)||"";
    if(!jwt){lines.push("联通爱听:获取JWT失败("+(rj.data&&(rj.data.message||rj.data.code)||"无响应")+")");return;}
    var lts=saTs14(),passcode=md5hex(lts+mobile+"1");
    var uloginUrl=SA_AT_BASE+"/mainrest/rest/read/user/ulogin/3/"+mobile+"/1/1/0?networktype=3&ua=Redmi+K30+Pro&isencode=false&clientversion=8.0.2&versionname=Android_1_1080x2356&channelid=28015001&userlabelisencode=0&validatecode=&sid=&timestamp="+lts+"&passcode="+passcode;
    var ru=await httpJson({url:uloginUrl,method:"GET",headers:Object.assign(reqHeaders(),{"User-Agent":"okhttp/4.9.0"})});
    if(String(ru.data&&ru.data.code)==="9999"){await sleep(3000);var lts2=saTs14();ru=await httpJson({url:SA_AT_BASE+"/mainrest/rest/read/user/ulogin/3/"+mobile+"/1/1/0?networktype=3&ua=Redmi+K30+Pro&isencode=false&clientversion=8.0.2&versionname=Android_1_1080x2356&channelid=28015001&userlabelisencode=0&validatecode=&sid=&timestamp="+lts2+"&passcode="+md5hex(lts2+mobile+"1"),method:"GET",headers:Object.assign(reqHeaders(),{"User-Agent":"okhttp/4.9.0","Cookie":"woreadToken="+woreadToken})});}
    var msg=(ru.data&&ru.data.code==="0000"&&ru.data.message)||null;
    if(msg){bizToken=msg.token||"";baseUserid=msg.userid||baseUserid;if(msg.accountinfo){bizToken=msg.accountinfo.token||bizToken;baseUserid=msg.accountinfo.userid||baseUserid;}}
    if(!bizToken){var um=ru.data&&(typeof ru.data.message==="string"?ru.data.message:(ru.data.message&&ru.data.message.msg))||ru.data&&ru.data.code||"无响应";lines.push("联通爱听:业务登录失败("+um+(String(ru.data&&ru.data.code)==="9999"?"，沃阅读登录已成功但爱听业务未登录，沃阅读已登录但爱听业务未开通，需在联通App打开爱听一次":"")+")");return;}
    // 3) getInfoTicket -> 积分 ticket
    var tts=String(Date.now());
    var rt=await httpJson({url:SA_AT_BASE+"/activity/rest/unicom/points/getInfoTicket",method:"POST",headers:Object.assign(reqHeaders(),{"Content-Type":"application/json"}),body:JSON.stringify({sign:saAtSign({token:bizToken,timestamp:tts,userid:baseUserid},SA_AT_SIGN_API),timestamp:tts,token:bizToken,userid:baseUserid})});
    if(rt.data&&rt.data.code==="0000"){var m=String(rt.data.message||"").match(/ticket=([^&]+)/);bizTicket=m?m[1]:String(rt.data.message||"");}
    if(!bizTicket){lines.push("联通爱听:获取积分ticket失败");return;}
    // jf 侧 headers/签名（partnersid 1706, clienttype aiting_android）
    function jfHeaders(withSig){var h={"ticket":saUnquote(bizTicket),"pageid":"s789081246969976832","clienttype":"aiting_android","partnersid":"1706","content-type":"application/json;charset=UTF-8","User-Agent":"Mozilla/5.0 (Linux; Android 12; Redmi K30 Pro Build/SKQ1.220303.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/92.0.4515.159 Mobile Safari/537.36 WoReaderApp/Android","Origin":"https://m.jf.10010.com"};if(jeaId)h["Cookie"]="_jea_id="+jeaId+";";if(withSig&&secretKey){var ts=String(Date.now()),nonce=randStr(8,"0123456789abcdefghijklmnopqrstuvwxyz");h["x-request-timestamp"]=ts;h["x-request-nonce"]=nonce;h["x-request-signature"]=saHmacSha256Hex(secretKey,nonce+ts);}return h;}
    async function ensureSecret(){if(secretKey)return;var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/getSecretKey",method:"GET",headers:jfHeaders(false)});jeaId=saJea(r.resp)||jeaId;secretKey=(r.data&&r.data.code==="0000"&&r.data.data&&r.data.data.secretKey)||"";}
    async function queryIntegral(){var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/userInfo",method:"POST",headers:jfHeaders(false),body:"{}"});jeaId=saJea(r.resp)||jeaId;return r.data&&r.data.code==="0000"?r.data.data:null;}
    async function jfToFinish(code){await ensureSecret();var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/toFinish",method:"POST",headers:jfHeaders(true),body:JSON.stringify({taskCode:code})});jeaId=saJea(r.resp)||jeaId;}
    async function jfPopUp(){var r=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/popUp",method:"POST",headers:jfHeaders(false),body:"{}"});jeaId=saJea(r.resp)||jeaId;var sc=r.data&&r.data.code==="0000"&&r.data.data&&r.data.data.score;if(sc)popScore+=Number(sc)||0;return sc||0;}
    async function completeApi(typeVal){var ts=String(Date.now());var bp={source:"3",timestamp:ts,token:woreadToken,type:String(typeVal),userid:baseUserid};bp.sign=saAtSign({source:"3",timestamp:ts,token:woreadToken,type:String(typeVal),userid:baseUserid},SA_AT_SIGN_API);await httpJson({url:SA_AT_BASE+"/activity/rest/unicom/points/completiontask",method:"POST",headers:Object.assign(reqHeaders(),{"Content-Type":"application/json"}),body:JSON.stringify(bp)});}
    async function newReadAdd(){await httpJson({url:"https://woread.com.cn/rest/read/new/newreadadd/3/"+baseUserid+"/"+woreadToken+"?isfreeLimt=0&isgray=true",method:"POST",headers:Object.assign(reqHeaders(),{"User-Agent":"Redmi K30 Pro","Content-Type":"application/json"}),body:JSON.stringify({source:3,cntindex:"4524960",chapterallindex:"100136247350",readtype:3})});}
    async function addReadTime(sec){ // 上报 sec 秒（源码报 120 且仅睡 5s，不真等 120s）
      var rg=await httpJson({url:"https://woread.com.cn/rest/read/statistics/getsecretkey/3/"+baseUserid+"?token="+encodeURIComponent(woreadToken),method:"GET",headers:Object.assign(reqHeaders(),{"User-Agent":"okhttp/4.9.0"})});
      var sk=(rg.data&&rg.data.code==="0000"&&rg.data.message)||"";if(!sk)return false;
      var ts=String(Date.now()),cnt=String(sec*1000),book="4524960";
      var enc=saAesCbcB64Hex({userid:baseUserid,counttime:cnt,timestamp:ts,secretkey:sk,cntindex:book,cnttype:1,readtype:1},SA_ADDREAD_KEY,SA_AT_AES_IV,true);
      var body={channelid:"28015001",creadertime:saTs14().slice(2),imei:saAtImei(acct),list:{cntindex:book,cnttype:1,readtime:cnt,readtype:1},list1:[{cntindex:book,cnttype:1,readtime:cnt,readtype:1}],listentimes:cnt,uuid:randStr(32,"0123456789abcdef")};
      var r=await http({url:"https://woread.com.cn/rest/read/statistics/addreadtime/3/"+encodeURIComponent(enc),method:"POST",headers:Object.assign(reqHeaders(),{"User-Agent":"okhttp/4.9.0","Content-Type":"application/json"}),body:JSON.stringify(body)});
      return r.status===200;
    }
    var before=await queryIntegral();
    var rd=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/taskDetail",method:"POST",headers:Object.assign(jfHeaders(false),{"Referer":"https://m.jf.10010.com/jf-external-application/index.html?ticket="+bizTicket+"&pageID=s789081246969976832"}),body:"{}"});
    jeaId=saJea(rd.resp)||jeaId;
    var taskList=(rd.data&&rd.data.data&&rd.data.data.taskDetail&&rd.data.data.taskDetail.taskList)||[];
    var todo=taskList.filter(function(t){return Number(t.finish)===0&&(t.taskName||"").indexOf("邀请")<0;});
    if(taskList.length&&!todo.length){lines.push("联通爱听:任务均已完成"+(before?(" 积分"+before.availableScore+" 今日已赚"+(before.todayEarnScore||0)):""));return;}
    if(!taskList.length){lines.push("联通爱听:任务列表为空/获取失败("+(rd.data&&(rd.data.msg||rd.data.code)||"无响应")+")");return;}
    // 阅读/听读: 上限每账号 6 次提交（每次约 7s 睡眠），防多账号 cron 超时；源码无上限。
    // 注: 源码另有阅读与爱听模块间 120s 冷却（主流程），本片段不睡 120s，靠 addreadtime 上报 120s。
    var readBudget=6;
    for(var ti=0;ti<todo.length;ti++){
      var task=todo[ti],name=task.taskName||"";
      var remain=Math.max((Number(task.needCount)||1)-(Number(task.finishCount)||0),0);
      try{
        if(/阅读|听读/.test(name)){
          var n=Math.min(remain,readBudget);readBudget-=n;
          for(var i=0;i<n;i++){await jfToFinish(task.taskCode);await newReadAdd();await sleep(5000);await addReadTime(120);await sleep(2000);await jfPopUp();}
          if(n)doneNames.push(name+"x"+n);if(remain>n)skipped.push(name+"(超上限"+(remain-n)+"次下轮)");
        }else if(name.indexOf("签到")>=0){
          // 源码 aiting_task 未处理签到任务（直接跳过）；此处按安全管家同平台 jftask/sign 提交，未验证。
          await ensureSecret();
          var rsign=await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/sign",method:"POST",headers:jfHeaders(true),body:JSON.stringify({taskCode:task.taskCode})});
          jeaId=saJea(rsign.resp)||jeaId;await jfPopUp();doneNames.push(name);
        }else if(name.indexOf("通知")>=0){
          await jfToFinish(task.taskCode);await sleep(1000);await completeApi(2);await sleep(2000);await jfPopUp();doneNames.push(name);
        }else{
          var n2=Math.min(remain,5);
          for(var j=0;j<n2;j++){await jfToFinish(task.taskCode);await sleep(1500);await completeApi(4);await sleep(2000);await jfPopUp();}
          if(n2)doneNames.push(name+(n2>1?"x"+n2:""));
        }
      }catch(e){log("联通爱听任务["+name+"]异常 "+e);}
    }
    var after=await queryIntegral();
    var pts=after?("积分"+after.availableScore+(before?"(+"+(Number(after.availableScore)-Number(before.availableScore))+")":"")+" 今日已赚"+(after.todayEarnScore||0)):("弹窗领分"+popScore);
    lines.push("联通爱听:"+(doneNames.length?("已做"+doneNames.join("/")+" "):"无可做任务 ")+pts+(skipped.length?(" "+skipped.join("/")):""));
  }catch(e){lines.push("联通爱听:异常 "+e);}
}


// ---- 青龙移植: .unicom-parts/wostore-regional-woread.js ----
// ===== 沃云手机 + 区域专区(新疆/河南商都/云南生活) + 联通阅读 + 权益超市会员中心积分 =====
// 移植自 aliezencore/qingLongScripts chinaUnicom.py v1.0.5:
//   会员中心 L3107-3634 / 沃云 L8983-9208 / 区域 L9209-10123 / 阅读 L10124-10662
// 依赖 unicom_loon.js helpers: http/httpJson/openPlat/md5hex/sha256bytes/b64encode/
//   randStr/sleep/mergeCk/headerOf/ckVal/acctId/mask/H5UA/log; acct={cookie,imei,id,onlineBody}
// 入口: marketMemberCenter(acct,userToken,lines) 由 market() 内调用;
//       wostoreTask/regionalTask/woreadTask(acct,lines) 由 runOne 调用。
// 注意: 源 globalConfig enable_woread 默认 False, 接入时建议默认关、插件开关控制。

function wrrUtf8(s){s=String(s);var b=[];for(var i=0;i<s.length;i++){var ch=s.charCodeAt(i);if(ch<128)b.push(ch);else if(ch<2048)b.push(192|(ch>>6),128|(ch&63));else if(ch>=55296&&ch<56320&&i+1<s.length){var cp=65536+((ch-55296)<<10)+(s.charCodeAt(++i)-56320);b.push(240|(cp>>18),128|((cp>>12)&63),128|((cp>>6)&63),128|(cp&63));}else b.push(224|(ch>>12),128|((ch>>6)&63),128|(ch&63));}return b;}
function wrrForm(o){return Object.keys(o).map(function(k){return encodeURIComponent(k)+"="+encodeURIComponent(o[k]==null?"":o[k]);}).join("&");}
function wrrJsonAscii(o){return JSON.stringify(o).replace(/[\u0080-\uffff]/g,function(c){var h=c.charCodeAt(0).toString(16);while(h.length<4)h="0"+h;return "\\u"+h;});}
function wrrHmacSha256Hex(key,msg){var k=wrrUtf8(key);if(k.length>64)k=sha256bytes(k);while(k.length<64)k.push(0);var ip=k.map(function(x){return x^54;}),op=k.map(function(x){return x^92;});var out=sha256bytes(op.concat(sha256bytes(ip.concat(wrrUtf8(msg)))));return out.map(function(x){return (x<16?"0":"")+x.toString(16);}).join("");}
function wrrTs14(){var d=new Date();function p(n){return (n<10?"0":"")+n;}return ""+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
function wrrMobile(acct){var id=String(acct.id||"");if(/^1\d{10}$/.test(id))return id;var m=acctId(acct.cookie||"");return /^1\d{10}$/.test(m)?m:"";}

// ---- 纯 JS AES-128-CBC 加密(PKCS7), 返回小写 hex ----
// S-box 由 GF(2^8) 求逆+仿射变换生成, 避免手抄表出错。
var wrrSbox=null;
function wrrAesInit(){if(wrrSbox)return;var p=1,q=1,sb=new Array(256);do{p=p^(p<<1)^((p&128)?27:0);p&=255;q^=q<<1;q^=q<<2;q^=q<<4;q&=255;if(q&128)q^=9;var x=q,s=x;for(var i=0;i<4;i++){x=((x<<1)|(x>>7))&255;s^=x;}sb[p]=(s^99)&255;}while(p!==1);sb[0]=99;wrrSbox=sb;}
function wrrAesCbcHex(keyStr,ivStr,plainStr){return wrrAesCbcHexBytes(wrrUtf8(keyStr),wrrUtf8(ivStr),wrrUtf8(plainStr));}
function wrrAesCbcHexBytes(keyIn,ivIn,dataIn){
  wrrAesInit();var sb=wrrSbox;
  var key=keyIn.slice(0,16);while(key.length<16)key.push(0);
  var iv=ivIn.slice(0,16);while(iv.length<16)iv.push(0);
  var data=dataIn.slice();var pad=16-(data.length%16);for(var i=0;i<pad;i++)data.push(pad);
  // 密钥扩展 (Nk=4, Nr=10)
  var w=key.slice(),rcon=1;
  for(var i2=4;i2<44;i2++){var t=w.slice((i2-1)*4,i2*4);if(i2%4===0){t=[sb[t[1]]^rcon,sb[t[2]],sb[t[3]],sb[t[0]]];rcon=((rcon<<1)^((rcon&128)?27:0))&255;}for(var j=0;j<4;j++)w.push(w[(i2-4)*4+j]^t[j]);}
  function xtime(a){return ((a<<1)^((a&128)?27:0))&255;}
  function mul(a,b){var r=0;while(b){if(b&1)r^=a;a=xtime(a);b>>=1;}return r;}
  function encBlock(blk){var s=blk.slice();var rnd,rr,c;
    function addRk(r){for(var i3=0;i3<16;i3++)s[i3]^=w[r*16+i3];}
    addRk(0);
    for(rnd=1;rnd<=10;rnd++){
      for(var i4=0;i4<16;i4++)s[i4]=sb[s[i4]];
      var t2=s.slice();for(rr=0;rr<4;rr++)for(c=0;c<4;c++)s[c*4+rr]=t2[((c+rr)%4)*4+rr]; // ShiftRows(列主序)
      if(rnd<10)for(c=0;c<4;c++){var a0=s[c*4],a1=s[c*4+1],a2=s[c*4+2],a3=s[c*4+3];
        s[c*4]=mul(a0,2)^mul(a1,3)^a2^a3;s[c*4+1]=a0^mul(a1,2)^mul(a2,3)^a3;
        s[c*4+2]=a0^a1^mul(a2,2)^mul(a3,3);s[c*4+3]=mul(a0,3)^a1^a2^mul(a3,2);}
      addRk(rnd);}
    return s;}
  var prev=iv,out=[];
  for(var off=0;off<data.length;off+=16){var blk=[];for(var k=0;k<16;k++)blk.push(data[off+k]^prev[k]);prev=encBlock(blk);out=out.concat(prev);}
  return out.map(function(x){return (x<16?"0":"")+x.toString(16);}).join("");
}
// 已知向量自测(不自动运行): FIPS-197 / NIST CBC
// wrrAesSelfTest() 应返回 true:
//   key=000102..0f iv=0..0 plain=00112233..ff -> 69c4e0d86a7b0430d8cdb78070b4c55a
//   key=2b7e151628aed2a6abf7158809cf4f3c iv=000102..0f plain=6bc1bee22e409f96e93d7e117393172a
//     -> 7649abac8119b246cee98e9b12e9197d (首块)
function wrrAesSelfTest(){
  function unhex(h){var s=[];for(var i=0;i<h.length;i+=2)s.push(parseInt(h.substr(i,2),16));return s;}
  // plain 恰 16 字节时 PKCS7 会多加一块, 取首块比对
  var a=wrrAesCbcHexBytes(unhex("000102030405060708090a0b0c0d0e0f"),unhex("00000000000000000000000000000000"),unhex("00112233445566778899aabbccddeeff")).slice(0,32);
  var b=wrrAesCbcHexBytes(unhex("2b7e151628aed2a6abf7158809cf4f3c"),unhex("000102030405060708090a0b0c0d0e0f"),unhex("6bc1bee22e409f96e93d7e117393172a")).slice(0,32);
  return a==="69c4e0d86a7b0430d8cdb78070b4c55a"&&b==="7649abac8119b246cee98e9b12e9197d";
}

// ===== 权益超市-会员中心浏览得积分 (源 L3107-3634, 常量 L254-262) =====
var MMC_PAGE_ID="s782351687947921408",MMC_DISTRIBUTE_ID="D1161369893988319232",
    MMC_PARTNERS_ID="1703",MMC_CLIENT_TYPE="marketUnicom",MMC_TASK_CODE="s769153426294495232";
var MMC_H5_UA="Mozilla/5.0 (Linux; Android 10; MI 8 Build/QKQ1.190828.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.146 Mobile Safari/537.36; unicom{version:android@11.0802,desmobile:0};devicetype{deviceBrand:Xiaomi,deviceModel:MI 8}";
var MMC_APP_UA="Dalvik/2.1.0 (Linux; U; Android 12; Mi 10 Pro MIUI/21.11.3);unicom{version:android@11.0802}";

async function marketMemberCenter(acct,userToken,lines){
  var secretKey=null; // getSecretKey 缓存(源按 ticket 缓存)
  function baseHeaders(ticket){return {"origin":"https://m.jf.10010.com","clienttype":MMC_CLIENT_TYPE,
    "ticket":ticket,"partnersid":MMC_PARTNERS_ID,"content-type":"application/json;charset=UTF-8",
    "pageid":MMC_PAGE_ID,"Accept":"application/json, text/plain, */*",
    "Referer":"https://m.jf.10010.com/ts-mobile/well/"+MMC_PAGE_ID+"?distributeId="+MMC_DISTRIBUTE_ID+
      "&partnersId="+MMC_PARTNERS_ID+"&clientType="+MMC_CLIENT_TYPE+"&ticket="+ticket,
    "User-Agent":MMC_H5_UA,"X-Requested-With":"com.sinovatech.unicom.ui"};}
  async function signedHeaders(ticket){
    var h=baseHeaders(ticket);
    if(!secretKey){
      var r=(await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/getSecretKey",
        method:"GET",headers:baseHeaders(ticket)})).data;
      if(r&&r.code==="0000"&&r.data&&r.data.secretKey)secretKey=r.data.secretKey;
      else log("会员中心 getSecretKey 失败: "+JSON.stringify(r).slice(0,160));
    }
    if(secretKey){var ts=String(Date.now()),nonce=randStr(8,"0123456789abcdefghijklmnopqrstuvwxyz");
      h["x-request-timestamp"]=ts;h["x-request-nonce"]=nonce;
      h["x-request-signature"]=wrrHmacSha256Hex(secretKey,nonce+ts);}
    return h;}
  async function prepare(ticket){ // 页面预热: page/query + userInfo(源忽略结果)
    try{await httpJson({url:"https://m.jf.10010.com/jf-external-application/page/query",method:"POST",
      headers:await signedHeaders(ticket),
      body:JSON.stringify({activityId:MMC_PAGE_ID,distributeId:MMC_DISTRIBUTE_ID,partnersId:MMC_PARTNERS_ID})});}catch(e){}
    try{await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/userInfo",method:"POST",
      headers:await signedHeaders(ticket),body:"{}"});}catch(e){}}
  async function queryTask(ticket){
    var r=(await httpJson({url:"https://m.jf.10010.com/jf-external-application/jftask/taskDetail",
      method:"POST",headers:await signedHeaders(ticket),body:"{}"})).data;
    if(!r||r.code!=="0000"){log("会员中心 查询任务失败: "+JSON.stringify(r).slice(0,160));return null;}
    var list=(((r.data||{}).taskDetail)||{}).taskList||[];
    for(var i=0;i<list.length;i++)if(String(list[i].taskCode)===MMC_TASK_CODE)return list[i];
    return null;}
  function finishCode(t){var v=parseInt(t.finish!==undefined?t.finish:t.status,10);return isNaN(v)?0:v;}
  function finishText(t){if(t.finishText)return String(t.finishText).trim();
    return {0:"未完成",99:"待领取",100:"已领取"}[finishCode(t)]||"未知状态";}
  async function receive(ticket){
    var r=(await httpJson({url:"https://m.jf.10010.com/jf-external-application/jfmarkettask/receive",
      method:"POST",headers:await signedHeaders(ticket),
      body:JSON.stringify({taskCode:MMC_TASK_CODE})})).data;
    if(r&&r.code==="0000"){var d=r.data||{};
      lines.push("会员中心积分:"+(d.title||"领取成功")+" 获得"+(d.score!==undefined?d.score:"未知积分"));return true;}
    log("会员中心 领取失败: "+JSON.stringify(r).slice(0,160));return false;}
  async function markBrowseDone(taskFixId){
    var h={"Authorization":"Bearer "+userToken,"Origin":"https://contact.bol.wo.cn",
      "Referer":"https://contact.bol.wo.cn/","Content-Type":"application/json","Accept":"*/*",
      "User-Agent":MMC_H5_UA,"X-Requested-With":"com.sinovatech.unicom.ui"};
    var detail=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/activityTask/getActivityTaskDetailByFixId?taskFixId="+encodeURIComponent(taskFixId),
      method:"GET",headers:h})).data;
    if(!detail||detail.code!==200){log("会员中心 获取任务详情失败: "+JSON.stringify(detail).slice(0,160));return false;}
    var td=detail.data||{},checkKey=td.param1;
    var wait=Math.max(parseInt(td.content,10)||17,15); if(wait>60)wait=60; // 源无上限, 此处封顶防 cron 超时
    if(!checkKey){log("会员中心 未拿到 checkKey");return false;}
    log("会员中心 模拟浏览 "+wait+" 秒");await sleep(wait*1000);
    var check=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/promotion/activityTaskShare/checkView?checkKey="+encodeURIComponent(checkKey),
      method:"POST",headers:h,body:"{}"})).data;
    if(check&&check.code===200&&check.data===true)return true;
    log("会员中心 checkView 失败: "+JSON.stringify(check).slice(0,160));return false;}

  try{
    var pt=(await httpJson({url:"https://backward.bol.wo.cn/prod-api/auth/getTicket?channel=pointsPlatform",
      method:"GET",headers:{"Authorization":"Bearer "+userToken,"User-Agent":MMC_APP_UA}})).data;
    var ticket=pt&&pt.code===200?pt.data:null;
    if(!ticket){lines.push("会员中心积分:获取points ticket失败");return;}
    await prepare(ticket);
    var task=await queryTask(ticket);
    if(!task){lines.push("会员中心积分:未找到浏览任务");return;}
    var fc=finishCode(task),ft=finishText(task);
    var done=parseInt(task.finishCount,10)||0,need=parseInt(task.needCount,10)||0;
    log("会员中心 状态 "+ft+"/"+fc+" 本月 "+done+"/"+need);
    if(need>0&&done>=need){lines.push("会员中心积分:本月次数已达上限("+done+"/"+need+")");return;}
    if(fc===100||ft==="已领取"){lines.push("会员中心积分:今日已领取");return;}
    if(fc===0||ft==="未完成"){
      var m=String(task.jumpUrl||"").match(/taskFixId=(\d+)/);
      if(!await markBrowseDone(m?m[1]:"90")){lines.push("会员中心积分:浏览任务未完成");return;}
      await prepare(ticket);
      for(var i=0;i<4;i++){ // 回查待领取(源 attempts=4, delay=2, 每轮再预热)
        task=await queryTask(ticket);
        if(task){fc=finishCode(task);ft=finishText(task);
          if(fc===99||fc===100||ft==="待领取"||ft==="已领取")break;
          log("会员中心 第"+(i+1)+"次回查 "+ft+"/"+fc);}
        if(i<3){await sleep(2000);await prepare(ticket);}}
      if(!task)return;
      log("会员中心 浏览后状态 "+ft+"/"+fc);
    }
    if(fc===99||ft==="待领取"){if(!await receive(ticket))lines.push("会员中心积分:领取失败");}
    else if(fc!==100){log("会员中心 状态未刷新, 直接领奖兜底");
      if(!await receive(ticket))lines.push("会员中心积分:状态未刷新且兜底领取失败");}
  }catch(e){lines.push("会员中心积分:异常 "+e);}
}

// ===== 沃云手机 (源 L8983-9208) =====
// 沃云新入口 uphone.wo-adv.cn (抓包3853校准): 登录靠运营商网关取号(LTRZ)+补手机号中间4位+SM2,
 // 脚本无法直登; 改抓参: 打开沃云手机时 hook 存 Authorization, cron 用其查积分并尝试 ex/ticket->ex/token 续期。
 // 新入口无签到/抽奖接口(getSignConfig是人脸/三要素认证配置), point-info: balanceScoreNum/disapSoonScoreNum。
async function wophoneNew(lines){
  var saved={};try{saved=JSON.parse(pget("unicom_wophone_auth")||"{}");}catch(e){}
  var auth=saved.token||"";
  if(!auth){lines.push("沃云手机:新入口需打开沃云手机一次抓凭证后自动查积分");return;}
  function wh2(){return {"Authorization":auth,"channelCode":"ST-Zujian001-gs","channel":"ST-Zujian001-gs","deviceId":saved.deviceId||"unknown","os":"H5","source":"4","Content-Type":"application/json","User-Agent":H5UA,"Origin":"https://uphone.wo-adv.cn","Referer":"https://uphone.wo-adv.cn/cloudphone/"};}
  async function pointInfo(){return (await httpJson({url:"https://uphone.wo-adv.cn/bucp/servers/order/user-point/point-info",method:"GET",headers:wh2()})).data;}
  var pi=await pointInfo();
  if(!pi||String(pi.code)!=="200"){
    // 尝试续期: ex/ticket(需登录态) -> ex/token
    try{
      var et=(await httpJson({url:"https://uphone.wo-adv.cn/bucp/servers/auth/ex/ticket",method:"POST",headers:wh2(),body:JSON.stringify({serverId:"cloud-h5-operation-link",clientId:"cloud-h5-client"})})).data;
      var ticket=et&&et.data&&et.data.ticket;
      if(ticket){var en=(await httpJson({url:"https://uphone.wo-adv.cn/bucp/servers/auth/ex/token",method:"POST",headers:wh2(),body:JSON.stringify({ticket:ticket})})).data;
        if(en&&en.data&&en.data.token){auth=en.data.token;pset("unicom_wophone_auth",JSON.stringify({token:auth,deviceId:saved.deviceId||"",ts:Date.now()}));pi=await pointInfo();}}
    }catch(e){}
  }
  if(pi&&String(pi.code)==="200"&&pi.data){lines.push("沃云手机:积分余额"+pi.data.balanceScoreNum+(pi.data.disapSoonScoreNum?"(即将过期"+pi.data.disapSoonScoreNum+")":"")+" 新入口无签到任务");return;}
  lines.push("沃云手机:凭证失效("+(pi&&(pi.msg||pi.code)||"无响应")+")，打开沃云手机一次刷新");
}
async function wostoreTask(acct,lines){
  try{
    var tr=await openPlat(acct,"https://h5forphone.wostore.cn/cloudPhone/dialogCloudPhone.html?channel_id=ST-Zujian001-gs&cp_id=91002997");
    if(!tr||!tr.ticket){lines.push("沃云手机:获取入口Ticket失败");return;}
    var body1={cpId:"91002997",channelId:"ST-Zujian001-gs",ticket:tr.ticket,env:"prod",
      transId:"S2ndpage1235+开福袋！+F1+CJDD00D0001+iphone_c@12.0801",qkActId:null};
    var r1=(await httpJson({url:"https://member.zlhz.wostore.cn/wcy_member/yunPhone/h5Awake/businessHall",
      method:"POST",headers:{"Origin":"https://h5forphone.wostore.cn","Content-Type":"application/json","User-Agent":H5UA},
      body:wrrJsonAscii(body1)})).data;
    if(!r1||String(r1.code)!=="0"){lines.push("沃云手机:登录第一步失败("+(r1&&(r1.msg||r1.code)||"无响应")+")");return;}
    var redirect=(r1.data||{}).url||"",tm=redirect.match(/[?&#]token=([^&]+)/);
    if(!tm&&(r1.data&&(r1.data.token||r1.data.accessToken)))tm=[null,r1.data.token||r1.data.accessToken];
    if(!tm){await wophoneNew(lines);return;}
    var firstToken=decodeURIComponent(tm[1]);
    await sleep(1000);
    var r2=(await httpJson({url:"https://uphone.wostore.cn/h5api/activity-service/user/login",method:"POST",
      headers:{"Origin":"https://uphone.wostore.cn","X-USR-TOKEN":firstToken,"Content-Type":"application/json","User-Agent":H5UA},
      body:JSON.stringify({identityType:"cloudPhoneLogin",code:firstToken,channelId:"ST-Zujian001-gs",
        activityId:"Lottery_251201",device:"device"})})).data;
    // 源 L9049 user_token 取值被抓取页脱敏, 按常见字段兜底: data字符串/token/userToken/accessToken
    var userToken=null;
    if(r2&&String(r2.code)==="200"){var d2=r2.data;
      userToken=typeof d2==="string"?d2:(d2&&(d2.token||d2.userToken||d2.user_token||d2.accessToken));}
    if(!userToken){lines.push("沃云手机:登录第二步失败("+(r2&&(r2.msg||r2.code)||"无响应")+")");return;}
    function wh(extra){var h={"X-USR-TOKEN":userToken,"Content-Type":"application/json","User-Agent":H5UA};
      for(var k in (extra||{}))h[k]=extra[k];return h;}
    var sign=(await httpJson({url:"https://uphone.wostore.cn/h5api/activity-service/points/v1/sign",
      method:"POST",headers:wh({Origin:"https://uphone.wostore.cn"}),
      body:JSON.stringify({activityCode:"Points_Sign_2507"})})).data;
    var out=[];
    out.push(sign&&sign.code===200?"积分签到成功":"积分签到"+(sign&&sign.msg?"("+sign.msg+")":"未成功"));
    await sleep(2000);
    await httpJson({url:"https://uphone.wostore.cn/h5api/activity-service/user/task/list",method:"POST",
      headers:wh(),body:JSON.stringify({activityCode:"Lottery_251201"})}); // 源忽略结果(任务列表预热)
    await sleep(1000);
    await httpJson({url:"https://uphone.wostore.cn/h5api/activity-service/user/task/raffle/get",method:"POST",
      headers:wh(),body:JSON.stringify({activityCode:"Lottery_251201",taskCode:"2508-01"})}); // 领抽奖机会, 源忽略结果
    await sleep(2000);
    var draw=(await httpJson({url:"https://uphone.wostore.cn/h5api/activity-service/lottery",method:"POST",
      headers:wh(),body:JSON.stringify({activityCode:"Lottery_251201"})})).data;
    if(draw&&draw.code===200)out.push("抽奖:"+((draw.data||{}).prizeName||"未中奖"));
    else out.push("抽奖失败("+(draw&&(draw.msg||draw.code)||"无响应")+")");
    lines.push("沃云手机:"+out.join(" "));
  }catch(e){lines.push("沃云手机:异常 "+e);}
}

// ===== 区域专区 (源 L9209-10123; 云南常量 L328-344, 新疆常量 L264-282) =====
var XJ_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 16_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.0701};ltst;OSVersion/16.2";
var YN_BASE="https://wsm.wx.yn10010.com",YN_ACT_ID="47191519589909",
    YN_SALT="ltynsh@sd23kjkgj2mbnfa0",YN_ACCESS_KEY="ltynsh",
    YN_TO_URL="https://wsm.wx.yn10010.com/micropage/orderPages/newYear/2025newYearsDay?channelId=1001010";
var YN_TASKS=[{taskName:"每日签到",taskCode:"DAILY_SIGN"},
              {taskName:"浏览年终大回馈,好礼多多",taskCode:"BROWSE_5TOWNS"}];
var YN_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.1001};ltst;OSVersion/16.6";

function wrrXjActId(){var m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var d=new Date();return m[d.getMonth()]+d.getFullYear()+"Act";}

async function wrrXjTask(acct,lines){
  var tr=await openPlat(acct,"https://zy100.xj169.com/touchpoint/openapi/jumpHandRoom1G?source=155&type=02");
  if(!tr||!tr.ticket){lines.push("新疆专区:获取入口ticket失败");return;}
  var gr=(await httpJson({url:"https://zy100.xj169.com/touchpoint/openapi/getTokenAndCity",method:"POST",
    headers:{"Referer":"https://zy100.xj169.com/touchpoint/openapi/jumpHandRoom1G?source=155&type=02&ticket="+tr.ticket,
      "User-Agent":XJ_UA,"Content-Type":"application/x-www-form-urlencoded"},
    body:wrrForm({ticket:tr.ticket})})).data;
  var token=null;
  if(gr){var res=gr.result||{};
    if(res.code===0&&res.data&&res.data.token)token=res.data.token;
    else if(gr.data&&gr.data.token)token=gr.data.token;}
  if(!token){lines.push("新疆专区:获取token失败");return;}
  function xh(){return {"userToken":token,"User-Agent":XJ_UA,
    "Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"};}
  // 每日打卡: 源写死 Jan2026Act(L9690, 已过期), 此处按当月动态拼(与每月抽奖 XJ_ACTIVITY_ID 同规则)
  var actId=wrrXjActId();
  var daily=(await httpJson({url:"https://zy100.xj169.com/touchpoint/openapi/marchAct/draw_"+actId,
    method:"POST",headers:xh(),body:wrrForm({activityId:"daka"+actId,prizeId:""})})).data;
  var dmsg=daily&&daily.result&&(daily.result.msg||daily.result.data);
  lines.push("新疆专区:每日打卡 "+(dmsg||"失败"));
  var day=new Date().getDate();
  if(day>=19&&day<=25){ // 客户日秒杀(源写死 UsersDay2025Act/hfq_twenty, 照源保留)
    var ud=(await httpJson({url:"https://zy100.xj169.com/touchpoint/openapi/marchAct/draw_UsersDay2025Act",
      method:"POST",headers:xh(),body:wrrForm({activityId:"usersDay2025Act",prizeId:"hfq_twenty"})})).data;
    lines.push("新疆客户日:秒杀 "+((ud&&ud.result&&(ud.result.msg||ud.result.data))||"失败"));}
  // 每月抽奖 themeAct(源尝试次数 env UNICOM_ATTEMPT_COUNT 默认1)
  var once=(await httpJson({url:"https://zy100.xj169.com/touchpoint/openapi/themeAct/draw_"+actId,
    method:"POST",headers:xh(),
    body:wrrForm({activityId:actId,prizeId:"",commHighFlag:"false"})})).data;
  var code=once&&once.code,msg=String((once&&once.msg)||""),data=(once&&once.data)||"";
  if(code==="SUCCESS")lines.push("新疆专区:每月抽奖 "+(msg==="thanks1"?("未中奖("+(data||msg)+")"):("中奖 "+(data||"未知奖品"))));
  else if(code==="ERROR"){
    if(/已用完|已抽完/.test(String(data))||String(once.msgType)==="101")lines.push("新疆专区:每月抽奖今日机会已用尽");
    else if(msg.indexOf("频率过高")>=0)lines.push("新疆专区:每月抽奖接口频率限制");
    else lines.push("新疆专区:每月抽奖失败("+(data||msg||"未知错误")+")");}
  else lines.push("新疆专区:每月抽奖 "+(msg||data||code||"无响应"));
  var rec=(await httpJson({url:"https://zy100.xj169.com/touchpoint/openapi/drawAct/getPrizesScroll",
    method:"POST",headers:xh(),body:wrrForm({activityId:actId})})).data;
  var rd=rec&&rec.data;
  if(rd&&!Array.isArray(rd))rd=[rd];
  if(rd&&rd.length){
    if(typeof rd[0]==="string")lines.push("新疆专区:每月抽奖记录 "+rd.slice(0,5).join(" / "));
    else{var names=[];for(var i=0;i<rd.length&&names.length<5;i++){var it=rd[i];
      if(it&&typeof it==="object")names.push((it.prizeName||it.prizeId||"未知奖品"));}
      if(names.length)lines.push("新疆专区:每月抽奖记录 "+names.join(" / "));}}
}

async function wrrShangduTask(acct,lines){
  var ecs=ckVal(acct.cookie||"","ecs_token");
  if(!ecs){lines.push("河南商都:无ecs_token,跳过");return;}
  var tr=(await httpJson({url:"https://m.client.10010.com/edop_ng/getTicketByNative?appId=edop_unicom_4b80047a&token="+encodeURIComponent(ecs),
    method:"GET",headers:{"User-Agent":H5UA,"Cookie":acct.cookie}})).data;
  var ticket=tr&&tr.result&&tr.result.ticket;
  if(!ticket){lines.push("河南商都:获取Ticket失败");return;}
  var ck=""; // 源靠 requests Session 持久化商都 cookie, 此处本地维护
  function sh(extra){var h={"Origin":"https://app.shangdu.com",
    "Referer":"https://app.shangdu.com/monthlyBenefit/index.html","edop_flag":"0",
    "User-Agent":H5UA,"Cookie":ck};for(var k in (extra||{}))h[k]=extra[k];return h;}
  var login=await http({url:"https://app.shangdu.com/monthlyBenefit/v1/common/config?ticket="+encodeURIComponent(ticket),
    method:"GET",headers:sh({"Accept":"application/json, text/plain, */*"})});
  ck=mergeCk(ck,headerOf(login.headers,"set-cookie"));
  await sleep(1500);
  async function signStatus(){
    var r=(await httpJson({url:"https://app.shangdu.com/monthlyBenefit/v1/signIn/queryCumulativeSignAxis",
      method:"POST",headers:sh({"Content-Type":"application/json"}),body:"{}"})).data;
    if(r&&r.result&&r.result.code==="0000")return ((r.result.data||{}).todaySignFlag==="1");
    return null;}
  async function doSign(){
    var r=await httpJson({url:"https://app.shangdu.com/monthlyBenefit/v1/signIn/userSignIn",method:"POST",
      headers:sh({"X-Requested-With":"XMLHttpRequest","Content-Type":"application/json"}),body:"{}"});
    ck=mergeCk(ck,headerOf(r.resp.headers,"set-cookie"));return r.data;}
  var res=await doSign();
  var code=res&&res.result&&res.result.code,data=(res&&res.result&&res.result.data)||{};
  if(code==="0000"){
    if(data.value==="0001")lines.push("河南商都:签到失败-Cookie无效");
    else lines.push("河南商都:签到结果 "+(((data.prizeResp||{}).prizeName)||"已签到"));}
  else if(code==="0019"){ // 重复签到: 查状态, 未签则重试一次(源逻辑)
    await sleep(1000);var signed=await signStatus();
    if(signed===true)lines.push("河南商都:今日已签到");
    else if(signed===false){await sleep(2000);var r2=await doSign();
      var c2=r2&&r2.result&&r2.result.code,d2=(r2&&r2.result&&r2.result.data)||{};
      if(c2==="0000")lines.push("河南商都:签到成功(重试)"+(((d2.prizeResp||{}).prizeName)?" 获得 "+d2.prizeResp.prizeName:""));
      else if(c2==="0019")lines.push("河南商都:重试仍返回重复签到");
      else lines.push("河南商都:签到重试失败("+(r2&&r2.result&&r2.result.msg||c2||"无响应")+")");}
    else lines.push("河南商都:今日已签到(状态未知)");}
  else lines.push("河南商都:签到失败 "+(code||"")+" "+(res&&res.result&&res.result.msg||""));
}

function wrrYnSign(payload){ // 源: sorted k=quote(v) 以&拼接, 整体小写+盐, 双重 md5
  var parts=Object.keys(payload).sort().map(function(k){var v=payload[k];
    var s=(v&&typeof v==="object")?JSON.stringify(v):String(v);
    var enc=encodeURIComponent(s).replace(/[!\'()*]/g,function(c){
      return "%"+c.charCodeAt(0).toString(16).toUpperCase();});
    return k+"="+enc;});
  return md5hex(md5hex(parts.join("&").toLowerCase()+YN_SALT));}
async function wrrYunnanTask(acct,lines){
  // 源 yunnan_life_get_ticket 带 amp;s/amp;boothCode 等字面参数(requests 会编码), 此处用 openPlat 简化
  var tr=await openPlat(acct,YN_TO_URL);
  if(!tr||!tr.ticket){lines.push("云南生活:获取ticket失败");return;}
  function yh(token,extra){var h={"Referer":"https://wsm.wx.yn10010.com/","Sec-Fetch-Dest":"empty",
    "Sec-Fetch-Mode":"cors","Sec-Fetch-Site":"same-origin",
    "Content-Type":"application/json;charset=UTF-8","Accept-Language":"zh-CN,en-US;q=0.8",
    "User-Agent":YN_UA};if(token)h["token"]=token;
    for(var k in (extra||{}))h[k]=extra[k];return h;}
  function signed(token,payload){return yh(token,{"Origin":YN_BASE,"accessKeyId":YN_ACCESS_KEY,
    "time":String(Date.now()),"sign":wrrYnSign(payload)});}
  var ynCk="";try{var pg=await http({url:YN_TO_URL+"&ticket="+encodeURIComponent(tr.ticket),method:"GET",headers:{"User-Agent":YN_UA,"Accept":"text/html,application/xhtml+xml"}});ynCk=String(headerOf(pg.headers,"set-cookie")||"").split(/,(?=[^;,]+=)/).map(function(x){return x.split(";")[0].trim();}).filter(Boolean).join("; ");}catch(e){}
  var gr=await httpJson({url:YN_BASE+"/2b2c-mobile/getPhoneNumber?ticket="+encodeURIComponent(tr.ticket),
    method:"GET",headers:yh(null,{"Accept":"application/json, text/plain, */*","Referer":YN_TO_URL,"Cookie":ynCk})});
  var token=headerOf(gr.resp.headers,"token")||(gr.data&&(gr.data.token||(gr.data.data||{}).token));
  if(!token){lines.push("云南生活:获取token失败(status="+gr.resp.status+(gr.resp.status===412?"，WAF拦截":"")+")");return;}
  if(String(token).indexOf("Bearer ")!==0)token="Bearer "+token;
  var out=[];
  for(var i=0;i<YN_TASKS.length;i++){var task=YN_TASKS[i];
    var r=(await httpJson({url:YN_BASE+"/2b2c-mobile/activity/task/addTaskUser",method:"POST",
      headers:signed(token,task),body:JSON.stringify(task)})).data;
    out.push(task.taskName+":"+(r&&r.resultCode==="0000"?"✅":"❌"+(r&&r.resultMsg||"")));
    await sleep(2000);}
  var lp={actId:YN_ACT_ID,boothCode:""};
  for(var j=0;j<2;j++){ // 抽奖2次(源 times=2, 此接口不带 sign 头)
    var lr=(await httpJson({url:YN_BASE+"/2b2c-mobile/acttmpl/lottery/actLuckyDrawy",method:"POST",
      headers:yh(token,{"Origin":YN_BASE}),body:JSON.stringify(lp)})).data;
    out.push("抽奖"+(j+1)+":"+(lr&&lr.resultCode==="0000"?"✅":"❌"+(lr&&lr.resultMsg||"")));
    if(j<1)await sleep(2000);}
  var rec=(await httpJson({url:YN_BASE+"/2b2c-mobile/acttmpl/lottery/getUserRecordListActInfo?actId="+
      YN_ACT_ID+"&periodId="+YN_ACT_ID,method:"GET",
    headers:yh(token,{"Content-Type":"application/json;charset=gb2312"})})).data;
  var d=new Date(),today=d.getFullYear()+"-"+((d.getMonth()+1)<10?"0":"")+(d.getMonth()+1)+"-"+(d.getDate()<10?"0":"")+d.getDate();
  var awards=[];(((rec||{}).data||{}).recordList||[]).forEach(function(it){
    if(String(it.createTime||"").indexOf(today)===0)awards.push(it.awardName||"未知");});
  if(awards.length)out.push("🎁"+awards.join("/"));
  var bp={};
  var bean=(await httpJson({url:YN_BASE+"/user/beans/api/getTotalAvailableBeansByPhone",method:"POST",
    headers:signed(token,bp),body:"{}"})).data;
  if(bean&&bean.resultCode==="0000")out.push("云豆余额:"+(bean.data!==undefined?bean.data:0));
  lines.push("云南生活:"+out.join(" "));
}

async function regionalTask(acct,lines){
  try{
    var proNames=(acct.proNames||[]).slice();
    if(!proNames.length)try{ // 源 get_city_info: POST getCity, list[].proName; onLine 响应 list 亦同
      var r=(await httpJson({url:"https://m.client.10010.com/mobileService/business/get/getCity",
        method:"POST",headers:{"User-Agent":H5UA,"Cookie":acct.cookie,
          "Content-Type":"application/x-www-form-urlencoded"},body:""})).data;
      if(r&&String(r.code)==="200"&&Array.isArray(r.list))
        r.list.forEach(function(c){if(c&&c.proName)proNames.push(String(c.proName));});
    }catch(e){log("区域专区 getCity 异常 "+e);}
    if(!proNames.length){ // 兜底: cookie 明文/解码后含省份名
      var raw=String(acct.cookie||""),dec=raw;try{dec=decodeURIComponent(raw);}catch(e){}
      ["新疆","河南","云南"].forEach(function(p){if(dec.indexOf(p)>=0)proNames.push(p);});}
    var isXj=false,isHn=false,isYn=false;
    proNames.forEach(function(p){if(p.indexOf("新疆")>=0)isXj=true;
      if(p.indexOf("河南")>=0)isHn=true;if(p.indexOf("云南")>=0)isYn=true;});
    if(!isXj&&!isHn&&!isYn){
      if(!proNames.length)lines.push("区域专区:未识别省份(getCity无结果),跳过");
      else log("区域专区:省份 "+proNames.join("/")+" 非新疆/河南/云南, 跳过");
      return;}
    if(isXj)await wrrXjTask(acct,lines);
    if(isHn)await wrrShangduTask(acct,lines);
    if(isYn)await wrrYunnanTask(acct,lines);
  }catch(e){lines.push("区域专区:异常 "+e);}
}

// ===== 联通阅读 (源 L10124-10662; 常量 L324-326) =====
// WOREAD_KEY="woreadst^&*12345" iv="16-Bytes--String"; ADDREADTIME_AES_KEY 仅爱听用, 阅读区未用。
var WR_KEY="woreadst^&*12345",WR_IV="16-Bytes--String";
var WR_APP_UA="Dalvik/2.1.0 (Linux; U; Android 12; Mi 10 Pro MIUI/21.11.3);unicom{version:android@11.0802}";
var WR_IOS_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@12.0301}";
function wrrWoreadEncrypt(data){ // AES-CBC PKCS7 -> 小写hex -> base64(源 woread_encrypt)
  var s=(data&&typeof data==="object")?JSON.stringify(data):String(data);
  return b64encode(wrrAesCbcHex(WR_KEY,WR_IV,s));}

async function woreadTask(acct,lines){
  try{
    // token_online: 源登录态字段; Loon 侧在 onlineBody 表单里, 其次 cookie
    var tokenOnline="";
    var m=String(acct.onlineBody||"").match(/(?:^|&)token_online=([^&]*)/);
    if(m)tokenOnline=decodeURIComponent(m[1]);
    if(!tokenOnline)tokenOnline=ckVal(acct.cookie||"","token_online");
    if(!tokenOnline){lines.push("联通阅读:无token_online(需抓onLine参数),跳过");return;}
    var mobile=wrrMobile(acct);
    // 1) auth: productId/secret 写死源值, sign=md5(productId+secret+ts)
    var productId="10000002",secret="7k1HcDL8RKvc",ts=String(Date.now());
    var auth=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/app/auth/"+
        productId+"/"+ts+"/"+md5hex(productId+secret+ts),method:"POST",
      headers:{"Content-Type":"application/json","User-Agent":WR_APP_UA},
      body:JSON.stringify({sign:wrrWoreadEncrypt({timestamp:wrrTs14()})})})).data;
    if(!auth||auth.code!=="0000"){lines.push("联通阅读:认证失败("+(auth&&(auth.message||auth.code)||"无响应")+")");return;}
    var accessToken=(auth.data||{}).accesstoken;
    function wh(ua){var h={"Content-Type":"application/json","User-Agent":ua||WR_APP_UA};
      if(accessToken)h["accesstoken"]=accessToken;return h;}
    // 2) login: tokenOnline/phone 分别加密后组内层JSON再整体加密
    var inner=JSON.stringify({tokenOnline:wrrWoreadEncrypt(tokenOnline),
      phone:wrrWoreadEncrypt(mobile||"13800000000"),timestamp:wrrTs14()});
    var login=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/account/login",
      method:"POST",headers:wh(),body:JSON.stringify({sign:wrrWoreadEncrypt(inner)})})).data;
    if(!login||login.code!=="0000"){lines.push("联通阅读:登录失败("+(login&&(login.message||login.code)||"无响应")+")");return;}
    var ld=login.data||{};
    // 源 L10266 woread_token 取值被脱敏, 按同级字段 userid/userindex/verifycode 推断为 data.token
    var wrToken=ld.token||ld.woread_token||"",userId=ld.userid||"",
        userIndex=ld.userindex||"",verifyCode=ld.verifycode||"";
    if(ld.phone)mobile=ld.phone;
    var out=[];
    // 3) 查阅读红包余额
    var qa=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/phone/vouchers/queryTicketAccount",
      method:"POST",headers:wh(),
      body:JSON.stringify({sign:wrrWoreadEncrypt({timestamp:wrrTs14(),phone:mobile||"",token:wrToken})})})).data;
    if(qa&&qa.code==="0000"){var usable=parseInt((qa.data||{}).usableNum,10)||0;
      out.push("红包余额:"+(usable/100).toFixed(2)+"元");}
    else log("联通阅读 红包查询失败: "+JSON.stringify(qa).slice(0,160));
    // 4) 取书/章节 -> wordsDetail 心跳 -> addReadTime(readTime="2", 源无长挂机)
    var book=null;
    var shelf=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/basics/recommposdetail/14856",
      method:"GET",headers:wh()})).data;
    if(shelf&&shelf.code==="0000"){
      var msgList=(((shelf.data||{}).booklist)||{}).message||[];
      var bind=(shelf.data||{}).bindinfo||[];
      book={catid:msgList[0]&&msgList[0].catindex,cntindex:msgList[0]&&msgList[0].cntindex,
            cardid:bind[0]&&bind[0].recommposiindex};}
    if(book&&book.cntindex){
      var chParam={curPage:1,limit:30,index:book.cntindex,sort:0,finishFlag:1,timestamp:wrrTs14(),
        phone:mobile||"",token:wrToken,userid:userId,userId:userId,userIndex:userIndex,verifyCode:verifyCode};
      var chal=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/cnt/chalist",
        method:"POST",headers:wh(),body:JSON.stringify({sign:wrrWoreadEncrypt(chParam)})})).data;
      var lst=(chal&&chal.list)||(chal&&chal.data&&chal.data.list)||[];
      var content=(lst[0]&&lst[0].charptercontent)||[];
      if(content.length){
        book.chapterallindex=content[0].chapterallindex;book.chapterid=content[0].chapterid;
        var common={timestamp:wrrTs14(),phone:mobile||"",token:wrToken,userid:userId,userId:userId,
          userIndex:userIndex,userAccount:mobile||"",verifyCode:verifyCode};
        var hbParam={chapterAllIndex:book.chapterallindex,cntIndex:book.cntindex,cntTypeFlag:"1"};
        for(var k1 in common)hbParam[k1]=common[k1];
        await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/cnt/wordsDetail?catid="+
            encodeURIComponent(book.catid||"")+"&cardid="+encodeURIComponent(book.cardid||"")+
            "&cntindex="+encodeURIComponent(book.cntindex)+"&chapterallindex="+
            encodeURIComponent(book.chapterallindex||"")+"&chapterseno=1",
          method:"POST",headers:wh(WR_IOS_UA),body:JSON.stringify({sign:wrrWoreadEncrypt(hbParam)})});
        var addParam={readTime:"2",cntIndex:book.cntindex,cntType:"1",catid:"0",pageIndex:"",
          cardid:book.cardid,cntindex:book.cntindex,cnttype:"1",
          chapterallindex:book.chapterallindex,chapterseno:"1",channelid:"",
          chapterid:book.chapterid,readtype:1,isend:"0"};
        for(var k2 in common)addParam[k2]=common[k2];
        var add=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/history/addReadTime",
          method:"POST",headers:wh(WR_IOS_UA),
          body:JSON.stringify({sign:wrrWoreadEncrypt(addParam)})})).data;
        var ac=String((add&&add.code)||""),am=String((add&&add.message)||"");
        if(ac==="0000"||ac==="9999"||am.indexOf("不存在阅读记录")>=0)out.push("模拟阅读成功");
        else out.push("模拟阅读失败("+(am||ac||"无响应")+")");
      }else out.push("无章节,跳过阅读");
    }else out.push("获取书籍失败,跳过阅读");
    await sleep(3000); // 源阅读后等3秒再抽奖
    // 5) 抽奖 activeindex=8051
    var draw=(await httpJson({url:"https://10010.woread.com.cn/ng_woread_service/rest/basics/doDraw",
      method:"POST",headers:wh(WR_IOS_UA),
      body:JSON.stringify({sign:wrrWoreadEncrypt({activeindex:"8051",timestamp:wrrTs14(),
        phone:mobile||"",token:wrToken})})})).data;
    if(draw&&draw.code==="0000"){var prize=(draw.data||{}).prizedesc;
      out.push(prize?("抽奖:"+prize):"抽奖完成(未中奖)");}
    else out.push("抽奖失败("+(draw&&(draw.message||draw.code)||"无响应")+")");
    lines.push("联通阅读:"+out.join(" "));
  }catch(e){lines.push("联通阅读:异常 "+e);}
}


// ---- 入口 ----
function parseOpts(){var o={sign:true,tt:true,cash:true,market:true,grab:false,cloud:true,security:true,aiting:true,wostore:true,regional:true,woread:false};try{if(typeof $argument!=="undefined"&&Array.isArray($argument)){var keys=["sign","tt","cash","market","grab","cloud","security","aiting","wostore","regional","woread"];keys.forEach(function(k,i){if($argument[i]!==undefined)o[k]=$argument[i]===true||$argument[i]==="true";});}}catch(e){}return o;}
async function runOne(acct,opts){var lines=[];await refreshOnline(acct);lines.push("账号:"+mask(acctId(acct.cookie)||acct.id));if(!acct.cookie){lines.push("无Cookie，打开联通App抓参");return lines;}
var ok=true;
if(opts.sign){try{ok=await signFlow(acct,lines);}catch(e){lines.push("签到异常:"+e);ok=false;}if(ok){try{await monthSign(acct,lines);}catch(e){lines.push("月签礼异常:"+e);}try{await dailyTasks(acct,lines);}catch(e){lines.push("签到任务异常:"+e);}try{await addFlow(acct,lines);}catch(e){}try{await floorWelfare(acct,lines);}catch(e){}if(opts.grab)try{await grabCoupon(acct,lines);}catch(e){lines.push("话费券兑换异常:"+e);}}}
if(opts.tt)try{await ttVillage(acct,lines);}catch(e){lines.push("通通乡村:"+e);}
if(opts.cash)try{await ttlxj(acct,lines);}catch(e){lines.push("天天领现金:"+e);}
if(opts.market)try{await market(acct,lines);}catch(e){lines.push("权益超市:"+e);}
if(opts.woread)try{await woreadTask(acct,lines);}catch(e){lines.push("联通阅读:"+e);}
if(opts.woread&&opts.aiting)await sleep(120000);
if(opts.aiting)try{await aitingTask(acct,lines);}catch(e){lines.push("联通爱听:"+e);}
if(opts.security)try{await securityTask(acct,lines);}catch(e){lines.push("安全管家:"+e);}
if(opts.cloud)try{await cloudTask(acct,lines,opts);}catch(e){lines.push("联通云盘:"+e);}
if(opts.wostore)try{await wostoreTask(acct,lines);}catch(e){lines.push("沃云手机:"+e);}
if(opts.regional)try{await regionalTask(acct,lines);}catch(e){lines.push("区域专区:"+e);}
return lines;}
async function cronMain(){var accounts=loadAccounts();if(!accounts.length){notify("中国联通","未抓参","打开中国联通App首页/签到页一次自动抓参");$done();return;}var opts=parseOpts();var blocks=[];for(var i=0;i<accounts.length;i++){if(i>0)await sleep(2000);try{blocks.push((await runOne(accounts[i],opts)).join("\n"));}catch(e){blocks.push("账号"+(i+1)+"失败:"+e);}}saveAccounts(accounts);var summary=blocks.join("\n\n");log(summary);notify("中国联通任务"+(accounts.length>1?"("+accounts.length+"账号)":""),"",summary);$done();}
function hookMain(){try{var url=$request.url||"",headers=$request.headers||{};var ck=headerOf(headers,"cookie");
if(url.indexOf("uphone.wo-adv.cn/bucp/servers/")>=0){var auth=headerOf(headers,"authorization");if(auth&&auth.length>50){var prev={};try{prev=JSON.parse(pget("unicom_wophone_auth")||"{}");}catch(e){}pset("unicom_wophone_auth",JSON.stringify({token:auth,deviceId:headerOf(headers,"deviceid")||prev.deviceId||"",ts:Date.now()}));if(prev.token!==auth)notify("沃云手机凭证","已捕获新入口凭证","");}$done({});return;}
if(/\/mobileService\/onLine\.htm/.test(url)&&typeof $request.body==="string"&&$request.body.indexOf("token_online=")>=0){var r=upsert({id:acctId(ck),cookie:ck.indexOf("ecs_token=")>=0?ck:"",onlineUrl:url,onlineBody:$request.body,appUa:headerOf(headers,"user-agent")});if(r.isNew)notify("中国联通凭证","已捕获续期凭证(共"+r.total+"个账号)",mask(r.acct.id));$done({});return;}
if(ck&&ck.indexOf("ecs_token=")>=0){var im=url.match(/[?&]imei=([^&]+)/);var r2=upsert({id:acctId(ck),cookie:ck,imei:im?decodeURIComponent(im[1]):""});if(r2.isNew)notify("中国联通凭证","已捕获Cookie(共"+r2.total+"个账号)",mask(r2.acct.id));}}catch(e){log("hook err "+e);}$done({});}
if(typeof $request!=="undefined"&&$request)hookMain();else cronMain().catch(function(e){notify("中国联通","执行异常",String(e&&e.message||e));$done();});
