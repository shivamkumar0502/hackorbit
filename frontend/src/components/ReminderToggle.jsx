import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import axiosClient from '../utils/axiosClient';
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const keyBytes = key => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(key.length / 4) * 4, '=')), c => c.charCodeAt(0));
export default function ReminderToggle() {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  useEffect(() => { let live = true; if (supported()) navigator.serviceWorker.getRegistration().then(r => r?.pushManager.getSubscription()).then(s => { if (live) setOn(Boolean(s)); }).catch(() => {}); return () => { live = false; }; }, []);
  async function toggle() {
    setBusy(true); setNotice('');
    try {
      const registration = await navigator.serviceWorker.register('/sw.js'), existing = await registration.pushManager.getSubscription();
      if (on && existing) { await axiosClient.delete('/reminders', { data: { endpoint: existing.endpoint } }); await existing.unsubscribe(); setOn(false); setNotice('Reminders are off on this device.'); return; }
      if (await Notification.requestPermission() !== 'granted') { setNotice('Allow notifications for this site in your browser settings, then try again.'); return; }
      const { data } = await axiosClient.get('/reminders');
      await navigator.serviceWorker.ready;
      const subscription = existing || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.publicKey) });
      await axiosClient.post('/reminders', subscription.toJSON()); setOn(true); setNotice('Reminders are on for this device.');
    } catch (err) { setNotice(err.response?.data?.message || 'Reminders could not be changed. Please retry.'); }
    finally { setBusy(false); }
  }
  return <section className="hub-card workspace-panel"><h2><Bell size={18} /> Streak reminder</h2><p>One notification in the evening, only on days you have not submitted anything.</p>{supported() ? <button className={`hub-button ${on ? 'secondary' : 'primary'}`} disabled={busy} onClick={toggle}>{busy ? 'Saving…' : on ? 'Turn off on this device' : 'Turn on reminders'}</button> : <p>This browser cannot show notifications. On iPhone, open the Share menu, choose Add to Home Screen, then open HackOrbit from there.</p>}<p role="status">{notice}</p></section>;
}
