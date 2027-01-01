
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
    }
});

const User = mongoose.model("user",userSchema);
module.exports = User;