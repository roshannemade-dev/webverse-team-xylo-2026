import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Heart,
  HeartPulse,
  Lock,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { Role } from '../../types/careconnect';
import './demo-login.css';

export type DemoSession = {
  role: Role;
  /** Display name shown in the header. */
  name: string;
  email: string;
  /** Optional avatar URL; falls back to initials when missing. */
  avatar?: string;
};

export type DemoAccount = {
  role: Role;
  /** Short role name used on the card, e.g. "Patient". */
  title: string;
  name: string;
  email: string;
  password: string;
  avatar?: string;
  blurb: string;
  perks: string[];
};

/**
 * The three demo accounts. Credentials are fictional and accept any input —
 * this is a click-through demo for showing the platform off, not real auth.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'Patient',
    title: 'Patient',
    name: 'Alex Morgan',
    email: 'alex.patient@careconnect.demo',
    password: 'demo1234',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
    blurb: 'Book doctors and raise support requests.',
    perks: ['Find & book doctors', 'Blood & medicine requests', 'Track every request'],
  },
  {
    role: 'Provider',
    title: 'Doctor',
    name: 'Dr. Sarah Mitchell',
    email: 'dr.mitchell@careconnect.demo',
    password: 'demo1234',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop&crop=faces',
    blurb: 'Review patient bookings and care requests.',
    perks: ['Approve appointments', 'Routed assistance desk', 'Assign reference IDs'],
  },
  {
    role: 'Volunteer',
    title: 'Volunteer',
    name: 'Priya Nair',
    email: 'priya.volunteer@careconnect.demo',
    password: 'demo1234',
    blurb: 'Respond to blood requests near you.',
    perks: ['Live donor feed', 'Accept & complete requests', 'Community help board'],
  },
];

export const accountForRole = (role: Role): DemoAccount =>
  DEMO_ACCOUNTS.find((account) => account.role === role) ?? DEMO_ACCOUNTS[0];

export const sessionForRole = (role: Role): DemoSession => {
  const account = accountForRole(role);
  return { role: account.role, name: account.name, email: account.email, avatar: account.avatar };
};

const ROLE_ICON = {
  Patient: Heart,
  Provider: Stethoscope,
  Volunteer: Users,
} as const;

const initials = (name: string): string =>
  name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

type DemoLoginProps = {
  onLogin: (session: DemoSession) => void;
  /** Name to greet when returning to the login screen after signing out. */
  lastUser?: string;
};

export default function DemoLogin({ onLogin, lastUser }: DemoLoginProps) {
  const [selected, setSelected] = useState<Role>('Patient');
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [error, setError] = useState('');

  const pickRole = (role: Role) => {
    const account = accountForRole(role);
    setSelected(role);
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const signIn = (role: Role) => onLogin(sessionForRole(role));

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter an email and password to continue.');
      return;
    }
    setError('');
    signIn(selected);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <aside className="login-brand">
          <div className="login-brand-top">
            <span className="login-logo">
              <HeartPulse size={22} />
            </span>
            <span className="login-wordmark">
              care<span>connect</span>
              <small>CARE THAT CONNECTS</small>
            </span>
          </div>

          <div className="login-brand-copy">
            <div className="login-eyebrow">
              <Sparkles size={14} /> WEBVERSE ’26 · DEMO BUILD
            </div>
            <h1>
              One hub for
              <br />
              <em>patients, doctors</em>
              <br />
              and volunteers.
            </h1>
            <p>
              Sign in to explore all three workspaces. Data stays in this browser, so you can click
              through the whole journey safely.
            </p>
          </div>

          <ul className="login-brand-list">
            <li>
              <Check size={14} /> Real booking &amp; request flows
            </li>
            <li>
              <Check size={14} /> Live cross-role status sync
            </li>
            <li>
              <Check size={14} /> No sign-up, no real data
            </li>
          </ul>
        </aside>

        <section className="login-panel">
          <div className="login-panel-head">
            <span className="login-badge">
              <Lock size={12} /> DEMO ACCESS
            </span>
            <h2>Sign in to CareConnect</h2>
            <p>
              {lastUser
                ? `You were signed in as ${lastUser}. Pick a role to jump back in.`
                : 'Pick a role below to enter instantly — no password needed.'}
            </p>
          </div>

          <div className="login-roles">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = ROLE_ICON[account.role];
              return (
                <button
                  key={account.role}
                  type="button"
                  className={`login-role ${account.role === 'Provider' ? 'is-doctor' : ''}`}
                  onClick={() => signIn(account.role)}
                >
                  <span className="login-role-icon">
                    <Icon size={18} />
                  </span>
                  <span className="login-role-text">
                    <b>{account.title}</b>
                    <small>{account.blurb}</small>
                  </span>
                  <span className="login-role-go" aria-hidden="true">
                    <ArrowRight size={15} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="login-divider">
            <span>or sign in with the demo credentials</span>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="demo-role">Sign in as</label>
              <select
                id="demo-role"
                value={selected}
                onChange={(event) => pickRole(event.target.value as Role)}
              >
                {DEMO_ACCOUNTS.map((account) => (
                  <option key={account.role} value={account.role}>
                    {account.title} — {account.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="login-field">
              <label htmlFor="demo-email">Email</label>
              <input
                id="demo-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@careconnect.demo"
              />
            </div>

            <div className="login-field">
              <label htmlFor="demo-password">Password</label>
              <input
                id="demo-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button className="login-submit" type="submit">
              Continue as {accountForRole(selected).title} <ArrowRight size={16} />
            </button>
          </form>

          <p className="login-hint">
            <ShieldCheck size={13} /> Demo only — credentials are prefilled and nothing leaves this
            browser.
          </p>

          <div className="login-accounts-strip" aria-label="Demo accounts">
            {DEMO_ACCOUNTS.map((account) => (
              <span key={account.email} className="login-account-chip">
                <span className="login-account-avatar">
                  {account.avatar ? (
                    <img src={account.avatar} alt="" />
                  ) : (
                    <b>{initials(account.name)}</b>
                  )}
                </span>
                <span>
                  <b>{account.name}</b>
                  <small>{account.email}</small>
                </span>
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
