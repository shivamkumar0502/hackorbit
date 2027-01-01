const {AiUsage}=require('../models/community');
const {dayKey}=require('./learning');
// Counts one AI request of this kind for the user today (Asia/Kolkata). Returns false at the daily limit.
module.exports=async function takeAi(userId,limit,kind='review'){
 try{await AiUsage.findOneAndUpdate({_id:`${userId}:${dayKey(new Date())}${kind==='review'?'':`:${kind}`}`,count:{$lt:limit}},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+2*86400000)}},{upsert:true});return true;}
 catch(error){if(error.code===11000)return false;throw error;}
};
