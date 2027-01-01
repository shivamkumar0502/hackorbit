import { useState } from 'react';
import { Link } from 'react-router';
import axiosClient from '../utils/axiosClient';
import useResource from '../hooks/useResource';
import { ResourceState } from './LearningFrame';
import PlatformNav from './PlatformNav';
import '../pages/Platform.css';
import '../pages/Workspace.css';
import '../pages/Learning.css';
const blank = { prompt: '', code: '', options: ['', '', '', ''], picked: [], low: '', high: '', explanation: '' };
export default function AdminQuestions() {
  const resource = useResource('/exams/questions'), data = resource.data, [kind, setKind] = useState({ exam: 'gate', topic: 'programming', type: 'mcq', marks: 1 }), [q, setQ] = useState(blank), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('');
  const set = (key, value) => setQ({ ...q, [key]: value }), type = kind.type;
  async function run(job, message) { setBusy(true); setError(''); setNotice(''); try { await job(); setNotice(message); resource.reload(); return true; } catch (err) { setError(err.response?.data?.message || 'That did not work. Please retry.'); return false; } finally { setBusy(false); } }
  async function save(event) {
    event.preventDefault();
    const answer = type === 'nat' ? [Number(q.low), Number(q.high === '' ? q.low : q.high)] : type === 'msq' ? q.picked : q.picked[0];
    if (type === 'nat' ? q.low.trim() === '' : !q.picked.length) { setError('Mark the correct answer.'); return; }
    if (await run(() => axiosClient.post('/exams/questions', { ...kind, prompt: q.prompt.trim(), ...(q.code.trim() ? { code: q.code } : {}), ...(type === 'nat' ? {} : { options: q.options.map(o => o.trim()) }), answer, explanation: q.explanation.trim() }), 'Question added. It can now appear in practice and mock tests.')) setQ(blank);
  }
  return <main className="hub-page"><PlatformNav /><header className="workspace-heading"><h1>Exam questions</h1><p>Add your own aptitude and GATE questions. Write original questions; do not copy from books or paid test series.</p></header><Link className="hub-link" to="/admin">← Admin panel</Link><ResourceState resource={resource} />
    {data && <><section className="hub-card workspace-panel"><h2>Add a question</h2><form className="learning-form" onSubmit={save}>
      <div className="learning-form-grid"><label>Exam<select value={kind.exam} onChange={e => setKind({ ...kind, exam: e.target.value, topic: Object.keys(data.exams[e.target.value].topics)[0] })}>{Object.entries(data.exams).map(([id, e]) => <option key={id} value={id}>{e.title}</option>)}</select></label><label>Topic<select value={kind.topic} onChange={e => setKind({ ...kind, topic: e.target.value })}>{Object.entries(data.exams[kind.exam].topics).map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></label><label>Type<select value={type} onChange={e => { setKind({ ...kind, type: e.target.value }); set('picked', []); }}><option value="mcq">One correct option</option><option value="msq">One or more correct</option><option value="nat">Number</option></select></label><label>Marks<select value={kind.marks} onChange={e => setKind({ ...kind, marks: Number(e.target.value) })}><option value={1}>1</option><option value={2}>2</option></select></label></div>
      <label>Question<textarea rows={3} required maxLength={2000} value={q.prompt} onChange={e => set('prompt', e.target.value)} /></label><label>Code (optional)<textarea rows={3} maxLength={3000} value={q.code} onChange={e => set('code', e.target.value)} /></label>
      {type === 'nat' ? <div className="learning-form-grid"><label>Correct number<input type="number" step="any" required value={q.low} onChange={e => set('low', e.target.value)} /></label><label>Highest accepted number (optional)<input type="number" step="any" value={q.high} onChange={e => set('high', e.target.value)} /></label></div> : <fieldset className="exam-options"><legend>Options. Tick the correct {type === 'msq' ? 'ones' : 'one'}.</legend>{q.options.map((o, i) => <div key={i}><input type={type === 'msq' ? 'checkbox' : 'radio'} name="correct" aria-label={`Option ${i + 1} is correct`} checked={q.picked.includes(i)} onChange={() => set('picked', type === 'msq' ? q.picked.includes(i) ? q.picked.filter(x => x !== i) : [...q.picked, i] : [i])} /><input type="text" required maxLength={300} aria-label={`Option ${i + 1}`} value={o} onChange={e => set('options', q.options.map((x, n) => n === i ? e.target.value : x))} /></div>)}</fieldset>}
      <label>Explanation<textarea rows={3} required maxLength={2000} value={q.explanation} onChange={e => set('explanation', e.target.value)} /></label><button className="hub-button primary" disabled={busy}>{busy ? 'Saving…' : 'Add question'}</button></form>{error && <p role="alert" className="hub-error">{error}</p>}<p role="status">{notice}</p></section>
      <h2 className="section-title">Your questions ({data.questions.length})</h2>{data.questions.length ? <ul className="workspace-list">{data.questions.map(x => <li key={x._id}><div>{x.prompt}<small>{data.exams[x.exam]?.title} · {data.exams[x.exam]?.topics[x.topic]} · {x.marks} {x.marks === 1 ? 'mark' : 'marks'}</small></div><button className="hub-button secondary" disabled={busy} onClick={() => window.confirm('Delete this question?') && run(() => axiosClient.delete(`/exams/questions/${x._id}`), 'Question deleted.')}>Delete</button></li>)}</ul> : <p>You have not added any yet. The built-in questions are already in use.</p>}</>}</main>;
}
