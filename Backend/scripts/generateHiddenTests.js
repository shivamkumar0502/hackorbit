// Regenerates src/data/extraHiddenTests.json: four extra hidden tests per seed problem.
// Inputs are seeded (same output every run); answers come from the JavaScript reference.
// tests/hiddenTests.test.cjs cross-checks them with the C++ and Java references.
// Usage: node scripts/generateHiddenTests.js
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const problems=['practiceProblems','expandedProblems','hardProblems'].flatMap(f=>require(`../src/data/${f}`));
let state=1;
const rnd=()=>{state=Math.imul(state^state>>>15,2246822519)+0x9e3779b9|0;let t=state;t=Math.imul(t^t>>>13,3266489917);return ((t^t>>>16)>>>0)/4294967296;};
const int=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const shuffle=a=>{for(let i=a.length-1;i>0;--i){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
const word=(n,letters)=>list(n,()=>letters[int(0,letters.length-1)]).join('');
const join=(...parts)=>parts.flat(Infinity).join(' ');
// Four sizes: tiny values with many ties, medium, larger, and large values that overflow 32 bits when summed.
const sizes=[{n:7,v:3},{n:25,v:40},{n:160,v:1000},{n:2400,v:1000000}];
const signed=({n,v})=>list(n,()=>int(-v,v)),unsigned=({n,v})=>list(n,()=>int(0,v)),high=z=>list(z.n,()=>z.v>1000?int(z.v*.9|0,z.v):int(-z.v,z.v));
const nA=f=>z=>{const a=f(z);return join(a.length,a);};
const nKA=(f,k)=>z=>{const a=f(z);return join(a.length,k(a,z),a);};
const distinct=(n,v)=>{const s=new Set();while(s.size<n)s.add(int(-v,v));return [...s];};
const parents=z=>join(z.n,-1,list(z.n-1,i=>z.v===40?i:int(Math.max(0,i-z.v),i)));
const edges=(n,m,loops=false)=>list(m,()=>{let u=int(0,n-1),v=int(0,n-1);if(!loops&&u===v)v=(u+1)%n;return [u,v];});
const graph=(density,loops)=>(z,i)=>{const n=Math.min(z.n,900),m=Math.round(n*density[i]);return join(n,m,edges(n,m,loops));};
const chain=z=>{const order=shuffle(list(z.n,i=>i)),next=Array(z.n);order.forEach((node,i)=>next[node]=i+1<z.n?order[i+1]:-1);return {head:order[0],next};};
const listInput=z=>{const c=chain(z);return join(z.n,c.head,signed(z),c.next);};
const gridOf=(on,off,p)=>(z,i)=>{const r=[4,9,20,45][i],c=[5,7,23,50][i];return join(r,c,list(r,()=>list(c,()=>rnd()<p[i]?on:off).join('')));};
const intervals=z=>{const max=Math.max(8,z.v);return join(z.n,list(z.n,()=>{const l=int(0,max-1);return [l,Math.min(max,l+int(1,Math.max(2,max/8|0)))];}));};
const brackets=(pairs,i)=>{const n=[8,30,200,3000][i];let out='',st=[];while(out.length<n){if(st.length&&rnd()<.5)out+=st.pop();else{const p=pairs[int(0,pairs.length-1)];out+=p[0];st.push(p[1]);}}return out+(i%2?st.reverse().join(''):'');};
const wordLength=[6,24,150,2400],small=[5,18,90,400];
const generators={
 'array-total':nA(high),'first-target':nKA(signed,a=>a[a.length-1]),'largest-segment':nA(signed),'rotate-right':nKA(signed,a=>a.length*3+2),
 components:graph([.5,.6,.9,1.1]),'shortest-hops':(z,i)=>{const n=Math.min(z.n,900),m=Math.round(n*[1,1.2,1.5,2][i]);return {n,m,e:edges(n,m),s:int(0,n-1),t:int(0,n-1)};},
 'stair-routes':(z,i)=>String([7,22,31,44][i]),nonadjacent:nA(unsigned),
 'second-distinct':nA(signed),'move-zeros':nA(z=>signed(z).map(v=>rnd()<.3?0:v)),equilibrium:nA(z=>{const a=high(z);return [...a,int(1,z.v),...shuffle([...a])];}),
 rainwater:nA(z=>[z.v,...unsigned(z),z.v]),'pair-total':nKA(z=>signed({n:z.n,v:Math.min(z.v,60)}),()=>int(-4,4)),'longest-unique':(z,i)=>word(wordLength[i],'abcdefghijklmnopqrstuvwxyz'.slice(0,[3,8,20,26][i])),
 'fixed-window':nKA(high,a=>Math.max(1,a.length-3)),'prefix-queries':z=>{const q=Math.min(z.n,300),a=high(z);return join(z.n,q,a,list(q,()=>{const l=int(0,z.n-1);return [l,int(l,z.n-1)];}));},
 anagram:(z,i)=>{const w=word(wordLength[i],'abcde'),s=shuffle([...w]);if(i%2)s[0]=s[0]==='a'?'b':'a';return w+' '+s.join('');},
 palindrome:(z,i)=>{const w=word(wordLength[i],'abc'),m=[...w].reverse();if(i===1)m[m.length-2]=m[m.length-2]==='a'?'b':'a';return w+m.join('');},
 'run-length':(z,i)=>list([3,9,40,300][i],()=>'abc'[int(0,2)].repeat(int(1,12))).join(''),'first-single':(z,i)=>{const w=word(wordLength[i],'abcd');return w+w+(i%2?'':'z')+'ab';},
 'subsequence-check':(z,i)=>{const t=word(wordLength[i]*2,'abcd'),s=[...t].filter(()=>rnd()<.5).join('')||'a';return (i%2?s+'aaaaaaaa':s)+' '+t;},
 'lower-bound':nKA(z=>signed(z).sort((a,b)=>a-b),(a,z)=>z.n===160?a[a.length-1]+1:a[a.length>>1]),'integer-root':(z,i)=>String([99,65535,2147483648,999999999999][i]),
 'rotated-min':nA(z=>{const a=distinct(z.n,z.v+z.n).sort((x,y)=>x-y),k=int(1,z.n-1);return [...a.slice(k),...a.slice(0,k)];}),'merge-intervals':intervals,inversions:nA(z=>z.n>2000?signed(z).sort((a,b)=>b-a):signed(z)),
 'balanced-brackets':(z,i)=>{const b=brackets(['()','[]','{}'],[1,1,3,3][i]);return i===0?b.slice(0,-1)+(b.endsWith(')')?']':')'):i===2?b+'(':b;},'next-greater':nA(z=>z.n===160?unsigned(z).sort((a,b)=>b-a):unsigned(z)),
 histogram:nA(z=>z.n>2000?list(z.n,()=>int(z.v*.9|0,z.v)):unsigned(z)),'window-max':nKA(z=>z.n===160?signed(z).sort((a,b)=>b-a):signed(z),a=>Math.max(2,a.length>>2)),
 'queue-simulation':z=>join(z.n,list(z.n,()=>rnd()<.45?['PUSH',int(-z.v,z.v)]:rnd()<.5?'POP':'FRONT')),'list-reverse':listInput,'list-middle':listInput,
 'list-cycle':(z,i)=>{const c=chain(z);if(i%2)c.next[c.next.indexOf(-1)]=int(0,z.n-1);return join(z.n,c.head,c.next);},
 'tree-height':parents,'tree-leaves':parents,'tree-subtree':parents,'bst-inorder':nA(z=>distinct(z.n,z.v+z.n)),
 bipartite:(z,i)=>{const n=Math.min(z.n,900),m=Math.round(n*1.3),e=list(m,()=>[int(0,(n>>1)-1)*2,int(0,(n>>1)-1)*2+1]);if(i%2)e.push([0,2],[2,1],[1,0]);return join(n,e.length,e);},
 'directed-cycle':(z,i)=>{const n=Math.min(z.n,900),e=edges(n,Math.round(n*1.5)).map(([u,v])=>u<v?[u,v]:[v,u]);if(i%2)e.push([e[0][1],e[0][0]]);return join(n,e.length,e);},
 islands:gridOf('1','0',[.5,.4,.55,.45]),'land-rectangle':gridOf('1','0',[.7,.8,.85,.93]),'grid-routes':(z,i)=>gridOf('.','#',[1,.95,.97,.98])(z,i),
 'weighted-path':(z,i)=>{const n=[6,20,80,200][i],m=[9,50,300,1600][i];return join(n,m,0,n-1,edges(n,m).map(e=>[...e,int(z.v>1000?900000:0,z.v)]));},
 dsu:graph([1,.9,1.2,1.3],true),'coin-min':(z,i)=>['4 23 2 4 6 8','3 6 1 3 4','5 9999 186 419 83 408 77','4 9973 3 7 405 436'][i],
 lis:nA(z=>z.n===160?unsigned(z).sort((a,b)=>b-a):signed(z)),knapsack:(z,i)=>{const n=[5,15,40,100][i],c=[10,60,900,10000][i];return join(n,c,list(n,()=>[int(1,Math.max(3,c/4|0)),int(0,z.v)]));},
 'edit-distance':(z,i)=>word(small[i],'abc')+' '+word(small[i]-2,'abc'),lcs:(z,i)=>word(small[i],'abcd')+' '+word(small[i]+3,'abcd'),
 'activity-selection':intervals,'minimum-jumps':(z,i)=>{const a=list(z.n,()=>int(i===1?0:1,4));return join(z.n,a);},'k-largest':nKA(signed,a=>Math.max(1,a.length/3|0)),
 'merge-sorted':(z,i)=>{const k=[2,6,20,60][i];return join(k,list(k,()=>{const a=signed({n:int(1,[4,8,15,40][i]),v:z.v}).sort((x,y)=>x-y);return [a.length,a];}));},
 'single-xor':nA(z=>{const a=distinct(z.n,z.v*900+z.n).map(Math.abs),u=[...new Set(a)];return shuffle([...u,...u.slice(1)]);}),'set-bits':(z,i)=>String([255,536870912,715827882,999999999][i]),
 gcd:(z,i)=>['0 17','1000000000000 750000000000','999999999989 999999999961','832040 514229'][i],'prime-count':(z,i)=>String([2,97,7919,1000000][i]),
 'subset-count':(z,i)=>{const n=[5,10,15,20][i],a=list(n,()=>int(0,[2,9,30,6][i]));return join(n,Math.floor(a.reduce((s,v)=>s+v,0)/2),a);},
 'split-load':nKA(z=>high(z).map(v=>Math.abs(v)||1),a=>Math.max(2,a.length/7|0)),'wildcard-match':(z,i)=>{const t=word([6,30,200,900][i],'ab');let p='';for(const c of t){const r=rnd();p+=r<.15?'*':r<.3?'?':r<.4?'':c;}return (i%2?p+'b':p+'*')+' '+t;},
 'covering-window':(z,i)=>word([2,5,12,26][i],'abcdefgh'.slice(0,[2,4,8,8][i]))+' '+word(wordLength[i]*2,'abcdefgh'.slice(0,[2,4,8,8][i])+'xyz'),
 'critical-links':graph([.8,1,1.05,1.15]),'merge-piles':(z,i)=>{const n=[5,14,45,110][i];return join(n,list(n,()=>int(1,z.v)));},'max-xor-pair':nA(({n,v})=>list(n,()=>int(0,v>1000?1073741823:v))),
 'exact-distinct':nKA(z=>signed({n:z.n,v:Math.min(z.v,12)}),(a,z)=>Math.min(z.n>2000?9:3,new Set(a).size)),'queen-layouts':(z,i)=>String([3,5,8,9][i]),
 'nested-boxes':z=>join(z.n,list(z.n,()=>[int(1,z.v),int(1,z.v)])),'valid-stretch':(z,i)=>word(3,'()')+brackets(['()'],i)+word([2,6,30,200][i],'()'),
 'palindrome-cuts':(z,i)=>word([6,20,120,900][i],'ab'+(i>1?'cd':'')),
};
const answers={};
for(const [index,p]of problems.entries()){
 const key=p.seedKey.replace(/^[a-z]+-v\d-/,''),make=generators[key];
 if(!make)throw Error('No generator for '+key);
 const existing=new Set([...p.visibleTestCases,...p.hiddenTestCases].map(t=>t.input.trim().split(/\s+/).join(' ')));
 answers[p.seedKey]=[];
 for(const [i,size]of sizes.entries()){
  state=index*1000+i+1;for(let w=0;w<5;++w)rnd();
  let value=make(size,i);if(typeof value==='object')value=key==='shortest-hops'?join(value.n,value.m,value.s,value.t,value.e):join(value);
  if(existing.has(value))continue;existing.add(value);
  const input=value+'\n',run=spawnSync(process.execPath,['-e',p.referenceSolution.find(s=>s.language==='JavaScript').completeCode],{input,encoding:'utf8',timeout:20000});
  if(run.status!==0)throw Error(`${key} #${i}: ${run.stderr}`);
  answers[p.seedKey].push([input,run.stdout.trim()]);
 }
}
fs.writeFileSync(path.join(__dirname,'../src/data/extraHiddenTests.json'),'{\n'+Object.entries(answers).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
console.log(Object.keys(answers).length,'problems,',Object.values(answers).flat().length,'tests');
