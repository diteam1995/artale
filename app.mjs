const charMap={"亞": "亚", "來": "来", "倫": "伦", "傘": "伞", "優": "优", "剛": "刚", "劍": "剑", "動": "动", "勳": "勋", "單": "单", "圖": "图", "墜": "坠", "夾": "夹", "奧": "奥", "孫": "孙", "宮": "宫", "寶": "宝", "專": "专", "屬": "属", "師": "师", "帶": "带", "庫": "库", "強": "强", "惡": "恶", "愛": "爱", "戰": "战", "損": "损", "擊": "击", "時": "时", "條": "条", "楓": "枫", "樂": "乐", "樹": "树", "機": "机", "檸": "柠", "權": "权", "歐": "欧", "殘": "残", "氣": "气", "涼": "凉", "溫": "温", "濤": "涛", "為": "为", "無": "无", "煉": "炼", "燈": "灯", "燒": "烧", "燦": "灿", "爛": "烂", "爾": "尔", "獵": "猎", "瑪": "玛", "環": "环", "畢": "毕", "畫": "画", "異": "异", "發": "发", "礦": "矿", "祕": "秘", "禮": "礼", "筆": "笔", "紅": "红", "紋": "纹", "紙": "纸", "級": "级", "綠": "绿", "綢": "绸", "緊": "紧", "線": "线", "緞": "缎", "練": "练", "緻": "致", "繩": "绳", "羅": "罗", "聖": "圣", "膠": "胶", "與": "与", "舊": "旧", "荊": "荆", "萊": "莱", "葉": "叶", "蓋": "盖", "藍": "蓝", "藝": "艺", "號": "号", "術": "术", "裝": "装", "製": "制", "褲": "裤", "討": "讨", "記": "记", "試": "试", "調": "调", "護": "护", "貓": "猫", "貴": "贵", "賊": "贼", "賢": "贤", "輪": "轮", "農": "农", "運": "运", "達": "达", "邊": "边", "釘": "钉", "銀": "银", "銅": "铜", "鋒": "锋", "鋰": "锂", "鋼": "钢", "錘": "锤", "鍊": "炼", "鍋": "锅", "鏡": "镜", "鐘": "钟", "鐲": "镯", "鐵": "铁", "鑽": "钻", "長": "长", "闇": "暗", "隊": "队", "階": "阶", "險": "险", "雲": "云", "電": "电", "霧": "雾", "靈": "灵", "項": "项", "領": "领", "頭": "头", "風": "风", "飾": "饰", "馬": "马", "髏": "髅", "髒": "脏", "髮": "发", "鬥": "斗", "鳩": "鸠", "鳳": "凤", "麗": "丽", "黃": "黄", "黨": "党", "龍": "龙"};
import {marketUI,money,formatInput} from './market.mjs?v=6b';
import {priceKey,parsePrice,budget,planSnapshot} from './plans.mjs?v=5a';
import {growthStats,REVERSE_GROWTH} from './growth.mjs?v=5a';
import {pendant,pendantName,repeatedPendant,SLOT_NAMES,totals,equipOrder} from './engine.mjs?v=6a';
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}}function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{toast('浏览器无法储存；请先汇出配装。');}}
let plans=read('mage-plans-v1',[]),prices=read('mage-prices-v1',{}),activePlanId=null;
let emptySlots=read('mage-empty-v1',[]),excludedItems=read('mage-excluded-v1',[]),replacementSlot=null;
let market,data,weapon,owned=read('mage-owned-v1',[]),records=read('mage-market-v1',[]),result=null,selected=0,resultTab='equipment',pickerMode='weapon',editing=null,worker;
const colors=['#356e51','#82a086','#adc2a6','#d3debd','#b79c6a','#72939b','#c1cabb','#96a7bb'];
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.display='none',2700);}
function iconAttr(x) {
 const src=window.artaleIcons?.[x.icon];
 return src ? `src="${esc(src)}"` : `data-icon="${esc(x.icon)}"`;
}
document.querySelector('#icon-bundle').addEventListener('load',()=>{
 for(const img of document.querySelectorAll('img[data-icon]')){
  const src=window.artaleIcons?.[img.dataset.icon];
  if(src)img.src=src;
 }
});
function icon(x){if(!x.icon)return `<span class="icon" title="图示待核对"><small>${esc(SLOT_NAMES[x.slot]||'装备')}</small></span>`;return `<span class="icon"><img ${iconAttr(x)} alt="${esc(x.name)}" loading="lazy"></span>`;}
function statsText(x){if(x.statsUnknown)return '基础属性待核对，请录入实物';return `智力 ${x.stats.int||0} · 幸运 ${x.stats.luk||0} · 魔攻 ${x.stats.matk||0}`;}
function sourceLink(x){return `<a href="${esc(x.attributeSource||x.source)}" target="_blank" rel="noopener">${x.official?'官方资料':'图鉴来源'}</a>`;}
let currencyTool;
function convertAmount(value){
 view('currency');
 currencyTool.then(api=>api?.fromMesos(value));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-mesos]');
 if(b)convertAmount(Number(b.dataset.mesos));
});
function view(name){
 if(name==='currency'&&!currencyTool){
  $('#currency').textContent='正在加载换算工具…';
  currencyTool=import('./currency.mjs?v=6a').then(m=>m.mount($('#currency'))).catch(()=>{
   $('#currency').textContent='换算工具加载失败，请重新打开此页';
   currencyTool=null;
  });
 }
document.querySelectorAll('.view').forEach(el=>el.hidden=el.id!==name);document.querySelectorAll('.nav').forEach(el=>el.classList.toggle('active',el.dataset.view===name));if(name==='catalog')renderCatalog();if(name!=='market')market?.stop();window.scrollTo(0,0);if(name==='sources')renderSources();}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>view(b.dataset.view));$('.brand').onclick=e=>{e.preventDefault();view('planner');};
let growthRecord={mode:'total',completed:0,rows:[]};
const growthDrafts=read('mage-growth-v1',{});
function setWeapon(x){
 weapon=structuredClone(x);weapon.vid=x.id;
 const draft=growthDrafts[x.id]||(x.growthRecord?{record:x.growthRecord,input:x.growthRecord.input}:null);
 growthRecord=structuredClone(draft?.record||{mode:'total',completed:0,rows:[]});
 const input=draft?.input||x.stats;
 $('#weapon-name').textContent=x.name;$('#weapon-meta').textContent=`Lv.${x.level} · ${x.type==='STAFF'?'长杖':x.type==='WAND'?'短杖':'特殊武器'} · ${x.en||'官方掉落装备'}`;
 $('#weapon-art').innerHTML=`<img ${iconAttr(x)} alt="${esc(x.name)}">`;
 for(const k of ['int','luk','matk'])$('#weapon-'+k).value=input[k]||0;
 $('#weapon-req').value=x.req.luk??0;$('#weapon-reqint').value=x.req.int??0;
 $('#growth-note')?.remove();$('.weapon-edit summary').textContent='武器属性';
 if(x.growth){
  const note=document.createElement('section');note.id='growth-note';note.className='growth-panel';
  note.innerHTML=`<div class="section-heading spread"><h3>武器成长纪录</h3><span class="tag">3 次成长参考 · Lv.1 → Lv.4</span></div><div class="fields two"><label>输入方式<select id="growth-mode"><option value="total">目前成品总属性（已包含成长）</option><option value="log">成长前属性＋逐次成长纪录</option></select></label><label>已完成成长<select id="growth-completed">${[0,1,2,3].map(n=>`<option value="${n}">${n} 次 · 装备 Lv.${n+1}${n===3?'（满成长）':''}</option>`).join('')}</select></label></div><p id="growth-help" class="small muted"></p><div id="growth-rows"></div><div id="growth-summary" aria-live="polite"></div><p class="fine">预测参考社群：每次魔攻 +1～4、智力 +1～2、幸运 +0～1；未取得官方机率表，不视为保证或期望值。<a href="${REVERSE_GROWTH.source}" target="_blank" rel="noopener">成长资料</a>。基底与需求请按游戏实物核对。</p><label class="check"><input id="confirm-reference" type="checkbox">已按游戏核对属性与穿戴需求</label>`;
  $('.weapon-edit').after(note);$('.weapon-edit').open=true;
  $('#growth-mode').value=growthRecord.mode;$('#growth-completed').value=growthRecord.completed;
  $('#growth-mode').onchange=()=>{const next=$('#growth-mode').value;const input=weaponInputs();const gains=growthStats({int:0,luk:0,matk:0},{...growthRecord,mode:'log',rows:Array.from({length:3},(_,i)=>growthRecord.rows[i]||{int:0,luk:0,matk:0})}).current;for(const k of ['int','luk','matk'])$('#weapon-'+k).value=next==='total'?weapon.stats[k]:Math.max(0,input[k]-gains[k]);growthRecord.mode=next;renderGrowthRows();renderWeaponStats();markDirty();};
  $('#growth-completed').onchange=()=>{growthRecord.completed=+$('#growth-completed').value;renderGrowthRows();renderWeaponStats();markDirty();};
  renderGrowthRows();
 }
 renderWeaponStats();
}
function weaponInputs(){return Object.fromEntries(['int','luk','matk'].map(k=>[k,+$('#weapon-'+k).value]));}
function renderGrowthRows(){
 const log=growthRecord.mode==='log';
 $('.weapon-edit summary').textContent=log?'输入成长前属性（包含已成功卷轴）':'武器属性';
 $('#growth-help').textContent=log?'上方填成长前的属性，下方只填每次增加值；卷轴属性只计入上方一次。':'上方填游戏目前显示的总属性，包含卷轴和已完成成长；不会再加一次历史成长。';
 $('#growth-rows').innerHTML=log?Array.from({length:growthRecord.completed},(_,i)=>{const row=growthRecord.rows[i]||{matk:0,int:0,luk:0};growthRecord.rows[i]=row;return `<div class="growth-row"><b>第 ${i+1} 次</b>${['matk','int','luk'].map(k=>`<label>${{matk:'魔攻',int:'智力',luk:'幸运'}[k]}增量<input type="number" min="0" max="1000" step="1" required value="${row[k]}" data-growth-row="${i}" data-growth-stat="${k}"></label>`).join('')}</div>`;}).join(''):'';
 $('#growth-rows').querySelectorAll('input').forEach(el=>el.oninput=()=>{growthRecord.rows[+el.dataset.growthRow][el.dataset.growthStat]=+el.value;renderWeaponStats();markDirty();});
}
function renderWeaponStats(){
 const input=weaponInputs();let current=input;
 if(weapon.growth){
  let g;try{g=growthStats(input,growthRecord);}catch(error){$('#growth-summary').textContent=error.message;return;}current=g.current;
  weapon.growthRecord={...structuredClone(growthRecord),input};
  growthDrafts[weapon.id]={record:weapon.growthRecord,input};save('mage-growth-v1',growthDrafts);
  weapon.variant=`實際成長 ${g.completed}/3 次`;
  $('#growth-summary').innerHTML=`<div class="growth-current"><b>本次配装采用</b><span>魔攻 ${current.matk} · 智力 ${current.int} · 幸运 ${current.luk}</span></div>${g.remaining?`<div class="growth-forecast"><b>剩余 ${g.remaining} 次 · 满成长参考</b><span>魔攻 ${g.min.matk}～${g.max.matk} · 智力 ${g.min.int}～${g.max.int} · 幸运 ${g.min.luk}～${g.max.luk}</span><small>仅供规划，未加入配装分数与穿戴顺序；未计未来冲卷。</small></div>`:'<p class="small">已满成长，使用目前实际属性计算。</p>'}`;
 }
 Object.assign(weapon.stats,current);weapon.req.luk=+$('#weapon-req').value;weapon.req.int=+$('#weapon-reqint').value;
 $('#weapon-stats').innerHTML=`<span>魔攻<b>${weapon.stats.matk}</b></span><span>需求幸运<b>${weapon.req.luk}</b></span><span>武器有效 AP<b>${weapon.stats.matk+weapon.stats.int-weapon.req.luk}</b></span>`;
}
for(const k of ['int','luk','matk','req','reqint'])$('#weapon-'+k).oninput=()=>{renderWeaponStats();markDirty();};
function markDirty(){endCalculation();if(result)$('#results').innerHTML='<div class="notice"><b>条件已更新</b><p>重新计算后，查看符合新条件的装备与穿戴顺序。</p></div>';result=null;}
$('#config').onchange=e=>{if(e.target.id==='neck2'){syncNeck();renderInventory();markDirty();calculate();return;}if(e.target.id==='upgrade')$('#upgrade-help').textContent=e.target.value==='target'?'60% 卷以「成功张数」建立成品目标，不保证成功、不包含失败成本。':'依真实卷轴属性产生单一属性强化目标；不代表市场现货。';markDirty();};
function slotTitle(slot){
 return slot==='PENDANT'&&$('#neck2').checked?'项链 1':SLOT_NAMES[slot]
}
function syncNeck(){
 $('#choose-neck').hidden=!$('#neck2').checked;
 renderConstraints();
}
$('#choose-neck').onclick=()=>{replacementSlot='PENDANT2';picker('owned')};
function config(){const c={};for(const k of ['level','int','luk','str','dex'])c[k]=+$('#'+k).value;for(const k of ['reallocate','events','onlyCustom','neck2'])c[k]=$('#'+k).checked;for(const k of ['body','upgrade'])c[k]=$('#'+k).value;c.emptySlots=emptySlots;c.excludedItems=excludedItems;c.weapon=structuredClone(weapon);c.custom=owned.filter(x=>c.neck2||x.slot!=='PENDANT2');c.locked=c.custom.filter(x=>x.locked);c.job=$('#job').value;return c;}
function calculate(){if(!$('#config').reportValidity())return;for(const k of ['int','luk','matk','req','reqint'])if(!$('#weapon-'+k).reportValidity())return;if([...document.querySelectorAll('#growth-rows input')].some(el=>!el.reportValidity()))return;const cfg=config();if(repeatedPendant(cfg.locked)){toast('两条项链不能同名');return;}if(weapon.referenceOnly&&!$('#confirm-reference')?.checked){$('#results').innerHTML='<div class="notice">请先核对并填入这把成长武器的实物属性，再开始计算。</div>';return;}if(weapon.level>cfg.level){toast(`目标武器需要 Lv.${weapon.level}，请调整武器或等级。`);return;}if(cfg.locked.some(x=>x.level>cfg.level||x.requirementsUnknown)){toast('锁定装备有等级不足或需求未确认，请先修改。');return;}const incompatible=cfg.locked.filter(x=>cfg.body==='overall'?['TOP','BOTTOM'].includes(x.slot):x.slot==='OVERALL');if(incompatible.length){toast('锁定的衣服与防具结构不符，请切换套服／上下衣。');return;}
worker?.terminate();worker=new Worker('worker.mjs?v=6a',{type:'module'});$('#calculate').disabled=true;$('#calculate').textContent='正在比较装备组合…';$('#results').innerHTML='<div class="empty">正在比较属性分配，并逐件检查穿戴条件…</div>';worker.onmessage=e=>{endCalculation();if(!e.data.ok){$('#results').innerHTML='<div class="notice error">计算失败，请减少候选装备后重试。</div>';return;}result=e.data.value;result.config=cfg;selected=0;resultTab='equipment';renderResults();save('mage-config-v1',{...cfg,custom:undefined,locked:undefined});};worker.onerror=()=>{endCalculation();$('#results').innerHTML='<div class="notice error">配装计算无法启动。请重新整理；网站需要透过网址开启。</div>';};worker.postMessage({data,cfg});}
function endCalculation(){$('#calculate').disabled=false;$('#calculate').innerHTML='计算配装';worker?.terminate();}
$('#config').onsubmit=e=>{e.preventDefault();calculate();};
function renderResults(){if(!result)return;if(!result.results.length){const blocked=result.order.blocked;$('#results').innerHTML=`<div class="notice error"><h2>目前搜索范围内，没有找到可直接穿上的搭配。</h2><p>没有把只在最终面板达标、但中途穿不上去的组合列为推荐。</p><p>${blocked.map(x=>`${esc(x.name)}：需求幸运 ${x.req.luk||0}、智力 ${x.req.int||0}`).join('<br>')}</p><p>可加入高幸运的实物装备、开启重新分配属性，或改用需求较低的武器。这不代表所有可能搭配都无解。</p></div>`;return;}const r=result.results[selected];const gearL=r.totals.luk-r.base.luk;const maxReq=Math.max(...r.items.map(x=>x.req.luk||0));let contributions=[{name:'基础',value:r.base.luk},...r.items.filter(x=>x.stats.luk).map(x=>({name:SLOT_NAMES[x.slot],value:x.stats.luk}))];const totalL=r.totals.luk;const currentScore=result.config.int+weapon.stats.int+weapon.stats.matk;
$('#results').innerHTML=`${result.results.length>1?`<div class="solution-switch">${result.results.map((x,i)=>`<button class="${i===selected?'active':''}" data-solution="${i}">${i?'备选 '+i:'推荐方案'} · ${x.score} 魔攻</button>`).join('')}</div>`:''}<section class="result-summary"><div class="section-heading spread"><h2>面板 <span class="tag ${r.order.valid?'':'warn'}">${r.order.valid?'穿戴顺序可行':'穿戴条件不足'}</span></h2><span class="muted small">${result.config.reallocate?'含洗点规划':'固定基础属性'}</span></div>${!r.order.valid?`<div class="notice error">手动调整后目前穿戴条件不足：${r.order.blocked.map(x=>esc(x.name)).join('、')}。<br>保留你的修改，可替换其他部位或按左侧重新计算。</div>`:''}<div class="metrics"><div class="metric"><span>${r.order.valid?'常驻面板魔攻':'方案魔攻（尚未能穿戴）'}</span><b>${r.score}</b><small>INT＋魔攻</small></div><div class="metric"><span>最终幸运／最高需求</span><b>${totalL}</b><small>/ ${maxReq}</small></div><div class="metric"><span>超出穿戴门槛</span><b>${r.excess}</b><small>LUK</small></div></div><p class="fine">${r.base.luk!==result.config.luk?`洗点后 INT ${r.base.int} · LUK ${r.base.luk}`:""}</p><div id="budget-summary" class="budget-summary" aria-live="polite"></div><div class="tabs"><button data-tab="equipment" class="${resultTab==='equipment'?'active':''}">各部位搭配</button><button data-tab="order" class="${resultTab==='order'?'active':''}">穿戴顺序 <span class="tag">${r.order.steps.length} 步</span></button><button data-tab="logic" class="${resultTab==='logic'?'active':''}">计算说明</button></div><div id="result-detail"></div></section>`;
document.querySelectorAll('[data-solution]').forEach(b=>b.onclick=()=>{selected=+b.dataset.solution;renderResults();});document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{resultTab=b.dataset.tab;renderResults();});
const panel=$('#result-detail');if(resultTab==='equipment'){panel.innerHTML=`<table class="equipment-table"><thead><tr><th>部位</th><th>装备</th><th>INT</th><th>LUK</th><th>魔攻</th><th>价格（枫币）</th><th></th></tr></thead><tbody>${r.items.map((x,i)=>`<tr><td>${slotTitle(x.slot)}</td><td><div class="item-cell">${icon(x)}<span><button class="item-name history" data-history="${esc(x.name)}" title="查看行情">${esc(x.name)}</button><span class="item-note">${pendant(x.slot)?slotTitle(x.slot)+' · ':''}${esc(x.custom?'我的装备':simpleLabel(x.variant||'武器实际输入'))}</span></span></div></td><td>${x.stats.int||0}</td><td>${x.stats.luk||0}</td><td>${x.stats.matk||0}</td><td><input class="gear-price" aria-label="${esc(x.name)}价格（枫币）" type="text" inputmode="numeric" maxlength="16" placeholder="未填" value="${money(prices[priceKey(x)])}" data-price="${i}"></td><td><button class="mini" data-copy="${esc(x.name)}">复制</button>${x.slot!=='WEAPON'?`<button class="mini" data-keep="${i}">属性</button><button class="mini" data-replace="${i}">替换</button><button class="mini danger" data-remove-slot="${i}">移除</button>`:''}</td></tr>`).join('')}</tbody></table>`;panel.querySelectorAll('[data-replace]').forEach(b=>b.onclick=()=>{replacementSlot=r.items[+b.dataset.replace].slot;picker('owned');});panel.querySelectorAll('[data-remove-slot]').forEach(b=>b.onclick=()=>{const x=r.items[+b.dataset.removeSlot];emptySlots=[...new Set([...emptySlots,x.slot])];owned.forEach(y=>{if(y.slot===x.slot)y.locked=false;});save('mage-owned-v1',owned);save('mage-empty-v1',emptySlots);renderInventory();renderConstraints();applyManual(r.items.filter(y=>y.slot!==x.slot));toast(SLOT_NAMES[x.slot]+'已移除并保持空置，可随时恢复');});panel.querySelectorAll('[data-keep]').forEach(b=>b.onclick=()=>{const x=r.items[+b.dataset.keep];if(pendant(x.slot))replacementSlot=x.slot;openEditor(x)});}else if(resultTab==='order'){panel.innerHTML=`<p class="fine">从未穿装状态出发：INT ${r.base.int}／LUK ${r.base.luk}／STR ${r.base.str}／DEX ${r.base.dex}。每一步使用穿上该件「之前」的属性检查需求。</p><ol class="timeline">${r.order.steps.map((s,i)=>`<li><span class="num">${i+1}</span><div><b>${esc(s.item.name)}</b> <span class="tag">${slotTitle(s.item.slot)}</span><p>穿戴前 LUK ${s.before.luk} ≥ ${s.item.req.luk||0} ／ INT ${s.before.int} ≥ ${s.item.req.int||0}${s.item.req.str?` ／ STR ${s.before.str} ≥ ${s.item.req.str}`:''}${s.item.req.dex?` ／ DEX ${s.before.dex} ≥ ${s.item.req.dex}`:''}</p><p>穿上后 → LUK <b>${s.after.luk}</b> · INT ${s.after.int}</p></div></li>`).join('')}</ol><p class="fine">此顺序不借用卡装。若中途更换或卸下装备，请重新计算。</p>`;}else{panel.innerHTML=`<div style="padding-top:20px"><h3>整套面板只计算一次</h3><p class="small">武器有效 AP 仅供选武器比较。整套分数直接相加智力与魔攻，不再扣除武器的幸运需求；溢出幸运不作为伤害收益。</p><p>已使用<a href="https://artale.live/tw/news/abbrbrf049pp5ovm0hh2kz1g" target="_blank" rel="noopener">项链扩充券</a>时可启用项链 2，两条项链不能同名。</p><h3>推荐范围</h3><p class="small">在已开放、等级符合且资料完整的候选中进行有限范围组合搜索，再验证穿戴顺序。保留 ${result.examined} 组候选状态，不保证全库数学上的唯一最优解。手动价格仅用于预算汇总，尚未按价格优化搭配。</p><h3>成品而非冲卷承诺</h3><p class="small">强化以图鉴基准值与同类单一卷轴的成功张数计算，不包含混卷、完美浮动基底、白衣卷或失败成本。实际成品请在「我的装备候选」输入。</p><h3>尚未纳入</h3><p class="small">临时卡装、戒指组合、性别与人气验证、技能增益、元素加成、套装效果与技能实际伤害。</p></div>`;}bindCopy(panel);bindPrices(r);}
async function copy(s){try{await navigator.clipboard.writeText(s);toast('已复制：'+s);}catch{toast('复制失败，请手动选取名称。');}}
function bindCopy(el){el.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copy(b.dataset.copy));}
function picker(mode){pickerMode=mode;$('#picker-title').textContent=mode==='weapon'?'选择目标武器':replacementSlot?'替换'+SLOT_NAMES[replacementSlot]:'选择实物装备';$('#pick-slot').hidden=mode==='weapon'||!!replacementSlot;$('#pick-slot').innerHTML=$('#catalog-slot').innerHTML;$('#pick-slot').querySelectorAll('[value="WEAPON"],[value="RING"]').forEach(b=>b.remove());$('#pick-slot').onchange=renderPicker;$('#picker-search').value='';renderPicker();$('#picker').showModal();$('#picker-search').focus();}
function renderPicker(){
 const other=pendant(replacementSlot)&&$('#neck2').checked
  ?(result?.results[selected]?.items||owned.filter(x=>x.locked)).find(x=>pendant(x.slot)&&x.slot!==replacementSlot):null;
 const q=normalizeSearch($('#picker-search').value);const xs=data.items.filter(x=>!x.unavailable&&(pickerMode==='weapon'?x.slot==='WEAPON'&&!x.requirementsUnknown:x.slot!=='WEAPON'&&x.slot!=='RING')&&(!replacementSlot||x.slot===(replacementSlot==='PENDANT2'?'PENDANT':replacementSlot))&&(!$("#pick-slot").value||x.slot===$("#pick-slot").value)&&(!q||normalizeSearch([x.name,x.en,...(x.aliases||[])].join('|')).includes(q)));$('#picker-list').innerHTML=xs.length?xs.map(x=>`<button class="pick-row" data-id="${esc(x.id)}" ${other&&pendantName(x)===pendantName(other)?'disabled title="两条项链不能同名"':''}>${icon(x)}<span class="grow"><b>${esc(x.name)}</b><small class="item-note">Lv.${x.level} · ${SLOT_NAMES[x.slot]} · ${statsText(x)}</small></span><span class="muted small">${other&&pendantName(x)===pendantName(other)?'已佩戴同名项链':x.requirementsUnknown||x.typeUnknown?'需求待确认':'需求幸运 '+x.req.luk}</span></button>`).join(''):'<p class="empty">找不到符合的装备，试试英文名称或更短的关键字。</p>';$('#picker-list').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const x=data.items.find(x=>x.id===b.dataset.id);$('#picker').close();if(pickerMode==='weapon'){setWeapon(x);markDirty();calculate();}else openEditor(x);});}
