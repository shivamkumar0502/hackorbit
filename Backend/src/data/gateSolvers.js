// Small solvers used to calculate the answers of GATE practice questions.
function pageFaults(refs,frames,policy){let mem=[],n=0;for(const p of refs){const at=mem.indexOf(p);if(at<0){++n;if(mem.length===frames)mem.shift();mem.push(p);}else if(policy==='LRU'){mem.splice(at,1);mem.push(p);}}return n;}
// Jobs are [arrival, burst]. Returns the average waiting time.
function averageWait(jobs,policy,quantum=1){
 const left=jobs.map(j=>j[1]),end=[];let t=0,queue=[],seen=new Set();
 const arrive=()=>jobs.forEach((j,i)=>{if(j[0]<=t&&!seen.has(i)){seen.add(i);queue.push(i);}});
 while(end.filter(x=>x!==undefined).length<jobs.length){arrive();if(!queue.length){++t;continue;}
  if(policy==='SRTF'){const i=queue.reduce((a,b)=>left[b]<left[a]?b:a);++t;if(!--left[i]){end[i]=t;queue=queue.filter(x=>x!==i);}}
  else{const i=queue.shift(),run=policy==='RR'?Math.min(quantum,left[i]):left[i];for(let k=0;k<run;++k){++t;arrive();}left[i]-=run;if(left[i])queue.push(i);else end[i]=t;}}
 return jobs.reduce((a,j,i)=>a+end[i]-j[0]-j[1],0)/jobs.length;
}
function seekDistance(head,list,policy){let total=0;const rest=[...list];while(rest.length){const i=policy==='SSTF'?rest.reduce((a,x,n)=>Math.abs(x-head)<Math.abs(rest[a]-head)?n:a,0):0,next=rest.splice(i,1)[0];total+=Math.abs(next-head);head=next;}return total;}
function mst(n,edges){const p=[...Array(n).keys()],find=x=>p[x]===x?x:find(p[x]);let sum=0;for(const [a,b,w]of [...edges].sort((x,y)=>x[2]-y[2]))if(find(a)!==find(b)){p[find(a)]=find(b);sum+=w;}return sum;}
function huffman(freq){const q=[...freq];let bits=0;while(q.length>1){q.sort((a,b)=>a-b);const s=q.shift()+q.shift();bits+=s;q.push(s);}return bits;}
function matrixChain(d){const n=d.length-1,m=Array.from({length:n},()=>Array(n).fill(0));for(let len=2;len<=n;++len)for(let i=0;i+len<=n;++i){const j=i+len-1;m[i][j]=Infinity;for(let k=i;k<j;++k)m[i][j]=Math.min(m[i][j],m[i][k]+m[k+1][j]+d[i]*d[k+1]*d[j+1]);}return m[0][n-1];}
function lcs(a,b){const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=1;i<=a.length;++i)for(let j=1;j<=b.length;++j)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);return d[a.length][b.length];}
function probe(keys,size){const t=Array(size).fill(null);let at=0;for(const k of keys){at=k%size;while(t[at]!==null)at=(at+1)%size;t[at]=k;}return at;}
// FDs are ['AB','C'] pairs.
function candidateKeys(attrs,fds){const close=s=>{const r=new Set(s);let size;do{size=r.size;for(const [l,x]of fds)if([...l].every(c=>r.has(c)))for(const c of x)r.add(c);}while(r.size>size);return r.size;};
 const sets=[];for(let m=1;m<1<<attrs.length;++m)sets.push([...attrs].filter((_,i)=>m>>i&1).join(''));const keys=[];for(const s of sets.sort((a,b)=>a.length-b.length))if(close(s)===attrs.length&&!keys.some(k=>[...k].every(c=>s.includes(c))))keys.push(s);return keys;}
// A schedule is text such as "r1(x) w2(x)".
function conflictSerializable(text){const ops=text.split(' ').map(o=>({w:o[0]==='w',t:o[1],x:o[3]})),g={};for(const o of ops)g[o.t]??=new Set();ops.forEach((a,i)=>ops.slice(i+1).forEach(b=>{if(a.t!==b.t&&a.x===b.x&&(a.w||b.w))g[a.t].add(b.t);}));
 const left=new Set(Object.keys(g));for(;;){const free=[...left].find(t=>![...left].some(o=>g[o].has(t)));if(!free)return left.size===0;left.delete(free);}}
// Number of states in the smallest DFA, for states 0..n-1, start 0.
function minimalStates(next,accept,symbols=2){
 const seen=[0];for(let i=0;i<seen.length;++i)for(let c=0;c<symbols;++c){const s=next(seen[i],c);if(!seen.includes(s))seen.push(s);}
 let group=new Map(seen.map(s=>[s,accept(s)?1:0])),count=new Set(group.values()).size;for(;;){const ids=new Map(),now=new Map();for(const s of seen){const key=[group.get(s),...Array.from({length:symbols},(_,c)=>group.get(next(s,c)))].join();if(!ids.has(key))ids.set(key,ids.size);now.set(s,ids.get(key));}if(ids.size===count)return count;group=now;count=ids.size;}
}
function crc(data,gen){const a=[...data+'0'.repeat(gen.length-1)].map(Number);for(let i=0;i<data.length;++i)if(a[i])for(let j=0;j<gen.length;++j)a[i+j]^=+gen[j];return a.slice(data.length).join('');}
const det=m=>m.length===1?m[0][0]:m[0].reduce((a,v,i)=>a+(i%2?-1:1)*v*det(m.slice(1).map(r=>r.filter((_,j)=>j!==i))),0);
module.exports={pageFaults,averageWait,seekDistance,mst,huffman,matrixChain,lcs,probe,candidateKeys,conflictSerializable,minimalStates,crc,det};
