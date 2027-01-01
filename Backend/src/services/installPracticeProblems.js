const Problem=require('../models/problem');
const User=require('../models/user');
const batches=require('../data/seedLibrary');
const extraTests=require('../data/extraHiddenTests.json');
const mongoose=require('mongoose');
const Migration=mongoose.models.platformMigration||mongoose.model('platformMigration',new mongoose.Schema({_id:String,completedAt:Date}));
async function installPracticeProblems({force=false}={}){
 const pending=[];for(const batch of batches)if(force||!await Migration.exists({_id:batch[0]}))pending.push(batch);
 const seedKeys=batches.flatMap(([,p])=>p.map(p=>p.seedKey));
 const upgrade='expanded-function-solutions-v3';
 const needsUpgrade=!await Migration.exists({_id:upgrade});
 const testUpgrade='extra-hidden-tests-v1',needsTests=!await Migration.exists({_id:testUpgrade});
 if(!pending.length&&!needsUpgrade&&!needsTests)return {added:0,total:await Problem.countDocuments({seedKey:{$in:seedKeys}})};
 const admin=await User.findOne({role:'admin'}).select('_id').lean();if(!admin)return {added:0,total:0,skipped:'No administrator exists.'};
 await Problem.init();let added=0;
 for(const [migration,problems]of pending){for(const problem of problems){const result=await Problem.updateOne({seedKey:problem.seedKey},{$setOnInsert:{...problem,problemCreator:admin._id}},{upsert:true,runValidators:true});added+=result.upsertedCount||0;}await Migration.updateOne({_id:migration},{$set:{completedAt:new Date()}},{upsert:true});}
 if(needsUpgrade) {
  for(const problem of batches[1][1]) {
   const {startCode,referenceSolution,functionMode,driverCode,codeVersion,methodName,functionSignature,functionReturn,solutionSteps}=problem;
   await Problem.updateOne({seedKey:problem.seedKey},{$set:{startCode,referenceSolution,functionMode,driverCode,codeVersion,methodName,functionSignature,functionReturn,solutionSteps}},{runValidators:true});
  }
  console.log('Practice function templates and three-language solutions upgraded: 50 definitions.');
  await Migration.updateOne({_id:upgrade},{$set:{completedAt:new Date()}},{upsert:true});
 }
 if(needsTests) {
  // Strengthen problems that are already installed. Skip any whose statement an administrator changed.
  for(const problem of batches.flatMap(([,list])=>list)) {
   const tests=extraTests[problem.seedKey]||[];if(!tests.length)continue;
   await Problem.updateOne({seedKey:problem.seedKey,description:problem.description,'hiddenTestCases.input':{$ne:tests[0][0]}},{$push:{hiddenTestCases:{$each:tests.map(([input,output])=>({input,output}))}}});
  }
  // The first Java wrapper declared a variable named v, so two reference solutions did not compile.
  const firstVersion=source=>source.replace(/\bnumber\b/g,'v');
  for(const problem of batches[0][1]) {
   const solution=problem.referenceSolution.find(s=>s.language==='Java').completeCode,start=problem.startCode.find(s=>s.language==='Java').initialCode;
   await Problem.updateOne({seedKey:problem.seedKey,'referenceSolution.completeCode':firstVersion(solution)},{$set:{'referenceSolution.$.completeCode':solution}});
   await Problem.updateOne({seedKey:problem.seedKey,'startCode.initialCode':firstVersion(start)},{$set:{'startCode.$.initialCode':start}});
  }
  await Migration.updateOne({_id:testUpgrade},{$set:{completedAt:new Date()}},{upsert:true});
 }
 return {added,total:await Problem.countDocuments({seedKey:{$in:seedKeys}})};
}
module.exports=installPracticeProblems;
