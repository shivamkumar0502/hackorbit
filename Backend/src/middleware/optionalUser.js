const jwt=require('jsonwebtoken');
const User=require('../models/user');
const tokenBlocklist=require('../utils/tokenBlocklist');
// For public pages: sets req.result when the session is valid, otherwise continues as a guest.
module.exports=async(req,res,next)=>{
 const token=req.cookies?.token;if(!token)return next();
 try{const payload=jwt.verify(token,process.env.JWT_KEY),user=payload._id&&await User.findById(payload._id);if(user&&!require('../utils/session').isStale(payload,user)&&!await tokenBlocklist.isBlocked(token))req.result=user;}catch{/* An expired or invalid session is a guest. */}
 next();
};
