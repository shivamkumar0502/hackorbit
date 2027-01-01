const {test}=require('node:test'),assert=require('node:assert/strict');
const aptitude=require('../src/data/aptitudeBank'),gate=require('../src/data/gateBank'),s=require('../src/data/gateSolvers');
const {exams,isRight,marksFor,problemWith,pick}=require('../src/utils/exam'),{youtubeId}=require('../src/routes/problemVideos');
test('every built-in exam question is complete and has one clear key',()=>{
 const all=[...aptitude,...gate];assert.equal(new Set(all.map(q=>q.id)).size,all.length);
 for(const q of all){const {id,...rest}=q;assert.match(id,/^[a-f0-9]{16}$/);assert.equal(problemWith(rest),null,q.prompt);assert.ok(isRight(q,q.type==='nat'?(q.answer[0]+q.answer[1])/2:q.answer),q.prompt);assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(q)),q.prompt);if(q.type==='msq')assert.ok(q.answer.length<4);}
 for(const [id,e]of Object.entries(exams))for(const [t,n]of Object.entries(e.plan))if(t!=='general')assert.ok((id==='gate'?gate:aptitude).filter(q=>q.topic===t).length>=Math.max(10,n),`${id} ${t}`);
});
test('the solvers reproduce well-known textbook results',()=>{
 const refs=[1,2,3,4,1,2,5,1,2,3,4,5];assert.equal(s.pageFaults(refs,3,'FIFO'),9);assert.equal(s.pageFaults(refs,4,'FIFO'),10);assert.equal(s.pageFaults(refs,4,'LRU'),8);
 assert.equal(s.averageWait([[0,24],[0,3],[0,3]],'FCFS'),17);assert.equal(s.averageWait([[0,8],[1,4],[2,9],[3,5]],'SRTF'),6.5);assert.ok(Math.abs(s.averageWait([[0,24],[0,3],[0,3]],'RR',4)-17/3)<1e-9);
 assert.equal(s.seekDistance(53,[98,183,37,122,14,124,65,67],'SSTF'),236);assert.equal(s.matrixChain([30,35,15,5,10,20,25]),15125);assert.equal(s.huffman([45,13,12,16,9,5]),224);assert.equal(s.lcs('ABCBDAB','BDCABA'),4);
 assert.deepEqual(s.candidateKeys('ABC',[['AB','C'],['C','B']]),['AB','AC']);assert.equal(s.conflictSerializable('r1(x) w2(x) w1(x)'),false);assert.equal(s.crc('1101011011','10011'),'1110');assert.equal(s.minimalStates((x,c)=>(2*x+c)%4,x=>x===0),3);
});
test('GATE marking, multiple-select and numerical ranges',()=>{
 const mcq={type:'mcq',marks:2,options:['a','b','c','d'],answer:1},msq={type:'msq',marks:2,options:['a','b','c','d'],answer:[0,2]},nat={type:'nat',marks:1,answer:[1.6,1.7]};
 assert.equal(marksFor(mcq,1,'gate'),2);assert.equal(marksFor(mcq,0,'gate'),-2/3);assert.equal(marksFor(mcq,0,'aptitude'),0);assert.equal(marksFor(mcq,null,'gate'),0);assert.equal(marksFor(mcq,9,'gate'),0);
 assert.equal(marksFor(msq,[2,0],'gate'),2);assert.equal(marksFor(msq,[0],'gate'),0);assert.equal(marksFor(msq,[0,0],'gate'),0);assert.equal(marksFor(nat,1.65,'gate'),1);assert.equal(marksFor(nat,1.8,'gate'),0);
 const list=[{id:'a'},{id:'b'},{id:'c'}];assert.equal(pick(list,1,['a','c'])[0].id,'b');assert.equal(pick(list,1,['b','c','a'])[0].id,'b');
 const twins=pick([{id:'1',prompt:'What is f(5)?'},{id:'2',prompt:'What is f(6)?'},{id:'3',prompt:'Another question'}],2);assert.ok(twins.some(q=>q.id==='3'),'similar questions are kept apart');
});
test('only real YouTube links are accepted',()=>{
 for(const u of ['https://youtu.be/dQw4w9WgXcQ?si=x','https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5','https://m.youtube.com/shorts/dQw4w9WgXcQ','https://youtube.com/embed/dQw4w9WgXcQ'])assert.equal(youtubeId(u),'dQw4w9WgXcQ',u);
 for(const u of ['','dQw4w9WgXcQ','http://youtu.be/dQw4w9WgXcQ','https://youtube.com.evil.in/watch?v=dQw4w9WgXcQ','https://youtu.be/short','javascript:alert(1)',null])assert.equal(youtubeId(u),null,String(u));
});
const url=process.env.TEST_MONGO_URL;
test('exam practice, timed mocks, own questions and videos over HTTP',{skip:!url&&'Set TEST_MONGO_URL to a disposable database',timeout:120000},async()=>{
 const mongoose=require('mongoose');if(!/test/i.test(new URL(url).pathname))throw Error('TEST_MONGO_URL must name a test database.');
 process.env.JWT_KEY='test-key';const express=require('express'),app=express();app.use(express.json(),require('cookie-parser')());
 for(const [p,f]of [['auth','userauth'],['exams','exams'],['problem-videos','problemVideos']])app.use(`/api/${p}`,require(`../src/routes/${f}`));
 const User=require('../src/models/user'),Problem=require('../src/models/problem'),{ExamAttempt,ExamTopic}=require('../src/models/exam');
 const db=new URL(url);db.pathname='/hackorbit_exam_test';await mongoose.connect(db.href);await mongoose.connection.dropDatabase();await Promise.all(mongoose.modelNames().map(n=>mongoose.model(n).init()));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base=`http://127.0.0.1:${server.address().port}/api`;
 const call=async(method,path,cookie,body)=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})}),t=await r.text();let data=t;try{data=JSON.parse(t);}catch{}return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const signup=async n=>{const r=await call('POST','/auth/register',null,{firstName:n,emailId:`${n}@example.com`,password:'Strong@123'});assert.equal(r.status,201);return {cookie:r.cookie,id:r.data.user._id};};
 try{
  const asha=await signup('asha'),bina=await signup('bina'),boss=await signup('boss');await User.updateOne({_id:boss.id},{role:'admin'});
  assert.equal((await call('GET','/exams/gate')).status,401);assert.equal((await call('GET','/exams/__proto__',asha.cookie)).status,404);assert.equal((await call('GET','/exams/gate/topics/constructor',asha.cookie)).status,404);
  const over=(await call('GET','/exams/gate',asha.cookie)).data;assert.equal(over.topics.length,10);assert.equal(over.mockQuestions,25);assert.equal(over.active,null);
  // Topic practice
  const paper=(await call('GET','/exams/gate/topics/os',asha.cookie)).data;assert.equal(paper.questions.length,10);assert.ok(paper.questions.every(q=>!('answer'in q)&&!('explanation'in q)));
  const key=id=>[...gate,...aptitude].find(q=>q.id===id),right=q=>q.type==='nat'?q.answer[0]:q.answer;
  const checked=await call('POST','/exams/gate/topics/os',asha.cookie,{answers:paper.questions.map((q,i)=>({id:q.id,value:i<7?right(key(q.id)):null}))});assert.equal(checked.data.score,7);assert.ok(checked.data.results[0].explanation);
  const os=(await call('GET','/exams/gate',asha.cookie)).data.topics.find(t=>t.id==='os');assert.deepEqual([os.answered,os.correct],[7,7]);
  const next=(await call('GET','/exams/gate/topics/os',asha.cookie)).data.questions,seen=new Set(paper.questions.map(q=>q.id));assert.ok(next.filter(q=>!seen.has(q.id)).length>=2,'unseen questions come first');
  assert.equal((await call('POST','/exams/gate/topics/os',asha.cookie,{answers:[{id:paper.questions[0].id},{id:paper.questions[0].id}]})).status,400);
  // Mock
  const [one,two]=await Promise.all([call('POST','/exams/gate/mocks',asha.cookie),call('POST','/exams/gate/mocks',asha.cookie)]);assert.equal(String(one.data.id),String(two.data.id),'only one mock runs at a time');const id=one.data.id;
  const mock=(await call('GET',`/exams/mocks/${id}`,asha.cookie)).data;assert.equal(mock.questions.length,25);assert.equal(new Set(mock.questions.map(q=>q.id)).size,25);assert.ok(!JSON.stringify(mock.questions).includes('explanation')&&mock.questions.every(q=>!('answer'in q)));assert.equal(new Date(mock.endsAt)-new Date(mock.serverNow)>69*60000,true);
  assert.equal((await call('GET',`/exams/mocks/${id}`,bina.cookie)).status,404);assert.equal((await call('PUT',`/exams/mocks/${id}/answers`,bina.cookie,{answers:{}})).status,404);
  const mcq=mock.questions.filter(q=>q.type==='mcq'),bad=mcq[0],answers={[bad.id]:(right(key(bad.id))+1)%4,[mcq[1].id]:right(key(mcq[1].id)),junk:1};
  assert.equal((await call('PUT',`/exams/mocks/${id}/answers`,asha.cookie,{answers})).data.saved,2);assert.deepEqual((await call('GET',`/exams/mocks/${id}`,asha.cookie)).data.answers[mcq[1].id],answers[mcq[1].id]);
  const done=(await call('POST',`/exams/mocks/${id}/finish`,asha.cookie)).data;assert.equal(done.correct,1);assert.equal(done.wrong,1);assert.equal(done.skipped,23);assert.ok(Math.abs(done.score-(mcq[1].marks-bad.marks/3))<0.011);assert.ok(done.questions[0].explanation);assert.ok(done.topics.some(t=>t.name==='General aptitude'));
  assert.equal((await call('PUT',`/exams/mocks/${id}/answers`,asha.cookie,{answers})).status,409);const twice=(await call('POST',`/exams/mocks/${id}/finish`,asha.cookie)).data;assert.equal(twice.score,done.score);
  assert.equal((await ExamTopic.find({userId:asha.id}).lean()).reduce((a,t)=>a+t.answered,0),9,'finishing twice counts once');
  // A mock whose time is over ends by itself with the saved answers.
  const apt=(await call('POST','/exams/aptitude/mocks',asha.cookie)).data.id,running=(await call('GET',`/exams/mocks/${apt}`,asha.cookie)).data;assert.equal(running.questions.length,30);
  await call('PUT',`/exams/mocks/${apt}/answers`,asha.cookie,{answers:Object.fromEntries(running.questions.map(q=>[q.id,right(key(q.id))]))});await ExamAttempt.updateOne({_id:apt},{endsAt:new Date(Date.now()-60000)});
  const late=(await call('GET','/exams/aptitude',asha.cookie)).data;assert.equal(late.active,null);assert.equal(late.history[0].score,30);assert.equal(late.history[0].total,30);
  // Administrator questions
  const own={exam:'gate',topic:'toc',type:'mcq',marks:1,prompt:'My own question?',options:['a','b','c','d'],answer:2,explanation:'Because of c.'};
  assert.equal((await call('POST','/exams/questions',asha.cookie,own)).status,403);assert.equal((await call('GET','/exams/questions',asha.cookie)).status,403);
  for(const wrong of [{answer:4},{answer:undefined},{options:['a','a','b','c']},{topic:'x'},{marks:3},{explanation:''},{prompt:{$gt:''}},{type:'nat',answer:[2,1]}])assert.equal((await call('POST','/exams/questions',boss.cookie,{...own,...wrong})).status,400,JSON.stringify(wrong));
  const made=await call('POST','/exams/questions',boss.cookie,own);assert.equal(made.status,201);assert.equal((await call('GET','/exams/gate',asha.cookie)).data.topics.find(t=>t.id==='toc').total,gate.filter(q=>q.topic==='toc').length+1);assert.equal((await call('POST','/exams/gate/topics/toc',asha.cookie,{answers:[{id:made.data._id,value:2}]})).data.score,1);assert.equal((await call('DELETE',`/exams/questions/${made.data._id}`,boss.cookie)).status,200);
  // Videos
  const {insertedId}=await Problem.collection.insertOne({title:'Array Total',description:'Add the numbers.',difficulty:'easy',tags:'array',seedKey:'core-v1-array-total',visibleTestCases:[{input:'2\n1 2',output:'3',explanation:'1 + 2'}],referenceSolution:[{language:'C++',completeCode:'int main(){}'}]});
  assert.equal((await call('PUT',`/problem-videos/${insertedId}`,asha.cookie,{url:'https://youtu.be/dQw4w9WgXcQ'})).status,403);assert.equal((await call('PUT',`/problem-videos/${insertedId}`,boss.cookie,{url:'https://example.com'})).status,400);assert.equal((await call('PUT',`/problem-videos/${insertedId}`,boss.cookie,{url:'https://youtu.be/dQw4w9WgXcQ'})).status,200);
  assert.equal((await call('GET',`/problem-videos/${insertedId}`)).data.youtubeId,'dQw4w9WgXcQ');assert.equal((await call('GET','/problem-videos')).data[0].title,'Array Total');
  const script=(await call('GET',`/problem-videos/script/${insertedId}`,boss.cookie)).data;assert.equal(script.ready,true);assert.match(script.script,/Ek running total rakho/);assert.equal((await call('GET',`/problem-videos/script/${insertedId}`,asha.cookie)).status,403);
  assert.equal((await call('DELETE',`/problem-videos/${insertedId}`,boss.cookie)).status,200);assert.equal((await call('GET',`/problem-videos/${insertedId}`)).data,null);
  await User.findOneAndDelete({_id:asha.id});assert.equal(await ExamAttempt.countDocuments({userId:asha.id}),0);
 }finally{await mongoose.connection.dropDatabase();await mongoose.disconnect();await new Promise(r=>server.close(r));}
});
