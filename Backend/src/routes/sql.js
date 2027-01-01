const router=require('express').Router();
const {schemas,questions}=require('../data/sqlQuestions'),{runSql,sameResult}=require('../utils/sqlRunner'),{SqlSolve}=require('../models/engagement');
const gate=require('../utils/executionGate'),{wrap,fail}=require('../utils/http');
router.use(require('../middleware/userMiddleware'));
const find=key=>questions.find(q=>q.key===key)||fail('Question not found.',404);
const cache=new Map();
// Sample tables and the expected sample output never change, so they are read once.
async function sample(question){
 if(!cache.has(question.key)){const s=schemas[question.schema],[out]=await runSql([s.datasets[0]],[question.answer,...s.tables.map(t=>`SELECT * FROM ${t}`)],8000);cache.set(question.key,{expected:out[0],tables:s.tables.map((name,i)=>({name,...out[i+1]}))});}
 return cache.get(question.key);
}
router.get('/',wrap(async(req,res)=>{const solved=new Set((await SqlSolve.find({userId:req.result._id}).lean()).map(s=>s.key));res.json(questions.map(({key,title,level})=>({key,title,level,solved:solved.has(key)})));}));
router.get('/:key',wrap(async(req,res)=>{const {key,title,level,prompt,hint,ordered,...q}=find(req.params.key),solved=Boolean(await SqlSolve.exists({userId:req.result._id,key}));res.json({key,title,level,prompt,hint,ordered,solved,...await sample({key,...q}),...(solved?{answer:q.answer}:{})});}));
router.post('/:key',wrap(async(req,res)=>{
 const question=find(req.params.key),{sql,submit=false}=req.body||{};
 if(typeof sql!=='string'||!sql.trim()||sql.length>5000)fail('Write a query of up to 5000 characters.');
 const release=gate(req.result._id);if(!release)fail('One run at a time, and at most 12 a minute. Please wait a moment.',429);
 try{
  const sets=schemas[question.schema].datasets,out=await runSql(submit?sets:[sets[0]],[sql,question.answer]),[mine,expected]=out[0];
  const sampleOk=sameResult(mine,expected,question.ordered),correct=submit===true&&out.every(([a,b])=>sameResult(a,b,question.ordered));
  if(correct)await SqlSolve.updateOne({userId:req.result._id,key:question.key},{$setOnInsert:{solvedAt:new Date()}},{upsert:true});
  res.json({result:mine,sampleOk,...(submit?{correct,message:mine.error?null:correct?'Correct on both datasets.':sampleOk?'Correct on the sample, but not on the hidden data. Check NULLs, ties and empty groups.':'The result does not match the expected output.'}:{}),...(correct?{answer:question.answer}:{})});
 }finally{release();}
}));
module.exports=router;
