const router=require('express').Router();
const mongoose=require('mongoose');
const {randomBytes}=require('node:crypto');
const { Event,Entry }=require('../models/growth');
const {Certificate}=require('../models/community');
const Problem=require('../models/problem');
const Submission=require('../models/submission');
const { leaderboard }=require('../utils/learning');
router.use(require('../middleware/userMiddleware'));
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(error){res.status(error.status||500).json({message:error.status?error.message:'Unable to load or update the contest. Please retry.'});}};
const bad=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
async function eventById(id){if(!mongoose.isValidObjectId(id))bad('Invalid contest ID.');const event=await Event.findById(id).lean();if(!event)bad('Contest not found.',404);return event;}
// Private contests open only for the organizer, administrators, registered members and people with the invite link.
async function visibleEvent(req,invite){const event=await eventById(req.params.id);if(event.visibility!=='private'||req.result.role==='admin'||String(event.createdBy)===String(req.result._id)||typeof invite==='string'&&event.invite&&invite===event.invite||await Entry.exists({eventId:event._id,userId:req.result._id}))return event;bad('Contest not found.',404);}
async function standingsFor(event,entries){const submissions=await Submission.find({userId:{$in:entries.map(e=>e.userId)},problemId:{$in:event.problems.map(p=>p.problemId)},createdAt:{$gte:event.startsAt,$lte:new Date(Math.min(Date.now(),+event.endsAt))},status:{$in:['accepted','wrong']}}).select('userId problemId status createdAt').lean();return leaderboard(event,entries,submissions);}
const info=(event,now=new Date())=>({id:event._id,title:event.title,startsAt:event.startsAt,endsAt:event.endsAt,state:now<event.startsAt?'upcoming':now<event.endsAt?'live':'ended',problemCount:event.problems.length,private:event.visibility==='private',college:event.college||'',organizer:event.organizer||'',serverNow:now});
router.get('/',wrap(async(req,res)=>{
 const entries=await Entry.find({userId:req.result._id}).select('eventId').lean(),joined=new Set(entries.map(e=>String(e.eventId)));
 const [open,mine]=await Promise.all([Event.find({visibility:{$ne:'private'}}).sort({startsAt:-1}).limit(50).lean(),Event.find({visibility:'private',$or:[{createdBy:req.result._id},{_id:{$in:[...joined]}}]}).sort({startsAt:-1}).limit(50).lean()]);
 const events=[...open,...mine].sort((a,b)=>+b.startsAt-+a.startsAt);res.json(events.map(e=>({...info(e),joined:joined.has(String(e._id))})));
}));
router.post('/',wrap(async(req,res)=>{
 const isPrivate=req.body?.private===true;
 if(!isPrivate&&req.result.role!=='admin')bad('Only an administrator can schedule public contests. You can create a private contest and share its link.',403);
 const {title,startsAt,minutes,problemIds,college=''}=req.body||{},start=new Date(startsAt);
 if(typeof title!=='string'||title.trim().length<3||title.length>100||!Number.isFinite(+start)||+start<Date.now()+60000||+start>Date.now()+366*86400000||!Number.isInteger(minutes)||minutes<15||minutes>240||!Array.isArray(problemIds)||problemIds.length<1||problemIds.length>10||new Set(problemIds).size!==problemIds.length||problemIds.some(id=>!mongoose.isValidObjectId(id)))bad('Choose a title, a future start (at least one minute away), 15–240 minutes, and 1–10 different problems.');
 if(typeof college!=='string'||college.trim().length>80)bad('Use a college or group name under 80 characters.');
 if(isPrivate&&req.result.role!=='admin'&&await Event.countDocuments({createdBy:req.result._id,endsAt:{$gt:new Date()}})>=3)bad('You can have three upcoming or live private contests at a time.',429);
 const problems=await Problem.find({_id:{$in:problemIds}}).select('title difficulty').lean();if(problems.length!==problemIds.length)bad('One or more problems are unavailable.');
 const event=await Event.create({title:title.trim(),startsAt:start,endsAt:new Date(+start+minutes*60000),createdBy:req.result._id,...(isPrivate?{visibility:'private',invite:randomBytes(16).toString('hex'),organizer:req.result.firstName,college:college.trim()}:{}),problems:problemIds.map(id=>{const p=problems.find(p=>String(p._id)===id);return {problemId:p._id,title:p.title,points:{easy:100,medium:200,hard:300}[p.difficulty]||100};})});
 res.status(201).json({...info(event),...(isPrivate?{invite:event.invite}:{})});
}));
router.post('/:id/join',wrap(async(req,res)=>{
 const event=await visibleEvent(req,req.body?.invite);if(event.visibility==='private'&&String(event.createdBy)===String(req.result._id))bad('You chose the problems, so you cannot compete in your own contest.',409);if(Date.now()>=+event.endsAt)bad('This contest has ended.',409);
 try{await Entry.updateOne({eventId:event._id,userId:req.result._id},{$setOnInsert:{displayName:req.result.firstName,joinedAt:new Date()}},{upsert:true});}catch(error){if(error.code!==11000)throw error;}
 res.json({joined:true});
}));
router.get('/:id',wrap(async(req,res)=>{
 const event=await visibleEvent(req,req.query.invite),summary=info(event),organizing=event.visibility==='private'&&(String(event.createdBy)===String(req.result._id)||req.result.role==='admin');
 const entries=await Entry.find({eventId:event._id}).lean(),mine=entries.find(entry=>String(entry.userId)===String(req.result._id));
 const standings=summary.state==='upcoming'?[]:await standingsFor(event,entries);
 res.json({...summary,...(organizing?{invite:event.invite}:{}),isOrganizer:event.visibility==='private'&&String(event.createdBy)===String(req.result._id),joined:Boolean(mine),participants:entries.length,problems:summary.state!=='upcoming'&&mine?event.problems:[],leaderboard:standings.map(({userId,...row})=>({...row,isYou:userId===String(req.result._id)})),rules:'Easy 100, medium 200, hard 300 points. Ties use elapsed minutes to first acceptance plus 5 minutes per wrong attempt before acceptance. Runs, pending jobs and execution errors do not score or add penalties. Only submissions after you join and within the contest window count. Problem-bank practice events are not proctored.'});
}));
// Issued once, two minutes after the end, so on-time submissions have finished judging.
router.post('/:id/certificate',wrap(async(req,res)=>{
 const event=await visibleEvent(req),existing=await Certificate.findOne({eventId:event._id,userId:req.result._id}).lean();if(existing)return res.json({code:existing.code});
 if(Date.now()<+event.endsAt+120000)bad('Certificates open two minutes after the contest ends.',409);
 const entries=await Entry.find({eventId:event._id}).lean(),row=(await standingsFor(event,entries)).find(r=>r.userId===String(req.result._id));
 if(!row)bad('Only registered participants can get a certificate.',403);if(!row.solved)bad('Solve at least one contest problem to earn a certificate.',409);
 const values={code:randomBytes(10).toString('hex'),eventId:event._id,userId:req.result._id,name:row.name,title:event.title,organizer:event.organizer||'HackOrbit',college:event.college||'',rank:row.rank,participants:entries.length,solved:row.solved,problemCount:event.problems.length,score:row.score,heldAt:event.startsAt};
 try{await Certificate.create(values);}catch(error){if(error.code!==11000)throw error;values.code=(await Certificate.findOne({eventId:event._id,userId:req.result._id}).lean()).code;}
 res.status(201).json({code:values.code});
}));
module.exports=router;