$('#picker').oncancel=$('#editor').oncancel=()=>replacementSlot=null;$('#pick-weapon').onclick=()=>{replacementSlot=null;picker('weapon');};$('#add-owned').onclick=()=>{replacementSlot=null;picker('owned');};$('#close-picker').onclick=()=>{replacementSlot=null;$('#picker').close()};$('#picker-search').oninput=renderPicker;$('#close-editor').onclick=()=>{replacementSlot=null;$('#editor').close()};
function openEditor(x){
 editing=structuredClone(x);
 if(pendant(replacementSlot))editing.slot=replacementSlot;
 if(pendant(x.slot)){editing.typeUnknown=false;editing.type='PENDANT'}
 $('#editor-title').textContent=replacementSlot?'设置'+slotTitle(replacementSlot):'装备属性';
$('#editor-item').innerHTML=`<div class="item-cell" style="margin:16px 0">${icon(x)}<div><b>${esc(x.name)}</b><p class="small muted">${sourceLink(x)}</p>${x.availabilityNote?`<p class="small muted">${esc(x.availabilityNote)}</p>`:''}</div></div>`;for(const k of ['int','luk','matk','str','dex'])$('#edit-'+k).value=x.statsUnknown?'':x.stats[k]||0;if(pendant(x.slot)&&!replacementSlot){
 $('#editor-item').insertAdjacentHTML('beforeend','<label>佩戴位置<select id="pendant-choice"><option value="PENDANT">项链 1</option><option value="PENDANT2">项链 2（启用扩充）</option></select></label>');
 $('#pendant-choice').value=x.slot;
 $('#pendant-choice').onchange=()=>{$('#edit-lock').checked=true};
}
$('#edit-lock').checked=!!x.locked||!!replacementSlot||!!x.growth;let old=$('#req-editor');old?.remove();const req=document.createElement('div');req.id='req-editor';req.innerHTML=`${editing.typeUnknown?`<label>确认装备部位<select id="edit-slot" required><option value="">请依游戏选择</option>${Object.entries(SLOT_NAMES).filter(([v])=>!['UNKNOWN','WEAPON','RING','PENDANT2'].includes(v)).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`:''}<p class="small muted">穿戴需求${x.requirementsUnknown?'：官方未完整提供，请按游戏说明填写。不可把未知视为 0。':'（可按游戏修正）'}</p><div class="fields four">${['int','luk','str','dex'].map(k=>`<label>${k.toUpperCase()} 需求<input id="edit-req-${k}" type="number" min="0" max="2000" required value="${x.req[k]??''}"></label>`).join('')}</div>`;$('#edit-lock').closest('label').before(req);$('#editor').showModal();}
$('#edit-form').onsubmit=e=>{e.preventDefault();const x=structuredClone(editing);
 if($('#pendant-choice'))x.slot=$('#pendant-choice').value;
 if(pendant(x.slot)&&($('#edit-lock').checked||replacementSlot)&&owned.some(y=>y.id!==x.id&&y.locked&&pendant(y.slot)&&y.slot!==x.slot&&pendantName(y)===pendantName(x)&&($('#neck2').checked||x.slot==='PENDANT2'))){
   $('#editor-title').textContent='两条项链不能同名，请换一条';return
 }
 if(x.slot==='PENDANT2')$('#neck2').checked=true;
 if(pendant(x.slot)&&x.type==='PENDANT'&&replacementSlot&&result?.results[selected]&&repeatedPendant([...result.results[selected].items.filter(y=>y.slot!==replacementSlot),x])){
   $('#editor-title').textContent='两条项链不能同名，请换一条';return
 }
 x.originalId=x.originalId||x.id;x.id=x.custom?x.id:'owned-'+Date.now();x.custom=true;x.variant='實物屬性';x.vid=x.id;x.locked=$('#edit-lock').checked;x.requirementsUnknown=false;x.referenceOnly=false;x.statsUnknown=false;x.uncertainty=[];if($('#edit-slot')){x.slot=$('#edit-slot').value;x.type=x.slot;x.typeUnknown=false;}for(const k of ['int','luk','matk','str','dex'])x.stats[k]=+$('#edit-'+k).value;for(const k of ['int','luk','str','dex'])x.req[k]=+$('#edit-req-'+k).value;if(x.locked)owned.forEach(y=>{if(y.slot===x.slot)y.locked=false;});owned=owned.filter(y=>y.id!==x.id);owned.push(x);emptySlots=emptySlots.filter(v=>v!==x.slot);save('mage-empty-v1',emptySlots);save('mage-owned-v1',owned);$('#editor').close();renderInventory();syncNeck();view('planner');if(replacementSlot&&result?.results.length&&!!result.config.neck2===$('#neck2').checked){const r=result.results[selected];applyManual([...r.items.filter(y=>y.slot!==replacementSlot),x]);replacementSlot=null;}else{replacementSlot=null;calculate();}};
function renderInventory(){$('#inventory-count').textContent=owned.length?`(${owned.length})`:'';$('#inventory-list').innerHTML=owned.length?owned.map(x=>`<div class="inventory-row">${icon(x)}<div class="grow"><b>${esc(x.name)}</b>${x.locked?'<span class="tag">已锁定</span>':''}<small>${pendant(x.slot)?slotTitle(x.slot)+' · ':''}${statsText(x)}</small></div><button class="mini" data-edit="${esc(x.id)}">编辑</button><button class="mini" data-remove="${esc(x.id)}">移除</button></div>`).join(''):'<p class="small muted">还没有实物装备。可先用图鉴资料计算，再加入你的成品。</p>';$('#inventory-list').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(owned.find(x=>x.id===b.dataset.edit)));$('#inventory-list').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{owned=owned.filter(x=>x.id!==b.dataset.remove);save('mage-owned-v1',owned);renderInventory();markDirty();});}
function renderCatalog(){const q=normalizeSearch($('#catalog-search').value),slot=$('#catalog-slot').value;const xs=data.items.filter(x=>(!x.unavailable||$('#show-unavailable').checked)&&(!slot||x.slot===slot)&&(!q||normalizeSearch([x.name,x.en,...(x.aliases||[])].join('|')).includes(q)));$('#catalog-count').textContent=`${xs.length} 件`;$('#catalog-grid').innerHTML=xs.map(x=>`<article class="catalog-item"><button class="mini quote" data-history="${esc(x.name)}">行情</button><div class="item-cell">${icon(x)}<div><button class="item-name history" data-history="${esc(x.name)}" title="查看行情">${esc(x.name)}</button><span class="item-note">Lv.${x.level} · ${SLOT_NAMES[x.slot]}</span></div></div><p>${statsText(x)}</p><p>需求幸运 ${x.req.luk??'待确认'}${x.upgradeSlots==null?"":" · "+x.upgradeSlots+" 卷"}${x.scrollRestriction?' · '+esc(x.scrollRestriction):''}</p>${x.growth?'<span class="tag">成长型</span>':""}${x.unavailable?"未开放":""}${x.requirementsUnknown?"需求待确认":""}<div class="catalog-actions"><button class="mini" data-copy="${esc(x.name)}">复制名称</button><span class="small">${sourceLink(x)}</span></div>${x.slot!=='WEAPON'&&x.slot!=='RING'&&!x.unavailable?`<button class="mini" data-own="${esc(x.id)}">添加装备</button>`:''}</article>`).join('');bindCopy($('#catalog-grid'));$('#catalog-grid').querySelectorAll('[data-own]').forEach(b=>b.onclick=()=>openEditor(data.items.find(x=>x.id===b.dataset.own)));}
$('#catalog-search').oninput=renderCatalog;$('#catalog-slot').onchange=renderCatalog;$('#show-unavailable').onchange=renderCatalog;


