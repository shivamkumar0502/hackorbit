const jwt=require('jsonwebtoken');
const authCookie=require('./authCookie');
const days=()=>{const n=Number(process.env.SESSION_DAYS);return n>=1&&n<=30?n:7;};
// Signs the user in on this browser.
function startSession(res,user){
 const seconds=days()*86400;
 const token=jwt.sign({_id:user._id,emailId:user.emailId,role:user.role},process.env.JWT_KEY,{expiresIn:seconds});
 res.cookie('token',token,{...authCookie(),maxAge:seconds*1000});
}
// Sessions created before the last password change are no longer valid. JWT times are whole seconds.
const isStale=(payload,user)=>Boolean(user?.sessionsValidFrom)&&payload.iat<Math.floor(+new Date(user.sessionsValidFrom)/1000);
const publicUser=user=>({firstName:user.firstName,emailId:user.emailId,_id:user._id,role:user.role});
module.exports={startSession,isStale,publicUser};
