// Limits for free and premium members. Premium exists only when payments are configured.
const price=()=>{const n=Number(process.env.PREMIUM_PRICE_INR);return Number.isInteger(n)&&n>=1&&n<=100000?n:0;};
const premiumOn=()=>Boolean(price()&&process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET);
const isPremium=user=>Boolean(user?.premiumUntil&&+new Date(user.premiumUntil)>Date.now());
const number=(name,fallback)=>{const n=Number(process.env[name]);return Number.isInteger(n)&&n>0?n:fallback;};
const limits=premium=>premium?{reviews:number('PREMIUM_AI_DAILY_LIMIT',100),interviews:number('PREMIUM_INTERVIEW_DAILY_LIMIT',20),classSize:300}:{reviews:number('AI_DAILY_LIMIT',20),interviews:number('INTERVIEW_DAILY_LIMIT',5),classSize:40};
module.exports={price,premiumOn,isPremium,limits,limitsFor:user=>limits(isPremium(user)),PREMIUM_DAYS:30};
