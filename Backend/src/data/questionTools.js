// Builds exam questions. Write the correct MCQ option first; options are shuffled once, always the same way.
const {createHash}=require('node:crypto');
const hash=text=>createHash('sha256').update(text).digest('hex');
const makeId=(exam,prompt,code='',first='')=>hash(`${exam}|${prompt}|${code}|${first}`).slice(0,16);
const shuffled=(id,options)=>options.map((value,i)=>({value,i,key:hash(`${id}:${i}`)})).sort((a,b)=>a.key<b.key?-1:1);
function builder(exam,topic,list){
 const add=q=>{const id=makeId(exam,q.prompt,q.code,q.options?.[0]);list.push({id,exam,topic,...q,...(q.type==='nat'?{}:place(id,q))});};
 const place=(id,q)=>{const order=shuffled(id,q.options);return {options:order.map(o=>o.value),answer:q.type==='mcq'?order.findIndex(o=>o.i===0):order.map((o,n)=>q.answer.includes(o.i)?n:-1).filter(n=>n>=0)};};
 return {
  mcq:(marks,prompt,options,explanation,code)=>add({type:'mcq',marks,prompt,options:options.map(String),explanation,...(code?{code}:{})}),
  // Each MSQ option is [text, isCorrect].
  msq:(marks,prompt,options,explanation)=>add({type:'msq',marks,prompt,options:options.map(o=>o[0]),answer:options.map((o,i)=>o[1]?i:-1).filter(i=>i>=0),explanation}),
  // A numeric answer is a value, or a [low, high] range when rounding is involved.
  nat:(marks,prompt,value,explanation,code)=>add({type:'nat',marks,prompt,answer:Array.isArray(value)?value:[value,value],explanation,...(code?{code}:{})}),
 };
}
// Four different choices: the correct one, then believable mistakes, then nearby values if two mistakes coincide.
function choices(correct,wrong,show=String){
 const out=[show(correct)];for(const w of wrong)if(out.length<4&&Number.isFinite(w)&&w>0&&!out.includes(show(w)))out.push(show(w));
 for(let i=1;out.length<4;++i){const v=show(correct+i*(Number.isInteger(correct)?Math.max(1,Math.round(correct/10)):1));if(!out.includes(v))out.push(v);}
 return out;
}
const gcd=(a,b)=>b?gcd(b,a%b):a,round=(n,d=2)=>Number(n.toFixed(d));
const fraction=(a,b)=>{const g=gcd(a,b);return b/g===1?`${a/g}`:`${a/g}/${b/g}`;};
module.exports={builder,choices,makeId,gcd,round,fraction};
