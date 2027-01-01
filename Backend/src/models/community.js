const mongoose=require('mongoose');const {Schema}=mongoose;
const model=(name,schema)=>mongoose.models[name]||mongoose.model(name,schema);
// Leaderboard entry. Created only when a user chooses to join; deleted when they leave.
const member=new Schema({userId:{type:Schema.Types.ObjectId,ref:'user',required:true,unique:true},displayName:{type:String,required:true,maxlength:40},college:{type:String,default:'',maxlength:80},collegeKey:{type:String,default:'',index:true}},{timestamps:true});
const certificate=new Schema({code:{type:String,required:true,unique:true},eventId:{type:Schema.Types.ObjectId,required:true},userId:{type:Schema.Types.ObjectId,required:true},name:String,title:String,organizer:String,college:String,rank:Number,participants:Number,solved:Number,problemCount:Number,score:Number,heldAt:Date},{timestamps:true});
certificate.index({eventId:1,userId:1},{unique:true});
const usage=new Schema({_id:String,count:{type:Number,default:0},expiresAt:{type:Date,expires:0}});
module.exports={Member:model('leaderboardMember',member),Certificate:model('contestCertificate',certificate),AiUsage:model('aiUsage',usage)};
