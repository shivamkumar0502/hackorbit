import { Link, useLocation } from 'react-router';
export default function LoginPrompt({ title, children }) {
  const { pathname, search } = useLocation();
  return <section className="login-prompt"><h2>{title}</h2><p>{children}</p><Link className="hub-button primary" to="/login" state={{ from: pathname + search }}>Log in to continue</Link></section>;
}
