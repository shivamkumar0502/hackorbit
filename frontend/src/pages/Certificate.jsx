import { useState } from 'react';
import { useParams } from 'react-router';
import PlatformNav from '../components/PlatformNav';
import { ResourceState } from '../components/LearningFrame';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import './Platform.css';
import './Workspace.css';
import './Learning.css';
export default function Certificate() {
  const { code } = useParams(), resource = useResource(`/community/certificate/${code}`), c = resource.data, [copied, setCopied] = useState('');
  usePageTitle(c && `${c.name} · ${c.title}`);
  async function copy() { try { await navigator.clipboard.writeText(window.location.href); setCopied('Link copied.'); } catch { setCopied('Copy the link from the address bar.'); } }
  return <main className="hub-page certificate-page"><PlatformNav /><ResourceState resource={resource} />{c && <>
    <article className="certificate"><img src="/hackorbit-mark.svg" width="54" height="54" alt="" /><span>HackOrbit contest certificate</span><h1>{c.name}</h1><p>placed <b>#{c.rank}</b> of {c.participants} in</p><h2>{c.title}</h2><p>Solved {c.solved} of {c.problemCount} problems for {c.score} points on {new Date(c.heldAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}.</p><p>Contest hosted by {c.organizer}{c.college && ` for ${c.college}`}</p><footer>Certificate {c.code}<br />Issued by HackOrbit for an online practice contest that was not proctored. It is not an official document of any college.</footer></article>
    <div className="learning-actions certificate-actions"><button className="hub-button primary" onClick={() => window.print()}>Print or save as PDF</button><button className="hub-button secondary" onClick={copy}>Copy link</button><span role="status">{copied}</span></div></>}
  </main>;
}
