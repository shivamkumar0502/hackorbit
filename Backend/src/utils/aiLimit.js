const {AiUsage}=require('../models/community');
const {dayKey}=require('./learning');
// Counts one AI request for the user today (Asia/Kolkata). Returns false at the daily limit.
module.exports=async function takeAi(userId,limit=Number(process.env.AI_DAILY_LIMIT)||20){
 try{await AiUsage.findOneAndUpdate({_id:`${userId}:${dayKey(new Date())}`,count:{$lt:limit}},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+2*86400000)}},{upsert:true});return true;}
 catch(error){if(error.code===11000)return false;throw error;}
};
