const mongoose=require('mongoose');const {Schema}=mongoose;
const model=(name,schema)=>mongoose.models[name]||mongoose.model(name,schema);
const expiring={type:Date,required:true,expires:0};
// Only the hash of a reset token is stored.
const reset=new Schema({_id:String,userId:{type:Schema.Types.ObjectId,required:true,index:true},expiresAt:expiring});
const counter=new Schema({_id:String,count:{type:Number,default:0},expiresAt:expiring});
module.exports={PasswordReset:model('passwordReset',reset),RateCounter:model('rateCounter',counter)};
