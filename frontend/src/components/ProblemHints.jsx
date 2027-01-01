import {useState} from 'react';
import {Link} from 'react-router';
import useResource from '../hooks/useResource';
import useStudyLanguage from '../hooks/useStudyLanguage';
import {ResourceState} from './LearningFrame';
import StudyLanguage from './StudyLanguage';
export default function ProblemHints({problemId}){
 const resource=useResource(`/practice/hints/${problemId}`),[count,setCount]=useState(0),[language,setLanguage]=useStudyLanguage(),data=resource.data;
 const hints=data?(language==='hinglish'&&data.hinglish||data.hints):[];
 return <section><h2>Hints, one step at a time</h2><p>Try each idea before revealing the next. Open Solutions only when you want the full answer.</p><ResourceState resource={resource}/>{data&&<><StudyLanguage value={language} onChange={setLanguage}/>{language==='hinglish'&&!data.hinglish&&<p>Hinglish hints are not written for this problem yet. Ask the assistant tab in Hinglish.</p>}{!data.tailored&&<p>General problem-solving prompts; no authored hints are available for this problem yet.</p>}<ol>{hints.slice(0,count).map((h,i)=><li key={i} style={{marginBottom:18}}>{h}</li>)}</ol><button className="hub-button primary" disabled={count>=hints.length} onClick={()=>setCount(c=>c+1)}>{count>=hints.length?'All hints revealed':`Reveal hint ${count+1}`}</button><p><Link to="/plan">See your personal practice plan →</Link></p></>}</section>;
}
