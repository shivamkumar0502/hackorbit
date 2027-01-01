const router=require('express').Router();
const Problem=require('../models/problem'),Submission=require('../models/submission');
const {Member,Certificate}=require('../models/community');
const {collegeKey,weekStart,rankMembers,points}=require('../utils/community');
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){res.status(e.status||500).json({message:e.status?e.message:'Request failed. Please retry.'});}};
const bad=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
let cache=null;
async function standings(){
 if(cache&&Date.now()-cache.at<60000)return cache;
 const members=await Member.find({}).lean(),ids=members.map(m=>m.userId);
 const [firsts,problems]=await Promise.all([
  ids.length?Submission.aggregate([{$match:{status:'accepted',userId:{$in:ids}}},{$group:{_id:{userId:'$userId',problemId:'$problemId'},at:{$min:'$createdAt'}}},{$project:{_id:0,userId:'$_id.userId',problemId:'$_id.problemId',at:1}}]):[],
  Problem.find({}).select('difficulty').lean()]);
 return cache={at:Date.now(),members,firsts,difficulties:new Map(problems.map(p=>[String(p._id),p.difficulty]))};
}
// Anyone with the code can check a certificate.
router.get('/certificate/:code',wrap(async(req,res)=>{
 const c=/^[a-f0-9]{20}$/.test(req.params.code)&&await Certificate.findOne({code:req.params.code}).lean();if(!c)bad('Certificate not found.',404);
 const {code,name,title,organizer,college,rank,participants,solved,problemCount,score,heldAt}=c;res.json({code,name,title,organizer,college,rank,participants,solved,problemCount,score,heldAt});
}));
router.use(require('../middleware/userMiddleware'));
router.get('/leaderboard',wrap(async(req,res)=>{
 const period=req.query.period==='all'?'all':'week',college=collegeKey(req.query.college),me=String(req.result._id);
 const {members,firsts,difficulties}=await standings(),since=period==='week'?weekStart():null;
 const ranked=rankMembers(college?members.filter(m=>m.collegeKey===college):members,firsts,difficulties,since),mine=ranked.find(r=>r.userId===me),member=members.find(m=>String(m.userId)===me);
 const show=({userId,collegeKey,...row})=>({...row,isYou:userId===me});
 const colleges=new Map();for(const m of members)if(m.collegeKey){const c=colleges.get(m.collegeKey)||{name:m.college,members:0};c.members++;colleges.set(m.collegeKey,c);}
 res.json({period,since,points,rows:ranked.filter(r=>r.points>0).slice(0,100).map(show),you:mine?show(mine):null,
  member:member?{displayName:member.displayName,college:member.college}:null,colleges:[...colleges.values()].sort((a,b)=>b.members-a.members||a.name.localeCompare(b.name)).slice(0,200)});
}));
router.put('/member',wrap(async(req,res)=>{
 const {displayName,college=''}=req.body||{};
 if(typeof displayName!=='string'||displayName.trim().length<2||displayName.trim().length>40||typeof college!=='string'||college.trim().length>80)bad('Use a display name of 2–40 characters and a college name under 80 characters.');
 const key=collegeKey(college),existing=key&&await Member.findOne({collegeKey:key,userId:{$ne:req.result._id}}).lean();
 await Member.updateOne({userId:req.result._id},{$set:{displayName:displayName.trim(),college:existing?existing.college:college.trim(),collegeKey:key}},{upsert:true});cache=null;res.json({saved:true});
}));
router.delete('/member',wrap(async(req,res)=>{await Member.deleteOne({userId:req.result._id});cache=null;res.json({removed:true});}));
module.exports=router;
