const router=require('express').Router();
const bank=require('../data/quizBank'),{QuizScore}=require('../models/engagement'),{wrap,fail}=require('../utils/http');
router.use(require('../middleware/userMiddleware'));
const subject=req=>Object.hasOwn(bank,req.params.subject)?bank[req.params.subject]:fail('Choose a subject.',404);
router.get('/',wrap(async(req,res)=>{const scores=new Map((await QuizScore.find({userId:req.result._id}).lean()).map(s=>[s.subject,s]));res.json(Object.entries(bank).map(([id,s])=>({id,title:s.title,total:s.questions.length,best:scores.get(id)?.best??null,attempts:scores.get(id)?.attempts||0})));}));
// Answers stay on the server until the quiz is checked.
router.get('/:subject',wrap(async(req,res)=>{const s=subject(req),pool=[...s.questions];for(let i=pool.length-1;i>0;--i){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}res.json({title:s.title,questions:pool.slice(0,10).map(({id,prompt,options})=>({id,prompt,options}))});}));
router.post('/:subject',wrap(async(req,res)=>{
 const s=subject(req),answers=req.body?.answers;if(!Array.isArray(answers)||answers.length!==10||new Set(answers.map(a=>a?.id)).size!==10)fail('Answer the ten questions first.');
 const results=answers.map(a=>{const q=s.questions.find(q=>q.id===a.id)||fail('This quiz has changed. Start again.');return {id:q.id,answer:q.answer,correct:a.choice===q.answer,explanation:q.explanation};}),score=results.filter(r=>r.correct).length;
 const saved=await QuizScore.findOneAndUpdate({userId:req.result._id,subject:req.params.subject},{$max:{best:score},$inc:{attempts:1}},{upsert:true,new:true}).lean();res.json({score,best:saved.best,results});
}));
module.exports=router;
