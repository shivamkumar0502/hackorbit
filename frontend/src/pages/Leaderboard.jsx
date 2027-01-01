import { useState } from 'react';
import { useSelector } from 'react-redux';
import LearningFrame, { ResourceState } from '../components/LearningFrame';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import axiosClient from '../utils/axiosClient';
import { ContestTabs } from './Events';
export default function Leaderboard() {
  const user = useSelector(state => state.auth.user), [period, setPeriod] = useState('week'), [college, setCollege] = useState('');
  usePageTitle('Leaderboard');
  const resource = useResource(`/community/leaderboard?period=${period}&college=${encodeURIComponent(college)}`, Boolean(user)), data = resource.data;
  return <LearningFrame title="Leaderboard" intro="Solve problems, climb the weekly table and see how your college is doing." destination="/leaderboard"><ContestTabs />
    <ResourceState resource={resource} />
    {data && <>
      <Membership key={data.member?.displayName || 'new'} member={data.member} name={user.firstName} colleges={data.colleges} onSaved={resource.reload} />
      <section className="hub-card workspace-panel"><div className="workspace-row"><h2>{period === 'week' ? 'This week' : 'All time'}{college && ` · ${college}`}</h2><div className="learning-actions"><select aria-label="Period" value={period} onChange={event => setPeriod(event.target.value)}><option value="week">This week</option><option value="all">All time</option></select><select aria-label="College" value={college} onChange={event => setCollege(event.target.value)}><option value="">All colleges</option>{data.colleges.map(item => <option key={item.name} value={item.name}>{item.name} ({item.members})</option>)}</select></div></div>
        <p className="hub-muted">Easy {data.points.easy}, medium {data.points.medium}, hard {data.points.hard} points. Each problem counts once, when you first solve it. The week starts on Monday (India time). Updates every minute.</p>
        {data.rows.length ? <div className="event-table-wrap"><table className="event-table"><thead><tr><th>Rank</th><th>Coder</th><th>College</th><th>Solved</th><th>Points</th></tr></thead><tbody>{data.rows.map((row, index) => <tr key={index} className={row.isYou ? 'is-you' : ''}><td>{row.rank}</td><td>{row.name}{row.isYou ? ' (you)' : ''}</td><td>{row.college || '—'}</td><td>{row.solved}</td><td>{row.points}</td></tr>)}</tbody></table></div> : <p>No one has scored {period === 'week' ? 'this week' : 'yet'}. {data.member ? 'Solve a problem to take first place.' : 'Join and solve a problem to take first place.'}</p>}
        {data.you && !data.rows.some(row => row.isYou) && <p>Your score: {data.you.points} points, {data.you.solved} solved.</p>}
      </section></>}
  </LearningFrame>;
}
function Membership({ member, name, colleges, onSaved }) {
  const [form, setForm] = useState({ displayName: member?.displayName || name || '', college: member?.college || '' }), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  async function run(action, success) { setBusy(true); setNotice(''); try { await action(); setNotice(success); onSaved(); } catch (err) { setNotice(err.response?.data?.message || 'Could not save. Please retry.'); } finally { setBusy(false); } }
  const save = event => { event.preventDefault(); run(() => axiosClient.put('/community/member', form), 'Saved.'); };
  return <details className="hub-card workspace-panel" open={!member}><summary>{member ? `You are listed as ${member.displayName}${member.college ? ` · ${member.college}` : ''}` : 'Join the leaderboard'}</summary><form className="learning-form" onSubmit={save}><p>You appear only if you join. Other members see this name, your college, points and solved count. They never see your email or code.</p><div className="learning-form-grid"><label>Display name<input required minLength={2} maxLength={40} value={form.displayName} onChange={event => setForm({ ...form, displayName: event.target.value })} /></label><label>College (optional)<input maxLength={80} list="college-names" value={form.college} placeholder="NIT Sikkim" onChange={event => setForm({ ...form, college: event.target.value })} /></label></div><datalist id="college-names">{colleges.map(item => <option key={item.name} value={item.name} />)}</datalist><div className="learning-actions"><button className="hub-button primary" disabled={busy}>{busy ? 'Saving…' : member ? 'Save changes' : 'Join leaderboard'}</button>{member && <button type="button" className="hub-button secondary" disabled={busy} onClick={() => run(() => axiosClient.delete('/community/member'), 'You left the leaderboard.')}>Leave</button>}</div><p role="status">{notice}</p></form></details>;
}
