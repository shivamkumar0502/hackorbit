const {createHash}=require('node:crypto');
const {RateCounter}=require('../models/account');
// Fixed windows stored in MongoDB, so limits survive a server restart.
const idFor=(key,seconds)=>createHash('sha256').update(`${key}:${Math.floor(Date.now()/1000/seconds)}`).digest('hex');
async function add(key,seconds){const row=await RateCounter.findOneAndUpdate({_id:idFor(key,seconds)},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+seconds*2000)}},{upsert:true,new:true});return row.count;}
async function count(key,seconds){return (await RateCounter.findById(idFor(key,seconds)).lean())?.count||0;}
const email=req=>typeof req.body?.emailId==='string'?req.body.emailId.trim().toLowerCase().slice(0,254):'';
const WINDOW=900;
// Counts only failed logins: 8 per email and address, 30 per email from anywhere, in 15 minutes.
async function loginLimit(req,res,next){
 const pair=`login:${email(req)}:${req.ip}`,account=`login:${email(req)}`;
 try{if(await count(pair,WINDOW)>=8||await count(account,WINDOW)>=30)return res.status(429).json({message:'Too many failed logins. Wait 15 minutes, or reset your password.'});}catch{return res.status(503).json({message:'Login is temporarily unavailable. Please retry.'});}
 res.on('finish',()=>{if(res.statusCode===401)Promise.all([add(pair,WINDOW),add(account,WINDOW)]).catch(()=>{});});
 next();
}
module.exports={add,count,loginLimit};
