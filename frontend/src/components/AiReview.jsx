import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import axiosClient from '../utils/axiosClient';
import useStudyLanguage from '../hooks/useStudyLanguage';
import StudyLanguage from './StudyLanguage';
export default function AiReview({ submissionId }) {
  const [language, setLanguage] = useStudyLanguage(), [reviews, setReviews] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const review = reviews[language];
  async function load() {
    setBusy(true); setError('');
    try { const { data } = await axiosClient.post('/ai/review', { submissionId, language }, { timeout: 40000 }); setReviews(all => ({ ...all, [language]: data })); }
    catch (err) { setError(err.response?.data?.message || 'AI review could not be loaded. Please retry.'); }
    finally { setBusy(false); }
  }
  const list = (title, items) => items.length > 0 && <><h4>{title}</h4><ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul></>;
  return <section className="ai-review"><header><h3><Sparkles size={17} /> AI code review</h3><StudyLanguage value={language} onChange={value => { setLanguage(value); setError(''); }} disabled={busy} /></header>
    {error && <p role="alert" className="failed">{error}</p>}
    {review ? <><p>{review.summary}</p><div className="solution-complexity"><span className="solution-time"><b>TIME</b> {review.timeComplexity}</span>{review.spaceComplexity && <span className="solution-space"><b>SPACE</b> {review.spaceComplexity}</span>}</div>{list('What works well', review.strengths)}{list('What to improve', review.improvements)}{review.betterApproach && <><h4>Better approach</h4><p>{review.betterApproach}</p></>}<small>AI can make mistakes. Check the complexity yourself.</small></>
      : <><p>Get feedback on complexity, code quality and a better approach. Your code is sent to Google Gemini.</p><button type="button" className="hub-button primary" disabled={busy} onClick={load}>{busy ? 'Reviewing…' : 'Review my solution'}</button></>}
  </section>;
}
