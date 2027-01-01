// One MCQ, MSQ or numerical question. Pass "result" to show the correct answer and explanation.
const sign = n => String(n).replace('-', '−');
export default function ExamQuestion({ q, number, value, onChange, result, showMarks }) {
  const chosen = i => q.type === 'msq' ? Boolean(value?.includes(i)) : value === i;
  const correct = i => q.type === 'msq' ? result.answer.includes(i) : result.answer === i;
  const pick = i => onChange(q.type === 'msq' ? (chosen(i) ? value.filter(x => x !== i) : [...(value || []), i]) : i);
  const state = i => result ? correct(i) ? 'quiz-right' : chosen(i) ? 'quiz-wrong' : '' : chosen(i) ? 'quiz-picked' : '';
  const kind = { mcq: 'One correct option', msq: 'One or more correct options', nat: 'Type a number' }[q.type];
  return <fieldset className="hub-card workspace-panel quiz-question" disabled={Boolean(result)}>
    <legend>{number}. {q.prompt}</legend>
    {(showMarks || q.type !== 'mcq') && <p className="exam-kind">{kind}{showMarks && ` · ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}</p>}
    {q.code && <pre className="exam-code" tabIndex={0}>{q.code}</pre>}
    {q.type === 'nat'
      ? <label className={result ? result.right ? 'quiz-right' : 'quiz-wrong' : ''}>Your answer<input type="text" inputMode="text" autoComplete="off" maxLength={20} value={value ?? ''} onChange={e => onChange(e.target.value.replace('−', '-').replace(/[^\d.-]/g, ''))} /></label>
      : q.options.map((option, i) => <label key={i} className={state(i)}><input type={q.type === 'msq' ? 'checkbox' : 'radio'} name={q.id} checked={chosen(i)} onChange={() => pick(i)} />{option}{result && correct(i) && <b> ✓ Correct</b>}{result && chosen(i) && !correct(i) && <b> ✗ Your answer</b>}</label>)}
    {result && <><p><b>{result.right ? 'Correct.' : result.given ? 'Not correct.' : 'Not answered.'}</b>{q.type === 'nat' && ` Answer: ${result.answer[0] === result.answer[1] ? sign(result.answer[0]) : `${sign(result.answer[0])} to ${sign(result.answer[1])}`}.`}</p><p>{result.explanation}</p></>}
  </fieldset>;
}