function renderSources(){$('#source-content').innerHTML=`<section><h2>版本核对</h2><p>${esc(data.server)}</p><ul><li>公告核对：${data.date}</li><li>资料对应公告：<a href="${data.patch.url}" target="_blank" rel="noopener">${data.patch.date} 更新</a></li><li>新加坡开放：<a href="${data.patch.singaporeUrl}" target="_blank" rel="noopener">${data.patch.singaporeDate}</a></li><li>未纳入 Tespia 测试服装备。</li></ul><p class="small muted">公告核对与各装备数值核对分开记录；未逐件重新验证的旧资料沿用原快照，不代表全库已获官方确认。</p></section><section><h2>本次更新</h2><ul>${(data.patch.notes||[]).map(n=>`<li>${esc(n)}</li>`).join('')}</ul></section><section><h2>装备来源与可靠程度</h2><ul><li><a href="${data.source}" target="_blank" rel="noopener">ArtaleMapleStory 社群装备图鉴</a>：繁中名称、属性、需求与图标。</li><li><a href="${data.patch.officialDrops}" target="_blank" rel="noopener">官方 BOSS 突袭掉落表</a>：修正龙系法杖开放状态，加入新加坡装备与饰品。</li><li>收录 ${data.items.length} 件法师可用装备（含来源标记未开放项目）；${data.items.filter(x=>x.official).length} 件核对官方开放或基准资料。</li><li>官方未提供完整穿戴需求的新装，只展示于图鉴。需手动确认需求后，才能参与搭配。</li></ul></section><section><h2>面板模型</h2><div class="formula">面板魔攻 = 基础 INT + 装备 INT + 装备魔攻<br>总 LUK = 基础 LUK + 装备 LUK<br>武器有效 AP = 武器魔攻 + 武器 INT − 需求 LUK</div><p class="small">武器有效 AP 不在整套分数中重复扣除。固定加点模式不把装备幸运直接换成智力。允许洗点时维持基础 INT＋LUK 总和。</p></section><section><h2>推荐范围与限制</h2><ul>${data.limitations.map(x=>`<li>${esc(x)}</li>`).join('')}<li>穿戴顺序逐步核对等级及四属性；未完整验证性别、人气、唯一限制。</li><li>目前为直接穿戴；暂不提供临时卡装或戒指套装配置。</li><li>采有限候选搜索，结果不保证全库最优；未接入即时行情；价格手动填写，不保证预算最优。</li><li>资料保存在本机浏览器，可汇出备份，不跨装置同步。</li></ul></section>`;}
$('#export').onclick=()=>{if(!result?.results.length){toast('请先计算一套可行配装。');return;}const r=result.results[selected];const lines=['Artale 法师配装研究所',`公告核对：${data.date}｜正式服更新：${data.patch.date}`,`目标：${weapon.name}`,`穿戴状态：${r.order.valid?'可行':'尚有装备无法穿戴，请调整'}`,`基础 INT ${r.base.int} / LUK ${r.base.luk} / STR ${r.base.str} / DEX ${r.base.dex}`,`面板魔攻 ${r.score} / 最终幸运 ${r.totals.luk}`,`已填价格合计 ${budget(r.items,prices).total.toLocaleString()} 枫币；${budget(r.items,prices).missing} 件未填`,'','装备：',...r.items.map(x=>`${slotTitle(x.slot)}｜${x.name}｜${statsText(x)}｜${simpleLabel(x.variant||'手动武器属性')}｜${prices[priceKey(x)]==null?'价格未填':prices[priceKey(x)].toLocaleString()+' 枫币'}`),'','穿戴顺序：',...r.order.steps.map((s,i)=>`${i+1}. ${s.item.name}：LUK ${s.before.luk} ≥ ${s.item.req.luk||0}，穿上后 ${s.after.luk}`),'','说明：直接穿戴；不含技能增益。请在游戏内确认性别、人气及特殊限制。价格未自动同步。'];const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Artale-法师配装.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
try{const response=await fetch('data.json?v=pages1');if(!response.ok)throw Error('data');data=await response.json();
market=marketUI(data.items,records,normalizeSearch,esc,icon,toast);
$('#record').addEventListener('pointerenter',market.warmUp);
$('#record').addEventListener('focus',market.warmUp);
document.addEventListener('click',e=>{let b=e.target.closest('[data-history]');if(b){view('market');market.select(b.dataset.history)}});
$('#weapon-name').onclick=()=>{view('market');market.select(weapon.name)};
$('#catalog-slot').innerHTML+=[...Object.entries(SLOT_NAMES)].filter(([k])=>k!=='PENDANT2').map(([v,n])=>`<option value="${v}">${n}</option>`).join('');const stored=read('mage-config-v1',null);if(stored){for(const k of ['level','int','luk','str','dex','body','upgrade','job'])if(stored[k]!=null)$('#'+k).value=k==='job'?stored[k].replace('師','师'):stored[k];for(const k of ['reallocate','events','onlyCustom','neck2'])$('#'+k).checked=!!stored[k];}setWeapon(stored?.weapon||data.items.find(x=>x.id==='pyogo-mushroom')||data.items.find(x=>x.slot==='WEAPON'));$('#snapshot-note').innerHTML=`公告核对 ${data.date} · 正式服更新 ${data.patch.date} · 社群图鉴＋官方掉落修正 <button id="source-jump">查看范围与待核对项目</button>`;$('#source-jump').onclick=()=>view('sources');$('#upgrade-help').textContent=$('#upgrade').value==='target'?'60% 卷以成功张数建立成品目标，不保证成功，不包含失败成本。':'依真实卷轴属性产生单一属性强化目标；不代表市场现货。';renderInventory();syncNeck();renderSavedPlans();calculate();}catch(err){console.error(err.stack);$('#results').innerHTML='<div class="notice error">装备资料载入失败，请重新整理页面或检查网路。</div>';$('#calculate').disabled=true;}
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement){e.target.style.display='none';e.target.parentElement.title='图示暂缺：'+e.target.alt;}},true);

