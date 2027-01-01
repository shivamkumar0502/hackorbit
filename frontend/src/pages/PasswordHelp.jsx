import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { finishReset } from '../authSlice';
import axiosClient from '../utils/axiosClient';
import './Auth.css';
function Frame({ title, intro, children }) {
  return <main className="auth-page"><Link to="/" className="auth-brand"><img src="/hackorbit-mark.svg" width="35" height="35" alt="" />HackOrbit</Link><section className="auth-panel"><span className="auth-eyebrow">ACCOUNT HELP</span><h1>{title}</h1><p>{intro}</p>{children}<Link className="auth-back" to="/login">← Back to login</Link></section></main>;
}
export function ForgotPassword() {
  const [emailId, setEmailId] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { const { data } = await axiosClient.post('/auth/forgot-password', { emailId }); setNotice(data.message); }
    catch (err) { setError(err.response?.data?.message || 'Could not send the link. Please retry.'); }
    finally { setBusy(false); }
  }
  return <Frame title="Forgot your password?" intro="Enter your email and we will send a link to choose a new one. It works for 30 minutes.">{error && <p role="alert" className="auth-error">{error}</p>}{notice ? <p role="status" className="auth-success">{notice}</p> : <form onSubmit={submit}><label htmlFor="help-email">Email<input id="help-email" type="email" autoComplete="username" required value={emailId} onChange={event => setEmailId(event.target.value)} /></label><button className="auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>}</Frame>;
}
export function ResetPassword() {
  const dispatch = useDispatch(), navigate = useNavigate(), { loading, error } = useSelector(state => state.auth);
  // The token is in the address after #, so it is never sent to servers or analytics as part of the page address.
  const [token] = useState(() => window.location.hash.slice(1)), [password, setPassword] = useState(''), [again, setAgain] = useState(''), [mismatch, setMismatch] = useState(false);
  if (!/^[a-f0-9]{64}$/.test(token)) return <Frame title="This link is not complete" intro="Open the full link from your email, or ask for a new one."><Link className="auth-submit auth-link" to="/forgot-password">Get a new link</Link></Frame>;
  const submit = event => { event.preventDefault(); setMismatch(password !== again); if (password === again) dispatch(finishReset({ token, password })).unwrap().then(() => navigate('/home', { replace: true })).catch(() => {}); };
  return <Frame title="Choose a new password" intro="You will be signed in here and signed out on your other devices.">{(mismatch || error) && <p role="alert" className="auth-error">{mismatch ? 'The passwords do not match.' : error}</p>}<form onSubmit={submit}><label htmlFor="new-password">New password<input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} /></label><label htmlFor="new-password-again">Repeat new password<input id="new-password-again" type="password" autoComplete="new-password" required value={again} onChange={event => setAgain(event.target.value)} /></label><p className="auth-hint">8+ characters with uppercase, lowercase, a number and a symbol.</p><button className="auth-submit" disabled={loading}>{loading ? 'Saving…' : 'Save and sign in'}</button></form></Frame>;
}
