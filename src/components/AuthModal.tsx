import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { SubscriptionTier, UserRole } from '../types';
import { SUBSCRIPTION_USAGE, USER_ROLE_OPTIONS } from '../data/platform';

export type AuthMode = 'login' | 'register' | 'forgot';

interface AuthPanelProps {
  initialMode?: AuthMode;
  onClose: () => void;
  onSuccessLogin: (barNumber: string, role: UserRole, name?: string) => void;
  variant?: 'modal' | 'page';
}

const PLANS: Record<SubscriptionTier, string> = {
  free: 'Free preview',
  professional: 'Professional',
  chambers: 'Chambers',
  judiciary: 'Judiciary',
};

const MODES = {
  login: { title: 'Sign in', path: '/sign-in' },
  register: { title: 'Create an account', path: '/register' },
  forgot: { title: 'Reset your password', path: '/recover-access' },
};

const Field: React.FC<React.PropsWithChildren<{ label: string }>> = ({ label, children }) => (
  <label className="grid min-w-0 gap-1 text-sm font-semibold text-neutral-800">
    {label}
    {children}
  </label>
);

const AuthPanel: React.FC<AuthPanelProps> = ({ initialMode = 'login', onClose, onSuccessLogin, variant = 'modal' }) => {
  const [modalMode, setModalMode] = useState(initialMode);
  const mode = variant === 'page' ? initialMode : modalMode;
  const registering = mode === 'register';
  const recovering = mode === 'forgot';
  const [role, setRole] = useState<UserRole>('lawyer');
  const [plan, setPlan] = useState<SubscriptionTier>('professional');
  const [barNumber, setBarNumber] = useState('SCN/084251');
  const [recoverySubmitted, setRecoverySubmitted] = useState(false);

  const modeLink = (destination: AuthMode, label: string) => {
    const className = 'lawpex-focus-ring rounded-sm font-semibold underline decoration-neutral-400 underline-offset-4';
    return variant === 'page'
      ? <Link to={MODES[destination].path} className={className}>{label}</Link>
      : <button type="button" onClick={() => { setModalMode(destination); setRecoverySubmitted(false); }} className={className}>{label}</button>;
  };

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recovering) {
      setRecoverySubmitted(true);
      return;
    }
    const name = new FormData(event.currentTarget).get('fullName');
    onSuccessLogin(barNumber, role, typeof name === 'string' ? name.trim() : undefined);
    if (variant === 'modal') onClose();
  }

  return (
    <section aria-label={MODES[mode].title} className={variant === 'modal'
      ? 'w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-2xl bg-white p-6'
      : 'mx-auto w-full max-w-lg px-5 py-8 sm:px-8 sm:py-14'}>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{MODES[mode].title}</h1>
        {variant === 'modal' && (
          <button onClick={onClose} aria-label="Close authentication modal" className="lawpex-focus-ring grid size-11 place-items-center rounded-lg">
            <X className="size-5" />
          </button>
        )}
      </div>
      <form key={mode} onSubmit={submit} className="grid gap-4">
        {!recovering && (
          <Field label="Account type">
            <select className="auth-input" value={role} onChange={(event) => {
              const next = event.target.value as UserRole;
              setRole(next);
              if (next === 'judge' || next === 'magistrate') setPlan('judiciary');
              if (next === 'law_firm') setPlan('chambers');
            }}>
              {USER_ROLE_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </Field>
        )}
        {registering && (
          <Field label="Full legal name">
            <input className="auth-input" name="fullName" autoComplete="name" defaultValue="Barr. O. J. Ademola, SAN" required />
          </Field>
        )}
        <Field label="Email address">
          <input type="email" className="auth-input" autoComplete="email" defaultValue="counsel@lawpex.ng" required />
        </Field>
        {(registering || recovering) && (
          <Field label="Phone number">
            <input type="tel" className="auth-input" autoComplete="tel" defaultValue="+234 803 458 0912" required />
          </Field>
        )}
        {!recovering && (
          <>
            <Field label="Password">
              <input type="password" className="auth-input" autoComplete={registering ? 'new-password' : 'current-password'} defaultValue="lawpex-demo-pass" required />
            </Field>
            {role === 'lawyer' && (
              <Field label="Supreme Court enrolment number">
                <input className="auth-input" value={barNumber} onChange={(event) => setBarNumber(event.target.value)} required />
              </Field>
            )}
            {registering && (
              <>
                {role === 'law_firm' && (
                  <Field label="Law firm or chambers">
                    <input className="auth-input" autoComplete="organization" defaultValue="Ademola & Co. Legal Practitioners" required />
                  </Field>
                )}
                {(role === 'judge' || role === 'magistrate') && (
                  <p className="text-sm text-neutral-600">Judiciary access requires a review of your court and appointment details.</p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Primary jurisdiction">
                    <input className="auth-input" defaultValue="Lagos State" required />
                  </Field>
                  <Field label="Practice focus">
                    <input className="auth-input" defaultValue="Civil Litigation" required />
                  </Field>
                </div>
                <Field label="Subscription plan">
                  <select className="auth-input" value={plan} onChange={(event) => setPlan(event.target.value as SubscriptionTier)}>
                    {Object.entries(PLANS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </Field>
                <details className="-mt-2 text-sm text-neutral-600">
                  <summary className="lawpex-focus-ring cursor-pointer">Plan allowances</summary>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                    {Object.entries(SUBSCRIPTION_USAGE[plan]).map(([key, value]) => (
                      <div key={key}><dt className="inline capitalize">{key === 'ai' ? 'AI' : key}</dt><dd className="ml-2 inline">{value}</dd></div>
                    ))}
                  </dl>
                </details>
              </>
            )}
          </>
        )}
        <button type="submit" className="lawpex-focus-ring mt-1 min-h-11 rounded-lg bg-[#facc15] px-4 py-2.5 font-bold hover:bg-yellow-300">
          {recovering ? 'Request reset link' : MODES[mode].title}
        </button>
        {recovering && recoverySubmitted && <p role="status" className="text-sm text-neutral-700">Email delivery is unavailable in this demo.</p>}
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
        {mode !== 'login' && modeLink('login', 'Back to sign in')}
        {mode === 'login' && modeLink('forgot', 'Forgot password?')}
        {mode !== 'register' && modeLink('register', 'Create an account')}
      </div>
    </section>
  );
};

export const AuthModal: React.FC<AuthPanelProps & { isOpen: boolean }> = ({ isOpen, ...props }) => isOpen ? (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
    <AuthPanel key={props.initialMode} {...props} />
  </div>
) : null;

export const AuthPage: React.FC<Omit<AuthPanelProps, 'variant'>> = (props) => (
  <AuthPanel key={props.initialMode} {...props} variant="page" />
);