function applyManual(items){const prev=result.results[selected];const t=totals(prev.base,items);const order=equipOrder(prev.base,items,result.config.level);result={...result,manual:true,results:[{items,base:prev.base,totals:t,score:t.int+t.matk,excess:Math.max(0,t.luk-Math.max(0,...items.map(x=>x.req.luk||0))),order}]};selected=0;renderResults();}
function renderConstraints(){let el=$('#constraints');if(!el){el=document.createElement('section');el.id='constraints';el.className='constraints';$('#results').before(el);}const shown=emptySlots.filter(slot=>slot!=='PENDANT2'||$('#neck2').checked);el.innerHTML=shown.length?`<b class="small">空置部位</b><div class="constraint-chips">${shown.map(slot=>`<span>${SLOT_NAMES[slot]} <button class="mini" data-fill-slot="${slot}">手动替换</button><button class="mini" data-restore-slot="${slot}">恢复自动</button></span>`).join('')}</div>`:'';el.hidden=!shown.length;el.querySelectorAll('[data-fill-slot]').forEach(b=>b.onclick=()=>{replacementSlot=b.dataset.fillSlot;picker('owned');});el.querySelectorAll('[data-restore-slot]').forEach(b=>b.onclick=()=>{emptySlots=emptySlots.filter(x=>x!==b.dataset.restoreSlot);save('mage-empty-v1',emptySlots);renderConstraints();calculate();});}

