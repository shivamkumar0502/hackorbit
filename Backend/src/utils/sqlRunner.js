const {Worker}=require('node:worker_threads'),path=require('node:path');
let running=0;
// Returns results[dataset][query]. Long queries are stopped after two seconds of work.
function runSql(datasets,queries,timeout=2500){
 if(running>=3)return Promise.reject(Object.assign(new Error('The SQL runner is busy. Please retry in a moment.'),{status:429}));
 running++;
 return new Promise((resolve,reject)=>{
  const worker=new Worker(path.join(__dirname,'sqlWorker.js'),{workerData:{datasets,queries},env:{},resourceLimits:{maxOldGenerationSizeMb:96}});
  let done=false;const finish=(fn,value)=>{if(done)return;done=true;clearTimeout(timer);running--;worker.terminate();fn(value);};
  const timer=setTimeout(()=>finish(reject,Object.assign(new Error('Your query took too long. Check for a missing join condition.'),{status:422})),timeout);
  worker.once('message',value=>finish(resolve,value));worker.once('error',()=>finish(reject,Object.assign(new Error('Your query used too much memory.'),{status:422})));worker.once('exit',()=>finish(reject,Object.assign(new Error('The SQL runner stopped. Please retry.'),{status:503})));
 });
}
const cell=v=>typeof v==='number'?Math.round(v*100)/100:v;
function sameResult(a,b,ordered){
 if(a.error||b.error||a.columns.length!==b.columns.length||a.rows.length!==b.rows.length)return false;
 const lines=r=>{const l=r.rows.map(row=>JSON.stringify(row.map(cell)));return ordered?l:l.sort();},x=lines(a),y=lines(b);return x.every((v,i)=>v===y[i]);
}
module.exports={runSql,sameResult};
