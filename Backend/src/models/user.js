
const mongoose = require('mongoose');
const {} = mongoose;

const userSchema = new  mongoose.Schema({
    profileImage: { type: String, default: '' },
    firstName:{
        type: String,
        required:true,
        minLength:3,
        maxLength:20
    },
    lastName:{
        type: String,
        minLength:3,
        maxLength:20
    },
    emailId:{
        type:String,
        required:true,
        unique:true,
        trim:true,
        lowercase:true,
        immutable:true
    },
    age:{
        type:Number,
        min:6,
        max:80
    },
    role:{
        type:String,
        enum:['user','admin'],
        default:'user'
    },
    problemSolved:{
        type:[{
            type:mongoose.Schema.Types.ObjectId,
            ref:'problem',
        }]
    },
    googleId:{ type:String, unique:true, sparse:true },
    emailVerified:{ type:Boolean, default:false },
    sessionsValidFrom:Date,
    premiumUntil:Date,
    savedProblems:{
        type:[{
            type:mongoose.Schema.Types.ObjectId,
            ref:'problem',
        }]
    },
    password:{
        type:String,
        required:true
    }
},{
    timestamps:true
});

userSchema.post('findOneAndDelete',async function (userInfo){
    if(userInfo){
        await mongoose.model('submission').deleteMany({userId:userInfo._id});
        const {Member,Certificate}=require('./community');
        await Promise.all([Member.deleteMany({userId:userInfo._id}),Certificate.deleteMany({userId:userInfo._id})]);
        const e=require('./engagement'),userId=userInfo._id,classes=await e.Classroom.find({teacher:userId}).distinct('_id');
        await Promise.all([e.PushSubscription.deleteMany({userId}),e.Duel.deleteMany({$or:[{host:userId},{guest:userId}]}),e.CommunitySolution.deleteMany({author:userId}),e.CommunitySolution.updateMany({votes:userId},{$pull:{votes:userId}}),e.SqlSolve.deleteMany({userId}),e.QuizScore.deleteMany({userId}),e.Student.deleteMany({$or:[{userId},{classId:{$in:classes}}]}),e.Classroom.deleteMany({teacher:userId}),require('./account').PasswordReset.deleteMany({userId}),require('./exam').ExamAttempt.deleteMany({userId}),require('./exam').ExamTopic.deleteMany({userId})]);
    }
});

const User = mongoose.model("user",userSchema);
module.exports = User;