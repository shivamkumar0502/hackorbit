const {dayKey,dayStart}=require('./learning');
const points={easy:10,medium:20,hard:30};
// "NIT Sikkim", "nit  sikkim" and "National Institute of Technology, Sikkim" are one college.
const collegeKey=name=>String(name||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\bnational institute of technology\b/g,'nit').replace(/\bindian institute of technology\b/g,'iit').replace(/\b(the|of)\b/g,' ').replace(/\s+/g,' ').trim();
// Monday 00:00 in Asia/Kolkata.
function weekStart(now=new Date()){const today=dayStart(dayKey(now)),weekday=(new Date(+today+19800000).getUTCDay()+6)%7;return new Date(+today-weekday*86400000);}
// firsts: one row per user and problem with the time of the first accepted submission.
function rankMembers(members,firsts,difficulties,since=null){
 const rows=new Map(members.map(m=>[String(m.userId),{userId:String(m.userId),name:m.displayName,college:m.college||'',collegeKey:m.collegeKey||'',points:0,solved:0}]));
 for(const f of firsts){const row=rows.get(String(f.userId)),value=points[difficulties.get(String(f.problemId))];if(!row||!value||since&&+new Date(f.at)<+since)continue;row.points+=value;row.solved++;}
 const sorted=[...rows.values()].sort((a,b)=>b.points-a.points||b.solved-a.solved||a.name.localeCompare(b.name)||a.userId.localeCompare(b.userId));
 return sorted.map(row=>({...row,rank:sorted.findIndex(r=>r.points===row.points&&r.solved===row.solved)+1}));
}
module.exports={points,collegeKey,weekStart,rankMembers};
