const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const batches=require('../src/data/seedLibrary'),extra=require('../src/data/extraHiddenTests.json'),hinglish=require('../src/data/hinglish');
const hard=require('../src/data/hardProblems'),problems=batches.flatMap(([,list])=>list);
const code=(p,language)=>p.referenceSolution.find(s=>s.language===language).completeCode;
const cases=problems.flatMap((p,i)=>[...p.visibleTestCases,...p.hiddenTestCases].map(t=>({i,title:p.title,input:t.input,output:t.output.trim()})));
const javac=process.env.JAVAC_PATH||spawnSync('sh',['-c','command -v javac'],{encoding:'utf8'}).stdout.trim();
function checked(command,args,options={}){const run=spawnSync(command,args,{encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024,...options});assert.equal(run.status,0,`${command}: ${run.stderr||run.error}`);return run.stdout;}
test('hard problems are valid, original entries with complete solutions',()=>{
 const Problem=require('../src/models/problem');assert.equal(hard.length,12);assert.equal(new Set(problems.map(p=>p.seedKey)).size,70);assert.equal(new Set(problems.map(p=>p.title)).size,70);
 for(const p of hard){assert.equal(new Problem({...p,problemCreator:'a'.repeat(24)}).validateSync(),undefined,p.title);assert.equal(p.difficulty,'hard');assert.equal(p.referenceSolution.length,3);assert.ok(p.hints.length>=2);
  const {describeFunction}=require('../src/data/functionPrograms');assert.match(describeFunction(p.methodName,p.description),/Constraints:/,p.title);
  for(const t of [...p.visibleTestCases,...p.hiddenTestCases])assert.equal(checked(process.execPath,['-e',code(p,'JavaScript')],{input:t.input}).trim(),t.output.trim(),p.title);}
});
test('every seed problem has unique tests, at least three extra hidden cases and Hinglish notes',()=>{
 for(const p of problems){assert.ok(extra[p.seedKey].length>=3,p.title);const inputs=[...p.visibleTestCases,...p.hiddenTestCases].map(t=>t.input.trim());assert.equal(new Set(inputs).size,inputs.length,p.title);assert.ok(inputs.length<=20,'one judge batch');
  const notes=hinglish(p.seedKey);assert.equal(notes.hints.length,2);assert.ok(notes.explanation.length>60,p.title);}
 assert.equal(hinglish(undefined),null);assert.equal(hinglish('core-v1-constructor'),null);
});
test('C++ references agree with every stored answer',{timeout:180000},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hackorbit-cpp-'));
 try{
  const sections=problems.map((p,i)=>`namespace P${i} {\n${code(p,'C++').replace('#include <bits/stdc++.h>','').replace('int main()','int run()').replace(/\}\s*$/,'return 0;\n}')}\n}`);
  fs.writeFileSync(path.join(dir,'all.cpp'),'#include <bits/stdc++.h>\n'+sections.join('\n')+'\nint main(int argc,char** argv) { switch(atoi(argv[1])) { '+problems.map((_,i)=>`case ${i}: return P${i}::run();`).join(' ')+' } return 1; }\n');
  checked('g++',['-std=c++17','-O1',path.join(dir,'all.cpp'),'-o',path.join(dir,'all')]);
  for(const c of cases)assert.equal(checked(path.join(dir,'all'),[String(c.i)],{input:c.input,timeout:10000}).trim(),c.output,`${c.title} C++`);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Java references agree with every stored answer',{timeout:180000,skip:!javac&&'Set JAVAC_PATH or install a JDK to validate Java'},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hackorbit-java-'));
 try{
  const sources=problems.map((p,i)=>{fs.mkdirSync(path.join(dir,`p${i}`));const file=path.join(dir,`p${i}`,'Main.java');fs.writeFileSync(file,`package p${i};\n${code(p,'Java')}`);return file;});
  const runner=path.join(dir,'Runner.java');
  fs.writeFileSync(runner,`import java.io.*;import java.nio.file.*;public class Runner{public static void main(String[] a)throws Exception{PrintStream real=System.out;for(String line:Files.readAllLines(Path.of(a[0],"cases.txt"))){String[] c=line.split(" ");System.setIn(new FileInputStream(a[0]+"/"+c[0]+".in"));PrintStream out=new PrintStream(a[0]+"/"+c[0]+".out");System.setOut(out);Class.forName("p"+c[1]+".Main").getMethod("main",String[].class).invoke(null,(Object)new String[0]);out.close();}System.setOut(real);}}`);
  cases.forEach((c,id)=>fs.writeFileSync(path.join(dir,`${id}.in`),c.input));fs.writeFileSync(path.join(dir,'cases.txt'),cases.map((c,id)=>`${id} ${c.i}`).join('\n'));
  checked(javac,['-d',dir,runner,...sources]);checked('java',['-cp',dir,'Runner',dir]);
  cases.forEach((c,id)=>assert.equal(fs.readFileSync(path.join(dir,`${id}.out`),'utf8').trim(),c.output,`${c.title} Java`));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
