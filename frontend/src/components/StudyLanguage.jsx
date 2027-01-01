export default function StudyLanguage({ value, onChange, disabled }) {
  return <div className="study-language" role="group" aria-label="Explanation language">{[['english', 'English'], ['hinglish', 'Hinglish']].map(([id, label]) => <button type="button" key={id} disabled={disabled} aria-pressed={value === id} className={value === id ? 'selected' : ''} onClick={() => onChange(id)}>{label}</button>)}</div>;
}
