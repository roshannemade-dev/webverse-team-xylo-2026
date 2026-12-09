import { useEffect, useRef, useState } from 'react';
import {
  Ambulance,
  ArrowLeft,
  ArrowRight,
  Bike,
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
  /** Contact number entered on the profile details page. */
  phone?: string;
  /** Age entered on the profile details page. */
  age?: string;
  /** Volunteer vehicles only — which one they respond with. */
  vehicle?: 'Ambulance' | 'Bike';
  /** True when the name was typed at sign-in (so a saved profile shouldn't override it). */
  customName?: boolean;
};

export type DemoAccount = {
  role: Role;
  /** Short role name used on the card, e.g. "Patient". */
  title: string;
  name: string;
  email: string;
  password: string;
  avatar?: string;
  phone?: string;
  age?: string;
  vehicle?: 'Ambulance' | 'Bike';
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
    phone: '+91 98200 11223',
    age: '29',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
    blurb: 'Book appointments and request support.',
    perks: ['Find & book doctors', 'Blood & medicine requests', 'Track every request'],
  },
  {
    role: 'Provider',
    title: 'Provider',
    name: 'Dr. Sarah Mitchell',
    email: 'dr.mitchell@careconnect.demo',
    password: 'demo1234',
    phone: '+91 98230 44556',
    age: '38',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop&crop=faces',
    blurb: 'Review bookings and care requests.',
    perks: ['Approve appointments', 'Routed assistance desk', 'Assign reference IDs'],
  },
  {
    role: 'Volunteer',
    title: 'Volunteer',
    name: 'Priya Nair',
    email: 'priya.volunteer@careconnect.demo',
    password: 'demo1234',
    phone: '+91 97650 77889',
    age: '24',
    vehicle: 'Ambulance',
    blurb: 'Blood requests and medicine pickups.',
    perks: ['Live donor feed', 'Accept & complete requests', 'Community help board'],
  },
];

export const accountForRole = (role: Role): DemoAccount =>
  DEMO_ACCOUNTS.find((account) => account.role === role) ?? DEMO_ACCOUNTS[0];

export const sessionForRole = (role: Role): DemoSession => {
  const account = accountForRole(role);
  return {
    role: account.role,
    name: account.name,
    email: account.email,
    avatar: account.avatar,
    phone: account.phone,
    age: account.age,
    vehicle: account.vehicle,
  };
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
  /** Step 1 = choose role, step 2 = enter name (doctor/patient only). */
  const [step, setStep] = useState<'role' | 'name'>('role');
  const [typedName, setTypedName] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const nameStep = true; // every role, including Volunteer, enters a name

  const pickRole = (role: Role) => {
    const account = accountForRole(role);
    setSelected(role);
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  /** Every role confirms its name before entering the workspace. */
  const chooseRole = (role: Role) => {
    pickRole(role);
    setTypedName(accountForRole(role).name);
    setError('');
    setStep('name');
  };

  const signIn = (role: Role) => onLogin(sessionForRole(role));

  // Focus the name field as soon as step 2 opens.
  useEffect(() => {
    if (step === 'name') nameRef.current?.focus();
  }, [step]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter an email and password to continue.');
      return;
    }
    if (nameStep) {
      const clean = typedName.trim();
      if (clean.length < 2) {
        setError('Please enter your name (at least 2 characters).');
        return;
      }
      setError('');
      onLogin({ ...sessionForRole(selected), name: clean, customName: true });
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
          {step === 'role' ? (
            <>
              <div className="login-panel-head">
                <span className="login-badge">
                  <Lock size={12} /> DEMO ACCESS
                </span>
                <h2>Sign in to CareConnect</h2>
                <p>Pick a role below to enter instantly — no password needed.</p>
              </div>

              <div className="login-roles">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = ROLE_ICON[account.role];
                  return (
                    <button
                      key={account.role}
                      type="button"
                      className={`login-role ${account.role === 'Provider' ? 'is-doctor' : ''}`}
                      onClick={() => chooseRole(account.role)}
                    >
                      <span className="login-role-icon">
                        <Icon size={18} />
                      </span>
                      <span className="login-role-text">
                        <b>{account.title}</b>
                        <small>{account.blurb}</small>
                        {account.role === 'Volunteer' && (
                          <span className="login-vehicle-tag">
                            <Bike size={10} /> <Ambulance size={10} /> Ambulance &amp; bike available
                          </span>
                        )}
                      </span>
                      <span className="login-role-go" aria-hidden="true">
                        <ArrowRight size={15} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="login-hint">
                <ShieldCheck size={13} /> Demo only — no real accounts and nothing leaves this browser.
              </p>
            </>
          ) : (
            <>
              <div className="login-panel-head">
                <button type="button" className="login-back" onClick={() => { setStep('role'); setError(''); }}>
                  <ArrowLeft size={13} /> Change role
                </button>
                <h2>What should we call you?</h2>
                <p>
                  Enter the {selected === 'Provider' ? 'doctor' : selected === 'Volunteer' ? 'volunteer' : 'patient'} name to sign in with.
                  You can change it later in your profile.
                </p>
              </div>

              <form className="login-form" onSubmit={handleSubmit}>
                <div className="login-role-summary">
                  <span className="login-role-icon">
                    {selected === 'Provider' ? <Stethoscope size={18} />
                      : selected === 'Volunteer' ? <Users size={18} />
                      : <Heart size={18} />}
                  </span>
                  <span>
                    <b>{accountForRole(selected).title}</b>
                    <small>{accountForRole(selected).blurb}</small>
                  </span>
                </div>

                <div className="login-field">
                  <label htmlFor="demo-name">Your name</label>
                  <input
                    id="demo-name"
                    ref={nameRef}
                    value={typedName}
                    onChange={(event) => { setTypedName(event.target.value); setError(''); }}
                    placeholder={
                      selected === 'Provider' ? 'Dr. Your Name'
                        : selected === 'Volunteer' ? 'Your name'
                        : 'Your full name'
                    }
                    autoComplete="name"
                  />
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
                  Sign in as {typedName.trim() || accountForRole(selected).title} <ArrowRight size={16} />
                </button>
              </form>

              <p className="login-hint">
                <ShieldCheck size={13} /> This name is how you'll appear across the demo — you can
                change it later in your profile.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
