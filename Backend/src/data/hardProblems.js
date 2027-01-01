// Builds seed problems from hardSpecs.js in the same shape as expandedProblems.js.
const {enhance}=require('./functionPrograms');
const pair=([input,output])=>({input:input+'\n',output});
module.exports=require('./hardSpecs').map(s=>enhance({seedKey:`hard-v1-${s.key}`,title:s.title,tags:s.tags,difficulty:'hard',companies:[],
 description:s.legacy+'\n\nInput tokens are whitespace-separated. Print only the required answer without labels.',hints:s.hints,
 visibleTestCases:s.cases.slice(0,2).map(c=>({...pair(c),explanation:'Apply the definition in the statement; indices are zero-based wherever specified.'})),
 hiddenTestCases:s.cases.slice(2).map(pair)}));
