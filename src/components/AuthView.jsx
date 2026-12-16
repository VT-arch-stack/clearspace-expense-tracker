import { useState } from 'react';

export default function AuthView({ configured, busy, onSubmit }) {
  const [mode, setMode] = useState('login');
  return (
    <section className="auth-layout">
      <div className="auth-promo">
        <span className="auth-brand"><img className="side-brand-icon" src="/kosha-logo.svg" alt="" aria-hidden="true" /> KOSHA</span>
        <div className="auth-promo-copy">
          <span className="eyebrow">MONEY, WITH MORE MEANING</span>
          <h1>A clearer view of your money starts here.</h1>
          <p>Find your balance, make a plan, and feel good about the little steps.</p>
        </div>
        <div className="auth-decoration" aria-hidden="true"><span>₹</span><i /><i /><i /><i /><i /></div>
        <small className="auth-privacy">Your finances deserve a little privacy.</small>
      </div>
      <div className="auth-panel">
        <span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'A FRESH START'}</span>
        <h2>{mode === 'login' ? 'Sign in to KOSHA' : 'Create your account'}</h2>
        <p className="auth-subtitle">{mode === 'login' ? 'Pick up right where you left off.' : 'A few details and you’re on your way.'}</p>
        <form className="auth-form" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          onSubmit({
            mode,
            name: String(form.get('name') || '').trim(),
            email: String(form.get('email') || '').trim(),
            password: String(form.get('password') || ''),
          });
        }}>
          {mode === 'signup' && <label className="field-label">Your name<input name="name" type="text" autoComplete="name" placeholder="How should we call you?" required /></label>}
          <label className="field-label">Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
          <label className="field-label">Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" placeholder="At least 8 characters" required /></label>
          {mode === 'signup' && <label className="auth-terms"><input type="checkbox" required /> <span>I agree to the terms and privacy policy.</span></label>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
        </form>
        <div className="auth-switch">
          {mode === 'login' ? 'New to KOSHA?' : 'Already have an account?'}
          <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create account' : 'Sign in'}</button>
        </div>
        <div className="auth-notice"><span>ⓘ</span><p>{configured ? 'Sign in or create an account to unlock your private tracker. Your password is handled securely.' : 'Secure sign-in is being prepared. Your details and expenses will not be saved until it is ready.'}</p></div>
      </div>
    </section>
  );
}
