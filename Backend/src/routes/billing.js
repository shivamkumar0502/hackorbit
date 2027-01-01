const router=require('express').Router(),axios=require('axios'),{createHmac,timingSafeEqual}=require('node:crypto');
const User=require('../models/user'),{Payment}=require('../models/engagement'),{wrap,fail}=require('../utils/http');
const {price,premiumOn,isPremium,limits,PREMIUM_DAYS}=require('../utils/plan');
const signed=(text,secret,signature)=>{if(!secret||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return false;return timingSafeEqual(Buffer.from(createHmac('sha256',secret).update(text).digest('hex'),'hex'),Buffer.from(signature,'hex'));};
const api=(method,path,data)=>axios({method,url:`https://api.razorpay.com/v1${path}`,data,auth:{username:process.env.RAZORPAY_KEY_ID,password:process.env.RAZORPAY_KEY_SECRET},timeout:15000});
// Marks an order paid once, then adds the days it bought. Repeated calls change nothing.
async function activate(orderId,paymentId,amount){
 const row=await Payment.findOneAndUpdate({orderId,status:'created',amount},{$set:{status:'paid',paymentId,paidAt:new Date()}},{new:true}).lean();
 if(row)await User.updateOne({_id:row.userId},[{$set:{premiumUntil:{$add:[{$max:['$premiumUntil','$$NOW']},row.days*86400000]}}}],{updatePipeline:true});
 return row;
}
router.post('/webhook',wrap(async(req,res)=>{
 if(!signed(req.rawBody||'',process.env.RAZORPAY_WEBHOOK_SECRET,req.get('x-razorpay-signature')))fail('Invalid signature.',401);
 const payment=req.body?.payload?.payment?.entity;
 if(req.body?.event==='payment.captured'&&payment?.status==='captured'&&payment.currency==='INR'&&typeof payment.order_id==='string')await activate(payment.order_id,payment.id,payment.amount);
 res.json({received:true});
}));
router.use(require('../middleware/userMiddleware'));
router.get('/',wrap(async(req,res)=>res.json({available:premiumOn(),price:price(),days:PREMIUM_DAYS,premium:isPremium(req.result),until:isPremium(req.result)?req.result.premiumUntil:null,free:limits(false),paid:limits(true)})));
router.post('/order',wrap(async(req,res)=>{
 if(!premiumOn())fail('Premium is not available yet.',503);
 if(await Payment.countDocuments({userId:req.result._id,status:'created',createdAt:{$gt:new Date(Date.now()-3600000)}})>=10)fail('Too many payment attempts. Please try again in an hour.',429);
 const amount=price()*100;let order;
 try{order=(await api('post','/orders',{amount,currency:'INR',payment_capture:1,receipt:`u${String(req.result._id).slice(-12)}-${Date.now()}`,notes:{product:`HackOrbit Premium ${PREMIUM_DAYS} days`}})).data;}catch(error){console.error('Razorpay order failed',error.response?.status||error.code);fail('The payment service is unavailable. You have not been charged.',503);}
 await Payment.create({orderId:order.id,userId:req.result._id,amount,days:PREMIUM_DAYS});
 res.status(201).json({orderId:order.id,amount,currency:'INR',keyId:process.env.RAZORPAY_KEY_ID});
}));
router.post('/verify',wrap(async(req,res)=>{
 const {orderId,paymentId,signature}=req.body||{};if(!premiumOn())fail('Premium is not available yet.',503);
 if(typeof orderId!=='string'||typeof paymentId!=='string'||!/^pay_\w{5,40}$/.test(paymentId)||!signed(`${orderId}|${paymentId}`,process.env.RAZORPAY_KEY_SECRET,signature))fail('This payment could not be verified.',400);
 const row=await Payment.findOne({orderId,userId:req.result._id}).lean();if(!row)fail('Order not found.',404);
 if(row.status!=='paid'){
  let payment;try{payment=(await api('get',`/payments/${paymentId}`)).data;}catch{fail('Payment received, but not confirmed yet. Refresh this page in a minute.',503);}
  if(payment.order_id!==orderId||payment.amount!==row.amount||payment.currency!=='INR')fail('This payment does not match the order.',400);
  if(payment.status!=='captured')return res.status(202).json({premium:false,message:'Your payment is being confirmed. Refresh this page in a minute.'});
  await activate(orderId,paymentId,row.amount);
 }
 const user=await User.findById(req.result._id).select('premiumUntil').lean();res.json({premium:isPremium(user),until:user.premiumUntil});
}));
module.exports=router;module.exports.signed=signed;
