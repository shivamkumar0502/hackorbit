// The HTTP flow needs a disposable MongoDB, as in memberFeatures.test.cjs: set TEST_MONGO_URL.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const {createHmac}=require('node:crypto');
const {outcome}=require('../src/routes/duels');
const {validSubscription}=require('../src/utils/push');
const {schemas,questions}=require('../src/data/sqlQuestions'),{runSql,sameResult}=require('../src/utils/sqlRunner'),quiz=require('../src/data/quizBank');
const at=s=>new Date(Date.UTC(2027,0,1,0,0,s));
test('a challenge is won by the earliest accepted submission, and waits for one still being judged',()=>{
 const duel={host:'h',guest:'g',startsAt:at(0),endsAt:at(1800)},s=(userId,status,t)=>({userId,status,createdAt:at(t)});
 assert.equal(outcome(duel,[s('h','accepted',90),s('g','accepted',60),s('g','wrong',30)],at(100)).winner,'guest');assert.equal(outcome(duel,[s('g','wrong',30)],at(100)).finished,false);
 const waiting=outcome(duel,[s('h','accepted',90),s('g','pending',60)],at(100));assert.equal(waiting.winner,null);assert.equal(waiting.finished,false);
 assert.equal(outcome(duel,[s('h','accepted',90),s('g','pending',95)],at(100)).winner,'host');const draw=outcome(duel,[],at(1801));assert.equal(draw.finished,true);assert.equal(draw.winner,null);
});
test('push addresses must belong to a browser push service',()=>{
 const keys={p256dh:'B'.repeat(87),auth:'a'.repeat(22)};
 for(const endpoint of ['https://fcm.googleapis.com/fcm/send/x','https://updates.push.services.mozilla.com/wpush/v2/x','https://web.push.apple.com/x'])assert.ok(validSubscription({endpoint,keys}),endpoint);
 for(const endpoint of ['http://fcm.googleapis.com/x','https://127.0.0.1/x','https://fcm.googleapis.com.evil.example/x','https://evilpush.apple.com.example/x','https://fcm.googleapis.com:8080/x','nope'])assert.ok(!validSubscription({endpoint,keys}),endpoint);
 assert.ok(!validSubscription({endpoint:'https://fcm.googleapis.com/x'}));
});
test('SQL answers run on both datasets and unsafe queries are stopped',{timeout:60000},async()=>{
 for(const q of questions){const sets=await runSql(schemas[q.schema].datasets,[q.answer]);assert.ok(sets.every(([r])=>!r.error&&r.rows.length),q.key);assert.ok(!sameResult(sets[0][0],sets[1][0],q.ordered),q.key);assert.ok(sets[0][0].columns.every(name=>/^[a-z_]+$/.test(name)),`${q.key}: column names must not reveal the query`);}
 const one=async sql=>(await runSql([schemas.office.datasets[0]],[sql]))[0][0];
 for(const sql of ['DELETE FROM employees','DELETE FROM employees RETURNING name','PRAGMA query_only=OFF','SELECT 1; SELECT 2','SELECT zeroblob(900000000)','SELEC 1',"ATTACH 'x' AS y"])assert.ok((await one(sql)).error,sql);
 await assert.rejects(runSql([schemas.office.datasets[0]],['WITH RECURSIVE t(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM t) SELECT COUNT(*) FROM t'],800),/too long/);
});
test('quiz questions have four different options and one valid answer',()=>{
 for(const s of Object.values(quiz)){assert.equal(s.questions.length,12);for(const q of s.questions){assert.equal(new Set(q.options).size,4,q.id);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation.length>20,q.id);}}
});
const url=process.env.TEST_MONGO_URL;
test('accounts, reminders, challenges, solutions, SQL, quiz, resume, assessment, classes and premium',{skip:!url&&'Set TEST_MONGO_URL to a disposable database',timeout:180000},async()=>{
 const mongoose=require('mongoose');if(!/test/i.test(new URL(url).pathname))throw Error('TEST_MONGO_URL must name a test database.');
 const mails=[],pushes=[],prompts=[];let google={},payment={},pushStatus=201;const original=Module._load;
 Module._load=function(id,parent,...args){
  const file=parent?.filename||'';
  if(id==='axios'&&/utils\/mailer/.test(file))return {post:async(to,body)=>{mails.push(body);return {data:{}};}};
  if(id==='axios'&&/routes\/billing/.test(file))return async({url:to,data})=>({data:to.endsWith('/orders')?{id:`order_${Math.random().toString(36).slice(2)}`,...data}:payment});
  if(id==='google-auth-library')return {OAuth2Client:class{async verifyIdToken({idToken,audience}){assert.equal(audience,'client-id');if(idToken!=='good')throw Error('bad');return {getPayload:()=>google};}}};
  if(id==='web-push'){const real=original.call(this,id,parent,...args);return {...real,generateVAPIDKeys:real.generateVAPIDKeys,sendNotification:async(s,body)=>{pushes.push(JSON.parse(body));if(pushStatus!==201)throw Object.assign(Error('gone'),{statusCode:pushStatus});}};}
  if(id==='@google/genai')return {GoogleGenAI:class{models={generateContent:async({contents})=>{prompts.push(contents);return {text:JSON.stringify({questions:Array.from({length:5},(_,i)=>({title:`R${i}`,prompt:'Why Redis?',checklist:['One']}))})};}};}};
  if(id==='../utils/problemUtility'&&/controllers\/userSubmission/.test(file))return {getLanguageById:l=>({python:71,javascript:63})[l],submitBatch:async list=>list.map(s=>({token:s.source_code.includes('WRONG')?'w':'a'})),submitToken:async t=>t.map(x=>({status_id:x==='w'?4:3,time:'0.01',memory:1}))};
  return original.call(this,id,parent,...args);
 };
 Object.assign(process.env,{JWT_KEY:'k',NODE_ENV:'test',GEMINI_KEY:'x',INTERVIEW_DAILY_LIMIT:'1',BREVO_API_KEY:'b',EMAIL_FROM:'a@example.com',GOOGLE_CLIENT_ID:'client-id'});
 for(const k of Object.keys(require.cache))if(/Backend\/src\/(routes|controllers|utils)\//.test(k))delete require.cache[k];
 const express=require('express'),app=express();app.use(express.json({verify:(req,res,b)=>{req.rawBody=b;}}),require('cookie-parser')());
 for(const [path,file]of [['auth','userauth'],['user','profile'],['problem','problemCreator'],['submission','submit'],['interview','interview'],['contest','contest'],...['reminders','duels','solutions','sql','quiz','classrooms','billing'].map(x=>[x,x])])app.use(`/api/${path}`,require(`../src/routes/${file}`));
 const User=require('../src/models/user'),Submission=require('../src/models/submission'),e=require('../src/models/engagement'),Session=require('../src/models/contestSession');
 await mongoose.connect(url);await mongoose.connection.dropDatabase();await Promise.all(mongoose.modelNames().map(n=>mongoose.model(n).init()));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base=`http://127.0.0.1:${server.address().port}/api`;
 async function call(method,path,body,cookie,headers={}){const form=body instanceof FormData,r=await fetch(base+path,{method,headers:{...(form?{}:{'Content-Type':'application/json'}),...(cookie?{cookie}:{}),...headers},...(body?{body:form?body:typeof body==='string'?body:JSON.stringify(body)}:{})});const t=await r.text();let data;try{data=JSON.parse(t);}catch{data=t;}return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0],raw:r.headers.get('set-cookie')};}
 const pass='Strong@123',signup=async n=>{const r=await call('POST','/auth/register',{firstName:n,emailId:`${n}@example.com`,password:pass,role:'admin',premiumUntil:'2099-01-01',emailVerified:true});assert.equal(r.status,201);return {cookie:r.cookie,id:r.data.user._id,raw:r.raw,user:r.data.user};};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  // Accounts
  const asha=await signup('Asha'),bina=await signup('Bina'),teacher=await signup('Meena');assert.equal(asha.user.role,'user');assert.equal((await User.findById(asha.id)).premiumUntil,undefined);assert.equal((await User.findById(asha.id)).emailVerified,false);assert.match(asha.raw,/Max-Age=604800/);
  const login=(emailId,password)=>call('POST','/auth/login',{emailId,password});
  for(let i=0;i<8;i++)assert.equal((await login('bina@example.com','nope')).status,401);await wait(150);assert.equal((await login('bina@example.com',pass)).status,429);assert.equal((await login('asha@example.com',pass)).status,201);
  assert.deepEqual((await call('GET','/auth/config')).data,{googleClientId:'client-id',passwordReset:true});
  const known=await call('POST','/auth/forgot-password',{emailId:'asha@example.com'}),unknown=await call('POST','/auth/forgot-password',{emailId:'nobody@example.com'});assert.deepEqual(known.data,unknown.data);await wait(400);assert.equal(mails.length,1);
  const token=mails[0].textContent.match(/reset-password#([a-f0-9]{64})/)[1];assert.equal(await mongoose.connection.collection('passwordresets').countDocuments({_id:token}),0,'only a hash is stored');
  assert.equal((await call('POST','/auth/reset-password',{token,password:'weak'})).status,400);assert.equal((await call('POST','/auth/reset-password',{token:{$ne:1},password:pass})).status,400);await wait(1100);
  const reset=await call('POST','/auth/reset-password',{token,password:'Newer@1234'});assert.equal(reset.status,200);assert.equal((await call('GET','/auth/check',null,asha.cookie)).status,401,'old sessions end');asha.cookie=reset.cookie;assert.equal((await call('GET','/auth/check',null,asha.cookie)).status,200);
  assert.equal((await call('POST','/auth/reset-password',{token,password:'Again@12345'})).status,400);assert.equal((await login('asha@example.com','Newer@1234')).status,201);
  await wait(1100);const changed=await call('POST','/user/change-password',{oldPassword:'Newer@1234',newPassword:'Third@1234'},asha.cookie);assert.equal(changed.status,200);assert.equal((await call('GET','/auth/check',null,asha.cookie)).status,401);asha.cookie=changed.cookie;
  // Google
  const goog=credential=>call('POST','/auth/google',{credential});assert.equal((await goog('bad')).status,401);google={sub:'g1',email:'New@Example.com',email_verified:false,given_name:'Jo'};assert.equal((await goog('good')).status,401);
  google.email_verified=true;const fresh=await goog('good');assert.equal(fresh.status,201);assert.equal(fresh.data.user.firstName,'new');assert.equal((await goog('good')).data.user._id,fresh.data.user._id);
  google={sub:'g2',email:'meena@example.com',email_verified:true,given_name:'Meena'};const oldTeacher=teacher.cookie;await wait(1100);const linked=await goog('good');assert.equal(linked.data.user._id,teacher.id);assert.equal((await call('GET','/auth/check',null,oldTeacher)).status,401,'an unproven owner loses access');assert.equal((await login('meena@example.com',pass)).status,401);teacher.cookie=linked.cookie;
  google={sub:'g3',email:'asha@example.com',email_verified:true};await goog('good');assert.equal((await login('asha@example.com','Third@1234')).status,201,'a proven password keeps working');google.sub='other';assert.equal((await goog('good')).status,409);
  // Problems and Python
  await User.updateOne({_id:teacher.id},{$set:{role:'admin'}});await require('../src/services/installPracticeProblems')();await User.updateOne({_id:teacher.id},{$set:{role:'user'}});
  const list=(await call('GET','/problem/getAllProblem')).data,move=list.find(p=>p.title==='Stable Zero Compaction');
  assert.match((await call('GET',`/problem/problemById/${move._id}`)).data.startCode.find(s=>s.language==='Python').initialCode,/def moveZeros/);
  const submit=(who,id,code='ok',language='python')=>call('POST',`/submission/submit/${id}`,{code,language},who.cookie);const first=await submit(asha,move._id);assert.equal(first.data.accepted,true);assert.equal((await Submission.findById(first.data.submissionId)).language,'python');
  // Reminders
  const keys={p256dh:'B'.repeat(87),auth:'a'.repeat(22)};assert.equal((await call('POST','/reminders',{endpoint:'https://localhost/x',keys},bina.cookie)).status,400);
  for(const [who,n]of [[bina,1],[asha,2]])assert.equal((await call('POST','/reminders',{endpoint:`https://fcm.googleapis.com/fcm/send/${n}`,keys},who.cookie)).status,201);assert.equal((await call('GET','/reminders',null,bina.cookie)).data.devices,1);
  const RealDate=Date,evening=Date.parse('2027-06-01T14:00:00Z');const fake=t=>{global.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[t]));}static now(){return t;}};};
  await e.PushSubscription.updateMany({},{$set:{updatedAt:new Date()}});
  try{fake(evening-6*3600000);assert.match((await call('POST','/reminders/run')).data.skipped,/6 PM/);fake(evening);await Submission.collection.updateMany({userId:new mongoose.Types.ObjectId(asha.id)},{$set:{createdAt:new RealDate(evening-3600000)}});assert.equal((await call('POST','/reminders/run')).data.sent,1,'members who practised today are not reminded');assert.match((await call('POST','/reminders/run')).data.skipped,/Already/);}finally{global.Date=RealDate;}
  assert.equal(pushes.length,1);await e.ReminderRun.deleteMany({});pushStatus=410;try{fake(evening+86400000);assert.equal((await call('POST','/reminders/run')).data.sent,0);}finally{global.Date=RealDate;}assert.equal(await e.PushSubscription.countDocuments({}),0,'expired devices are removed');
  await Submission.collection.updateMany({},{$set:{createdAt:new Date()}});
  // Challenge
  const duel=(await call('POST','/duels',{difficulty:'easy'},asha.cookie)).data,path=`/duels/${duel.invite}`;assert.equal(duel.state,'waiting');assert.equal((await call('POST',`${path}/join`,{},asha.cookie)).status,409);
  const joined=await call('POST',`${path}/join`,{},bina.cookie);assert.equal(joined.data.state,'starting');assert.equal(joined.data.problem,undefined,'the problem stays hidden until the start');assert.equal((await call('POST',`${path}/join`,{},teacher.cookie)).status,409);assert.equal((await call('GET',path,null,teacher.cookie)).status,403);
  const stored=await e.Duel.findOne({invite:duel.invite});assert.notEqual(String(stored.problemId),move._id,'solved problems are avoided');await e.Duel.updateOne({_id:stored._id},{$set:{startsAt:new Date(Date.now()-1000)}});
  await submit(asha,stored.problemId,'WRONG');await submit(bina,stored.problemId);const ended=(await call('GET',path,null,asha.cookie)).data;assert.equal(ended.state,'finished');assert.equal(ended.winner,'guest');assert.equal(ended.host.wrong,1);
  // Community solutions
  const share={submissionId:first.data.submissionId,title:'Two pointers',body:'Write nonzero values first, then fill zeros.'};
  assert.equal((await call('PUT',`/solutions/${move._id}`,share,bina.cookie)).status,403);assert.equal((await call('PUT',`/solutions/${move._id}`,share,asha.cookie)).status,201);let posts=(await call('GET',`/solutions/${move._id}`,null,bina.cookie)).data.solutions;assert.equal(posts.length,1);assert.equal(posts[0].author,undefined);
  assert.equal((await call('POST',`/solutions/${posts[0]._id}/vote`,{up:true},asha.cookie)).status,404);await call('POST',`/solutions/${posts[0]._id}/vote`,{up:true},bina.cookie);assert.equal((await call('POST',`/solutions/${posts[0]._id}/vote`,{up:true},bina.cookie)).data.score,1);assert.equal((await call('GET',`/solutions/${move._id}`,null,bina.cookie)).data.solutions[0].voted,true);assert.equal((await call('DELETE',`/solutions/${posts[0]._id}`,null,bina.cookie)).status,404);
  // SQL
  const q=(await call('GET','/sql/second-salary',null,asha.cookie)).data;assert.equal(q.answer,undefined);assert.equal(q.tables.length,2);assert.deepEqual(q.expected.rows,[[70000]]);
  const sql=(text,submitting)=>call('POST','/sql/second-salary',{sql:text,submit:submitting},asha.cookie);assert.equal((await sql('SELECT 70000')).data.sampleOk,true);assert.match((await sql('SELECT 70000',true)).data.message,/hidden/);assert.equal((await sql('SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1',true)).data.correct,true);assert.equal((await call('GET','/sql',null,asha.cookie)).data.filter(x=>x.solved).length,1);
  // Quiz
  const paper=(await call('GET','/quiz/os',null,asha.cookie)).data;assert.equal(paper.questions.length,10);assert.ok(!JSON.stringify(paper).includes('explanation'));const right=paper.questions.map(x=>({id:x.id,choice:quiz.os.questions.find(y=>y.id===x.id).answer}));
  assert.equal((await call('POST','/quiz/os',{answers:right},asha.cookie)).data.score,10);assert.equal((await call('POST','/quiz/os',{answers:right.map(a=>({...a,choice:-1}))},asha.cookie)).data.best,10);assert.equal((await call('POST','/quiz/os',{answers:right.slice(1)},asha.cookie)).status,400);assert.equal((await call('GET','/quiz/__proto__',null,asha.cookie)).status,404);
  // Resume
  const resume='Built an order service with Node and Redis caching for a college canteen. '.repeat(4);assert.equal((await call('POST','/interview/resume',{text:'short'},asha.cookie)).status,400);
  const talk=await call('POST','/interview/resume',{text:resume},asha.cookie);assert.equal(talk.data.mode,'ai');assert.equal(talk.data.config.round,'Resume');assert.match(prompts.at(-1),/canteen/);assert.ok(!JSON.stringify(talk.data).includes('canteen'),'the resume is not stored');
  const again=await call('POST','/interview/generate',{},asha.cookie);assert.equal(again.data.mode,'guided');assert.match(again.data.notice,/tomorrow/);
  const line=resume.slice(0,200),stream=`BT /F1 9 Tf 20 700 Td (${line}) Tj ET`;const pdf=`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 900 800]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${stream.length}>>stream\n${stream}\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>`;
  const form=new FormData();form.append('resume',new Blob([pdf],{type:'application/pdf'}),'cv.pdf');const uploaded=await call('POST','/interview/resume',form,bina.cookie);assert.equal(uploaded.status,201,JSON.stringify(uploaded.data));assert.match(prompts.at(-1),/Redis caching/);const fake2=new FormData();fake2.append('resume',new Blob(['hello']),'cv.pdf');assert.equal((await call('POST','/interview/resume',fake2,bina.cookie)).status,400);
  // Company assessment
  assert.equal((await call('POST','/contest/start',{company:'nope'},asha.cookie)).status,400);const oa=(await call('POST','/contest/start',{company:'google'},asha.cookie)).data;assert.equal(oa.company,'Google');assert.equal(oa.problems.length,3);assert.equal(oa.assessment,undefined);assert.equal(new Date(oa.endsAt)-new Date(oa.startedAt),90*60000);
  await submit(asha,oa.problems[0].id,'WRONG');await submit(asha,oa.problems[0].id);const done=(await call('POST',`/contest/${oa.id}/finish`,{},asha.cookie)).data;assert.equal(done.assessment.problems[0].attempts,2);assert.equal(done.assessment.problems[0].solvedInMinutes,1);assert.ok(done.assessment.score>0&&done.assessment.score<100);assert.equal(done.assessment.advice.length,2);await Session.deleteMany({});
  // Classes
  const room=(await call('POST','/classrooms',{name:'CSE 2nd year',college:'NIT Sikkim'},teacher.cookie)).data;assert.equal((await call('POST','/classrooms/join',{code:'WRONG234'},asha.cookie)).status,404);assert.equal((await call('POST','/classrooms/join',{code:room.code.toLowerCase()},asha.cookie)).status,201);await call('POST','/classrooms/join',{code:room.code},bina.cookie);
  const view=(await call('GET',`/classrooms/${room.id}`,null,teacher.cookie)).data;assert.equal(view.students.length,2);assert.equal(view.students[0].name,'Asha');assert.ok(view.students[0].thisWeek>=1);assert.ok(!JSON.stringify(view).includes('@example.com')&&!JSON.stringify(view).includes(asha.id));assert.equal((await call('GET',`/classrooms/${room.id}`,null,asha.cookie)).status,404);
  await call('DELETE',`/classrooms/${room.id}/students/${view.students[0].id}`,null,bina.cookie);assert.equal(await e.Student.countDocuments({}),2);await call('POST',`/classrooms/${room.id}/leave`,{},asha.cookie);assert.equal(await e.Student.countDocuments({}),1);
  // Premium is off until it is configured
  assert.equal((await call('GET','/billing',null,bina.cookie)).data.available,false);assert.equal((await call('POST','/billing/order',{},bina.cookie)).status,503);
  Object.assign(process.env,{RAZORPAY_KEY_ID:'rzp_test_1',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'hook',PREMIUM_PRICE_INR:'99'});
  const sign=(text,secret)=>createHmac('sha256',secret).update(text).digest('hex'),order=(await call('POST','/billing/order',{amount:1},bina.cookie)).data;assert.equal(order.amount,9900);assert.ok(!JSON.stringify(order).includes('secret'));
  const verify=(who,signature)=>call('POST','/billing/verify',{orderId:order.orderId,paymentId:'pay_12345',signature},who.cookie),good=sign(`${order.orderId}|pay_12345`,'secret');assert.equal((await verify(bina,'0'.repeat(64))).status,400);assert.equal((await verify(asha,good)).status,404);
  payment={order_id:order.orderId,amount:100,currency:'INR',status:'captured'};assert.equal((await verify(bina,good)).status,400);payment.amount=9900;payment.status='authorized';assert.equal((await verify(bina,good)).status,202);payment.status='captured';
  const paid=await verify(bina,good);assert.equal(paid.data.premium,true);assert.equal((await verify(bina,good)).data.until,paid.data.until,'a repeat does not add days');
  const event=id=>JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_2',order_id:id,amount:9900,currency:'INR',status:'captured'}}}}),hook=(body,key='hook')=>call('POST','/billing/webhook',body,null,{'x-razorpay-signature':sign(body,key)});
  await hook(event(order.orderId));assert.equal(+(await User.findById(bina.id)).premiumUntil,+new Date(paid.data.until));const second=(await call('POST','/billing/order',{},bina.cookie)).data;assert.equal((await hook(event(second.orderId),'wrong')).status,401);await hook(event(second.orderId));await hook(event(second.orderId));
  assert.equal(Math.round((+(await User.findById(bina.id)).premiumUntil-Date.now())/86400000),60);assert.equal((await call('POST','/interview/resume',{text:resume},bina.cookie)).data.mode,'ai','premium raises the limit');
  // Account deletion
  await call('DELETE','/auth/deleteProfile',null,asha.cookie);assert.equal(await e.CommunitySolution.countDocuments({}),0);assert.equal(await e.SqlSolve.countDocuments({}),0);assert.equal(await e.Duel.countDocuments({}),0);await call('DELETE','/auth/deleteProfile',null,teacher.cookie);assert.equal(await e.Classroom.countDocuments({}),0);assert.equal(await e.Student.countDocuments({}),0);assert.equal(await e.Payment.countDocuments({}),2);
 }finally{Module._load=original;await new Promise(r=>server.close(r));await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
