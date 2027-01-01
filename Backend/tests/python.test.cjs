const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {buildSource}=require('../src/utils/functionDriver');
const {startCode}=require('../src/data/pythonDriver');
const problems=require('../src/data/seedLibrary').flatMap(([,list])=>list);
const python=['python3','python'].find(c=>spawnSync(c,['--version']).status===0);
// One solution for every input and output format used by the library.
const bodies={
 'second-distinct':'v = sorted(set(nums))\nreturn str(v[-2]) if len(v) > 1 else "NONE"','move-zeros':'return [x for x in nums if x] + [0] * nums.count(0)','pair-total':'c = collections.Counter()\nt = 0\nfor x in nums:\n    t += c[target - x]\n    c[x] += 1\nreturn t',
 'prefix-queries':'p = [0] + list(itertools.accumulate(nums))\nreturn [p[r + 1] - p[l] for l, r in queries]','anagram':'return "YES" if sorted(first) == sorted(second) else "NO"','integer-root':'return math.isqrt(value)',
 'merge-intervals':'out = []\nfor l, r in sorted(intervals):\n    if out and l <= out[-1][1]:\n        out[-1][1] = max(out[-1][1], r)\n    else:\n        out.append([l, r])\nreturn out',
 'queue-simulation':'q = collections.deque()\nout = []\nfor c in commands:\n    if c.startswith("PUSH"):\n        q.append(c[5:])\n    elif not q:\n        out.append("EMPTY")\n    else:\n        out.append(q.popleft() if c == "POP" else q[0])\nreturn out or ["NONE"]',
 'list-reverse':'out = []\nwhile head != -1:\n    out.append(values[head])\n    head = next[head]\nreturn out[::-1]','list-cycle':'seen = set()\nwhile head != -1:\n    if head in seen:\n        return "YES"\n    seen.add(head)\n    head = next[head]\nreturn "NO"',
 'dsu':'p = list(range(n))\ndef root(x):\n    while p[x] != x:\n        p[x] = p[p[x]]\n        x = p[x]\n    return x\nout = []\nfor u, v in edges:\n    a, b = root(u), root(v)\n    if a != b:\n        p[a] = b\n        n -= 1\n    out.append(n)\nreturn out',
 'land-rectangle':'best = 0\nh = [0] * (len(grid[0]) + 1)\nfor row in grid:\n    for c, x in enumerate(row):\n        h[c] = h[c] + 1 if x == "1" else 0\n    st = []\n    for c in range(len(h)):\n        while st and h[st[-1]] > h[c]:\n            k = h[st.pop()]\n            best = max(best, k * (c - (st[-1] if st else -1) - 1))\n        st.append(c)\nreturn best',
 'weighted-path':'g = collections.defaultdict(list)\nfor u, v, w in edges:\n    g[u].append((v, w))\nd = {start: 0}\nq = [(0, start)]\nwhile q:\n    x, u = heapq.heappop(q)\n    if u == target:\n        return x\n    if x > d[u]:\n        continue\n    for v, w in g[u]:\n        if x + w < d.get(v, math.inf):\n            d[v] = x + w\n            heapq.heappush(q, (x + w, v))\nreturn -1',
 'knapsack':'dp = [0] * (capacity + 1)\nfor w, v in items:\n    for c in range(capacity, w - 1, -1):\n        dp[c] = max(dp[c], dp[c - w] + v)\nreturn dp[capacity]','merge-sorted':'return list(heapq.merge(*streams))','gcd':'return math.gcd(first, second)',
 'queen-layouts':'def place(r, c, d, u):\n    return 1 if r == n else sum(place(r + 1, c | {x}, d | {r + x}, u | {r - x}) for x in range(n) if x not in c and r + x not in d and r - x not in u)\nreturn place(0, frozenset(), frozenset(), frozenset())',
};
test('Python templates exist for every problem and run through the judge driver',{skip:!python&&'Python is not installed',timeout:180000},()=>{
 const contracts=new Map(require('../src/data/functionPrograms').contracts.map(s=>[s.key,s])),covered=new Set();
 for(const p of problems){const code=startCode(p).initialCode;assert.equal(spawnSync(python,['-c','import ast,sys;ast.parse(sys.stdin.read())'],{input:buildSource(p,code,'python')}).status,0,p.title);}
 for(const [key,body]of Object.entries(bodies)){
  const p=problems.find(p=>p.seedKey.replace(/^[a-z]+-v\d-/,'')===key),s=contracts.get(key);covered.add(s.read);covered.add('return '+s.ret);
  const solution=startCode(p).initialCode.replace(/^ +# Write your code here\n +raise NotImplementedError/m,body.split('\n').map(l=>'        '+l).join('\n')),source=buildSource(p,solution,'python');
  for(const t of [...p.visibleTestCases,...p.hiddenTestCases]){const run=spawnSync(python,['-c',source],{input:t.input,encoding:'utf8',timeout:20000});assert.equal(run.status,0,key+run.stderr);assert.equal(run.stdout.trim().split(/\s+/).join(' '),t.output.trim().split(/\s+/).join(' '),key);}
 }
 for(const s of contracts.values()){assert.ok(covered.has(s.read)||['nA','S','I'].includes(s.read),s.read);assert.ok(covered.has('return '+s.ret),s.ret);}
});
test('full Python programs run unchanged and unknown problems are rejected',()=>{
 const p=problems.find(p=>p.functionMode);assert.equal(buildSource(p,'print(input())','python'),'print(input())');assert.equal(buildSource({functionMode:false},'print(1)','python'),'print(1)');
 assert.ok(buildSource(p,'class Solution:\n    pass # $& input()','python').includes('# $& input()'));assert.throws(()=>buildSource({functionMode:true,methodName:'missing'},'x','python'),/not configured/);
});
