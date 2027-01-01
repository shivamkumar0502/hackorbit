import { useState } from 'react';
const key = 'hackorbit:study-language';
const read = () => { try { return localStorage.getItem(key) === 'hinglish' ? 'hinglish' : 'english'; } catch { return 'english'; } };
// Remembers whether this browser prefers English or Hinglish explanations.
export default function useStudyLanguage() {
  const [language, setLanguage] = useState(read);
  const choose = value => { setLanguage(value); try { localStorage.setItem(key, value); } catch { /* The choice lasts until the page closes. */ } };
  return [language, choose];
}
