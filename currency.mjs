import './currency-core.js';
export function mount(host){
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<link rel="stylesheet" href="currency.css?v=6a"><div class="workspace">
<section class="calculator" aria-labelledby="calc-title">
<div class="section-heading"><h2 id="calc-title">货币换算</h2><span class="live-label"><i></i> 输入即换算</span></div>
<div class="tabs" role="group" aria-label="选择要换算的币种">
<button class="tab active" data-source="cny" aria-pressed="true">人民币 <small>CNY</small></button><button class="tab" data-source="game" aria-pressed="false">枫币 <small>MESO</small></button><button class="tab" data-source="wc" aria-pressed="false">商城币 <small>WC</small></button><button class="tab" data-source="twd" aria-pressed="false">新台币 <small>NTD</small></button>
</div>
<div class="input-panel"><div class="input-top"><label for="amount" id="amount-label">输入人民币金额</label><button id="clear" class="text-button">清空</button></div><div class="amount-line"><span id="input-symbol">¥</span><input id="amount" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="100" aria-describedby="amount-error" aria-label="人民币金额"><select id="game-unit" aria-label="枫币输入单位" hidden><option value="10000">万</option><option value="100000000">亿</option><option value="1">枚</option></select><span id="input-unit">元</span></div><p class="error" id="amount-error" role="alert"></p><div class="presets" id="presets" aria-label="快捷金额"></div></div>
<div class="result-heading"><span>换算结果</span><span>点击结果可反向换算</span></div>
<div class="results" aria-live="polite" aria-atomic="true">
<button class="result primary" data-result="game"><span class="result-top"><span class="coin-icon">M</span><span>枫币</span><span class="result-code">MESO</span></span><span class="result-value" id="game-value">—</span><span class="result-detail" id="game-detail">等待换算</span></button>
<button class="result" data-result="cny"><span class="result-top"><span class="small-symbol">¥</span>人民币<span class="result-code">CNY</span></span><span class="result-value" id="cny-value">—</span><span class="result-detail">人民币元</span></button>
<button class="result" data-result="wc"><span class="result-top"><span class="small-symbol">W</span>商城币<span class="result-code">WC</span></span><span class="result-value" id="wc-value">—</span><span class="result-detail" id="wc-detail">按商城比例折算</span></button>
<button class="result" data-result="twd"><span class="result-top"><span class="small-symbol">$</span>新台币<span class="result-code">NTD</span></span><span class="result-value" id="twd-value">—</span><span class="result-detail">新台币元 · TWD / NTD</span></button>
</div>
<div class="calc-footer"><span id="result-note">结果为等值估算，不含手续费。</span><button id="copy" class="text-button">复制结果 <span aria-hidden="true">⧉</span></button></div>
</section>
<aside class="settings" aria-labelledby="settings-title"><div class="section-heading"><h2 id="settings-title">汇率设置</h2><span class="saved" id="save-state">本机自动保存</span></div>
<section class="rate-section"><div class="rate-title"><span class="rate-dot game-dot"></span><h3>枫币比例</h3></div><p class="help">每 1 元人民币，可兑换多少万枫币</p><div class="rate-equation"><span>1 CNY =</span><input id="game-rate" type="text" inputmode="decimal" value="95.6522" aria-label="每元人民币兑换枫币万数"><span>万</span></div><p class="error" id="game-rate-error" role="alert"></p></section>
<section class="rate-section"><div class="rate-title"><span class="rate-dot wc-dot"></span><h3>商城币比例</h3></div><p class="help">根据游戏商城的充值价格调整</p><div class="wc-equation"><label><input id="wc-pack" type="text" inputmode="decimal" value="800" aria-label="商城充值WC数量"><span>WC</span></label><span>=</span><label><input id="twd-pack" type="text" inputmode="decimal" value="120" aria-label="商城充值新台币价格"><span>NTD</span></label></div><p class="error" id="pack-error" role="alert"></p></section>
<section class="rate-section fx-section"><div class="rate-title"><span class="rate-dot fx-dot"></span><h3>人民币 / 新台币</h3></div><div class="mode-switch" role="group" aria-label="法币汇率来源"><button id="auto-mode" aria-pressed="true" class="selected">在线汇率</button><button id="manual-mode" aria-pressed="false">手动设置</button></div><div class="rate-equation"><span>1 CNY =</span><input id="fx-rate" type="text" inputmode="decimal" placeholder="获取中" aria-label="每元人民币兑换新台币金额" readonly><span>NTD</span></div><p class="error" id="fx-error" role="alert"></p><p class="fx-status" id="fx-status" role="status">正在获取汇率…</p><button id="refresh" class="refresh-button"><span aria-hidden="true">↻</span> 刷新在线汇率</button><p class="source-note">数据源每日更新，非秒级行情。<br><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates by ExchangeRate-API</a></p></section>
<button id="reset" class="reset-button">恢复枫币与商城币默认比例</button>
</aside>
</div>
<section class="explanation"><div><span class="explain-symbol" aria-hidden="true">↔</span><h2>换算是怎么算的？</h2></div><p id="formula">人民币 × 枫币比例 = 枫币<br>WC × 商城单价 = 新台币，再按法币汇率换算人民币。</p><span class="explain-note">WC 与枫币按人民币等值折算<br>不代表游戏内可直接兑换</span></section>
<div id="toast" role="status"></div>`;

const $=id=>root.getElementById(id);
const {parse,positive,convert}=CurrencyMath;
const KEY='altai-exchange-v1';
const labels={cny:'人民币',game:'枫币',wc:'商城币',twd:'新台币'};
let source='cny',mode='auto',cache={"rate": 4.805382, "updated": 1792022551, "fetched": 0},manual='',last=null,fetching=false,fxNotice='',toastTimer;
let stored={};try{stored=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
for(const [id,key] of [['game-rate','game'],['wc-pack','wc'],['twd-pack','twd']]){if(positive(Number(stored[key])))$(id).value=stored[key];}
if(stored.mode==='manual'){mode='manual';manual=positive(Number(stored.manual))?String(stored.manual):'';}
if(stored.cache&&positive(stored.cache.rate)&&positive(stored.cache.updated)&&stored.cache.updated<=(Date.now()/1000+3600)&&(!cache||stored.cache.updated>=cache.updated))cache=stored.cache;
function persist(){
 const record={mode,manual,cache};for(const [id,key] of [['game-rate','game'],['wc-pack','wc'],['twd-pack','twd']]){const v=parse($(id).value);if(positive(v))record[key]=v;}
 try{localStorage.setItem(KEY,JSON.stringify(record));$('save-state').textContent='已保存到本机';}catch{$('save-state').textContent='当前浏览器无法保存';}
}
function fmt(v,d=2){return v===null||!Number.isFinite(v)?'—':v.toLocaleString('zh-CN',{maximumFractionDigits:d});}
function currentFx(){return mode==='manual'?parse(manual):cache?.rate;}
function rates(){return{game:parse($('game-rate').value),wc:parse($('wc-pack').value),twd:parse($('twd-pack').value),fx:currentFx()};}
function updateStatus(){
 $('auto-mode').classList.toggle('selected',mode==='auto');$('manual-mode').classList.toggle('selected',mode==='manual');
 $('auto-mode').setAttribute('aria-pressed',String(mode==='auto'));$('manual-mode').setAttribute('aria-pressed',String(mode==='manual'));
 $('fx-rate').readOnly=mode==='auto';$('fx-rate').placeholder=mode==='auto'?'等待更新':'输入汇率';
 if(mode==='auto')$('fx-rate').value=cache?String(cache.rate):'';
 const dated=cache?new Date(cache.updated*1000).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'';
 const old=cache&&Date.now()/1000-cache.updated>48*3600;
 if(mode==='manual')$('fx-status').textContent='使用手动汇率，在线刷新不会覆盖。'+(fxNotice?'\n'+fxNotice:'');
 else $('fx-status').textContent=(fetching?'正在获取最新可用汇率…\n':fxNotice?fxNotice+'\n':'')+(cache?(old?'缓存已超过 48 小时 · ':'')+'数据时间 '+dated+'（本地时间）'+(!cache.fetched?'\n当前为建站时保存的缓存。':''):'暂无在线汇率，请刷新或手动设置。');
 $('refresh').disabled=fetching;
}
function update(){
 const r=rates(),raw=$('amount').value.trim().replace(/[,，]/g,''),amount=parse(raw);
 $('amount-error').textContent=raw===''?'':(!Number.isFinite(amount)||amount<0?'请输入有效的非负数字。':amount>1e15?'金额过大，请缩小金额或改用万 / 亿单位。':'');
 $('amount').setAttribute('aria-invalid',String(Boolean($('amount-error').textContent)));
 $('game-rate-error').textContent=positive(r.game)?'':'枫币比例必须大于 0。';
 $('pack-error').textContent=positive(r.wc)&&positive(r.twd)?'':'WC 数量与新台币价格都必须大于 0。';
 $('fx-error').textContent=mode==='manual'&&!positive(r.fx)?'请输入大于 0 的新台币汇率。':'';
 last=raw!==''&&!$('amount-error').textContent?convert(amount,source,Number($('game-unit').value),r):null;
 const v=last||{game:null,cny:null,wc:null,twd:null};
 if(v.game!==null){const large=v.game>=1e8;$('game-value').innerHTML=fmt(v.game/(large?1e8:1e4),4)+'<small>'+(large?'亿':'万')+'</small>';$('game-detail').textContent='约 '+fmt(v.game,0)+' 枚枫币';}else{$('game-value').textContent='—';$('game-detail').textContent=raw===''?'输入金额开始换算':'等待有效换算比例';}
 $('cny-value').innerHTML=v.cny===null?'—':'<small>¥</small> '+fmt(v.cny,4);
 $('wc-value').innerHTML=v.wc===null?'—':fmt(v.wc,4)+'<small>WC</small>';
 $('twd-value').innerHTML=v.twd===null?'—':'<small>NT$</small> '+fmt(v.twd,4);
 $('wc-detail').textContent=positive(r.wc)&&positive(r.twd)?'1 WC = '+fmt(r.twd/r.wc,6)+' NTD':'等待有效商城比例';
 $('result-note').textContent=!positive(r.fx)?'设置法币汇率后，可换算全部币种。':'等值估算，不含手续费；小额显示至 4 位小数。';
 $('formula').textContent='人民币 × '+(positive(r.game)?fmt(r.game,6):'枫币比例')+' 万 = 枫币。\nWC × '+(positive(r.wc)&&positive(r.twd)?fmt(r.twd/r.wc,6):'商城单价')+' = 新台币，再按法币汇率换算人民币。';
 $('copy').disabled=!last;
}
function presets(){const values={cny:[10,100,500,1000],game:$('game-unit').value==='100000000'?[1,5,10,100]:[100,1000,5000,10000],wc:[800,1600,4000,8000],twd:[120,600,1200,3000]}[source];$('presets').replaceChildren(...values.map(v=>{const b=document.createElement('button');b.type='button';b.textContent=fmt(v,0);b.addEventListener('click',()=>{$('amount').value=v;update();});return b;}));}
function setSource(next,value){source=next;root.querySelectorAll('[data-source]').forEach(b=>{const active=b.dataset.source===source;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});$('amount-label').textContent='输入'+labels[source]+(source==='game'||source==='wc'?'数量':'金额');$('amount').setAttribute('aria-label',labels[source]+'金额或数量');$('input-symbol').textContent={cny:'¥',game:'M',wc:'W',twd:'$'}[source];$('input-unit').textContent={cny:'元',game:'',wc:'WC',twd:'NTD'}[source];$('game-unit').hidden=source!=='game';if(value!==undefined)$('amount').value=value;presets();update();}
root.querySelectorAll('[data-source]').forEach(b=>b.addEventListener('click',()=>setSource(b.dataset.source)));
root.querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>{const next=b.dataset.result;if(!last||last[next]===null)return;const value=last[next]/(next==='game'?Number($('game-unit').value):1);if(value>1e15){toast('金额过大，请先缩小输入金额');return;}setSource(next,value.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:12}));$('amount').focus();$('amount').select();}));
$('amount').addEventListener('input',()=>{
 const field=$('amount'), text=field.value.replace(/[,，]/g,'');
 if(/^\d+(?:\.\d*)?$/.test(text)&&text.length<=20){
  const before=field.value.slice(0,field.selectionStart).replace(/[,，]/g,'').length;
  const [whole,fraction]=text.split('.');
  field.value=whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction===undefined?'':'.'+fraction);
  let pos=0,n=0;
  while(n<before&&pos<field.value.length)if(field.value[pos++]!==',')n++;
  field.setSelectionRange(pos,pos);
 }
 update()
});$('clear').addEventListener('click',()=>{$('amount').value='';update();$('amount').focus();});
$('game-unit').addEventListener('change',()=>{presets();update();});
for(const id of ['game-rate','wc-pack','twd-pack'])$(id).addEventListener('input',()=>{update();persist();});
$('fx-rate').addEventListener('input',()=>{manual=$('fx-rate').value;update();persist();});
$('manual-mode').addEventListener('click',()=>{if(mode!=='manual'){manual=manual||String(cache?.rate||'');mode='manual';fxNotice='';$('fx-rate').value=manual;updateStatus();update();persist();}$('fx-rate').focus();});
$('auto-mode').addEventListener('click',()=>{mode='auto';updateStatus();update();persist();if(!cache||Date.now()-(cache.fetched||0)>3600000)refresh();});
async function refresh(){if(fetching)return;fetching=true;fxNotice='';updateStatus();const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);try{const response=await fetch('https://open.er-api.com/v6/latest/CNY',{signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error('HTTP');const data=await response.json();if(data.result!=='success'||data.base_code!=='CNY'||!positive(data.rates?.TWD)||!positive(data.time_last_update_unix)||data.time_last_update_unix>Date.now()/1000+3600)throw Error('DATA');cache={rate:data.rates.TWD,updated:data.time_last_update_unix,fetched:Date.now()};fxNotice=mode==='auto'?'已获取最新可用汇率。':'在线汇率已更新，手动汇率保持不变。';persist();}catch{fxNotice=mode==='manual'?'':cache?'在线更新失败，保留已有缓存，可手动设置。':'在线更新失败，请检查网络或手动设置汇率。';}finally{clearTimeout(timer);fetching=false;updateStatus();update();}}
$('refresh').addEventListener('click',refresh);
$('reset').addEventListener('click',()=>{$('game-rate').value='95.6522';$('wc-pack').value='800';$('twd-pack').value='120';update();persist();toast('已恢复默认枫币与商城币比例');});
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2600);}
$('copy').addEventListener('click',async()=>{if(!last)return;const text=['阿尔泰 · 币值换算','人民币：'+fmt(last.cny,4)+' 元','枫币：'+(last.game===null?'—':fmt(last.game/1e4,4))+' 万','商城币：'+fmt(last.wc,4)+' WC','新台币：'+fmt(last.twd,4)+' NTD','法币汇率：1 CNY = '+fmt(currentFx(),6)+' NTD（'+(mode==='manual'?'手动':'在线数据 '+(cache?new Date(cache.updated*1000).toLocaleDateString('zh-CN'):''))+'）','以上为等值估算，不含手续费。'].join('\n');try{await navigator.clipboard.writeText(text);toast('换算结果已复制');}catch{toast('浏览器不支持复制，请长按结果选择文本');}});
document.addEventListener('visibilitychange',()=>{if(!host.hidden&&!document.hidden&&mode==='auto'&&Date.now()-(cache?.fetched||0)>3600000)refresh();});
setInterval(()=>{if(!host.hidden&&!document.hidden&&mode==='auto'&&Date.now()-(cache?.fetched||0)>3600000)refresh();},60000);
if(mode==='manual')$('fx-rate').value=manual;
updateStatus();setSource('cny');if(mode==='auto')refresh();

return {fromMesos(value){
 $('game-unit').value='1';
 setSource('game',value.toLocaleString('en-US'));
}};
}
