const {ExamQuestion}=require('../models/exam');
const banks={aptitude:require('../data/aptitudeBank'),gate:require('../data/gateBank')};
// "plan" is the number of questions taken from each topic for one mock.
const exams={
 aptitude:{title:'Aptitude',minutes:30,topics:{quant:'Quantitative aptitude',reasoning:'Logical reasoning',verbal:'Verbal ability'},plan:{quant:12,reasoning:10,verbal:8}},
 gate:{title:'GATE CS',minutes:70,topics:{programming:'Programming and data structures',algorithms:'Algorithms',os:'Operating systems',dbms:'Databases',networks:'Computer networks',toc:'Theory of computation',compiler:'Compiler design',digital:'Digital logic',coa:'Computer organisation',maths:'Engineering and discrete maths'},plan:{general:4,programming:3,algorithms:2,os:2,dbms:2,networks:2,toc:2,compiler:2,digital:2,coa:2,maths:2}},
};
const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;--i){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
async function bank(exam){
 const own=(await ExamQuestion.find({exam}).lean()).map(({_id,exam,topic,type,marks,prompt,code,options,answer,explanation})=>({id:String(_id),exam,topic,type,marks,prompt,...(code?{code}:{}),...(options?.length?{options}:{}),answer,explanation}));
 return [...banks[exam],...own];
}
// Unseen questions come first, then the ones seen longest ago. Questions that differ only in their numbers are kept apart when possible.
const family=q=>`${q.prompt||q.id}`.replace(/\d+/g,'').slice(0,45);
function pick(list,count,recent=[]){
 const at=new Map(recent.map((id,i)=>[id,i])),sorted=shuffle(list).sort((a,b)=>(at.get(a.id)??-1)-(at.get(b.id)??-1)),used=new Set(),first=[],rest=[];
 for(const q of sorted){const f=family(q);if(used.has(f))rest.push(q);else{used.add(f);first.push(q);}}
 return [...first,...rest].slice(0,count);
}
const given=(q,v)=>q.type==='mcq'?Number.isInteger(v)&&v>=0&&v<q.options.length:q.type==='msq'?Array.isArray(v)&&v.length>0&&v.length<=q.options.length&&new Set(v).size===v.length&&v.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length):typeof v==='number'&&Number.isFinite(v);
function isRight(q,v){if(!given(q,v))return false;if(q.type==='mcq')return v===q.answer;if(q.type==='msq')return v.length===q.answer.length&&v.every(i=>q.answer.includes(i));return v>=q.answer[0]-1e-9&&v<=q.answer[1]+1e-9;}
// GATE takes away a third of the marks for a wrong MCQ only. Aptitude has no negative marking.
const marksFor=(q,v,exam)=>!given(q,v)?0:isRight(q,v)?q.marks:exam==='gate'&&q.type==='mcq'?-q.marks/3:0;
const hideKey=({answer,explanation,...q})=>q;
// Checks a question written by an administrator. Returns a message when something is wrong.
function problemWith(q){
 const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
 if(!Object.hasOwn(exams,q?.exam||'')||!Object.hasOwn(exams[q.exam].topics,q.topic||''))return 'Choose an exam and a topic.';
 if(!['mcq','msq','nat'].includes(q.type)||![1,2].includes(q.marks))return 'Choose the question type and marks.';
 if(!text(q.prompt,2000)||!text(q.explanation,2000)||q.code!==undefined&&(typeof q.code!=='string'||q.code.length>3000))return 'Write the question and its explanation (up to 2000 characters each).';
 if(q.type==='nat')return Array.isArray(q.answer)&&q.answer.length===2&&q.answer.every(Number.isFinite)&&q.answer[0]<=q.answer[1]?null:'Give the lowest and highest accepted number.';
 if(!Array.isArray(q.options)||q.options.length!==4||!q.options.every(o=>text(o,300))||new Set(q.options.map(o=>o.trim())).size!==4)return 'Write four different options.';
 return given(q,q.answer)?null:'Mark the correct option.';
}
module.exports={exams,bank,pick,given,isRight,marksFor,hideKey,problemWith,shuffle};
