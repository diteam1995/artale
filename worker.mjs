import {solve} from './engine.mjs?v=6a';onmessage=e=>{try{postMessage({ok:true,value:solve(e.data.data,e.data.cfg)});}catch(err){postMessage({ok:false,error:err.message});}};
