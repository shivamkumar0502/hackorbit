import { useDispatch } from 'react-redux';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { googleLogin } from '../authSlice';
export default function GoogleButton({ clientId, signup }) {
  const dispatch = useDispatch();
  return <div className="auth-google"><GoogleOAuthProvider clientId={clientId}><GoogleLogin theme="filled_black" shape="pill" text={signup ? 'signup_with' : 'signin_with'} onSuccess={({ credential }) => dispatch(googleLogin({ credential }))} onError={() => {}} /></GoogleOAuthProvider><span>or use your email</span></div>;
}