function normalizeSearch(t){return [...t.toLowerCase()].map(c=>charMap[c]||c).join('').replace(/\s/g,'')}

function budgetText(items,map){const b=budget(items,map);return `${b.missing?'已填价格小计':'整套价格'}：${b.total.toLocaleString()} 枫币${b.missing?` · ${b.missing}/${b.count} 件未填`:''}`;}
function bindPrices(r){
 const show=()=>{
 const el=$('#budget-summary'),b=budget(r.items,prices);
 el.textContent=budgetText(r.items,prices);
 if(b.total>0)el.insertAdjacentHTML('beforeend',` <button class="mini" data-mesos="${b.total}">换算</button>`);
 };show();
 document.querySelectorAll('[data-price]').forEach(el=>el.oninput=()=>{try{const price=parsePrice(formatInput(el));el.setCustomValidity('');prices[priceKey(r.items[+el.dataset.price])]=price;save('mage-prices-v1',prices);show();}catch(error){el.setCustomValidity(error.message);el.reportValidity();}});
}
function persistPlans(next){try{localStorage.setItem('mage-plans-v1',JSON.stringify(next));plans=next;return true;}catch{toast('方案未储存：浏览器空间不足或不允许储存。');return false;}}
function storePlan(update=false){
 if($('#calculate').disabled){toast('请等待计算完成再储存');return;}
 if([...document.querySelectorAll('[data-price]')].some(el=>!el.reportValidity()))return;
 try{const snapshot=planSnapshot($('#plan-name').value,result,selected,{owned,emptySlots,excludedItems,config:result?.config},prices);snapshot.id=update?activePlanId:crypto.randomUUID();if(update&&!plans.some(p=>p.id===activePlanId)){toast('请先载入要更新的方案');return;}
 const next=update?plans.map(p=>p.id===activePlanId?snapshot:p):[snapshot,...plans];if(!persistPlans(next))return;activePlanId=snapshot.id;renderSavedPlans();toast(update?'方案已更新':'方案已储存');
 }catch(error){toast(error.message);}
}
$('#save-plan').onclick=()=>storePlan();$('#update-plan').onclick=()=>storePlan(true);
function renderSavedPlans(){$('#plan-count').textContent=plans.length;
 $('#update-plan').disabled=!activePlanId;$('#plan-status').textContent=activePlanId?'当前方案 · '+plans.find(p=>p.id===activePlanId)?.name:'仅保存在本浏览器';
 $('#saved-plan-list').innerHTML=plans.length?plans.map(p=>`<article class="saved-plan"><div><b>${esc(p.name)}</b><p class="small muted">${esc(p.result.config.weapon.name)} · ${p.result.results[0].score} 魔攻 · ${esc(budgetText(p.result.results[0].items,p.prices))}</p><small class="muted">${esc(new Date(p.savedAt).toLocaleString('zh-CN'))}${p.result.results[0].order.valid?'':' · 穿戴条件不足'}</small></div><div><button class="mini" data-load-plan="${esc(p.id)}">载入</button><button class="mini danger" data-delete-plan="${esc(p.id)}">删除</button></div></article>`).join(''):'<p class="small muted">尚未储存方案。先计算搭配、填入价格，再为方案命名。</p>';
 document.querySelectorAll('[data-load-plan]').forEach(b=>b.onclick=()=>loadPlan(b.dataset.loadPlan));
 document.querySelectorAll('[data-delete-plan]').forEach(b=>b.onclick=()=>{const deleted=plans.find(p=>p.id===b.dataset.deletePlan);if(!persistPlans(plans.filter(p=>p.id!==deleted.id)))return;if(activePlanId===deleted.id)activePlanId=null;renderSavedPlans();const undo=document.createElement('button');undo.className='mini';undo.textContent='复原删除：'+deleted.name;undo.onclick=()=>{if(persistPlans([deleted,...plans]))renderSavedPlans();};$('#saved-plan-list').prepend(undo);});
}
function loadPlan(id){
 const p=structuredClone(plans.find(p=>p.id===id));if(!p)return;endCalculation();
 owned=p.context.owned;emptySlots=p.context.emptySlots;excludedItems=p.context.excludedItems;prices={...prices,...p.prices};
 const c=p.result.config;for(const k of ['level','int','luk','str','dex','body','upgrade','job'])if(c[k]!=null)$('#'+k).value=k==='job'?c[k].replace('師','师'):c[k];for(const k of ['reallocate','events','onlyCustom','neck2'])$('#'+k).checked=!!c[k];
 if(c.weapon.growthRecord)growthDrafts[c.weapon.id]={record:c.weapon.growthRecord,input:c.weapon.growthRecord.input};else delete growthDrafts[c.weapon.id];
 setWeapon(c.weapon);if($('#confirm-reference'))$('#confirm-reference').checked=true;
 result=p.result;selected=0;resultTab='equipment';activePlanId=id;$('#plan-name').value=p.name;
 save('mage-owned-v1',owned);save('mage-empty-v1',emptySlots);save('mage-excluded-v1',excludedItems);save('mage-prices-v1',prices);save('mage-config-v1',c);
 renderInventory();syncNeck();renderResults();renderSavedPlans();view('planner');toast('已载入保存的搭配与价格');
}
function simpleLabel(v){return v.replace(/[礎屬張運實際長]/g,c=>'础属张运实际长'['礎屬張運實際長'.indexOf(c)])}
