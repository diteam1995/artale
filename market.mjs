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
 <div class="tools"><select id="kind" aria-label="画面类型"><option>成交</option><option>挂牌</option></select><input id="fallback" list="names" placeholder="单品页可指定装备" aria-label="画面装备"><label class="secondary upload">导入截图<input type="file" id="file" accept="image/*" hidden></label><button id="reset" class="mini" hidden>重置选区</button></div>
 <p id="state" role="status">选择成交或挂牌，再共享游戏窗口。仅本机识别，不保存视频。</p>
 <video id="screen" muted playsinline hidden></video><canvas id="preview" hidden></canvas>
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
  $('history').innerHTML=a.map(r=>`<article class="line"><span>${label(r)} · ${esc(r.date.replace('T',' '))}<small>${esc(r.stats)} ${esc(r.note)}</small></span><b>${money(r.price)}</b><button class="mini danger" data-del="${esc(r.id)}">删除</button></article>`).join('')||'<p class="empty">还没有价格记录</p>'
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
  f.querySelector('button').onclick=()=>{f.remove();$('accept').hidden=!$('queue').children.length}
  $('queue').append(f);$('accept').hidden=false
 }
 const canvas=$('preview'),video=$('screen'),status=t=>$('state').textContent=t
 function stop(){
  epoch++;clearTimeout(timer)
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null
  canvas.hidden=$('reset').hidden=true;canvas.width=0;crop=start=null
  $('record').textContent='● 开始录制';$('record').disabled=false
  status('已停止 · 请核对识别结果')
 }
 function point(e){
  let r=canvas.getBoundingClientRect()
  return [Math.round((e.clientX-r.left)*canvas.width/r.width),Math.round((e.clientY-r.top)*canvas.height/r.height)]
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=point(e)}
 canvas.onpointerup=e=>{if(!start)return;let [x,y]=point(e),[a,b]=start;start=null
  if(Math.abs(a-x)>30&&Math.abs(b-y)>10)crop=[Math.min(x,a),Math.min(y,b),Math.abs(a-x),Math.abs(b-y)]
 }
 $('reset').onclick=()=>crop=null
 async function scan(src,id){
  if(id!==epoch)return
  try{
   let w=src.videoWidth||src.width,h=src.videoHeight||src.height
   canvas.width=w;canvas.height=h;canvas.hidden=false;$('reset').hidden=!stream
   let ctx=canvas.getContext('2d');ctx.drawImage(src,0,0)
   let [x,y,cw,ch]=crop||[0,0,w,h]
   let img=document.createElement('canvas'),scale=Math.min(3,3200/cw,2400/ch)
   img.width=cw*scale;img.height=ch*scale
   let c=img.getContext('2d');c.drawImage(canvas,x,y,cw,ch,0,0,img.width,img.height)
   if(crop){ctx.strokeStyle='#39edb7';ctx.lineWidth=4;ctx.strokeRect(...crop)}
   const pixels=c.getImageData(0,0,img.width,img.height),p=pixels.data
   let avg=0;for(let i=0;i<p.length;i+=16)avg+=p[i+1]
   let invert=avg*16/p.length<120
   for(let i=0;i<p.length;i+=4){let l=(p[i]+2*p[i+1]+p[i+2])/4;p[i]=p[i+1]=p[i+2]=((invert?255-l:l)-128)*1.55+128}
   c.putImageData(pixels,0,0)
   let now=stamp(),kind=$('kind').value,fallback=$('fallback').value.trim()
   if(!worker){
    status('加载本地识别模型…')
    const base=new URL('.',location.href).href
    if(!window.Tesseract) await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=base+'tesseract.min.js';tag.onload=resolve;tag.onerror=reject;document.head.append(tag)})
    if(id!==epoch)return
    worker=Tesseract.createWorker(['chi_tra','eng'],1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base.slice(0,-1),workerBlobURL:false,errorHandler:()=>{if(id===epoch)status('识别模型加载失败，请刷新重试')}})
   }
   let engine=await worker;if(id!==epoch)return
   status(stream?'录制中 · 可在预览上拖选列表范围':'正在识别截图…')
   let {data:{text}}=await engine.recognize(img)
   if(id!==epoch)return
   $('raw').textContent=text;$('ocr').hidden=false
   parseLines(text,names,norm,fallback,kind,now).forEach(enqueue)
   status((stream?'录制中 · 拖选列表可提高识别率':'截图已识别')+' · '+$('queue').children.length+' 条待核对（上限 100）')
   if(stream)timer=setTimeout(()=>scan(video,id),3000)
  }catch{if(id===epoch){stop();worker=null;status('识别失败，请重试或手动记价')}}
 }
 $('record').onclick=async()=>{
  if(stream)return stop()
  if(!navigator.mediaDevices?.getDisplayMedia)return status('当前浏览器不支持录屏，请用桌面 Chrome 或导入截图')
  stop();let id=epoch;seen.clear();$('record').disabled=true
  try{
   let media=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false})
   if(id!==epoch){media.getTracks().forEach(t=>t.stop());return}
   stream=media;media.getVideoTracks()[0].onended=()=>{if(id===epoch)stop()}
   video.srcObject=media;await video.play()
   if(id!==epoch)return
   $('record').disabled=false;$('record').textContent='停止录制';scan(video,id)
  }catch{if(id===epoch){stop();status('未共享窗口，请检查录屏权限或导入截图')}}
 }
 $('file').onchange=async e=>{
  let file=e.target.files[0];if(!file)return
  stop();seen.clear();let id=epoch;e.target.value=''
  try{let img=await createImageBitmap(file);await scan(img,id);img.close()}catch{status('图片无法读取')}
 }
 window.addEventListener('pagehide',stop)
 select(records[0]?.name||'香菇')
 return {select,stop:()=>{if(stream||!canvas.hidden||$('record').disabled)stop()}}
}
