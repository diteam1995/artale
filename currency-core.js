(function(root){
  function positive(value){return Number.isFinite(value)&&value>0;}
  function parse(value){const s=String(value).trim();return /^(?:\d+\.?\d*|\.\d+)$/.test(s)?Number(s):NaN;}
  function convert(amount,source,unit,rates){
    if(!Number.isFinite(amount)||amount<0) return null;
    const game=positive(rates.game)?rates.game:null;
    const fx=positive(rates.fx)?rates.fx:null;
    const price=positive(rates.wc)&&positive(rates.twd)?rates.twd/rates.wc:null;
    let cny=null,twd=null,wc=null,coins=null;
    if(source==='cny') cny=amount;
    if(source==='game'){coins=amount*unit;if(game)cny=coins/(game*10000);}
    if(source==='twd')twd=amount;
    if(source==='wc'){wc=amount;if(price)twd=wc*price;}
    if(cny===null&&twd!==null&&fx)cny=twd/fx;
    if(cny!==null){if(game)coins=cny*game*10000;if(fx)twd=cny*fx;}
    if(twd!==null&&price)wc=twd/price;
    const values={cny,game:coins,wc,twd};
    for(const key of Object.keys(values))if(values[key]!==null&&!Number.isFinite(values[key]))values[key]=null;
    return values;
  }
  const api={positive,parse,convert};if(typeof module!=='undefined')module.exports=api;else root.CurrencyMath=api;
})(typeof window!=='undefined'?window:globalThis);
