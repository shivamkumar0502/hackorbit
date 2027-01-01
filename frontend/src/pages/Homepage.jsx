import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import { ArrowRight, Search, Shuffle, Star, Check, Code2, Target, Building2, ChevronLeft, ChevronRight, SlidersHorizontal, BookOpen } from 'lucide-react';
import PlatformNav from '../components/PlatformNav';
import Footer from '../components/Footer';
import DailyActivity from '../components/DailyActivity';
import axiosClient from '../utils/axiosClient';
import usePageTitle from '../hooks/usePageTitle';
import './Platform.css';

const PAGE_SIZE = 10;

export default function Homepage() {
  const user = useSelector(state => state.auth.user), navigate = useNavigate();
  usePageTitle('Practice coding problems', 'Solve original DSA problems in JavaScript, Python, C++ and Java with hints, solutions and instant test results.');
  const [problems, setProblems] = useState([]), [solved, setSolved] = useState([]), [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const [expandedTopics,setExpandedTopics]=useState(false);
  const [query, setQuery] = useState(''), [topic, setTopic] = useState('all'), [difficulty, setDifficulty] = useState('all'), [status, setStatus] = useState('all'), [sort, setSort] = useState('default'), [page, setPage] = useState(1);
  const savedKey = `hackorbit:saved:${user?._id}`;
  const [saved, setSaved] = useState([]), [saveError, setSaveError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled(['/problem/getAllProblem', ...(user ? ['/problem/problemSolvedByUser', '/user/profile'] : [])].map(path => axiosClient.get(path, { signal: controller.signal }))).then(results => {
      if (controller.signal.aborted) return;
      if (results[0].status === 'fulfilled') { setProblems(results[0].value.data); setError(''); } else setError('Unable to load problems. Please retry.');
      if (results[1]?.status === 'fulfilled') setSolved(results[1].value.data.map(item => item._id));
      if (results[2]?.status === 'fulfilled') setProfile(results[2].value.data);
      setLoading(false);
    });
    return () => controller.abort();
  }, [retry, user]);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController(), signal = controller.signal;
    // Older versions kept saved problems in this browser. Move them into the account once.
    let local = []; try { local = JSON.parse(localStorage.getItem(savedKey) || '[]'); } catch { /* Nothing to move. */ }
    const request = Array.isArray(local) && local.length ? axiosClient.post('/problem/saved/import', { ids: local }, { signal }).then(response => { try { localStorage.removeItem(savedKey); } catch { /* Importing again is harmless. */ } return response; }) : axiosClient.get('/problem/saved', { signal });
    request.then(response => setSaved(response.data)).catch(() => { if (!signal.aborted) setSaveError('Saved problems could not be loaded. Refresh to retry.'); });
    return () => controller.abort();
  }, [user, savedKey]);
  const changeFilter = (setter, value) => { setter(value); setPage(1); };
  async function favorite(id) {
    if (!user) return navigate('/login', { state: { from: '/practice' } });
    const save = !saved.includes(id), apply = on => setSaved(items => on ? [...new Set([...items, id])] : items.filter(item => item !== id));
    apply(save); setSaveError('');
    try { await axiosClient.put(`/problem/saved/${id}`, { saved: save }); } catch { apply(!save); setSaveError('Could not update saved problems. Please retry.'); }
  }
  const acceptance = item => item.totalSubmissions ? item.acceptedSubmissions / item.totalSubmissions * 100 : null;
  const topics = [...new Set(problems.flatMap(item => Array.isArray(item.tags) ? item.tags : [item.tags]).filter(Boolean))];
  const filtered = problems.filter(item => item.title.toLowerCase().includes(query.toLowerCase().trim()) && (topic === 'all' || (Array.isArray(item.tags) ? item.tags.includes(topic) : item.tags === topic)) && (difficulty === 'all' || item.difficulty === difficulty) && (status === 'all' || status === 'solved' && solved.includes(item._id) || status === 'unsolved' && !solved.includes(item._id) || status === 'saved' && saved.includes(item._id)));
  filtered.sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'difficulty' ? ['easy', 'medium', 'hard'].indexOf(a.difficulty) - ['easy', 'medium', 'hard'].indexOf(b.difficulty) : sort === 'acceptance' ? (acceptance(b) ?? -1) - (acceptance(a) ?? -1) : 0);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), currentPage = Math.min(page, pages);
  const weekDates = Array.from({ length: 7 }, (_, i) => { const day = new Date(); day.setDate(day.getDate() - i); return day.toLocaleDateString('en-CA'); });
  const activeDays = weekDates.filter(day => profile?.activity?.[day]).length;
  return <main className="hub-page practice-page"><PlatformNav /><div className="practice-heading"><div><span className="hub-eyebrow">THE PRACTICE ROOM</span><h1>One problem closer.</h1><p>Build your fundamentals. Find your rhythm. Be interview ready.</p></div><Link className="hub-link" to="/leaderboard">Leaderboard <ArrowRight size={16} /></Link></div>
    <div className="practice-feature-grid"><Link className="practice-feature feature-blue" to="/interview"><div className="feature-symbol"><Building2 size={27} /></div><span>PREPARE WITH PURPOSE</span><h2>Your next company.<br />Your next challenge.</h2><p>Choose a company, role and interview round.</p><b>Start a mock interview <ArrowRight size={16} /></b></Link><button className="practice-feature feature-green" onClick={() => { changeFilter(setStatus, 'unsolved'); document.getElementById('problem-library')?.scrollIntoView({ behavior: 'smooth' }); }}><div className="feature-symbol"><Code2 size={27} /></div><span>CONSISTENCY COMPOUNDS</span><h2>Make practice<br />your daily habit.</h2><p>{problems.length} problems. One focused session at a time.</p><b>Explore unsolved problems <ArrowRight size={16} /></b></button><Link className="practice-feature feature-purple" to="/profile"><div className="feature-symbol"><Target size={27} /></div><span>EVERY ATTEMPT COUNTS</span><h2>See how far<br />you have come.</h2><p>Activity, streaks and a clearer view of your progress.</p><b>View your dashboard <ArrowRight size={16} /></b></Link></div>
    <div className="practice-layout"><section className="problem-library" id="problem-library"><div className="topic-heading"><h2>Popular Topics</h2><span>{topics.length} topics</span></div><div className="topic-chips"><button className={topic === 'all' ? 'selected' : ''} onClick={() => changeFilter(setTopic, 'all')}>All Topics <small>{problems.length}</small></button>{topics.filter((tag,index)=>expandedTopics||index<8||tag===topic).map(tag => <button key={tag} className={topic === tag ? 'selected' : ''} onClick={() => changeFilter(setTopic, topic === tag ? 'all' : tag)}>{({array:'Arrays',linkedList:'Linked Lists',dp:'Dynamic Programming',graph:'Graphs',prefix:'Prefix Sum',twoPointers:'Two Pointers',hash:'Hashing',slidingWindow:'Sliding Window',string:'Strings',binarySearch:'Binary Search',sorting:'Sorting',stack:'Stacks',queue:'Queues',tree:'Trees',bst:'Binary Search Trees',dsu:'Disjoint Sets',greedy:'Greedy',heap:'Heaps',bit:'Bit Manipulation',math:'Mathematics',backtracking:'Backtracking'})[tag] || tag}<small>{problems.filter(item => item.tags === tag || Array.isArray(item.tags) && item.tags.includes(tag)).length}</small></button>)}</div>{topics.length>8&&<button className="topic-expand" aria-expanded={expandedTopics} onClick={()=>setExpandedTopics(value=>!value)}>{expandedTopics?'Show fewer topics':'Show more topics'}</button>}<div className="company-strip"><span><Building2 size={15} /> Company practice</span>{['Google', 'Amazon', 'Microsoft', 'Meta', 'Uber'].map(company => <Link key={company} to={`/interview?company=${company}`}>{company}<ArrowRight size={11} /></Link>)}</div>
      <div className="problem-controls"><label className="problem-search"><Search size={17} /><input aria-label="Search problems" placeholder="Search a problem…" value={query} onChange={event => changeFilter(setQuery, event.target.value)} /></label><select aria-label="Difficulty" value={difficulty} onChange={event => changeFilter(setDifficulty, event.target.value)}><option value="all">All difficulties</option>{['easy', 'medium', 'hard'].map(level => <option key={level} value={level}>{level}</option>)}</select><button className={`save-later ${status === 'saved' ? 'selected' : ''}`} onClick={() => changeFilter(setStatus, status === 'saved' ? 'all' : 'saved')}><Star size={15} /> Solve Later</button><button className="random-problem" title="Pick a random filtered problem" disabled={!filtered.length} onClick={() => { const item = filtered[Math.floor(Math.random() * filtered.length)]; window.location.assign(`/problem/${item._id}`); }}><Shuffle size={17} /></button></div>
      <div className="problem-list-meta"><div><SlidersHorizontal size={14} /><select aria-label="Problem status" value={status} onChange={event => changeFilter(setStatus, event.target.value)}><option value="all">All problems</option><option value="solved">Solved</option><option value="unsolved">Unsolved</option><option value="saved">Saved for later</option></select><span>{filtered.length} problems</span></div><select aria-label="Sort problems" value={sort} onChange={event => changeFilter(setSort, event.target.value)}><option value="default">Default order</option><option value="title">Title A–Z</option><option value="difficulty">Difficulty</option><option value="acceptance">Acceptance ↓</option></select></div>
      {loading ? <div className="hub-empty" role="status">Loading problems…</div> : error ? <div className="hub-empty" role="alert"><p>{error}</p><button onClick={() => { setLoading(true); setRetry(value => value + 1); }}>Retry</button></div> : <><div className="problem-table-scroll"><table className="practice-table"><thead><tr><th>Status</th><th>#</th><th>Title</th><th>Acceptance</th><th>Difficulty</th><th><Star size={14} /></th></tr></thead><tbody>{filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((item, index) => <tr key={item._id}><td>{solved.includes(item._id) ? <span title="Solved" className="solved-check"><Check size={15} /></span> : <span className="unsolved-circle" title="Unsolved" />}</td><td className="problem-number">{(currentPage - 1) * PAGE_SIZE + index + 1}</td><td><Link to={`/problem/${item._id}`}>{item.title}</Link></td><td className="acceptance-value">{acceptance(item) === null ? '—' : `${acceptance(item).toFixed(1)}%`}</td><td><span className={`problem-level ${item.difficulty}`}>{item.difficulty}</span></td><td><button className={`favorite-button ${saved.includes(item._id) ? 'is-saved' : ''}`} aria-label={`${saved.includes(item._id) ? 'Unsave' : 'Save'} ${item.title}`} aria-pressed={saved.includes(item._id)} onClick={() => favorite(item._id)}><Star size={16} fill={saved.includes(item._id) ? 'currentColor' : 'none'} /></button></td></tr>)}</tbody></table></div>{!filtered.length && <div className="hub-empty"><Search size={25} /><h3>No problems match these filters.</h3><button onClick={() => { setTopic('all'); setDifficulty('all'); setStatus('all'); setQuery(''); setPage(1); }}>Clear filters</button></div>}<div className="practice-pagination"><span role="status">{saveError || (user ? 'Saved problems are in your account.' : 'Log in to save problems and track progress.')}</span><div><button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} /></button><span>{currentPage} / {pages}</span><button aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={16} /></button></div></div></>}
    </section><aside className="practice-sidebar"><DailyActivity activity={profile?.activity} /><section className="hub-card weekly-card"><div className="hub-card-heading"><h3><Target size={17} /> Keep showing up</h3></div><strong>{activeDays}<span> / 5 days</span></strong><p>Active days in the last week</p><div className="weekly-track"><i style={{ width: `${Math.min(100, activeDays / 5 * 100)}%` }} /></div><small>Aim for five practice days each week.</small></section><section className="hub-card interview-promo"><BookOpen size={22} /><h3>Turn practice into preparation.</h3><p>Take a focused mock interview for your target company.</p><Link to="/interview">Choose your interview <ArrowRight size={15} /></Link></section></aside></div><Footer /></main>;
}
