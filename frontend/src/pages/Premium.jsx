import { useState } from 'react';
import { useSelector } from 'react-redux';
import LearningFrame, { ResourceState } from '../components/LearningFrame';
import useResource from '../hooks/useResource';
import usePageTitle from '../hooks/usePageTitle';
import axiosClient from '../utils/axiosClient';
const loadCheckout = () => window.Razorpay ? Promise.resolve() : new Promise((resolve, reject) => { const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.onload = resolve; script.onerror = () => { script.remove(); reject(new Error('blocked')); }; document.body.append(script); });
export default function Premium() {
  const user = useSelector(state => state.auth.user), resource = useResource('/billing', Boolean(user)), plan = resource.data, [busy, setBusy] = useState(false), [notice, setNotice] = useState(''); usePageTitle('Premium');
  async function buy() {
    setBusy(true); setNotice('');
    try {
      await loadCheckout();
      const { data: order } = await axiosClient.post('/billing/order');
      new window.Razorpay({ key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency, name: 'HackOrbit', description: `Premium for ${plan.days} days`, prefill: { name: user.firstName, email: user.emailId }, theme: { color: '#3478f6' }, modal: { ondismiss: () => setBusy(false) },
        handler: async response => {
          try { const { data } = await axiosClient.post('/billing/verify', { orderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature }); setNotice(data.premium ? 'Premium is active. Thank you!' : data.message); resource.reload(); }
          catch (err) { setNotice(err.response?.data?.message || 'Your payment is being confirmed. Refresh this page in a minute.'); }
          finally { setBusy(false); }
        } }).open();
    } catch (err) { setNotice(err.response?.data?.message || 'The payment window could not open. Check your connection and retry.'); setBusy(false); }
  }
  return <LearningFrame title="HackOrbit Premium" intro="More AI practice. Everything else stays free." destination="/premium"><ResourceState resource={resource} />{plan && <>{plan.premium && <section className="hub-card workspace-panel" role="status"><h2>Premium is active</h2><p>Until {new Date(plan.until).toLocaleDateString('en-IN', { dateStyle: 'long' })}. {plan.available && 'Buying again adds the days to this date.'}</p></section>}<section className="hub-card workspace-panel"><h2>What you get</h2><div className="event-table-wrap"><table className="event-table plan-table"><thead><tr><th>Limit</th><th>Free</th><th>Premium</th></tr></thead><tbody>{[['AI code reviews a day', 'reviews'], ['AI interviews a day', 'interviews'], ['Students in each class', 'classSize']].map(([label, key]) => <tr key={key}><td>{label}</td><td>{plan.free[key]}</td><td>{plan.paid[key]}</td></tr>)}</tbody></table></div><p>Problems, contests, SQL, quizzes, hints and guided interviews have no paid limit.</p>{plan.available ? <><p><b>₹{plan.price} for {plan.days} days.</b> One payment. It does not renew by itself.</p><button className="hub-button primary" disabled={busy} onClick={buy}>{busy ? 'Opening payment…' : `Pay ₹${plan.price}`}</button></> : <p>Premium is not on sale yet.</p>}<p role="status">{notice}</p></section></>}</LearningFrame>;
}
