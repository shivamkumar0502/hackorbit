const router=require('express').Router(),mongoose=require('mongoose'),{randomInt}=require('node:crypto');
const Problem=require('../models/problem'),Submission=require('../models/submission'),User=require('../models/user'),{Classroom,Student}=require('../models/engagement');
const {add}=require('../utils/rateLimit'),{limitsFor}=require('../utils/plan'),{weakTopics}=require('../utils/weakness'),{weekStart}=require('../utils/community'),{wrap,fail}=require('../utils/http');
router.use(require('../middleware/userMiddleware'));
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',newCode=()=>Array.from({length:8},()=>letters[randomInt(letters.length)]).join('');
const own=async req=>mongoose.isValidObjectId(req.params.id)&&await Classroom.findOne({_id:req.params.id,teacher:req.result._id}).lean()||fail('Class not found.',404);
function progress(students,submissions,problems,since){
 return students.map(s=>{const mine=submissions.filter(x=>String(x.userId)===String(s.userId)),first=new Map();for(const x of mine)if(x.status==='accepted'){const k=String(x.problemId);if(!first.has(k)||+x.createdAt<+first.get(k))first.set(k,x.createdAt);}
  return {id:s._id,name:s.name,joinedAt:s.createdAt,solved:first.size,thisWeek:[...first.values()].filter(at=>+at>=+since).length,attempts:mine.length,lastActive:mine.reduce((m,x)=>!m||+x.createdAt>+m?x.createdAt:m,null),weak:weakTopics(problems,mine,2).map(t=>t.label)};}).sort((a,b)=>b.solved-a.solved||a.name.localeCompare(b.name));
}
router.get('/',wrap(async(req,res)=>{
 const [teaching,joined]=await Promise.all([Classroom.find({teacher:req.result._id}).sort({createdAt:-1}).lean(),Student.find({userId:req.result._id}).populate('classId','name college teacherName').lean()]);
 const sizes=new Map((await Student.aggregate([{$match:{classId:{$in:teaching.map(c=>c._id)}}},{$group:{_id:'$classId',n:{$sum:1}}}])).map(r=>[String(r._id),r.n]));
 res.json({teaching:teaching.map(c=>({id:c._id,name:c.name,college:c.college,code:c.code,students:sizes.get(String(c._id))||0})),joined:joined.filter(j=>j.classId).map(j=>({id:j.classId._id,name:j.classId.name,college:j.classId.college,teacherName:j.classId.teacherName})),classSize:limitsFor(req.result).classSize});
}));
router.post('/',wrap(async(req,res)=>{
 const {name,college=''}=req.body||{};if(typeof name!=='string'||name.trim().length<3||name.trim().length>80||typeof college!=='string'||college.trim().length>80)fail('Use a class name of 3–80 characters.');
 if(await Classroom.countDocuments({teacher:req.result._id})>=10)fail('You can run up to ten classes.',409);
 const room=await Classroom.create({name:name.trim(),college:college.trim(),teacher:req.result._id,teacherName:req.result.firstName,code:newCode()});res.status(201).json({id:room._id,code:room.code});
}));
router.post('/join',wrap(async(req,res)=>{
 const code=typeof req.body?.code==='string'?req.body.code.trim().toUpperCase():'';if(await add(`class-join:${req.result._id}`,3600)>20)fail('Too many attempts. Please try again later.',429);
 const room=/^[A-Z2-9]{8}$/.test(code)&&await Classroom.findOne({code}).lean();if(!room)fail('No class has this code. Check it with your teacher.',404);
 if(String(room.teacher)===String(req.result._id))fail('This is your own class.',409);
 if(await Student.exists({classId:room._id,userId:req.result._id}))return res.json({id:room._id,name:room.name});
 const teacher=await User.findById(room.teacher).select('premiumUntil').lean();if(await Student.countDocuments({classId:room._id})>=limitsFor(teacher).classSize)fail('This class is full. Ask your teacher.',409);
 try{await Student.create({classId:room._id,userId:req.result._id,name:req.result.firstName});}catch(error){if(error.code!==11000)throw error;}
 res.status(201).json({id:room._id,name:room.name});
}));
router.get('/:id',wrap(async(req,res)=>{
 const room=await own(req),students=await Student.find({classId:room._id}).lean(),ids=students.map(s=>s.userId);
 const [problems,submissions]=await Promise.all([Problem.find({}).select('title tags difficulty').lean(),Submission.find({userId:{$in:ids},status:{$in:['accepted','wrong']}}).select('userId problemId status createdAt').lean()]);
 res.json({id:room._id,name:room.name,college:room.college,code:room.code,students:progress(students,submissions,problems,weekStart()),weak:weakTopics(problems,submissions,5).map(t=>({label:t.label,wrong:t.wrong}))});
}));
router.delete('/:id/students/:student',wrap(async(req,res)=>{const room=await own(req);if(!mongoose.isValidObjectId(req.params.student))fail('Student not found.',404);await Student.deleteOne({_id:req.params.student,classId:room._id});res.json({removed:true});}));
router.post('/:id/leave',wrap(async(req,res)=>{if(!mongoose.isValidObjectId(req.params.id))fail('Class not found.',404);await Student.deleteOne({classId:req.params.id,userId:req.result._id});res.json({left:true});}));
router.delete('/:id',wrap(async(req,res)=>{const room=await own(req);await Student.deleteMany({classId:room._id});await Classroom.deleteOne({_id:room._id});res.json({removed:true});}));
module.exports=router;module.exports.progress=progress;
