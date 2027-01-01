






        






const express = require('express')
const app = express();
const path = require('node:path');
require('dotenv').config();

const main = require('./config/db')
const cookieParser = require('cookie-parser');
const cors = require('cors')

const authRouter = require("./routes/userauth");
const profileRoutes = require("./routes/profile");
const problemRouter = require("./routes/problemCreator");
const submitRouter = require("./routes/submit")
const aiRouter = require("./routes/aiChatting")
const videoRouter = require("./routes/videoCreator");
const interviewRoutes = require("./routes/interview");



app.use(cors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map(url => url.trim()),
    credentials: true
}));

app.set('trust proxy', 1);
// The payment webhook signature covers the exact bytes of the request.
app.use(express.json({ verify: (req, res, buffer) => { if (req.originalUrl === '/api/billing/webhook') req.rawBody = buffer; } }));
app.use(cookieParser());

// Vercel proxies /api, so make sure no shared cache stores per-user responses.
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'private, no-cache');
    next();
});

app.use('/auth', authRouter);
app.use('/api/auth', authRouter);
app.use('/user', profileRoutes);
app.use('/api/user', profileRoutes);
app.use('/problem', problemRouter);
app.use('/api/problem', problemRouter);
app.use('/submission', submitRouter);
app.use('/api/submission', submitRouter);
app.use('/ai', aiRouter);
app.use('/api/ai', aiRouter);
app.use('/video', videoRouter);
app.use('/api/video', videoRouter);
app.use('/interview', interviewRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/contest', require('./routes/contest'));
app.use('/api/learn', require('./routes/learn'));
app.use('/api/practice', require('./routes/practiceGrowth'));
app.use('/api/peer', require('./routes/peer'));
app.use('/api/features',require('./routes/platformFeatures'));
app.use('/api/peer-media',require('./routes/peerMedia'));
app.use('/api/events', require('./routes/events'));
app.use('/api/community', require('./routes/community'));
app.use('/api/reminders', require('./routes/reminders'));
app.use('/api/duels', require('./routes/duels'));
app.use('/api/solutions', require('./routes/solutions'));
app.use('/api/sql', require('./routes/sql'));
app.use('/api/quiz', require('./routes/quiz'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/problem-videos', require('./routes/problemVideos'));
app.use('/api/classrooms', require('./routes/classrooms'));
app.use('/api/billing', require('./routes/billing'));
app.get('/api/sitemap.xml', require('./controllers/sitemap'));
app.use("/uploads", express.static("uploads"));


app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// On Render the website lives on Vercel, so page visits are sent there.
// Elsewhere (for example a local production run) Express still serves the build.
const siteUrl = process.env.SITE_URL || (process.env.RENDER ? 'https://hackorbit-nine.vercel.app' : '');
if (siteUrl) {
    app.get('/{*path}', (req, res) => res.redirect(302, siteUrl.replace(/\/+$/, '') + req.originalUrl));
} else {
    const frontendDir = path.resolve(__dirname, '../../frontend/dist');
    app.use(express.static(frontendDir));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(frontendDir, 'index.html')));
}

const InitalizeConnection = async ()=>{
    try{
        await main();
        console.log("DB Connected");
        // Older versions declared problemSolved unique, which stops a second user from solving the same problem.
        await require('./models/user').collection.dropIndex('problemSolved_1').catch(() => {});
        try {
            const library = await require('./services/installPracticeProblems')();
            console.log('Practice library', library);
        } catch { console.error('Practice library installation failed. Retry from the admin video manager.'); }

        app.listen(process.env.PORT || 5000, '0.0.0.0', ()=>{
            console.log("Server listening at port number: "+ process.env.PORT);
        })
    }
    catch(err){
        console.error('Startup failed:', err.message);
        process.exit(1);
    }
}

InitalizeConnection();
