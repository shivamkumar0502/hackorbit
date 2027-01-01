// Runs one read-only query against a small in-memory database, in a thread that can be stopped.
const {parentPort,workerData}=require('node:worker_threads');
require('sql.js')().then(SQL=>{
 const results=workerData.datasets.map(setup=>{
  const db=new SQL.Database();db.exec(setup);db.exec('PRAGMA hard_heap_limit=50000000;PRAGMA query_only=ON;');
  const out=workerData.queries.map(sql=>{
   try{
    const iterator=db.iterateStatements(sql);let columns=null,rows=[],count=0;
    for(const statement of iterator){
     if(++count>1)return {error:'Write a single query.'};
     columns=statement.getColumnNames();if(!columns.length)return {error:'Write a SELECT query that returns rows.'};
     while(statement.step()){if(rows.length>=500)return {error:'Your query returns more than 500 rows.'};rows.push(statement.get().map(v=>v instanceof Uint8Array?'[binary]':typeof v==='string'?v.slice(0,500):v));}
    }
    return columns?{columns,rows}:{error:'Write a query first.'};
   }catch(error){return {error:String(error.message||error).slice(0,300)};}
  });
  db.close();return out;
 });
 parentPort.postMessage(results);
}).catch(()=>process.exit(1));
