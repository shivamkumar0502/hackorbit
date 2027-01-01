const mongoose=require('mongoose');const {Schema}=mongoose;
const model=(name,schema)=>mongoose.models[name]||mongoose.model(name,schema);
const user={type:Schema.Types.ObjectId,ref:'user',required:true},exam={type:String,enum:['aptitude','gate'],required:true};
// A mock keeps a copy of its questions, so later edits to the bank never change a result.
const attempt=new Schema({userId:user,exam,questions:{type:[Schema.Types.Mixed],required:true},answers:{type:Schema.Types.Mixed,default:{}},startedAt:{type:Date,required:true},endsAt:{type:Date,required:true},finishedAt:{type:Date,default:null},running:{type:Boolean,default:true},score:Number,total:Number,correct:Number,wrong:Number},{timestamps:true,minimize:false});
attempt.index({userId:1,exam:1,startedAt:-1});attempt.index({userId:1,exam:1},{unique:true,partialFilterExpression:{running:true}});
const topic=new Schema({userId:user,exam,topic:{type:String,required:true},answered:{type:Number,default:0},correct:{type:Number,default:0},recent:{type:[String],default:[]}},{timestamps:true});
topic.index({userId:1,exam:1,topic:1},{unique:true});
// Questions written by administrators, used together with the built-in bank.
const question=new Schema({exam,topic:{type:String,required:true},type:{type:String,enum:['mcq','msq','nat'],required:true},marks:{type:Number,enum:[1,2],required:true},prompt:{type:String,required:true,maxlength:2000},code:{type:String,maxlength:3000},options:{type:[String],default:undefined},answer:{type:Schema.Types.Mixed,required:true},explanation:{type:String,required:true,maxlength:2000}},{timestamps:true});
question.index({exam:1,topic:1});
const video=new Schema({problemId:{type:Schema.Types.ObjectId,ref:'problem',required:true,unique:true},youtubeId:{type:String,required:true},language:{type:String,enum:['hinglish','hindi','english'],default:'hinglish'}},{timestamps:true});
module.exports={ExamAttempt:model('examAttempt',attempt),ExamTopic:model('examTopic',topic),ExamQuestion:model('examQuestion',question),ProblemVideo:model('problemVideo',video)};
