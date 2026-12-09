import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Mail,
  Pencil,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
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

type ProfileModalProps = {
  session: DemoSession;
  /** Called with the edited values when the form is saved. */
  onSave: (next: DemoSession) => void;
  /** Restores the demo account's original name, email and photo. */
  onReset: () => void;
  onClose: () => void;
};

export default function ProfileModal({ session, onSave, onReset, onClose }: ProfileModalProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session.name);
  const [email, setEmail] = useState(session.email);
  const [avatar, setAvatar] = useState<string | undefined>(session.avatar);
  const [masked, setMasked] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on Escape, and lock background scrolling while open.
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
      setAvatar(String(reader.result));
      setError('');
      onSave({ ...session, name, email, avatar: String(reader.result) });
    };
    reader.onerror = () => setError('Could not read that image. Please try another file.');
    reader.readAsDataURL(file);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    onSave({ ...session, name: cleanName, email: cleanEmail, avatar });
    setSaved(true);
    setEditing(false);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const shownName = editing ? name : session.name;
  const shownEmail = editing ? email : session.email;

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
            <h2 id="profile-title">My profile</h2>
            <p>{ROLE_NOTE[session.role]}</p>
          </div>
          <button className="profile-close" type="button" onClick={onClose} aria-label="Close profile">
            <X size={18} />
          </button>
        </div>

        {/* photo */}
        <div className="profile-photo-block">
          <div className="profile-photo">
            {avatar ? (
              <img src={avatar} alt="" />
            ) : (
              <span className="profile-photo-fallback">{initials(shownName)}</span>
            )}
          </div>
          <div className="profile-photo-actions">
            <b>Profile photo</b>
            <small>PNG, JPG, WEBP or GIF · up to 3 MB</small>
            <div className="profile-photo-buttons">
              <button type="button" className="profile-photo-upload" onClick={() => inputRef.current?.click()}>
                <ImagePlus size={14} /> {avatar ? 'Change photo' : 'Upload photo'}
              </button>
              {avatar && (
                <button
                  type="button"
                  className="profile-photo-remove"
                  onClick={() => {
                    setAvatar(undefined);
                    onSave({ ...session, name, email, avatar: undefined });
                  }}
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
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
        </div>

        {/* read-only masked view */}
        {!editing ? (
          <>
            <div className="profile-read-row">
              <span>Full name</span>
              <b className="profile-read-value">{masked ? maskHalf(shownName) : shownName}</b>
            </div>
            <div className="profile-read-row">
              <span>Email</span>
              <b className="profile-read-value">
                <Mail size={13} /> {masked ? maskEmail(shownEmail) : shownEmail}
              </b>
            </div>
            <div className="profile-read-row">
              <span>Role</span>
              <b className="profile-read-value">{session.role}</b>
            </div>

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
              <button type="button" className="profile-edit" onClick={() => setEditing(true)}>
                <Pencil size={13} /> Edit details
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <label className="profile-field">
              <span>Full name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
                autoFocus
              />
              <small className="profile-masked">{maskHalf(name || session.name)}</small>
            </label>

            <label className="profile-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@careconnect.demo"
                autoComplete="email"
              />
              <small className="profile-masked">
                <Mail size={12} /> {maskEmail(email || session.email)}
              </small>
            </label>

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
                }}
              >
                Cancel
              </button>
              <button type="submit" className="profile-save">
                {saved ? <Check size={15} /> : <Save size={15} />} {saved ? 'Saved' : 'Save changes'}
              </button>
            </div>
          </form>
        )}

        {error && !editing && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}

        <div className="profile-modal-footer">
          <button
            type="button"
            className="profile-reset-demo"
            onClick={() => {
              setName(session.name);
              setEmail(session.email);
              setAvatar(undefined);
              setMasked(true);
              setEditing(false);
              setError('');
              onReset();
            }}
          >
            <RotateCcw size={13} /> Reset to demo account
          </button>
          <p className="profile-note">
            <ShieldCheck size={13} /> Half of your name and email stay starred for the demo.
          </p>
        </div>
      </div>
    </div>
  );
}
