const {randomBytes,createHash}=require('node:crypto');
const bcrypt=require('bcrypt'),validator=require('validator');
const {OAuth2Client}=require('google-auth-library');
const User=require('../models/user');
const {PasswordReset}=require('../models/account');
const {startSession,publicUser}=require('../utils/session');
const {add}=require('../utils/rateLimit');
const mailer=require('../utils/mailer'),site=require('../utils/site');
const hash=token=>createHash('sha256').update(token).digest('hex');
// What the login page may offer. The Google client ID is public by design.
const config=(req,res)=>res.json({googleClientId:process.env.GOOGLE_CLIENT_ID||null,passwordReset:mailer.ready()});
async function forgotPassword(req,res){
 const emailId=typeof req.body?.emailId==='string'?req.body.emailId.trim().toLowerCase():'';
 if(!validator.isEmail(emailId))return res.status(400).json({message:'Enter a valid email.'});
 if(!mailer.ready())return res.status(503).json({message:'Password reset by email is not set up yet. Please contact support from the home page.'});
 try{
  if(await add(`forgot:${emailId}`,3600)>3)return res.status(429).json({message:'Too many reset requests. Please try again in an hour.'});
  // The reply is the same whether or not the account exists.
  res.json({message:'If this email has an account, a reset link is on its way. Check your spam folder too.'});
  const user=await User.findOne({emailId}).select('_id firstName').lean();if(!user)return;
  const token=randomBytes(32).toString('hex');
  await PasswordReset.deleteMany({userId:user._id});await PasswordReset.create({_id:hash(token),userId:user._id,expiresAt:new Date(Date.now()+30*60000)});
  const link=`${site()}/reset-password#${token}`;
  await mailer.sendMail({to:emailId,subject:'Reset your HackOrbit password',text:`Open this link within 30 minutes to choose a new password:\n${link}\n\nIf you did not ask for this, ignore this email. Your password has not changed.`,html:`<p>Open this link within 30 minutes to choose a new password:</p><p><a href="${link}">Reset my password</a></p><p>If you did not ask for this, ignore this email. Your password has not changed.</p>`});
 }catch(error){console.error('Password reset email failed',error.response?.status||error.code||error.name);if(!res.headersSent)res.status(503).json({message:'Could not start the reset. Please retry.'});}
}
async function resetPassword(req,res){
 const {token,password}=req.body||{};
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return res.status(400).json({message:'This reset link is not valid. Request a new one.'});
 if(typeof password!=='string'||password.length>72||!validator.isStrongPassword(password))return res.status(400).json({message:'Use 8 to 72 characters with uppercase, lowercase, a number and a symbol.'});
 try{
  const encrypted=await bcrypt.hash(password,10);
  const row=await PasswordReset.findOneAndDelete({_id:hash(token),expiresAt:{$gt:new Date()}});
  if(!row)return res.status(400).json({message:'This reset link has expired or was already used. Request a new one.'});
  const user=await User.findByIdAndUpdate(row.userId,{$set:{password:encrypted,emailVerified:true,sessionsValidFrom:new Date()}},{new:true});
  if(!user)return res.status(400).json({message:'This account no longer exists.'});
  startSession(res,user);res.json({user:publicUser(user),message:'Password changed. Other devices have been signed out.'});
 }catch{res.status(500).json({message:'Could not change the password. Please retry.'});}
}
const nameFrom=(name,emailId)=>{const clean=String(name||'').replace(/\s+/g,' ').trim().slice(0,20).trim(),local=emailId.split('@')[0].slice(0,20);return clean.length>=3?clean:local.length>=3?local:'Coder';};
async function googleLogin(req,res){
 const audience=process.env.GOOGLE_CLIENT_ID;if(!audience)return res.status(503).json({message:'Google login is not set up yet.'});
 if(typeof req.body?.credential!=='string'||req.body.credential.length>5000)return res.status(400).json({message:'Google login failed. Please retry.'});
 let google;
 try{google=(await new OAuth2Client(audience).verifyIdToken({idToken:req.body.credential,audience})).getPayload();}catch{return res.status(401).json({message:'Google could not confirm this login. Please retry.'});}
 if(!google?.sub||!google.email||!google.email_verified)return res.status(401).json({message:'Use a Google account with a verified email.'});
 const emailId=google.email.toLowerCase();
 try{
  const random=async()=>bcrypt.hash(randomBytes(32).toString('hex'),10);
  let user=await User.findOne({googleId:google.sub}),created=false;
  if(!user){
   user=await User.findOne({emailId});
   if(user?.googleId)return res.status(409).json({message:'This email is linked to another Google account. Log in with your password.'});
   // Anyone could have registered this email without proving they own it, so an unproven password and its sessions stop working.
   if(user){const changes={googleId:google.sub,emailVerified:true};if(!user.emailVerified)Object.assign(changes,{password:await random(),sessionsValidFrom:new Date()});user=await User.findByIdAndUpdate(user._id,{$set:changes},{new:true});}
   else{user=await User.create({firstName:nameFrom(google.given_name||google.name,emailId),emailId,password:await random(),role:'user',googleId:google.sub,emailVerified:true});created=true;}
  }
  startSession(res,user);res.status(created?201:200).json({user:publicUser(user)});
 }catch(error){res.status(error.code===11000?409:500).json({message:'Google login could not be completed. Please retry.'});}
}
module.exports={config,forgotPassword,resetPassword,googleLogin};
