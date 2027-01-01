import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router';
import LearningFrame, { ResourceState } from '../components/LearningFrame';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import axiosClient from '../utils/axiosClient';
export default function Quiz() { const { subject } = useParams(), [round, setRound] = useState(0); usePageTitle('CS fundamentals quiz'); return subject ? <Paper key={`${subject}-${round}`} subject={subject} again={() => setRound(round + 1)} /> : <Subjects />; }
function Subjects() {
  const user = useSelector(state => state.auth.user), list = useResource('/quiz', Boolean(user));
  return <LearningFrame title="CS fundamentals quiz" intro="Ten questions on a core subject, with an explanation for every answer. Useful for placements and GATE basics." destination="/quiz"><ResourceState resource={list} />{list.data && <div className="learning-grid">{list.data.map(s => <article className="hub-card workspace-panel" key={s.id}><h2>{s.title}</h2><p>{s.best === null ? `${s.total} questions in the bank` : `Best ${s.best} of 10 · ${s.attempts} ${s.attempts === 1 ? 'attempt' : 'attempts'}`}</p><Link className="hub-button primary" to={`/quiz/${s.id}`}>{s.attempts ? 'Try again' : 'Start quiz'} →</Link></article>)}</div>}</LearningFrame>;
}
function Paper({ subject, again }) {
  const user = useSelector(state => state.auth.user), [paper, setPaper] = useState(null), resource = useResource(paper ? '' : `/quiz/${subject}`, Boolean(user) && !paper), [answers, setAnswers] = useState({}), [result, setResult] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  // Keep the first set of questions, because refocusing the page would otherwise load new ones.
  if (resource.data && !paper) setPaper(resource.data);
  async function check() { setBusy(true); setError(''); try { const { data } = await axiosClient.post(`/quiz/${subject}`, { answers: paper.questions.map(q => ({ id: q.id, choice: answers[q.id] })) }); setResult(data); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { setError(err.response?.data?.message || 'Could not check your answers. Please retry.'); } finally { setBusy(false); } }
  const left = paper ? paper.questions.filter(q => answers[q.id] === undefined).length : 0;
  return <LearningFrame title={paper?.title || 'Quiz'} intro="Ten questions, no time limit." destination={`/quiz/${subject}`}><Link className="hub-link" to="/quiz">← All subjects</Link><ResourceState resource={{ ...resource, loading: !paper && !resource.error }} />{result && <section className="hub-card workspace-panel" role="status"><h2>{result.score} of 10 correct</h2><p>Your best: {result.best}. Read the explanations below.</p><button className="hub-button primary" onClick={again}>New set of questions</button></section>}{paper && <>{paper.questions.map((q, i) => { const r = result?.results.find(x => x.id === q.id); return <fieldset className="hub-card workspace-panel quiz-question" key={q.id} disabled={Boolean(result)}><legend>{i + 1}. {q.prompt}</legend>{q.options.map((option, n) => <label key={n} className={r ? n === r.answer ? 'quiz-right' : n === answers[q.id] ? 'quiz-wrong' : '' : answers[q.id] === n ? 'quiz-picked' : ''}><input type="radio" name={q.id} checked={answers[q.id] === n} onChange={() => setAnswers({ ...answers, [q.id]: n })} />{option}{r && n === r.answer && <b> ✓ Correct</b>}{r && n === answers[q.id] && n !== r.answer && <b> ✗ Your answer</b>}</label>)}{r && <p>{r.explanation}</p>}</fieldset>; })}{!result && <section className="hub-card workspace-panel"><button className="hub-button primary" disabled={busy || left > 0} onClick={check}>{busy ? 'Checking…' : left ? `${left} left to answer` : 'Check my answers'}</button>{error && <p role="alert" className="hub-error">{error}</p>}</section>}</>}</LearningFrame>;
}
