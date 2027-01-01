import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router';
import LearningFrame, { ResourceState } from '../components/LearningFrame';
import ExamQuestion from '../components/ExamQuestion';
import toAnswer from '../utils/examAnswer';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import axiosClient from '../utils/axiosClient';
const exams = {
  aptitude: { title: 'Aptitude practice', intro: 'Quantitative, reasoning and verbal questions for the first round of campus placements.', rules: 'One mark for each correct answer. No negative marking.' },
  gate: { title: 'GATE CS practice', intro: 'Topic-wise questions and a timed mini mock in the GATE format.', rules: 'A wrong single-choice answer loses one third of its marks. Multiple-select and numerical questions have no negative marking. The real GATE paper is longer: 65 questions in 3 hours.' },
};
export default function Exam({ exam }) { const { topic } = useParams(), [round, setRound] = useState(0); usePageTitle(exams[exam].title, exams[exam].intro); return topic ? <Topic key={`${topic}-${round}`} exam={exam} topic={topic} again={() => setRound(round + 1)} /> : <Overview exam={exam} />; }
function Overview({ exam }) {
  const user = useSelector(state => state.auth.user), navigate = useNavigate(), resource = useResource(`/exams/${exam}`, Boolean(user)), data = resource.data, [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function start() { setBusy(true); setError(''); try { navigate(`/mock/${(await axiosClient.post(`/exams/${exam}/mocks`)).data.id}`); } catch (err) { setError(err.response?.data?.message || 'Could not start the mock test. Please retry.'); setBusy(false); } }
  return <LearningFrame title={exams[exam].title} intro={exams[exam].intro} destination={`/${exam}`}><ResourceState resource={resource} />{data && <>
    <section className="hub-card workspace-panel"><h2>{exam === 'gate' ? 'Mini mock test' : 'Mock test'}</h2><p>{data.mockQuestions} questions in {data.minutes} minutes. {exams[exam].rules}</p><button className="hub-button primary" disabled={busy} onClick={start}>{busy ? 'Opening…' : data.active ? 'Continue your mock test' : 'Start mock test'}</button>{error && <p role="alert" className="hub-error">{error}</p>}</section>
    <h2 className="section-title">Practise by topic</h2>
    <div className="learning-grid">{data.topics.map(t => <article className="hub-card workspace-panel" key={t.id}><h3>{t.title}</h3><p>{t.answered ? `${Math.round(t.correct / t.answered * 100)}% correct · ${t.answered} answered` : `${t.total} questions in the bank`}</p><Link className="hub-button secondary" to={`/${exam}/${t.id}`}>Practise →</Link></article>)}</div>
    {data.history.length > 0 && <section className="hub-card workspace-panel"><h2>Your mock tests</h2><ul className="workspace-list">{data.history.map(h => <li key={h.id}><div>{String(h.score).replace('-', '−')} / {h.total}<small>{new Date(h.startedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {h.correct} correct, {h.wrong} wrong, {h.skipped} skipped</small></div><Link className="hub-button secondary" to={`/mock/${h.id}`}>Review →</Link></li>)}</ul></section>}
  </>}</LearningFrame>;
}
function Topic({ exam, topic, again }) {
  const user = useSelector(state => state.auth.user), [paper, setPaper] = useState(null), resource = useResource(paper ? '' : `/exams/${exam}/topics/${topic}`, Boolean(user) && !paper), [answers, setAnswers] = useState({}), [result, setResult] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  // Keep the first set of questions, because refocusing the page would otherwise load new ones.
  if (resource.data && !paper) setPaper(resource.data);
  const done = paper ? paper.questions.filter(q => toAnswer(q, answers[q.id]) !== undefined).length : 0;
  async function check() { setBusy(true); setError(''); try { setResult((await axiosClient.post(`/exams/${exam}/topics/${topic}`, { answers: paper.questions.map(q => ({ id: q.id, value: toAnswer(q, answers[q.id]) ?? null })) })).data); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { setError(err.response?.data?.message || 'Could not check your answers. Please retry.'); } finally { setBusy(false); } }
  return <LearningFrame title={paper?.title || 'Practice'} intro="No time limit. You see an explanation for every answer." destination={`/${exam}/${topic}`}><Link className="hub-link" to={`/${exam}`}>← All topics</Link><ResourceState resource={{ ...resource, loading: !paper && !resource.error }} />
    {result && <section className="hub-card workspace-panel" role="status"><h2>{result.score} of {paper.questions.length} correct</h2><p>Read the explanations below, then try a new set.</p><button className="hub-button primary" onClick={again}>New questions</button></section>}
    {paper?.questions.map((q, i) => <ExamQuestion key={q.id} q={q} number={i + 1} value={answers[q.id]} onChange={value => setAnswers({ ...answers, [q.id]: value })} result={result?.results.find(r => r.id === q.id)} showMarks={exam === 'gate'} />)}
    {paper && !result && <section className="hub-card workspace-panel"><p>{done} of {paper.questions.length} answered</p><button className="hub-button primary" disabled={busy || !done} onClick={check}>{busy ? 'Checking…' : 'Check my answers'}</button>{error && <p role="alert" className="hub-error">{error}</p>}</section>}</LearningFrame>;
}
