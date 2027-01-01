// Page styles share class names, so load them in one fixed order whatever page opens first.
import './pages/Platform.css';
import './pages/Workspace.css';
import './pages/Learning.css';
import './pages/Auth.css';
import './components/Footer.css';
import './pages/ProblemPage.css';
import 'react-calendar-heatmap/dist/styles.css';
import './pages/Profile.css';
import './pages/Interview.css';
import './pages/LandingPage.css';
import './pages/Visualizer.css';
import {Routes, Route ,Navigate, useLocation} from "react-router";
import { useDispatch, useSelector } from 'react-redux';
import { checkAuth } from "./authSlice";
import safeDestination from './utils/destination';
import { lazy, Suspense, useEffect, useState } from "react";
import LandingPage from "./pages/LandingPage";

// Each page is a separate chunk, so the first visit only downloads what it shows.
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Homepage = lazy(() => import('./pages/Homepage'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const ProblemPage = lazy(() => import('./pages/ProblemPage'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminDelete = lazy(() => import('./components/AdminDelete'));
const AdminVideo = lazy(() => import('./components/AdminVideo'));
const AdminUpload = lazy(() => import('./components/AdminUpload'));
const Profile = lazy(() => import('./pages/Profile'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const LiveInterview = lazy(() => import('./pages/LiveInterview'));
const InterviewResult = lazy(() => import('./pages/InterviewResult'));
const InterviewLobby = lazy(() => import('./pages/InterviewLobby'));
const Visualizer = lazy(() => import('./pages/Visualizer'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Contest = lazy(() => import('./pages/Contest'));
const Learn = lazy(() => import('./pages/Learn'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const Revision = lazy(() => import('./pages/Revision'));
const Peer = lazy(() => import('./pages/Peer'));
const Events = lazy(() => import('./pages/Events'));
const Compiler = lazy(() => import('./pages/Compiler'));
const PracticePlan = lazy(() => import('./pages/PracticePlan'));
const ForgotPassword = lazy(() => import('./pages/PasswordHelp').then(module => ({ default: module.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/PasswordHelp').then(module => ({ default: module.ResetPassword })));
const Duel = lazy(() => import('./pages/Duel'));
const SqlPractice = lazy(() => import('./pages/SqlPractice'));
const Exam = lazy(() => import('./pages/Exam'));
const MockTest = lazy(() => import('./pages/MockTest'));
const Videos = lazy(() => import('./pages/Videos'));
const AdminQuestions = lazy(() => import('./components/AdminQuestions'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Classes = lazy(() => import('./pages/Classes'));
const Premium = lazy(() => import('./pages/Premium'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Certificate = lazy(() => import('./pages/Certificate'));
const CompanySheets = lazy(() => import('./pages/CompanySheets'));
const progressTool = name => lazy(() => import('./pages/ProgressTools').then(module => ({ default: module[name] })));
const Analytics = progressTool('Analytics');
const PublicProfileSettings = progressTool('PublicProfileSettings');
const PublicProfile = progressTool('PublicProfile');
const QualityPanel = progressTool('QualityPanel');
const IntegrityReview = progressTool('IntegrityReview');

// These pages do not need the session, so they render while the API is still waking up.
const isPublicPage = path => /^\/(visualizer|login|signup|forgot-password|reset-password)?\/?$/.test(path) || /^\/(u|certificate)\/[^/]+\/?$/.test(path);

function PageLoader({ waking = false }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waking) return;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [waking]);
  return <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: '#171718', color: '#dedee3' }} role="status">
    <span className="loading loading-spinner loading-lg"></span>
    {slow && <p>Waking up the server. This can take up to a minute.</p>}
  </div>;
}

function App(){
  
  const dispatch = useDispatch();
  const location = useLocation();
  const loginDestination = safeDestination(location.state?.from);
  const {isAuthenticated,user,initialized} = useSelector((state)=>state.auth);

  // check initial authentication
  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);
  
  if (!initialized && !isPublicPage(location.pathname)) return <PageLoader waking />;

  return(
  <Suspense fallback={<PageLoader />}>
    <Routes>
<Route path="/analytics" element={<Analytics/>}/>
<Route path="/profile/share" element={<PublicProfileSettings/>}/>
<Route path="/u/:slug" element={<PublicProfile/>}/>
<Route path="/admin/quality" element={<QualityPanel/>}/>
<Route path="/events/:eventId/review" element={<IntegrityReview/>}/>

{/* Landing Page */}

<Route path="/" element={<LandingPage />} />
<Route path="/visualizer" element={<Visualizer />} />
<Route path="/dashboard" element={<Dashboard />} />
<Route path="/contest" element={<Contest />} />
<Route path="/learn" element={<Learn />} />
<Route path="/compiler" element={<Compiler />} />
<Route path="/plan" element={<PracticePlan />} />
<Route path="/sheets" element={<CompanySheets />} />
<Route path="/roadmap" element={<Roadmap />} />
<Route path="/revision" element={<Revision />} />
<Route path="/peer" element={<Peer />} />
<Route path="/peer/:invite" element={<Peer />} />
<Route path="/events" element={<Events />} />
<Route path="/leaderboard" element={<Leaderboard />} />
<Route path="/forgot-password" element={<ForgotPassword />} />
<Route path="/reset-password" element={<ResetPassword />} />
<Route path="/challenge" element={<Duel />} />
<Route path="/challenge/:invite" element={<Duel />} />
<Route path="/sql" element={<SqlPractice />} />
<Route path="/sql/:key" element={<SqlPractice />} />
<Route path="/aptitude" element={<Exam key="aptitude" exam="aptitude" />} />
<Route path="/aptitude/:topic" element={<Exam key="aptitude" exam="aptitude" />} />
<Route path="/gate" element={<Exam key="gate" exam="gate" />} />
<Route path="/gate/:topic" element={<Exam key="gate" exam="gate" />} />
<Route path="/mock/:mockId" element={<MockTest />} />
<Route path="/videos" element={<Videos />} />
<Route path="/quiz" element={<Quiz />} />
<Route path="/quiz/:subject" element={<Quiz />} />
<Route path="/classes" element={<Classes />} />
<Route path="/classes/:classId" element={<Classes />} />
<Route path="/premium" element={<Premium />} />
<Route path="/certificate/:code" element={<Certificate />} />
<Route path="/events/:eventId" element={<Events />} />

{/* Auth */}

<Route path="/login" element={isAuthenticated ? <Navigate to={loginDestination} replace /> : <Login />} />

<Route path="/signup" element={isAuthenticated ? <Navigate to={loginDestination} replace /> : <Signup />} />

{/* Main Platform */}
<Route path="/practice" element={<Homepage key={user?._id} />} />

<Route path="/home" element={<Homepage key={user?._id} />} />

<Route path="/profile" element={isAuthenticated ? <Profile /> : <Navigate to="/login" />} />

{/* <Route path="/problem/:problemId" element={<ProblemPage />} /> */}
<Route
path="/problem/:problemId"
element={<ProblemPage />}
/>

<Route path="*" element={<Navigate to="/" />} />

{/* Interview */}
<Route path="/live-interview/:sessionId" element={isAuthenticated ? <LiveInterview /> : <Navigate to="/login" />} />
<Route path="/interview-result/:sessionId" element={isAuthenticated ? <InterviewResult /> : <Navigate to="/login" />} />

<Route path="/interview" element={isAuthenticated ? <InterviewPage /> : <Navigate to="/login" />} />

<Route path="/live-interview" element={isAuthenticated ? <LiveInterview /> : <Navigate to="/login" />} />

<Route path="/interview-result" element={isAuthenticated ? <InterviewResult /> : <Navigate to="/login" />} />

<Route path="/interview-lobby" element={isAuthenticated ? <InterviewLobby /> : <Navigate to="/login" />} />

{/* Admin */}

<Route path="/admin" element={isAuthenticated && user?.role === 'admin' ? <Admin /> : <Navigate to="/" />} />

<Route path="/admin/create" element={isAuthenticated && user?.role === 'admin' ? <AdminPanel /> : <Navigate to="/" />} />

<Route path="/admin/delete" element={isAuthenticated && user?.role === 'admin' ? <AdminDelete /> : <Navigate to="/" />} />

<Route path="/admin/questions" element={isAuthenticated && user?.role === 'admin' ? <AdminQuestions /> : <Navigate to="/" />} />
<Route path="/admin/video" element={isAuthenticated && user?.role === 'admin' ? <AdminVideo /> : <Navigate to="/" />} />

<Route 
path="/admin/upload/:problemId"
element={
isAuthenticated && user?.role === 'admin'
? <AdminUpload />
: <Navigate to="/" />
}
/>

</Routes>
  </Suspense>
  )
}

export default App;
