const webpush=require('web-push');
const {Setting,PushSubscription}=require('../models/engagement');
const site=require('./site');
// Only real browser push services, so the server cannot be pointed at other addresses.
const hosts=/^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)$/;
function validSubscription(s){try{const u=new URL(s.endpoint);return u.protocol==='https:'&&!u.port&&!u.username&&hosts.test(u.hostname)&&s.endpoint.length<1000&&/^[\w-]{80,100}=?$/.test(s.keys?.p256dh)&&/^[\w-]{20,30}=*$/.test(s.keys?.auth);}catch{return false;}}
let keys=null;
// Created once and kept in the database, so no environment setup is needed.
async function vapid(){
 if(keys)return keys;
 const made=webpush.generateVAPIDKeys();
 try{await Setting.updateOne({_id:'vapid'},{$setOnInsert:made},{upsert:true});}catch(error){if(error.code!==11000)throw error;}
 const row=await Setting.findById('vapid').lean();return keys={publicKey:row.publicKey,privateKey:row.privateKey};
}
async function send(row,message){
 const details=await vapid();
 try{await webpush.sendNotification({endpoint:row.endpoint,keys:row.keys},JSON.stringify(message),{TTL:14400,timeout:10000,vapidDetails:{subject:site(),...details}});return true;}
 catch(error){if([403,404,410].includes(error.statusCode))await PushSubscription.deleteOne({_id:row._id});return false;}
}
module.exports={validSubscription,vapid,send};
