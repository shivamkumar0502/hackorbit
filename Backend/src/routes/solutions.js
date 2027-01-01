const router=require('express').Router(),mongoose=require('mongoose');
const Submission=require('../models/submission'),Problem=require('../models/problem'),{CommunitySolution}=require('../models/engagement');
const {wrap,fail}=require('../utils/http');
router.use(require('../middleware/userMiddleware'));
const id=value=>typeof value==='string'&&mongoose.isValidObjectId(value);
router.get('/:problemId',wrap(async(req,res)=>{
 if(!id(req.params.problemId))fail('Invalid problem ID.');const me=req.result._id,problemId=new mongoose.Types.ObjectId(req.params.problemId);
 const [rows,accepted]=await Promise.all([CommunitySolution.aggregate([{$match:{problemId}},{$addFields:{score:{$size:'$votes'},voted:{$in:[me,'$votes']},mine:{$eq:['$author',me]}}},{$sort:{score:-1,createdAt:-1}},{$limit:50},{$project:{votes:0,author:0,problemId:0,__v:0}}]),Submission.find({userId:me,problemId,status:'accepted'}).sort({createdAt:-1}).limit(10).select('language createdAt').lean()]);
 res.json({solutions:rows,accepted,canRemoveAny:req.result.role==='admin'});
}));
router.put('/:problemId',wrap(async(req,res)=>{
 const {submissionId,title,body}=req.body||{};
 if(!id(req.params.problemId)||!id(submissionId)||typeof title!=='string'||title.trim().length<3||title.trim().length>100||typeof body!=='string'||body.trim().length<20||body.length>4000)fail('Add a title of 3–100 characters and explain your approach in 20–4000 characters.');
 const s=await Submission.findOne({_id:submissionId,userId:req.result._id,problemId:req.params.problemId,status:'accepted'}).select('code language').lean();if(!s)fail('Choose one of your accepted submissions.',403);
 if(!await Problem.exists({_id:req.params.problemId}))fail('Problem not found.',404);
 // A new version starts without votes, because people voted for the earlier code.
 await CommunitySolution.updateOne({problemId:req.params.problemId,author:req.result._id},{$set:{authorName:req.result.firstName,language:s.language,code:s.code,title:title.trim(),body:body.trim(),votes:[]}},{upsert:true});res.status(201).json({saved:true});
}));
router.post('/:id/vote',wrap(async(req,res)=>{
 if(!id(req.params.id)||typeof req.body?.up!=='boolean')fail('Choose a solution.');
 const row=await CommunitySolution.findOneAndUpdate({_id:req.params.id,author:{$ne:req.result._id}},req.body.up?{$addToSet:{votes:req.result._id}}:{$pull:{votes:req.result._id}},{new:true}).select('votes').lean();if(!row)fail('You cannot vote on this solution.',404);res.json({score:row.votes.length,voted:req.body.up});
}));
router.delete('/:id',wrap(async(req,res)=>{if(!id(req.params.id))fail('Choose a solution.');const gone=await CommunitySolution.findOneAndDelete({_id:req.params.id,...(req.result.role==='admin'?{}:{author:req.result._id})});if(!gone)fail('Solution not found or not yours.',404);res.json({removed:true});}));
module.exports=router;
