export const SLOT_NAMES={'UNKNOWN':'部位待确认','WEAPON':'武器','HAT':'帽子','OVERALL':'套服','TOP':'上衣','BOTTOM':'下衣','GLOVES':'手套','SHOES':'鞋子','CAPE':'披风','SHIELD':'盾牌','EARRINGS':'耳环','EYE ACCESSORY':'眼饰','FACE ACCESSORY':'脸饰','PENDANT':'项链','PENDANT2':'项链 2','BELT':'腰带','MEDAL':'勋章','RING':'戒指','SHOULDERPAD':'肩饰'};
export const pendant = slot => slot==='PENDANT'||slot==='PENDANT2';
export const pendantName = x => x.name.normalize('NFKC').replace(/\s/g,'').replace(/\(\+\d+\)$/,'');
export function repeatedPendant(items) {
 const names=items.filter(x=>pendant(x.slot)).map(pendantName);
 return new Set(names).size!==names.length;
}
const keys=['int','luk','matk','str','dex'];
export function totals(base,items){const t={...base,matk:0};for(const x of items)for(const k of keys)t[k]=(t[k]||0)+(x.stats[k]||0);return t;}
export function equipOrder(base,items,level){let t=totals(base,[]),pending=[...items],steps=[];while(pending.length){let i=pending.findIndex(x=>(!pendant(x.slot)||!steps.some(s=>pendant(s.item.slot)&&pendantName(s.item)===pendantName(x)))&&x.level<=level&&['int','luk','str','dex'].every(k=>(t[k]||0)>=(x.req[k]||0)));if(i<0)return {valid:false,steps,blocked:pending,totals:t};let x=pending.splice(i,1)[0];const before={...t};for(const k of keys)t[k]=(t[k]||0)+(x.stats[k]||0);steps.push({item:x,before,after:{...t}});}return {valid:true,steps,blocked:[],totals:t};}
export function variants(item,scrolls,mode){if(item.custom||item.scrollRestriction||mode==='clean')return [{...item,variant:'基礎屬性',vid:item.id}];const ss=scrolls.filter(s=>s.type===item.type&&s.rate===(mode==='safe'?100:60));let arr=[{...item,variant:'基礎屬性',vid:item.id}];let n=item.upgradeSlots||0;for(const s of ss){for(let c=1;c<=n;c++){const st={...item.stats};for(const k of keys)st[k]=(st[k]||0)+(s.stats[k]||0)*c;arr.push({...item,stats:st,variant:`${s.rate}% 卷成功 ${c}/${n} 張 · ${s.stats.luk?'幸運':s.stats.matk?'魔力':'智力'}`,vid:item.id+'-'+s.name+'-'+c});}}return arr;}
function pareto(a){return a.filter((x,i)=>!a.some((y,j)=>j!==i&&y.stats.int+y.stats.matk>=x.stats.int+x.stats.matk&&y.stats.luk>=x.stats.luk&&y.stats.str>=x.stats.str&&y.stats.dex>=x.stats.dex&&['int','luk','str','dex'].every(k=>(y.req[k]||0)<=(x.req[k]||0))&&(y.stats.int+y.stats.matk>x.stats.int+x.stats.matk||y.stats.luk>x.stats.luk||['int','luk','str','dex'].some(k=>(y.req[k]||0)<(x.req[k]||0))||j<i&&JSON.stringify(y.stats)===JSON.stringify(x.stats)&&JSON.stringify(y.req)===JSON.stringify(x.req))));}
export function solve(data,cfg){const base={int:cfg.int,luk:cfg.luk,str:cfg.str,dex:cfg.dex};const weapon=cfg.weapon;const locked=cfg.locked||[];const totalAP=base.int+base.luk;let slots=Object.keys(SLOT_NAMES).filter(k=>(cfg.neck2||k!=='PENDANT2')&&k!=='WEAPON'&&k!=='RING'&&k!=='UNKNOWN'&&(cfg.body==='separate'?k!=='OVERALL':!['TOP','BOTTOM'].includes(k)));let pool=data.items.concat(cfg.custom||[]).filter(x=>x.slot!=='WEAPON'&&x.slot!=='RING'&&x.level<=cfg.level&&!x.unavailable&&!x.limitedTime&&!x.uncertainty?.length&&(!x.event||cfg.events)&&!x.requirementsUnknown&&!x.typeUnknown&&!x.referenceOnly&&!(cfg.excludedItems||[]).includes(x.originalId||x.id));
const groups=slots.map(slot=>{if((cfg.emptySlots||[]).includes(slot))return[null];let l=locked.find(x=>x.slot===slot);if(l)return[l];let list=pool.filter(x=>x.slot===slot||slot==='PENDANT2'&&x.slot==='PENDANT'&&!x.custom)
 .map(x=>slot==='PENDANT2'?{...x,slot}:x).flatMap(x=>variants(x,data.scrolls,cfg.upgrade));if(cfg.onlyCustom)list=list.filter(x=>x.custom);// A weaker necklace can still be the best legal second item.
 if(!cfg.neck2||!pendant(slot))list=pareto(list);
 else {
   const byName=new Map();
   for(const x of list){
     const key=pendantName(x);
     if(!byName.has(key))byName.set(key,[]);
     byName.get(key).push(x);
   }
   list=[...byName.values()].flatMap(pareto);
 }
 list.sort((a,b)=>(b.stats.int+b.stats.matk+b.stats.luk)-(a.stats.int+a.stats.matk+a.stats.luk));return [null,...list.slice(0,64)];});
let states=[{items:[],i:0,l:0,m:0,s:0,d:0,maxReq:weapon.req.luk||0}];const initialL=cfg.reallocate?4:base.luk;const target=weapon.req.luk||0;
for(let idx=0;idx<groups.length;idx++){const out=new Map();for(const state of states)for(const item of groups[idx]){
 if(item?.slot==='PENDANT2'&&state.firstNeck===pendantName(item))continue;
 if(item?.slot==='PENDANT2'&&!state.firstNeck&&!item.custom&&!cfg.emptySlots?.includes('PENDANT')&&!locked.some(x=>x.slot==='PENDANT2'))continue;
 const st=item?.stats||{};let next={items:item?[...state.items,item]:state.items,i:state.i+(st.int||0),l:state.l+(st.luk||0),m:state.m+(st.matk||0),s:state.s+(st.str||0),d:state.d+(st.dex||0),maxReq:Math.max(state.maxReq,item?.req.luk||0)};const deficit=Math.max(0,next.maxReq-initialL-next.l);next.rank=next.i+next.m-deficit-(Math.max(0,next.l+initialL-target)*.008);// Keep distinct identities until both slots have been checked.
 if(cfg.neck2&&slots[idx]==='PENDANT')next.firstNeck=item?pendantName(item):'';
 const key=[next.firstNeck,next.l,Math.min(next.s,20),Math.min(next.d,20),next.maxReq].join('|');const old=out.get(key);if(!old||next.rank>old.rank)out.set(key,next);}states=[...out.values()].sort((a,b)=>b.rank-a.rank).slice(0,900);}
let results=[];for(const st of states){const items=[...st.items,weapon];let candidates=cfg.reallocate?Array.from({length:Math.max(0,Math.min(totalAP-4,Math.max(...items.map(x=>x.req.luk||0),4))-3)},(_,i)=>i+4):[base.luk];for(const luk of candidates){const b={...base,luk,int:cfg.reallocate?totalAP-luk:base.int};if(b.int<4)continue;const order=equipOrder(b,items,cfg.level);if(order.valid){let t=totals(b,items);results.push({items,base:b,totals:t,score:t.int+t.matk,excess:Math.max(0,t.luk-Math.max(...items.map(x=>x.req.luk||0))),order});break;}}}
results.sort((a,b)=>b.score-a.score||a.excess-b.excess||a.base.luk-b.base.luk);let selected=[],seen=new Set();for(const r of results){const key=r.items.map(x=>x.vid||x.id).join('|');if(!seen.has(key)){seen.add(key);selected.push(r);}if(selected.length>=3)break;}
if(!selected.length){const best=states[0];const items=[...(best?.items||[]),weapon];const order=equipOrder(base,items,cfg.level);return {results:[],order,needed:Math.max(0,target-totals(base,items).luk),examined:states.length};}return {results:selected,examined:states.length};}