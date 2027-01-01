// Python 3.8 templates built from the same contracts as the other languages.
const {contracts,plan}=require('./functionPrograms');
const methodName=key=>key.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
const byMethod=new Map(contracts.map(s=>[methodName(s.key),s]));
const types={I:'int',L:'int',S:'str',A:'List[int]',V:'List[int]',M:'List[List[int]]',W:'List[str]'};
function read(s){return plan(s).map(o=>{
 const {name,count,width,type}=o;
 if(o.kind==='scalar')return `${name} = ${type==='S'?'_next()':'int(_next())'}`;
 if(o.kind==='array')return `${name} = [int(_next()) for _ in range(${count})]`;
 if(o.kind==='matrix')return `${name} = [[int(_next()) for _ in range(${width})] for _ in range(${count})]`;
 if(o.kind==='words')return `${name} = [_next() for _ in range(${count})]`;
 if(o.kind==='streams')return `${name} = [[int(_next()) for _ in range(int(_next()))] for _ in range(${count})]`;
 return `commands = []\nfor _ in range(q):\n    _word = _next()\n    commands.append(_word + ' ' + _next() if _word == 'PUSH' else _word)`;
}).join('\n');}
function write(s){
 const lines=s.key==='prefix-queries'||s.key==='dsu'||s.ret==='W';
 if(s.ret==='M')return `print(len(_answer))\nfor _row in _answer:\n    print(*_row)`;
 if(['A','V','W'].includes(s.ret))return `print(${s.key==='list-reverse'?"'EMPTY' if not _answer else ":''}${lines?"'\\n'":"' '"}.join(map(str, _answer)))`;
 return 'print(_answer)';
}
const header='from typing import List\nimport bisect, collections, functools, heapq, itertools, math, sys\n';
const marker='__HACKORBIT_SOLUTION__';
function driver(method){const s=byMethod.get(method);return s?`${header}sys.setrecursionlimit(20000)\n\n${marker}\n\n_next = iter(sys.stdin.read().split()).__next__\n${read(s)}\n_answer = Solution().${method}(${s.params.map(p=>p[1]).join(', ')})\n${write(s)}\n`:null;}
function starter(method){const s=byMethod.get(method);return s?`# Return the answer; do not read input or print output.\n# List and the bisect, collections, functools, heapq, itertools, math modules are imported for you.\nclass Solution:\n    def ${method}(self, ${s.params.map(([type,name])=>`${name}: ${types[type]}`).join(', ')}) -> ${types[s.ret]}:\n        # Write your code here\n        raise NotImplementedError\n`:null;}
const program='import sys\n\ntokens = sys.stdin.read().split()\n# Read values from tokens, then print the answer.\n';
const startCode=problem=>({language:'Python',initialCode:problem.functionMode&&starter(problem.methodName)||program});
module.exports={driver,starter,startCode,marker};
