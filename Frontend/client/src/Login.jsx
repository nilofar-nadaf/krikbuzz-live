import { useState } from 'react';
import { request } from './api.js';

export default function Login({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setError('');
    try {
      onLogin(await request(`/api/auth/${signup ? 'signup' : 'login'}`, form));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <section className="card">
      <h2>{signup ? 'Sign up' : 'Log in'} to predict and chat</h2>
      <form onSubmit={submit}>
        {signup && <input name="name" aria-label="Name" placeholder="Name" required />}
        <input name="email" type="email" aria-label="Email" placeholder="Email" required />
        <input name="password" type="password" aria-label="Password" placeholder="Password" minLength={6} required />
        <button disabled={busy}>{busy ? 'Please wait...' : signup ? 'Sign up' : 'Log in'}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="link" onClick={() => setSignup(!signup)}>
        {signup ? 'I already have an account' : 'Create an account'}
      </button>
    </section>
  );
}
