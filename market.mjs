export const money=n=>n==null||n===''?'':Number(n).toLocaleString('en-US')
export function formatInput(el){
 const clean=s=>s.normalize('NFKC').replace(/[,\s]/g,'')
 let digits=clean(el.value),count=clean(el.value.slice(0,el.selectionStart)).length
 if(!/^\d{0,12}$/.test(digits)){el.setCustomValidity('请输入最多12位整数');return 'invalid'}
 el.setCustomValidity('')
 el.value=money(digits)
 let pos=0
 while(count&&pos<el.value.length)if(el.value[pos++]!==',')count--
 el.setSelectionRange(pos,pos)
 return digits
}
const stamp=()=>{let d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,19)}
export function parseLines(text,names,norm,fallback,kind,now){
 const rows=[]
 for(let raw of text.normalize('NFKC').split('\n')){
  let line=raw.replace(/\s*([,:./-])\s*/g,'$1').trim()
  let date=line.match(/(20\d\d)[年./-](\d{1,2})[月./-](\d{1,2})日?(?:[ T]*(\d{1,2}):(\d\d)(?::(\d\d))?)?/)
  let time=date?date.slice(1,4).map(v=>v.padStart(2,'0')).join('-')+(date[4]?'T'+date[4].padStart(2,'0')+':'+date[5]+(date[6]?':'+date[6]:''):''):''
  let rest=line.replace(date?.[0]||'',' ').replace(/\d{1,2}:\d\d(:\d\d)?/g,' ')
  let nums=rest.match(/\d{1,3}(?:,\d{3})+|\d{3,}/g)
  if(!nums)continue
  let price=Math.max(...nums.map(v=>Number(v.replaceAll(',',''))))
  let match=names.find(n=>norm(rest).includes(norm(n)))
  let name=match||fallback||rest.match(/[\u3400-\u9fff]{2,}/)?.[0]||''
  rows.push({name,price,kind,date:kind==='挂牌'?now:time,raw})
 }
 return rows
}
export function marketUI(items,records,norm,esc,icon,toast){
 const root=document.querySelector('#market'),$=id=>root.querySelector('#'+id)
 const names=items.map(i=>i.name).sort((a,b)=>b.length-a.length)
 const canonical=n=>names.find(x=>norm(x)===norm(n))||n.trim()
 const label=r=>r.kind.includes('成交')?'成交':r.kind.includes('估')?'估价':'挂牌'
 let selected='',stream,worker,timer,epoch=0,seen=new Set(),crop,start
 root.innerHTML=`<div class="section-heading spread"><h1>拍卖行情</h1><button id="record" class="primary">● 开始录制</button></div>
 <div class="box tape">
 <div class="tools"><select id="kind" aria-label="画面类型"><option>成交</option><option>挂牌</option></select><input id="fallback" list="names" placeholder="单品页可指定装备" aria-label="画面装备"><label class="secondary upload">导入截图<input type="file" id="file" accept="image/*" hidden></label></div>
 <p id="state" role="status">选择成交或挂牌，再共享游戏窗口。仅本机识别，不保存视频。</p>
 <div id="capture" hidden>
 <div id="surface"><video id="screen" muted playsinline disablepictureinpicture></video><canvas id="still" hidden></canvas><div id="selection" hidden></div></div>
 <div class="read-tools"><button class="primary" id="read-now">刷新识别</button><button id="reset" class="secondary">重置选区</button>
 <label id="auto-label" class="check"><input type="checkbox" id="auto-read" checked>自动识别</label><small>拖选列表，松开即识别</small></div></div>
 <details id="ocr" hidden><summary>识别原文</summary><pre id="raw"></pre></details>
 <div id="queue"></div><button id="accept" class="primary" hidden>确认保存全部</button></div>
 <datalist id="names">${items.map(i=>`<option value="${esc(i.name)}">`).join('')}</datalist>
 <div class="prices"><div class="box"><input id="lookup" placeholder="搜索装备行情" aria-label="搜索装备行情"><div id="matches"></div></div>
 <section class="box"><div id="quotes"></div><details id="manual"><summary>手动记价</summary><form id="entry"></form></details><div id="history"></div></section></div>`
 function form(r){
  return `<input name="item" list="names" aria-label="装备名" required maxlength="80" placeholder="装备名" value="${esc(r.name)}"><select name="type" aria-label="类型">${['成交','挂牌','估价'].map(k=>`<option ${k===r.kind?'selected':''}>${k}</option>`).join('')}</select><input required name="amount" inputmode="numeric" aria-label="枫币" placeholder="枫币" value="${money(r.price)}"><input required name="when" aria-label="成交时间或挂牌采集时间" type="${r.date?.length===10?'date':'datetime-local'}" step="1" value="${esc(r.date)}"><input name="stats" placeholder="成品属性（可选）" maxlength="160" aria-label="成品属性">`
 }
 root.oninput=e=>{if(e.target.name==='amount')formatInput(e.target)}
 function list(){
  let q=norm($('lookup').value)
  let hits=[...new Set([...records.map(r=>canonical(r.name)),...names])].filter(n=>norm(n).includes(q))
  $('matches').innerHTML=hits.map(n=>`<button class="pick-row ${selected===n?'chosen':''}" data-quote="${esc(n)}">${icon(items.find(x=>x.name===n)||{})}<b>${esc(n)}</b></button>`).join('')||'暂无匹配'
 }
 $('lookup').oninput=list
 $('matches').onclick=e=>{let b=e.target.closest('[data-quote]');if(b)select(b.dataset.quote)}
 function select(n){
  selected=canonical(n)
  let a=records.filter(r=>norm(r.name)===norm(selected)).sort((a,b)=>b.date.localeCompare(a.date))
  let last=k=>{const r=a.find(x=>label(x)===k);return `<div>${k==='挂牌'?'最近采集挂牌':'最近成交'}<strong>${r?money(r.price):'—'}</strong><small>${esc(r?.date.replace('T',' ')||'暂无记录')}</small></div>`}
  $('quotes').innerHTML=`<h2>${esc(selected)} · 枫币</h2><div class="pair">${last('挂牌')}${last('成交')}</div>`
  $('entry').innerHTML=form({name:selected,kind:'成交',date:stamp()})+'<input name="note" placeholder="备注"><button class="primary">保存</button>'
  $('history').innerHTML=a.map(r=>`<article class="line"><span>${label(r)} · ${esc(r.date.replace('T',' '))}<small>${esc(r.stats)} ${esc(r.note)}</small></span><b>${money(r.price)}</b><button class="mini" data-mesos="${r.price}">换算</button><button class="mini danger" data-del="${esc(r.id)}">删除</button></article>`).join('')||'<p class="empty">还没有价格记录</p>'
  list()
 }
 function persist(next){
  try{localStorage.setItem('mage-market-v1',JSON.stringify(next));records=next;return true}catch{toast('本机存储失败，请检查浏览器空间');return false}
 }
 $('history').onclick=e=>{let id=e.target.dataset.del;if(id&&persist(records.filter(r=>String(r.id)!==id)))select(selected)}
 function commit(forms){
  let next=[...records],first
  for(let f of forms){
   if(!f.reportValidity())return
   let d=new FormData(f),name=canonical(d.get('item')),price=Number(d.get('amount').replaceAll(',','')),kind=d.get('type'),date=d.get('when'),stats=d.get('stats')
   if(!name||!Number.isSafeInteger(price)||price<1||price>999999999999){toast('请核对装备名和金额');return}
   first??=name
   if(!next.some(r=>r.name===name&&r.price===price&&label(r)===kind&&r.date===date&&r.stats===stats))next.unshift({id:crypto.randomUUID(),name,price,kind,date,stats,note:d.get('note')||''})
  }
  let added=next.length-records.length
  if(!persist(next))return
  select(first);toast('已新增 '+added+' 条');return true
 }
 $('entry').onsubmit=e=>{e.preventDefault();commit([e.target])}
 $('accept').onclick=()=>{if(commit([...$('queue').children])){$('queue').replaceChildren();$('accept').hidden=true}}
 function enqueue(r){
  let key=[r.kind,r.name,r.price,r.kind==='成交'?r.date:''].join('|')
  if(seen.has(key)||$('queue').children.length>=100)return
  seen.add(key)
  let f=document.createElement('form')
  f.innerHTML=form(r)+'<small>'+esc(r.raw)+'</small><button class="mini danger" type="button">忽略</button>'
  f.onsubmit=e=>e.preventDefault()
  f.querySelector('button').onclick=()=>{seen.delete(key);f.remove();$('accept').hidden=!$('queue').children.length}
  $('queue').prepend(f);$('accept').hidden=false
 }
 const panel=$('capture'), video=$('screen'), still=$('still'), box=$('selection')
 const status=t=>$('state').textContent=t
 let revision=0, busy=false, pending=false, previous='', ready=false, scriptLoad
 const thumb=document.createElement('canvas')
 thumb.width=128;thumb.height=64
 const tiny=thumb.getContext('2d',{willReadFrequently:true})
 function reportProgress({status:stage,progress}){
  if(panel.hidden||start||(pending&&ready))return
  const labels={
   'loading tesseract core':'加载识别引擎',
   'initializing tesseract':'启动引擎',
   'loading language traineddata':'加载语言模型',
   'initializing api':'准备识别'
  }
  if(labels[stage])status(labels[stage]+'… 仍可拖选范围')
  if(stage==='recognizing text'&&busy){
   const percent=Math.max(0,Math.min(100,Math.round(progress*100)))
   status((crop?'识别选区':'识别整张画面')+' · '+percent+'%')
  }
 }
 function loadEngine(){
  if(worker)return worker
  const base=new URL('.',location.href).href
  scriptLoad??=new Promise((resolve,reject)=>{
   const tag=document.createElement('script')
   tag.src=base+'tesseract.min.js'
   tag.onload=resolve;tag.onerror=reject;document.head.append(tag)
  })
  worker=scriptLoad.then(()=>Tesseract.createWorker(['chi_tra','eng'],1,{
   workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',
   langPath:base.slice(0,-1),workerBlobURL:false,logger:reportProgress,errorHandler:()=>{}
  })).then(engine=>{ready=true;return engine})
  return worker
 }
 function warmUp(){
  if(ready||worker)return
  loadEngine().then(()=>{
   if(!panel.hidden&&!busy)status('识别已就绪 · 拖选列表或点击刷新识别')
  }).catch(()=>{
   if(!busy){
    worker=scriptLoad=null
    if(!panel.hidden)status('模型加载失败，请点击刷新识别重试')
   }
  })
 }
 function stop(){
  epoch++;revision++;clearTimeout(timer);pending=false;previous=''
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null
  panel.hidden=true;still.width=0;crop=start=null;box.hidden=true
  $('record').textContent='● 开始录制';$('record').disabled=false
  status('已停止 · 请核对识别结果')
 }
 function display(live){
  panel.hidden=false;video.hidden=!live;still.hidden=!!live
  $('auto-label').hidden=!live
  $('raw').textContent='';$('ocr').hidden=true
  status('请拖选拍卖列表，松开即识别')
 }
 function point(e){
  const r=$('surface').getBoundingClientRect()
  const clamp=n=>Math.min(1,Math.max(0,n))
  return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]
 }
 function rectangle(e){
  const [x,y]=point(e),[a,b]=start
  return [Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b)]
 }
 function draw(rect){
  box.hidden=!rect
  if(rect){
   const [x,y,w,h]=rect.map(n=>n*100+'%')
   Object.assign(box.style,{left:x,top:y,width:w,height:h})
  }
 }
 const surface=$('surface')
 surface.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  surface.setPointerCapture(e.pointerId)
  clearTimeout(timer);revision++;pending=false;start=point(e);draw(null)
 }
 surface.onpointermove=e=>{if(start&&e.isPrimary)draw(rectangle(e))}
 surface.onpointerup=e=>{
  if(!start||!e.isPrimary)return
  const next=rectangle(e);start=null
  if(next[2]*surface.clientWidth>8&&next[3]*surface.clientHeight>5)crop=next
  draw(crop);requestScan()
 }
 surface.onpointercancel=()=>{start=null;draw(crop);schedule()}
 $('reset').onclick=()=>{crop=null;draw(null);requestScan()}
 $('read-now').onclick=requestScan
 $('auto-read').onchange=()=>{if($('auto-read').checked)requestScan();else clearTimeout(timer)}
 $('kind').onchange=$('fallback').onchange=()=>{if(!panel.hidden)requestScan()}
 function schedule(){
  clearTimeout(timer)
  if(stream&&!start&&$('auto-read').checked)timer=setTimeout(()=>scan(false),650)
 }
 function requestScan(){
  if(panel.hidden||start)return
  revision++;clearTimeout(timer)
  $('raw').textContent='';$('ocr').hidden=true
  if(busy){pending=true;status(ready?'选区已更新 · 即将识别最新画面':'加载识别模型中 · 已记录最新选区');return}
  scan(true)
 }
 function changed(src,area){
  tiny.drawImage(src,...area,0,0,128,64)
  const pixels=tiny.getImageData(0,0,128,64).data
  let signature=2166136261
  for(let i=0;i<pixels.length;i+=4)signature=Math.imul(signature^(pixels[i+1]>>3),16777619)
  const same=signature===previous;previous=signature
  return !same
 }
 async function scan(force){
  if(panel.hidden||busy||start)return
  const id=revision,source=stream?video:still
  busy=true
  try{
   if(!ready)status('正在加载识别模型 · 可先框选')
   const engine=await loadEngine()
   if(id!==revision)return
   const w=source.videoWidth||source.width,h=source.videoHeight||source.height
   if(!w||!h)return
   const area=(crop||[0,0,1,1]).map((n,i)=>Math.round(n*(i%2?h:w)))
   if(!changed(source,area)&&!force)return
   const [,,cw,ch]=area
   const now=stamp(),kind=$('kind').value,fallback=$('fallback').value.trim()
   const img=document.createElement('canvas')
   const scale=Math.min(cw<850?2.3:1.55,2200/cw,1600/ch)
   img.width=Math.max(1,cw*scale);img.height=Math.max(1,ch*scale)
   const c=img.getContext('2d')
   const sample=tiny.getImageData(0,0,128,64).data
   let sum=0;for(let i=1;i<sample.length;i+=4)sum+=sample[i]
   c.filter='grayscale(1) '+(sum<120*128*64?'invert(1) ':'')+'contrast(150%)'
   c.drawImage(source,...area,0,0,img.width,img.height)
   status(crop?'识别选区中…':'正在识别整张画面 · 可拖选列表加速')
   const {data:{text}}=await engine.recognize(img)
   if(id!==revision)return
   $('raw').textContent=text||'未读取到文字';$('ocr').hidden=false
   const rows=parseLines(text,names,norm,fallback,kind,now)
   rows.reverse().forEach(enqueue)
   status('本次识别 '+rows.length+' 条 · '+$('queue').children.length+' 条待核对'+($('queue').children.length>=100?'（已满，请先保存）':''))
  }catch{
   previous=''
   if(!ready){scriptLoad=null;worker=null}
   if(id===revision){$('auto-read').checked=false;status('识别失败，请点击刷新识别重试')}
  }finally{
   busy=false
   if(pending&&!panel.hidden){pending=false;scan(true)}
   else schedule()
  }
 }
 $('record').onclick=async()=>{
  if(stream)return stop()
  if(!navigator.mediaDevices?.getDisplayMedia)return status('当前浏览器不支持录屏，请用桌面 Chrome 或导入截图')
  stop();let id=epoch;seen.clear();$('record').disabled=true
  try{
   const request=navigator.mediaDevices.getDisplayMedia({video:true,audio:false})
   warmUp()
   const media=await request
   if(id!==epoch){media.getTracks().forEach(t=>t.stop());return}
   stream=media;media.getVideoTracks()[0].onended=()=>{if(id===epoch)stop()}
   video.srcObject=media;await video.play()
   if(id!==epoch)return
   $('record').disabled=false;$('record').textContent='停止录制'
   display(true)
   warmUp()
   if($('auto-read').checked)timer=setTimeout(()=>scan(true),1500)
  }catch{if(id===epoch){stop();status('未共享窗口，请检查录屏权限或导入截图')}}
 }
 $('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  stop();seen.clear();const id=epoch;e.target.value=''
  try{
   const img=await createImageBitmap(file)
   if(id!==epoch){img.close();return}
   still.width=img.width;still.height=img.height
   still.getContext('2d').drawImage(img,0,0);img.close()
   display(false);requestScan()
  }catch{status('图片无法读取')}
 }
 window.addEventListener('pagehide',stop)
 select(records[0]?.name||'香菇')
 return {select,warmUp,stop:()=>{if(stream||!panel.hidden||$('record').disabled)stop()}}
}
