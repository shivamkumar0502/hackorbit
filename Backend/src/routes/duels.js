const router=require('express').Router();
const {randomBytes}=require('node:crypto');
const Problem=require('../models/problem'),Submission=require('../models/submission'),{Duel}=require('../models/engagement');
const {wrap,fail}=require('../utils/http');
router.use(require('../middleware/userMiddleware'));
const MINUTES=30;
const same=(a,b)=>String(a)===String(b);
// The result is always derived from real submissions, ordered by when they were submitted.
function outcome(duel,submissions,now=new Date()){
 const side=id=>{const mine=submissions.filter(s=>same(s.userId,id)).sort((a,b)=>+new Date(a.createdAt)-+new Date(b.createdAt)),first=mine.find(s=>s.status==='accepted');return {wrong:mine.filter(s=>s.status==='wrong'&&(!first||+new Date(s.createdAt)<+new Date(first.createdAt))).length,solvedAt:first?new Date(first.createdAt):null,pending:mine.filter(s=>s.status==='pending'&&+now-+new Date(s.createdAt)<120000)};};
 const host=side(duel.host),guest=side(duel.guest),ahead=!guest.solvedAt||host.solvedAt&&+host.solvedAt<=+guest.solvedAt?[host,guest,'host']:[guest,host,'guest'];
 let winner=null;if(ahead[0].solvedAt){winner=ahead[2];if(ahead[1].pending.some(s=>+new Date(s.createdAt)<+ahead[0].solvedAt))winner=null;}
 const judging=!winner&&(Boolean(ahead[0].solvedAt)||host.pending.length+guest.pending.length>0);
 return {host,guest,winner,finished:Boolean(winner)||+now>=+new Date(duel.endsAt)&&!judging,judging};
}
async function view(duel,me){
 const now=new Date(),base={invite:duel.invite,difficulty:duel.difficulty,hostName:duel.hostName,guestName:duel.guestName||null,you:same(duel.host,me)?'host':duel.guest&&same(duel.guest,me)?'guest':null,createdAt:duel.createdAt,serverNow:now};
 if(!duel.guest)return {...base,state:'waiting'};
 if(now<duel.startsAt)return {...base,state:'starting',startsAt:duel.startsAt};
 const submissions=await Submission.find({userId:{$in:[duel.host,duel.guest]},problemId:duel.problemId,createdAt:{$gte:duel.startsAt,$lte:duel.endsAt}}).select('userId status createdAt').lean();
 const result=outcome(duel,submissions,now),problem=await Problem.findById(duel.problemId).select('title difficulty').lean(),seconds=s=>s.solvedAt?Math.round((+s.solvedAt-+duel.startsAt)/1000):null;
 return {...base,state:result.finished?'finished':'live',judging:result.judging,startsAt:duel.startsAt,endsAt:duel.endsAt,problem,winner:result.winner,host:{wrong:result.host.wrong,seconds:seconds(result.host)},guest:{wrong:result.guest.wrong,seconds:seconds(result.guest)}};
}
const find=async invite=>/^[a-f0-9]{32}$/.test(invite)&&await Duel.findOne({invite,expiresAt:{$gt:new Date()}}).lean()||fail('This challenge was not found or has expired.',404);
router.get('/',wrap(async(req,res)=>{const me=req.result._id,rows=await Duel.find({$or:[{host:me},{guest:me}],expiresAt:{$gt:new Date()}}).sort({createdAt:-1}).limit(10).lean();res.json(await Promise.all(rows.map(d=>view(d,me))));}));
router.post('/',wrap(async(req,res)=>{
 const {difficulty='any'}=req.body||{};if(!['any','easy','medium','hard'].includes(difficulty))fail('Choose a difficulty.');
 if(await Duel.countDocuments({host:req.result._id,guest:null,expiresAt:{$gt:new Date()}})>=5)fail('You have five open challenges. Share one of them, or wait for them to expire.',429);
 if(!await Problem.exists(difficulty==='any'?{}:{difficulty}))fail('No problems are available at this difficulty.',409);
 const duel=await Duel.create({invite:randomBytes(16).toString('hex'),difficulty,host:req.result._id,hostName:req.result.firstName,expiresAt:new Date(Date.now()+86400000)});
 res.status(201).json(await view(duel,req.result._id));
}));
router.get('/:invite',wrap(async(req,res)=>{const duel=await find(req.params.invite),me=req.result._id;if(duel.guest&&!same(duel.host,me)&&!same(duel.guest,me))fail('This challenge already has two players.',403);res.json(await view(duel,me));}));
router.post('/:invite/join',wrap(async(req,res)=>{
 const duel=await find(req.params.invite),me=req.result._id;
 if(same(duel.host,me))fail('Share this link with a friend. You cannot play against yourself.',409);
 if(duel.guest){if(same(duel.guest,me))return res.json(await view(duel,me));fail('This challenge already has two players.',409);}
 // Prefer a problem that neither player has solved.
 const solved=await Submission.distinct('problemId',{userId:{$in:[duel.host,me]},status:'accepted'}),filter=duel.difficulty==='any'?{}:{difficulty:duel.difficulty};
 let pool=await Problem.find({...filter,_id:{$nin:solved}}).select('_id').lean();if(!pool.length)pool=await Problem.find(filter).select('_id').lean();if(!pool.length)fail('No problems are available.',409);
 const startsAt=new Date(Date.now()+10000),problemId=pool[Math.floor(Math.random()*pool.length)]._id;
 const joined=await Duel.findOneAndUpdate({_id:duel._id,guest:null},{$set:{guest:me,guestName:req.result.firstName,problemId,startsAt,endsAt:new Date(+startsAt+MINUTES*60000),expiresAt:new Date(Date.now()+30*86400000)}},{new:true}).lean();
 if(!joined)fail('Someone else just joined this challenge.',409);res.json(await view(joined,me));
}));
module.exports=router;module.exports.outcome=outcome;
