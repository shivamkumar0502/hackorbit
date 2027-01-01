const router=require('express').Router();
const mongoose=require('mongoose'),Problem=require('../models/problem'),{ProblemVideo}=require('../models/exam'),{wrap,fail}=require('../utils/http');
const admin=require('../middleware/adminMiddleware'),valid=id=>mongoose.isValidObjectId(id)&&String(id).length===24;
// Accepts the usual YouTube links and returns the 11-character video ID.
function youtubeId(text){
 let url;try{url=new URL(String(text||'').trim());}catch{return null;}
 const host=url.hostname.replace(/^(www|m)\./,''),id=host==='youtu.be'?url.pathname.slice(1):host==='youtube.com'?url.pathname==='/watch'?url.searchParams.get('v'):/^\/(shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[2]:null;
 return url.protocol==='https:'&&/^[\w-]{11}$/.test(id||'')?id:null;
}
router.get('/',wrap(async(req,res)=>{const list=await ProblemVideo.find().sort({updatedAt:-1}).limit(300).populate('problemId','title difficulty tags').lean();res.json(list.filter(v=>v.problemId).map(v=>({problemId:v.problemId._id,title:v.problemId.title,difficulty:v.problemId.difficulty,tags:v.problemId.tags,youtubeId:v.youtubeId,language:v.language})));}));
// A recording outline made from the problem and its authored Hinglish notes.
router.get('/script/:problemId',admin,wrap(async(req,res)=>{
 const p=valid(req.params.problemId)&&await Problem.findById(req.params.problemId).select('title description difficulty tags visibleTestCases referenceSolution seedKey functionMode methodName').lean();if(!p)fail('Problem not found.',404);
 const notes=require('../data/hinglish')(p.seedKey),t=p.visibleTestCases?.[0],code=p.referenceSolution?.find(s=>/c\+\+|cpp/i.test(s.language))||p.referenceSolution?.[0];
 const input=t&&(p.functionMode?require('../data/functionPrograms').formatExample(p.methodName,t.input):t.input);
 const parts=[['Shuruaat (15 sec)',`Namaste dosto, HackOrbit mein aapka swagat hai. Aaj hum solve karenge: ${p.title}. Level ${p.difficulty} hai.`],['Problem samjhao (45 sec)',`Apne shabdon mein batao:\n${p.description}`],['Example (45 sec)',t?`Input:\n${input}\nOutput:\n${t.output}\n${t.explanation||''}\nIsse paper par step by step karke dikhao.`:'Ek chhota example haath se karke dikhao.'],['Ek minute socho (15 sec)','Video pause karke khud try karo. Pehla hint agle hisse mein hai.'],['Idea (2 min)',notes?`Hint 1: ${notes.hints[0]}\nHint 2: ${notes.hints[1]}\n\n${notes.explanation}`:'Is problem ke Hinglish notes abhi nahi hain. Pehle seedha tareeka batao, phir behtar tareeka.'],['Code (2 min)',code?`${code.language}:\n${code.completeCode}`:'Code line by line likho.'],['Aakhir mein (20 sec)','Time aur space complexity dohrao. HackOrbit par ye problem submit karo, aur doubt ho to comment karo.']];
 res.json({title:p.title,ready:Boolean(notes),videoTitle:`${p.title} | DSA in Hinglish | HackOrbit`,script:parts.map(([h,b])=>`## ${h}\n${b.trim()}`).join('\n\n')});
}));
router.get('/:problemId',wrap(async(req,res)=>{const v=valid(req.params.problemId)&&await ProblemVideo.findOne({problemId:req.params.problemId}).lean();res.json(v?{youtubeId:v.youtubeId,language:v.language}:null);}));
router.put('/:problemId',admin,wrap(async(req,res)=>{
 const id=youtubeId(req.body?.url),language=req.body?.language||'hinglish';if(!id)fail('Paste a full YouTube link, such as https://youtu.be/…');if(!['hinglish','hindi','english'].includes(language))fail('Choose a language.');
 if(!valid(req.params.problemId)||!await Problem.exists({_id:req.params.problemId}))fail('Problem not found.',404);
 await ProblemVideo.updateOne({problemId:req.params.problemId},{$set:{youtubeId:id,language}},{upsert:true});res.json({message:'Video link saved.',youtubeId:id,language});
}));
router.delete('/:problemId',admin,wrap(async(req,res)=>{if(!valid(req.params.problemId)||!(await ProblemVideo.deleteOne({problemId:req.params.problemId})).deletedCount)fail('This problem has no YouTube video.',404);res.json({message:'Video link removed.'});}));
module.exports=router;module.exports.youtubeId=youtubeId;
