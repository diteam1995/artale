// Forecasts are community reference ranges, never silently applied to a build.
export const REVERSE_GROWTH={maxGrowths:3,perGrowth:{matk:[1,4],int:[1,2],luk:[0,1]},source:'https://wiki.artale.cc/tw/gear-120/'};
export function growthStats(input,record={}){
  const completed=Number(record.completed??0);
  if(!Number.isInteger(completed)||completed<0||completed>3)throw Error('成长次数须为 0～3');
  const current={...input};
  for(const key of ['matk','int','luk']){
    if(!Number.isFinite(Number(input[key]))||Number(input[key])<0)throw Error('请填入有效属性');
    current[key]=Number(input[key]);
    if(record.mode==='log')for(let i=0;i<completed;i++){
      const value=Number(record.rows?.[i]?.[key]);
      if(!Number.isInteger(value)||value<0)throw Error('请填入每次实际成长增量');
      current[key]+=value;
    }
  }
  const remaining=3-completed,min={...current},max={...current};
  for(const [key,[lo,hi]] of Object.entries(REVERSE_GROWTH.perGrowth)){
    min[key]+=lo*remaining;max[key]+=hi*remaining;
  }
  return {current,min,max,remaining,completed};
}
