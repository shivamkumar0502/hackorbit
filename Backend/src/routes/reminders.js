const router=require('express').Router();
const Submission=require('../models/submission'),{Daily}=require('../models/growth'),Problem=require('../models/problem');
const {PushSubscription,ReminderRun}=require('../models/engagement');
const {validSubscription,vapid,send}=require('../utils/push');
const {dayKey,streaks}=require('../utils/learning');
const {wrap,fail}=require('../utils/http');
// Called by a daily schedule. It is public but harmless: reminders go out at most once a day, after 6 PM in India.
router.post('/run',wrap(async(req,res)=>{
 const now=new Date(),today=dayKey(now),hour=new Date(+now+19800000).getUTCHours();
 if(hour<18)return res.json({skipped:'Reminders are sent after 6 PM India time.'});
 try{await ReminderRun.create({_id:today,expiresAt:new Date(+now+7*86400000)});}catch(error){if(error.code===11000)return res.json({skipped:'Already sent today.'});throw error;}
 const users=await PushSubscription.distinct('userId');
 const days=await Submission.aggregate([{$match:{userId:{$in:users},createdAt:{$gte:new Date(+now-400*86400000)}}},{$group:{_id:{u:'$userId',d:{$dateToString:{format:'%Y-%m-%d',date:'$createdAt',timezone:'Asia/Kolkata'}}}}},{$group:{_id:'$_id.u',days:{$push:'$_id.d'}}}]);
 const active=new Map(days.map(row=>[String(row._id),row.days])),daily=await Daily.findOne({day:today}).lean(),problem=daily&&await Problem.findById(daily.problemId).select('title').lean();
 let sent=0,batch=[];
 const flush=async()=>{sent+=(await Promise.all(batch)).filter(Boolean).length;batch=[];};
 for await(const row of PushSubscription.find({}).lean().cursor()){
  const list=active.get(String(row.userId))||[];if(list.includes(today))continue;
  const streak=streaks(list,today).current;
  batch.push(send(row,{title:streak?`Keep your ${streak}-day streak`:'Time for one problem',body:problem?`Today's problem: ${problem.title}. Solve it before midnight.`:'Solve one problem before midnight.',url:problem?`/problem/${problem._id}`:'/practice'}));
  if(batch.length>=20)await flush();
 }
 await flush();await ReminderRun.updateOne({_id:today},{$set:{sent}});res.json({sent});
}));
router.use(require('../middleware/userMiddleware'));
router.get('/',wrap(async(req,res)=>res.json({publicKey:(await vapid()).publicKey,devices:await PushSubscription.countDocuments({userId:req.result._id})})));
router.post('/',wrap(async(req,res)=>{
 const s=req.body||{};if(!validSubscription(s))fail('This browser sent an unsupported notification address.');
 if(await PushSubscription.countDocuments({userId:req.result._id,endpoint:{$ne:s.endpoint}})>=10)fail('You can use reminders on up to 10 devices.',409);
 await PushSubscription.updateOne({endpoint:s.endpoint},{$set:{userId:req.result._id,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}}},{upsert:true});res.status(201).json({saved:true});
}));
router.delete('/',wrap(async(req,res)=>{if(typeof req.body?.endpoint!=='string')fail('Choose a device.');await PushSubscription.deleteOne({endpoint:req.body.endpoint,userId:req.result._id});res.json({removed:true});}));
module.exports=router;
