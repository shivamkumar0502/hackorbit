// Shared route helpers: readable errors for expected problems, a generic one otherwise.
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(error){if(!error.status)console.error(req.method,req.baseUrl,error.name,error.code||'');if(!res.headersSent)res.status(error.status||500).json({message:error.status?error.message:'Request failed. Please retry.'});}};
module.exports={fail,wrap};
