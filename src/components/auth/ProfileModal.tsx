import { useEffect, useRef, useState } from 'react';
import {
  Ambulance,
  Bike,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import type { Role } from '../../types/careconnect';
import type { DemoSession } from './DemoLogin';
import { maskEmail, maskHalf } from './mask';

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const initials = (name: string): string =>
  name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const ROLE_NOTE: Record<Role, string> = {
  Patient: 'Your patient profile. Details stay in this browser.',
  Provider: 'Your doctor profile. Details stay in this browser.',
  Volunteer: 'Your volunteer profile. Details stay in this browser.',
};

type Page = 'overview' | 'details';

type ProfileModalProps = {
  session: DemoSession;
  /** Called with the edited values when saved. */
  onSave: (next: DemoSession) => void;
  /** Restores the demo account's original details. */
  onReset: () => void;
  onClose: () => void;
};

export default function ProfileModal({ session, onSave, onReset, onClose }: ProfileModalProps) {
  const [page, setPage] = useState<Page>('overview');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session.name);
  const [email, setEmail] = useState(session.email);
  const [phone, setPhone] = useState(session.phone ?? '');
  const [age, setAge] = useState(session.age ?? '');
  const [vehicle, setVehicle] = useState<'Ambulance' | 'Bike'>(session.vehicle ?? 'Ambulance');
  const [avatar, setAvatar] = useState<string | undefined>(session.avatar);
  const [masked, setMasked] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep local state in sync when the parent reset changes the session.
  useEffect(() => {
    setName(session.name);
    setEmail(session.email);
    setPhone(session.phone ?? '');
    setAge(session.age ?? '');
    setVehicle(session.vehicle ?? 'Ambulance');
    setAvatar(session.avatar);
  }, [session.name, session.email, session.phone, session.age, session.avatar, session.vehicle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const persist = (patch: Partial<DemoSession>) => {
    onSave({ ...session, name, email, phone, age, avatar, ...patch });
  };

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError('Please choose a PNG, JPG, WEBP or GIF image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('That image is larger than 3 MB. Try a smaller one.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result);
      setAvatar(data);
      setError('');
      onSave({ ...session, name, email, phone, age, avatar: data });
    };
    reader.onerror = () => setError('Could not read that image. Please try another file.');
    reader.readAsDataURL(file);
  };

  const submitDetails = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanAge = age.trim();

    if (!cleanName) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return setError('Please enter a valid email address.');
    if (cleanPhone && !/^[+\d][\d\s\-()]{6,18}$/.test(cleanPhone))
      return setError('Please enter a valid phone number.');
    if (cleanAge && (!/^\d{1,3}$/.test(cleanAge) || Number(cleanAge) < 1 || Number(cleanAge) > 120))
      return setError('Age must be a number between 1 and 120.');

    setError('');
    onSave({
      ...session,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      age: cleanAge,
      avatar,
      vehicle: session.role === 'Volunteer' ? vehicle : session.vehicle,
    });
    setSaved(true);
    setEditing(false);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="profile-overlay" onClick={onClose}>
      <div
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="profile-modal-head">
          <div>
            <span className="profile-modal-kicker">{session.role} PROFILE</span>
            <h2 id="profile-title">{page === 'overview' ? 'My profile' : 'My details'}</h2>
            <p>{ROLE_NOTE[session.role]}</p>
          </div>
          <button className="profile-close" type="button" onClick={onClose} aria-label="Close profile">
            <X size={18} />
          </button>
        </div>

        {/* page tabs */}
        <div className="profile-tabs" role="tablist" aria-label="Profile pages">
          <button
            type="button"
            role="tab"
            aria-selected={page === 'overview'}
            className={page === 'overview' ? 'is-active' : ''}
            onClick={() => setPage('overview')}
          >
            <UserRound size={13} /> Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={page === 'details'}
            className={page === 'details' ? 'is-active' : ''}
            onClick={() => setPage('details')}
          >
            <Pencil size={13} /> Details
          </button>
        </div>

        {page === 'overview' ? (
          <>
            {/* compact photo row */}
            <div className="profile-photo-compact">
              <div className="profile-photo-sm">
                {avatar ? (
                  <img src={avatar} alt="" />
                ) : (
                  <span>{initials(session.name)}</span>
                )}
              </div>
              <div className="profile-photo-compact-actions">
                <div>
                  <b>Profile photo</b>
                  <small>PNG, JPG, WEBP or GIF · up to 3 MB</small>
                </div>
                <div className="profile-photo-icons">
                  <button
                    type="button"
                    className="profile-icon-btn"
                    onClick={() => inputRef.current?.click()}
                    title={avatar ? 'Change photo' : 'Upload photo'}
                    aria-label={avatar ? 'Change photo' : 'Upload photo'}
                  >
                    <ImagePlus size={15} />
                  </button>
                  {avatar && (
                    <button
                      type="button"
                      className="profile-icon-btn danger"
                      onClick={() => {
                        setAvatar(undefined);
                        onSave({ ...session, name, email, phone, age, avatar: undefined });
                      }}
                      title="Remove photo"
                      aria-label="Remove photo"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={(event) => {
                  pickFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </div>

            <div className="profile-read-row">
              <span>Full name</span>
              <b className="profile-read-value">{masked ? maskHalf(session.name) : session.name}</b>
            </div>
            <div className="profile-read-row">
              <span>Email</span>
              <b className="profile-read-value">
                <Mail size={13} /> {masked ? maskEmail(session.email) : session.email}
              </b>
            </div>
            <div className="profile-read-row">
              <span>Phone</span>
              <b className="profile-read-value">
                <Phone size={13} /> {session.phone ? (masked ? maskHalf(session.phone) : session.phone) : 'Not added'}
              </b>
            </div>
            <div className="profile-read-row">
              <span>Age</span>
              <b className="profile-read-value">
                <CalendarDays size={13} /> {session.age ? `${session.age} years` : 'Not added'}
              </b>
            </div>
            {session.role === 'Volunteer' && (
              <div className="profile-read-row">
                <span>Vehicle</span>
                <b className="profile-read-value">
                  {session.vehicle === 'Bike' ? <Bike size={13} /> : <Ambulance size={13} />}
                  {session.vehicle ?? 'Ambulance'}
                </b>
              </div>
            )}

            <div className="profile-mask-row">
              <button
                type="button"
                className="profile-mask-toggle"
                onClick={() => setMasked(!masked)}
                aria-pressed={masked}
              >
                {masked ? <Eye size={13} /> : <EyeOff size={13} />}
                {masked ? 'Show full details' : 'Hide details'}
              </button>
              <button type="button" className="profile-edit" onClick={() => setPage('details')}>
                <Pencil size={13} /> Edit details
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submitDetails}>
            <label className="profile-field">
              <span>Full name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" autoFocus />
            </label>

            <label className="profile-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@careconnect.demo"
                autoComplete="email"
              />
            </label>

            <div className="profile-field-row">
              <label className="profile-field">
                <span>Phone number</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 11223"
                  autoComplete="tel"
                />
              </label>
              <label className="profile-field narrow">
                <span>Age</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="29"
                  autoComplete="off"
                />
              </label>
            </div>

            {session.role === 'Volunteer' && (
              <div className="profile-field">
                <span>Vehicle for responses</span>
                <div className="vehicle-picker" role="radiogroup" aria-label="Vehicle for responses">
                  {(['Ambulance', 'Bike'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={vehicle === option}
                      className={vehicle === option ? 'is-selected' : ''}
                      onClick={() => setVehicle(option)}
                    >
                      {option === 'Bike' ? <Bike size={16} /> : <Ambulance size={16} />}
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="profile-preview">
              <ShieldCheck size={12} /> Saved as{' '}
              <b>{masked ? maskHalf(name || session.name) : name || session.name}</b>
            </p>

            {error && (
              <p className="profile-error" role="alert">
                {error}
              </p>
            )}

            <div className="profile-modal-actions">
              <button
                type="button"
                className="profile-reset"
                onClick={() => {
                  setEditing(false);
                  setError('');
                  setPage('overview');
                }}
              >
                Cancel
              </button>
              <button type="submit" className="profile-save">
                {saved ? <Check size={15} /> : <Save size={15} />} {saved ? 'Saved' : 'Save details'}
              </button>
            </div>
          </form>
        )}

        <div className="profile-modal-footer">
          <button
            type="button"
            className="profile-reset-demo"
            onClick={() => {
              setError('');
              setMasked(true);
              setEditing(false);
              setPage('overview');
              onReset();
            }}
          >
            <RotateCcw size={13} /> Reset to demo account
          </button>
          <p className="profile-note">
            <ShieldCheck size={13} /> Half of your name, email and phone stay starred for the demo.
          </p>
        </div>
      </div>
    </div>
  );
}
