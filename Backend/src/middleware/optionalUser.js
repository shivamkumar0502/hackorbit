const jwt=require('jsonwebtoken');
const User=require('../models/user');
const tokenBlocklist=require('../utils/tokenBlocklist');
// For public pages: sets req.result when the session is valid, otherwise continues as a guest.
module.exports=async(req,res,next)=>{
 const token=req.cookies?.token;if(!token)return next();
 try{const {_id}=jwt.verify(token,process.env.JWT_KEY);const user=_id&&await User.findById(_id);if(user&&!await tokenBlocklist.isBlocked(token))req.result=user;}catch{/* An expired or invalid session is a guest. */}
 next();
};
