// Every seed batch with its migration name. Extra hidden tests are appended to the authored ones.
const extra=require('./extraHiddenTests.json');
const withTests=list=>list.map(p=>({...p,hiddenTestCases:[...p.hiddenTestCases,...(extra[p.seedKey]||[]).map(([input,output])=>({input,output}))]}));
module.exports=[
 ['core-problems-v1',withTests(require('./practiceProblems'))],
 ['expanded-problems-v2',withTests(require('./expandedProblems'))],
 ['hard-problems-v1',withTests(require('./hardProblems'))],
];
