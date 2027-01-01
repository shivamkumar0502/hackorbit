// Pure checks always run. The HTTP flow needs a disposable MongoDB:
// TEST_MONGO_URL=mongodb://127.0.0.1:27017/hackorbit_test npm test   (that database is dropped)
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const {collegeKey,weekStart,rankMembers}=require('../src/utils/community');
const {weakTopics,weaknessQuestions}=require('../src/utils/weakness');
test('college names with different spelling share one leaderboard',()=>{
 assert.equal(collegeKey('NIT Sikkim'),collegeKey('  National Institute of Technology, Sikkim '));assert.notEqual(collegeKey('NIT Sikkim'),collegeKey('NIT Patna'));assert.equal(collegeKey(undefined),'');
});
test('weeks start on Monday in India and only first solves count',()=>{
 assert.equal(weekStart(new Date('2027-01-01T05:00:00Z')).toISOString(),'2026-12-27T18:30:00.000Z');
 assert.equal(weekStart(new Date('2027-01-03T18:30:00Z')).toISOString(),'2027-01-03T18:30:00.000Z');
 assert.equal(weekStart(new Date('2027-01-03T18:29:59Z')).toISOString(),'2026-12-27T18:30:00.000Z');
 const members=[{userId:'a',displayName:'Asha'},{userId:'b',displayName:'Bina'},{userId:'c',displayName:'Chetan'}],levels=new Map([['1','easy'],['2','hard'],['3','easy']]);
 const firsts=[{userId:'a',problemId:'1',at:'2026-12-01'},{userId:'a',problemId:'2',at:'2026-12-30'},{userId:'b',problemId:'1',at:'2026-12-30'},{userId:'c',problemId:'3',at:'2026-12-30'},{userId:'x',problemId:'2',at:'2026-12-30'},{userId:'b',problemId:'deleted',at:'2026-12-30'}];
 assert.deepEqual(rankMembers(members,firsts,levels).map(r=>[r.name,r.points,r.rank]),[['Asha',40,1],['Bina',10,2],['Chetan',10,2]]);
 assert.equal(rankMembers(members,firsts,levels,new Date('2026-12-28'))[0].points,30);
});
test('weak topics come only from incorrect answers and always give five questions',()=>{
 const problems=[{_id:'1',title:'Routes',tags:'graph',difficulty:'easy'},{_id:'2',title:'Coins',tags:'dp',difficulty:'easy'},{_id:'3',title:'Total',tags:'array',difficulty:'easy'}];
 assert.deepEqual(weakTopics(problems,[{problemId:'3',status:'accepted'}]),[]);
 const weak=weakTopics(problems,[{problemId:'2',status:'wrong'},{problemId:'1',status:'wrong'},{problemId:'1',status:'wrong'},{problemId:'3',status:'accepted'}]);
 assert.deepEqual(weak.map(t=>[t.topic,t.wrong,t.missed[0]]),[['graph',2,'Routes'],['dp',1,'Coins']]);
 for(const set of [weak,weak.slice(0,1)]){const q=weaknessQuestions(set);assert.equal(q.length,5);assert.ok(q.every(x=>x.title&&x.prompt&&x.checklist.length===3));}
});
const url=process.env.TEST_MONGO_URL;
test('guest reading, saved problems, leaderboard, private contests, certificates, AI review and weakness interview',{skip:!url&&'Set TEST_MONGO_URL to a disposable database',timeout:120000},async()=>{
 const mongoose=require('mongoose');if(!/test/i.test(new URL(url).pathname))throw Error('TEST_MONGO_URL must name a test database.');
 let prompts=[],aiFails=false;const original=Module._load;
 Module._load=function(id,parent,...args){
  if(id==='@google/genai')return {GoogleGenAI:class{models={generateContent:async({contents})=>{prompts.push(contents);if(aiFails)throw Object.assign(Error('down'),{status:500});return {text:JSON.stringify(/reviewing/.test(contents)?{summary:'Adds each value once.',timeComplexity:'O(n)',spaceComplexity:'O(1)',strengths:['Clear loop'],improvements:['Use a clearer name'],betterApproach:'Already optimal.'}:{questions:Array.from({length:5},(_,i)=>({title:`Q${i}`,prompt:'Explain.',checklist:['One']}))})};}};}};
  if(id==='../utils/problemUtility'&&/controllers\/userSubmission/.test(parent?.filename||''))return {getLanguageById:()=>63,submitBatch:async list=>list.map(s=>({token:s.source_code.includes('WRONG')?'w':'a'})),submitToken:async tokens=>tokens.map(t=>({status_id:t==='w'?4:3,time:'0.01',memory:100}))};
  return original.call(this,id,parent,...args);
 };
 Object.assign(process.env,{JWT_KEY:'test-key',GEMINI_KEY:'test',AI_DAILY_LIMIT:'2',NODE_ENV:'test'});
 const express=require('express'),app=express();app.use(express.json(),require('cookie-parser')());
 for(const [path,file]of [['auth','userauth'],['user','profile'],['problem','problemCreator'],['submission','submit'],['ai','aiChatting'],['interview','interview'],['practice','practiceGrowth'],['events','events'],['community','community']])app.use(`/api/${path}`,require(`../src/routes/${file}`));
 app.get('/api/sitemap.xml',require('../src/controllers/sitemap'));Module._load=original;
 const User=require('../src/models/user'),Problem=require('../src/models/problem'),Submission=require('../src/models/submission'),{Event,Entry}=require('../src/models/growth'),{Member,Certificate,AiUsage}=require('../src/models/community');
 await mongoose.connect(url);await mongoose.connection.dropDatabase();await Promise.all([User,Problem,Submission,Event,Entry,Member,Certificate,AiUsage].map(m=>m.init()));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base=`http://127.0.0.1:${server.address().port}/api`;
 async function call(method,path,body,cookie){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});const t=await r.text();let data;try{data=JSON.parse(t);}catch{data=t;}return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 const signup=async n=>{const r=await call('POST','/auth/register',{firstName:n,emailId:`${n}@example.com`.toLowerCase(),password:'Strong@123'});assert.equal(r.status,201,JSON.stringify(r.data));return {cookie:r.cookie,id:r.data.user._id};};
 try{
  const admin=await signup('Admin');await User.updateOne({_id:admin.id},{$set:{role:'admin'}});
  const install=require('../src/services/installPracticeProblems');assert.equal((await install()).added,70);
  // An older install: fewer hidden tests and the Java wrapper that did not compile.
  const groups=await Problem.findOne({seedKey:'core-v1-components'}),full=groups.hiddenTestCases.length,java=groups.referenceSolution.find(s=>s.language==='Java'),good=java.completeCode;
  java.completeCode=good.replace(/\bnumber\b/g,'v');groups.hiddenTestCases=groups.hiddenTestCases.slice(0,2);await groups.save();
  await mongoose.connection.collection('platformmigrations').deleteOne({_id:'extra-hidden-tests-v1'});await install();
  const repaired=await Problem.findOne({seedKey:'core-v1-components'}).lean();assert.equal(repaired.hiddenTestCases.length,full);assert.equal(repaired.referenceSolution.find(s=>s.language==='Java').completeCode,good);
  const [asha,bina,outsider]=[await signup('Asha'),await signup('Bina'),await signup('Omkar')];
  // Guests
  const list=await call('GET','/problem/getAllProblem');assert.equal(list.status,200);assert.equal(list.data.length,70);
  const total=list.data.find(p=>p.title==='Array Total'),move=list.data.find(p=>p.title==='Stable Zero Compaction');
  const guest=await call('GET',`/problem/problemById/${move._id}`);assert.equal(guest.status,200);assert.ok(guest.data.startCode.length);
  for(const field of ['referenceSolution','solutionSteps','hiddenTestCases','driverCode'])assert.equal(guest.data[field],undefined,field);
  assert.ok((await call('GET',`/problem/problemById/${move._id}`,null,asha.cookie)).data.referenceSolution.length);
  assert.equal((await call('GET',`/problem/problemById/${move._id}`,null,'token=broken')).data.referenceSolution,undefined);
  for(const [m,p]of [['POST',`/submission/run/${move._id}`],['POST',`/submission/submit/${move._id}`],['GET','/problem/saved'],['GET','/community/leaderboard'],['POST','/ai/review'],['GET',`/practice/hints/${move._id}`]])assert.equal((await call(m,p,m==='POST'?{}:null)).status,401,p);
  assert.match((await call('GET','/sitemap.xml')).data,new RegExp(`/problem/${move._id}</loc>`));
  // Saved problems
  assert.equal((await call('PUT',`/problem/saved/${move._id}`,{saved:true},asha.cookie)).status,200);
  assert.deepEqual((await call('POST','/problem/saved/import',{ids:[total._id,move._id,'junk','f'.repeat(24),{$ne:1}]},asha.cookie)).data.sort(),[total._id,move._id].sort());
  await call('PUT',`/problem/saved/${move._id}`,{saved:false},asha.cookie);assert.deepEqual((await call('GET','/problem/saved',null,asha.cookie)).data,[total._id]);assert.deepEqual((await call('GET','/problem/saved',null,bina.cookie)).data,[]);
  // Two members solve the same problem
  const submit=(who,problem,code='ok')=>call('POST',`/submission/submit/${problem._id}`,{code,language:'javascript'},who.cookie);
  const first=await submit(asha,total);assert.equal(first.data.accepted,true);assert.ok(first.data.submissionId);assert.equal((await submit(bina,total)).data.accepted,true);await submit(asha,move);
  // Leaderboard is opt-in
  assert.deepEqual((await call('GET','/community/leaderboard',null,bina.cookie)).data.rows,[]);
  await call('PUT','/community/member',{displayName:'Asha K',college:'NIT Sikkim'},asha.cookie);await call('PUT','/community/member',{displayName:'Bina',college:'National Institute of Technology Sikkim'},bina.cookie);
  let board=(await call('GET','/community/leaderboard',null,bina.cookie)).data;assert.deepEqual(board.rows.map(r=>[r.name,r.points,r.rank,r.isYou]),[['Asha K',20,1,false],['Bina',10,2,true]]);assert.ok(!JSON.stringify(board).includes(asha.id));
  assert.deepEqual(board.colleges,[{name:'NIT Sikkim',members:2}]);assert.equal((await call('GET','/community/leaderboard?college=nit%20patna',null,bina.cookie)).data.rows.length,0);
  await Submission.collection.updateMany({userId:new mongoose.Types.ObjectId(asha.id)},{$set:{createdAt:new Date('2026-01-01')}});await call('PUT','/community/member',{displayName:'Bina',college:'NIT Sikkim'},bina.cookie);
  assert.deepEqual((await call('GET','/community/leaderboard',null,bina.cookie)).data.rows.map(r=>r.name),['Bina']);assert.equal((await call('GET','/community/leaderboard?period=all',null,bina.cookie)).data.rows.length,2);
  await call('DELETE','/community/member',null,asha.cookie);assert.equal((await call('GET','/community/leaderboard?period=all',null,bina.cookie)).data.rows.length,1);
  // Private contest
  const plan={title:'NIT Sikkim Code Night',college:'NIT Sikkim',startsAt:new Date(Date.now()+120000).toISOString(),minutes:30,problemIds:[total._id,move._id]};
  assert.equal((await call('POST','/events',plan,asha.cookie)).status,403);
  const made=await call('POST','/events',{...plan,private:true},asha.cookie);assert.equal(made.status,201);const path=`/events/${made.data.id}`,invite=made.data.invite;assert.match(invite,/^[a-f0-9]{32}$/);
  assert.equal((await call('GET',path,null,bina.cookie)).status,404);assert.equal((await call('GET',`${path}?invite[$ne]=x`,null,bina.cookie)).status,404);assert.equal((await call('POST',`${path}/join`,{invite:{$ne:null}},bina.cookie)).status,404);
  const seen=await call('GET',`${path}?invite=${invite}`,null,bina.cookie);assert.equal(seen.status,200);assert.equal(seen.data.invite,undefined);assert.deepEqual(seen.data.problems,[]);
  assert.equal((await call('POST',`${path}/join`,{},asha.cookie)).status,409);assert.equal((await call('POST',`${path}/join`,{invite},bina.cookie)).status,200);assert.equal((await call('GET',path,null,bina.cookie)).status,200);
  assert.equal((await call('GET','/events',null,outsider.cookie)).data.length,0);assert.equal((await call('GET','/events',null,bina.cookie)).data.length,1);assert.equal((await call('GET',path,null,asha.cookie)).data.invite,invite);
  await call('POST','/events',{...plan,private:true},asha.cookie);await call('POST','/events',{...plan,private:true},asha.cookie);assert.equal((await call('POST','/events',{...plan,private:true},asha.cookie)).status,429);
  await Event.updateOne({_id:made.data.id},{$set:{startsAt:new Date(Date.now()-3600000),endsAt:new Date(Date.now()+60000)}});await Entry.updateMany({},{$set:{joinedAt:new Date(Date.now()-3600000)}});await submit(bina,move);
  assert.equal((await call('POST',`${path}/certificate`,{},bina.cookie)).status,409);await Event.updateOne({_id:made.data.id},{$set:{endsAt:new Date(Date.now()-121000)}});
  await Submission.collection.updateMany({userId:new mongoose.Types.ObjectId(bina.id)},{$set:{createdAt:new Date(Date.now()-600000)}});
  const issued=await call('POST',`${path}/certificate`,{},bina.cookie);assert.equal(issued.status,201,JSON.stringify(issued.data));assert.equal((await call('POST',`${path}/certificate`,{},bina.cookie)).data.code,issued.data.code);assert.equal((await call('POST',`${path}/certificate`,{},outsider.cookie)).status,404);
  const shown=(await call('GET',`/community/certificate/${issued.data.code}`)).data;assert.deepEqual([shown.name,shown.rank,shown.solved,shown.organizer],['Bina',1,2,'Asha']);assert.equal(shown.userId,undefined);assert.equal((await call('GET','/community/certificate/none')).status,404);
  // AI review
  const review=(who,submissionId,language)=>call('POST','/ai/review',{submissionId,language},who.cookie);
  assert.equal((await review(bina,first.data.submissionId)).status,404);const wrong=await submit(asha,move,'WRONG');assert.equal((await review(asha,wrong.data.submissionId)).status,409);
  prompts=[];assert.equal((await review(asha,first.data.submissionId)).data.timeComplexity,'O(n)');await review(asha,first.data.submissionId);assert.equal(prompts.length,1,'stored review is reused');
  await review(asha,first.data.submissionId,'hinglish');assert.match(prompts[1],/Hinglish/);const third=await submit(asha,total);assert.equal((await review(asha,third.data.submissionId)).status,429);
  aiFails=true;const other=await submit(bina,total);assert.equal((await review(bina,other.data.submissionId)).status,503);aiFails=false;
  // Hinglish notes
  const hints=(await call('GET',`/practice/hints/${move._id}`,null,asha.cookie)).data;assert.equal(hints.hinglish.length,2);assert.ok((await call('GET',`/practice/explain/${move._id}`,null,asha.cookie)).data.hinglish.length>50);
  // Weakness interview
  assert.equal((await call('POST','/interview/generate',{focus:'weakness'},outsider.cookie)).status,422);assert.deepEqual((await call('GET','/interview/weakness',null,asha.cookie)).data.topics.map(t=>t.topic),['array']);
  prompts=[];const ai=await call('POST','/interview/generate',{focus:'weakness',round:'Behavioral'},asha.cookie);assert.equal(ai.data.mode,'ai');assert.equal(ai.data.config.round,'DSA');assert.deepEqual(ai.data.config.focus,['Arrays']);assert.match(prompts[0],/Arrays \(Stable Zero Compaction\)/);
  const guided=await call('POST','/interview/generate',{focus:'weakness',mode:'guided'},asha.cookie);assert.equal(guided.data.questions.length,5);assert.match(guided.data.questions[1].prompt,/Stable Zero Compaction/);
  // Leaving removes personal records
  await call('DELETE','/auth/deleteProfile',null,bina.cookie);assert.equal(await Member.countDocuments({}),0);assert.equal(await Certificate.countDocuments({}),0);
 }finally{await new Promise(r=>server.close(r));await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
