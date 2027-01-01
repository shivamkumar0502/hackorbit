const mongoose=require('mongoose');const {Schema}=mongoose;
const model=(name,schema)=>mongoose.models[name]||mongoose.model(name,schema);
const user={type:Schema.Types.ObjectId,ref:'user',required:true},problem={type:Schema.Types.ObjectId,ref:'problem'};
const push=new Schema({endpoint:{type:String,required:true,unique:true},userId:{...user,index:true},keys:{p256dh:String,auth:String}},{timestamps:true});
const run=new Schema({_id:String,sent:{type:Number,default:0},expiresAt:{type:Date,expires:0}});
const setting=new Schema({_id:String,publicKey:String,privateKey:String});
const duel=new Schema({invite:{type:String,required:true,unique:true},difficulty:{type:String,enum:['any','easy','medium','hard'],default:'any'},host:user,guest:{type:Schema.Types.ObjectId,ref:'user',default:null},hostName:String,guestName:String,problemId:problem,startsAt:Date,endsAt:Date,expiresAt:{type:Date,expires:0}},{timestamps:true});
duel.index({host:1,createdAt:-1});duel.index({guest:1,createdAt:-1});
const solution=new Schema({problemId:{...problem,required:true},author:user,authorName:String,language:String,title:{type:String,maxlength:100},body:{type:String,maxlength:4000},code:{type:String,maxlength:50000},votes:{type:[Schema.Types.ObjectId],default:[]}},{timestamps:true});
solution.index({problemId:1,author:1},{unique:true});
const sql=new Schema({userId:user,key:{type:String,required:true},solvedAt:{type:Date,default:Date.now}});sql.index({userId:1,key:1},{unique:true});
const quiz=new Schema({userId:user,subject:{type:String,required:true},best:{type:Number,default:0},attempts:{type:Number,default:0}},{timestamps:true});quiz.index({userId:1,subject:1},{unique:true});
const classroom=new Schema({name:{type:String,required:true,maxlength:80},college:{type:String,maxlength:80,default:''},teacher:{...user,index:true},teacherName:String,code:{type:String,required:true,unique:true}},{timestamps:true});
const student=new Schema({classId:{type:Schema.Types.ObjectId,ref:'classroom',required:true},userId:{...user,index:true},name:String},{timestamps:true});student.index({classId:1,userId:1},{unique:true});
// Payments are kept when an account is deleted, because they are financial records.
const payment=new Schema({orderId:{type:String,required:true,unique:true},userId:user,amount:Number,currency:{type:String,default:'INR'},days:Number,status:{type:String,enum:['created','paid'],default:'created'},paymentId:String,paidAt:Date},{timestamps:true});
module.exports={PushSubscription:model('pushSubscription',push),ReminderRun:model('reminderRun',run),Setting:model('appSetting',setting),Duel:model('duel',duel),CommunitySolution:model('communitySolution',solution),SqlSolve:model('sqlSolve',sql),QuizScore:model('quizScore',quiz),Classroom:model('classroom',classroom),Student:model('classStudent',student),Payment:model('premiumPayment',payment)};
