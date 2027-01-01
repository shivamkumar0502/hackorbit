







        







        









    


    
    




















    

  
      

    
    

      





const authCookie = require('../utils/authCookie');
const { startSession } = require('../utils/session');
const tokenBlocklist = require("../utils/tokenBlocklist");
const User =  require("../models/user")
const validate = require('../utils/validator');
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const Submission = require("../models/submission")


const register = async (req,res)=>{
    
    try{

      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      // Copy only the fields a visitor may set.
      const user = await User.create({ firstName, emailId, password: await bcrypt.hash(password, 10), role: 'user' });
     const reply = {
        firstName: user.firstName,
        emailId: user.emailId,
        _id: user._id,
        role:user.role,
    }
    
     startSession(res, user);
     res.status(201).json({
        user:reply,
        message:"Loggin Successfully"
    })
    }
    catch(err){
        res.status(400).json({message: err.code === 11000 ? 'Email already registered' : err.message});
    }
}


const login = async (req,res)=>{

    try{
        const {password} = req.body;
        const emailId = typeof req.body.emailId === 'string' ? req.body.emailId.trim().toLowerCase() : '';


        if(!emailId)
            throw new Error("Invalid Credentials");
        if(!password)
            throw new Error("Invalid Credentials");

        const user = await User.findOne({emailId});

        if (!user || typeof password !== 'string') throw new Error('Invalid Credentials');
        const match = await bcrypt.compare(password,user.password);

        if(!match)
            throw new Error("Invalid Credentials");

        const reply = {
            firstName: user.firstName,
            emailId: user.emailId,
            _id: user._id,
            role:user.role,
        }

        startSession(res, user);
        res.status(201).json({
            user:reply,
            message:"Loggin Successfully"
        })
    }
    catch(err){
        res.status(401).json({message: 'Invalid email or password'});
    }
}



const logout = async(req,res)=>{

    try{
        const {token} = req.cookies;
        const payload = jwt.decode(token);


        await tokenBlocklist.block(token, payload.exp);

    res.clearCookie("token", authCookie());
    res.send("Logged Out Succesfully");

    }
    catch(err){
       res.status(503).send("Error: "+err);
    }
}


const adminRegister = async(req,res)=>{
    try{
      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      // Create the account without replacing the administrator's own session.
      await User.create({ firstName, emailId, password: await bcrypt.hash(password, 10), role: req.body.role === 'admin' ? 'admin' : 'user' });
     res.status(201).send("User Registered Successfully");
    }
    catch(err){
        res.status(400).json({message: err.code === 11000 ? 'Email already registered' : err.message});
    }
}

const deleteProfile = async(req,res)=>{
  
    try{
       const userId = req.result._id;
      
    await User.findByIdAndDelete(userId);

    
    
    res.status(200).send("Deleted Successfully");

    }
    catch(err){
      
        res.status(500).send("Internal Server Error");
    }
}


module.exports = {register, login,logout,adminRegister,deleteProfile};


