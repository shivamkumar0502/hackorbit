const axios=require('axios');
// Uses an HTTPS email API, because hosts such as Render's free plan can block SMTP ports.
const from=()=>process.env.EMAIL_FROM;
const ready=()=>Boolean(from()&&(process.env.BREVO_API_KEY||process.env.RESEND_API_KEY));
async function sendMail({to,subject,text,html}){
 if(process.env.BREVO_API_KEY)return axios.post('https://api.brevo.com/v3/smtp/email',{sender:{name:'HackOrbit',email:from()},to:[{email:to}],subject,textContent:text,htmlContent:html},{headers:{'api-key':process.env.BREVO_API_KEY},timeout:15000});
 return axios.post('https://api.resend.com/emails',{from:`HackOrbit <${from()}>`,to:[to],subject,text,html},{headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`},timeout:15000});
}
module.exports={ready,sendMail};
