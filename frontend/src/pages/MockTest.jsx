import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router';
import LearningFrame from '../components/LearningFrame';
import ExamQuestion from '../components/ExamQuestion';
import toAnswer from '../utils/examAnswer';
import usePageTitle from '../hooks/usePageTitle';
import axiosClient from '../utils/axiosClient';
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export default function MockTest() {
  const { mockId } = useParams(), user = useSelector(state => state.auth.user), [mock, setMock] = useState(null), [error, setError] = useState(''), [tries, setTries] = useState(0); usePageTitle('Mock test');
  useEffect(() => { if (!user) return; let live = true; axiosClient.get(`/exams/mocks/${mockId}`).then(({ data }) => { if (live) { setMock({ ...data, offset: data.running ? new Date(data.serverNow) - Date.now() : 0 }); setError(''); } }).catch(err => { if (live) setError(err.response?.data?.message || 'Could not open the mock test. Please retry.'); }); return () => { live = false; }; }, [mockId, user, tries]);
  return <LearningFrame title={mock ? `${mock.title} mock test` : 'Mock test'} intro={mock && !mock.running ? 'Your result and the explanation for every question.' : 'Your answers are saved as you go.'} destination={`/mock/${mockId}`}>{error && <p role="alert" className="hub-error">{error} <button onClick={() => setTries(tries + 1)}>Retry</button></p>}{!mock && !error && <p role="status">Loading…</p>}{mock && (mock.running ? <Paper mock={mock} done={setMock} /> : <Result mock={mock} />)}</LearningFrame>;
}
function Paper({ mock, done }) {
  const [answers, setAnswers] = useState(mock.answers), [marked, setMarked] = useState([]), [at, setAt] = useState(0), [left, setLeft] = useState(() => new Date(mock.endsAt) - Date.now() - mock.offset), [saved, setSaved] = useState(true), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const latest = useRef(mock.answers), ending = useRef(false), retryAt = useRef(0), pendingSave = useRef(Promise.resolve()), q = mock.questions[at];
  const clean = useCallback(() => Object.fromEntries(mock.questions.map(x => [x.id, toAnswer(x, latest.current[x.id])]).filter(([, v]) => v !== undefined)), [mock.questions]);
  // Saves run one after another, so an older request can never replace newer answers.
  const save = useCallback(() => { pendingSave.current = pendingSave.current.then(() => axiosClient.put(`/exams/mocks/${mock.id}/answers`, { answers: clean() })).then(() => { setSaved(true); return true; }).catch(err => err.response?.status === 409); return pendingSave.current; }, [clean, mock.id]);
  const finish = useCallback(async () => {
    if (ending.current) return; ending.current = true; setBusy(true); setError('');
    try { if (!await save()) throw new Error('offline'); const { data } = await axiosClient.post(`/exams/mocks/${mock.id}/finish`); done(data); window.scrollTo({ top: 0 }); }
    catch { setError('Could not submit. Check your connection. We will keep your answers on this page.'); retryAt.current = Date.now() + 5000; ending.current = false; setBusy(false); }
  }, [done, mock.id, save]);
  useEffect(() => { const timer = setInterval(() => { const ms = new Date(mock.endsAt) - Date.now() - mock.offset; setLeft(ms); if (ms <= 0 && Date.now() > retryAt.current) finish(); }, 1000); return () => clearInterval(timer); }, [finish, mock.endsAt, mock.offset]);
  useEffect(() => { if (saved) return; const timer = setTimeout(save, 800), again = setInterval(save, 10000); return () => { clearTimeout(timer); clearInterval(again); }; }, [answers, saved, save]);
  const change = value => { const next = { ...latest.current, [q.id]: value }; latest.current = next; setAnswers(next); setSaved(false); };
  const isDone = x => toAnswer(x, answers[x.id]) !== undefined, count = mock.questions.filter(isDone).length;
  const go = i => { setAt(i); setAsking(false); };
  return <><div className="mock-bar"><strong className={left < 300000 ? 'mock-low' : ''} role="timer">{clock(left)}</strong><span>{count} of {mock.questions.length} answered</span><span role="status">{saved ? 'Saved' : 'Saving…'}</span><button className="hub-button secondary" disabled={busy} onClick={() => setAsking(true)}>Submit test</button></div>
    {asking && <section className="hub-card workspace-panel" role="alertdialog" aria-label="Submit test"><h2>Submit now?</h2><p>{count < mock.questions.length ? `${mock.questions.length - count} questions are not answered. ` : ''}You cannot change answers after this.</p><div className="workspace-row"><button className="hub-button primary" disabled={busy} onClick={finish}>{busy ? 'Submitting…' : 'Yes, submit'}</button><button className="hub-button secondary" disabled={busy} onClick={() => setAsking(false)}>Keep working</button></div></section>}
    {error && <p role="alert" className="hub-error">{error}</p>}
    <ExamQuestion key={q.id} q={q} number={at + 1} value={answers[q.id]} onChange={change} showMarks={mock.exam === 'gate'} />
    <div className="workspace-row mock-steps"><button className="hub-button secondary" disabled={at === 0} onClick={() => go(at - 1)}>← Previous</button><button className="hub-button secondary" aria-pressed={marked.includes(q.id)} onClick={() => setMarked(marked.includes(q.id) ? marked.filter(x => x !== q.id) : [...marked, q.id])}>{marked.includes(q.id) ? 'Remove mark' : 'Mark for later'}</button><button className="hub-button secondary" disabled={answers[q.id] === undefined} onClick={() => change(undefined)}>Clear</button><button className="hub-button primary" disabled={at === mock.questions.length - 1} onClick={() => go(at + 1)}>Next →</button></div>
    <nav className="mock-map" aria-label="Questions">{mock.questions.map((x, i) => <button key={x.id} aria-current={i === at ? 'true' : undefined} aria-label={`Question ${i + 1}${isDone(x) ? ', answered' : ''}${marked.includes(x.id) ? ', marked for later' : ''}`} className={`${isDone(x) ? 'done' : ''} ${marked.includes(x.id) ? 'marked' : ''}`} onClick={() => go(i)}>{i + 1}</button>)}</nav></>;
}
function Result({ mock }) {
  const [only, setOnly] = useState(false), rows = mock.questions.map((q, i) => ({ q, i })).filter(({ q }) => !only || !q.right);
  return <><section className="hub-card workspace-panel" role="status"><h2>{String(mock.score).replace('-', '−')} of {mock.total} marks</h2><p>{mock.correct} correct, {mock.wrong} wrong, {mock.skipped} skipped.</p><div className="event-table-wrap"><table className="event-table plan-table"><thead><tr><th>Topic</th><th>Correct</th></tr></thead><tbody>{mock.topics.map(t => <tr key={t.name}><td>{t.name}</td><td>{t.correct} of {t.total}</td></tr>)}</tbody></table></div><Link className="hub-button primary" to={`/${mock.exam}`}>Practise by topic →</Link></section>
    <label className="mock-filter"><input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} />Show only questions I did not get right</label>
    {rows.map(({ q, i }) => <ExamQuestion key={q.id} q={q} number={i + 1} value={mock.answers[q.id]} onChange={() => {}} result={q} showMarks={mock.exam === 'gate'} />)}</>;
}
