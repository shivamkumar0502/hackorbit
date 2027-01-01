import { useState } from 'react';
import { Link } from 'react-router';
import PlatformNav from '../components/PlatformNav';
import { ResourceState } from '../components/LearningFrame';
import YouTubeVideo from '../components/YouTubeVideo';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import './Platform.css';
import './Workspace.css';
import './Learning.css';
export default function Videos() {
  usePageTitle('DSA video solutions in Hinglish', 'Watch coding problems explained step by step in Hinglish, then solve them yourself.');
  const resource = useResource('/problem-videos'), [search, setSearch] = useState(''), list = (resource.data || []).filter(v => `${v.title} ${v.tags || ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <main className="hub-page"><PlatformNav /><header className="workspace-heading"><span className="hub-eyebrow">WATCH, THEN SOLVE</span><h1>Video solutions</h1><p>Problems explained step by step. Try each one yourself first.</p></header><ResourceState resource={resource} />{resource.data && (resource.data.length ? <><input className="video-search" type="search" aria-label="Search videos" placeholder="Search by problem or topic" value={search} onChange={e => setSearch(e.target.value)} />{list.length ? <div className="learning-grid">{list.map(v => <article className="hub-card workspace-panel" key={v.problemId}><YouTubeVideo id={v.youtubeId} title={v.title} /><h2>{v.title}</h2><p>{v.difficulty} · {v.language[0].toUpperCase() + v.language.slice(1)}</p><Link className="hub-button secondary" to={`/problem/${v.problemId}`}>Solve it →</Link></article>)}</div> : <p>No video matches your search.</p>}</> : <section className="hub-card workspace-panel"><h2>Videos are coming soon</h2><p>Until then, every practice problem has step-by-step hints.</p><Link className="hub-button primary" to="/practice">Practise problems →</Link></section>)}</main>;
}
