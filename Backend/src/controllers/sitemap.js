const Problem=require('../models/problem');
const site=()=>(process.env.SITE_URL||'https://hackorbit-nine.vercel.app').replace(/\/+$/,'');
module.exports=async(req,res)=>{
 try{
  const problems=await Problem.find({}).select('_id').lean(),paths=['/','/practice','/visualizer',...problems.map(p=>`/problem/${p._id}`)];
  res.set('Cache-Control','public, max-age=3600').type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(path=>`<url><loc>${site()}${path}</loc></url>`).join('\n')}\n</urlset>\n`);
 }catch{res.status(503).type('text/plain').send('Sitemap unavailable. Please retry.');}
};
