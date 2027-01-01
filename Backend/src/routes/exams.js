const router=require('express').Router();
const mongoose=require('mongoose');
const {ExamAttempt,ExamTopic,ExamQuestion}=require('../models/exam'),{wrap,fail}=require('../utils/http');
const {exams,bank,pick,given,isRight,marksFor,hideKey,problemWith,shuffle}=require('../utils/exam');
const valid=id=>mongoose.isValidObjectId(id)&&String(id).length===24;
const admin=require('../middleware/adminMiddleware');
// Administrator question bank
router.get('/questions',admin,wrap(async(req,res)=>res.json({exams:Object.fromEntries(Object.entries(exams).map(([id,e])=>[id,{title:e.title,topics:e.topics}])),questions:await ExamQuestion.find().sort({createdAt:-1}).limit(500).lean()})));
router.post('/questions',admin,wrap(async(req,res)=>{const {exam,topic,type,marks,prompt,code,options,answer,explanation}=req.body||{},q={exam,topic,type,marks,prompt,...(code?{code}:{}),...(type==='nat'?{}:{options}),answer,explanation},problem=problemWith(q);if(problem)fail(problem);res.status(201).json(await ExamQuestion.create(q));}));
router.delete('/questions/:id',admin,wrap(async(req,res)=>{if(!valid(req.params.id)||!await ExamQuestion.findByIdAndDelete(req.params.id))fail('Question not found.',404);res.json({message:'Question deleted.'});}));
router.use(require('../middleware/userMiddleware'));
// Adds the answers to the member's topic progress and remembers which questions were seen.
async function learn(userId,rows){
 const groups=new Map();for(const r of rows){const key=`${r.q.exam}|${r.q.topic}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 if(groups.size)await ExamTopic.bulkWrite([...groups].map(([key,list])=>{const [exam,topic]=key.split('|'),done=list.filter(r=>r.given);return {updateOne:{filter:{userId,exam,topic},update:{$inc:{answered:done.length,correct:done.filter(r=>r.right).length},$push:{recent:{$each:list.map(r=>r.q.id),$slice:-300}}},upsert:true}};}));
}
const grace=5000;
async function finish(attempt){
 const rows=attempt.questions.map(q=>{const v=attempt.answers?.[q.id];return {q,given:given(q,v),right:isRight(q,v),marks:marksFor(q,v,attempt.exam)};});
 const done=await ExamAttempt.findOneAndUpdate({_id:attempt._id,running:true},{$set:{running:false,finishedAt:new Date(Math.min(Date.now(),+attempt.endsAt)),score:Number(rows.reduce((a,r)=>a+r.marks,0).toFixed(2)),total:attempt.questions.reduce((a,q)=>a+q.marks,0),correct:rows.filter(r=>r.right).length,wrong:rows.filter(r=>r.given&&!r.right).length}},{returnDocument:'after'}).lean();
 if(!done)return ExamAttempt.findById(attempt._id).lean();
 await learn(attempt.userId,rows);return done;
}
const settle=attempt=>attempt?.running&&Date.now()>+attempt.endsAt+grace?finish(attempt):attempt;
const own=async req=>await settle(valid(req.params.id)?await ExamAttempt.findOne({_id:req.params.id,userId:req.result._id}).lean():null)||fail('Mock test not found.',404);
const summary=a=>({id:a._id,exam:a.exam,startedAt:a.startedAt,finishedAt:a.finishedAt,score:a.score,total:a.total,correct:a.correct,wrong:a.wrong,skipped:a.questions.length-a.correct-a.wrong});
function view(a){
 const base={id:a._id,exam:a.exam,title:exams[a.exam].title,running:a.running,answers:a.answers||{}};
 if(a.running)return {...base,endsAt:a.endsAt,serverNow:new Date(),questions:a.questions.map(hideKey)};
 const topics={};for(const q of a.questions){const name=q.exam==='aptitude'&&a.exam==='gate'?'General aptitude':exams[q.exam].topics[q.topic],t=topics[name]??={name,total:0,correct:0};++t.total;if(isRight(q,a.answers?.[q.id]))++t.correct;}
 return {...base,...summary(a),topics:Object.values(topics),questions:a.questions.map(q=>({...q,right:isRight(q,a.answers?.[q.id]),given:given(q,a.answers?.[q.id]),marksGot:Number(marksFor(q,a.answers?.[q.id],a.exam).toFixed(2))}))};
}
router.get('/mocks/:id',wrap(async(req,res)=>res.json(view(await own(req)))));
router.put('/mocks/:id/answers',wrap(async(req,res)=>{
 const a=await own(req);if(!a.running)fail('This mock test has ended.',409);
 const input=req.body?.answers;if(!input||typeof input!=='object'||Array.isArray(input))fail('Send your answers.');
 const answers={};for(const q of a.questions)if(Object.hasOwn(input,q.id)&&given(q,input[q.id]))answers[q.id]=input[q.id];
 const saved=await ExamAttempt.updateOne({_id:a._id,running:true},{$set:{answers}});if(!saved.matchedCount)fail('This mock test has ended.',409);res.json({saved:Object.keys(answers).length});
}));
router.post('/mocks/:id/finish',wrap(async(req,res)=>{const a=await own(req);res.json(view(a.running?await finish(a):a));}));
const examOf=req=>Object.hasOwn(exams,req.params.exam)?req.params.exam:fail('Choose an exam.',404);
const topicOf=(req,exam)=>Object.hasOwn(exams[exam].topics,req.params.topic)?req.params.topic:fail('Choose a topic.',404);
router.get('/:exam',wrap(async(req,res)=>{
 const exam=examOf(req),userId=req.result._id,[list,stats,attempts]=await Promise.all([bank(exam),ExamTopic.find({userId,exam}).lean(),ExamAttempt.find({userId,exam}).sort({startedAt:-1}).limit(10).lean()]);
 const settled=await Promise.all(attempts.map(settle)),running=settled.find(a=>a.running),e=exams[exam];
 res.json({title:e.title,minutes:e.minutes,mockQuestions:Object.values(e.plan).reduce((a,b)=>a+b),active:running?{id:running._id,endsAt:running.endsAt}:null,history:settled.filter(a=>!a.running).map(summary),
  topics:Object.entries(e.topics).map(([id,title])=>{const s=stats.find(x=>x.topic===id);return {id,title,total:list.filter(q=>q.topic===id).length,answered:s?.answered||0,correct:s?.correct||0};})});
}));
router.post('/:exam/mocks',wrap(async(req,res)=>{
 const exam=examOf(req),userId=req.result._id,open=await settle(await ExamAttempt.findOne({userId,exam,running:true}).lean());if(open?.running)return res.json({id:open._id});
 const stats=await ExamTopic.find({userId}).lean(),recent=(e,t)=>stats.find(s=>s.exam===e&&s.topic===t)?.recent,list=await bank(exam),questions=[];
 for(const [topic,count]of Object.entries(exams[exam].plan)){
  if(topic==='general'){const pool=(await bank('aptitude')).filter(q=>q.type==='mcq');for(const [t,n]of [['quant',2],['reasoning',1],['verbal',1]])questions.push(...pick(pool.filter(q=>q.topic===t),n,recent('aptitude',t)));}
  else questions.push(...pick(list.filter(q=>q.topic===topic),count,recent(exam,topic)));
 }
 const startedAt=new Date();
 try{const a=await ExamAttempt.create({userId,exam,questions:exam==='gate'?[...questions.slice(0,4),...shuffle(questions.slice(4))]:questions,startedAt,endsAt:new Date(+startedAt+exams[exam].minutes*60000)});res.status(201).json({id:a._id});}
 catch(error){if(error.code!==11000)throw error;res.json({id:(await ExamAttempt.findOne({userId,exam,running:true}).lean())?._id||fail('Please try again.',409)});}
}));
router.get('/:exam/topics/:topic',wrap(async(req,res)=>{
 const exam=examOf(req),topic=topicOf(req,exam),s=await ExamTopic.findOne({userId:req.result._id,exam,topic}).lean();
 res.json({title:exams[exam].topics[topic],questions:pick((await bank(exam)).filter(q=>q.topic===topic),10,s?.recent).map(hideKey)});
}));
router.post('/:exam/topics/:topic',wrap(async(req,res)=>{
 const exam=examOf(req),topic=topicOf(req,exam),sent=req.body?.answers;if(!Array.isArray(sent)||!sent.length||sent.length>10||new Set(sent.map(a=>a?.id)).size!==sent.length)fail('Answer the questions first.');
 const list=await bank(exam),rows=sent.map(a=>{const q=list.find(q=>q.id===a?.id&&q.topic===topic)||fail('These questions have changed. Start again.');return {q,given:given(q,a.value),right:isRight(q,a.value)};});
 await learn(req.result._id,rows);res.json({score:rows.filter(r=>r.right).length,results:rows.map(r=>({id:r.q.id,right:r.right,given:r.given,answer:r.q.answer,explanation:r.q.explanation}))});
}));
module.exports=router;
