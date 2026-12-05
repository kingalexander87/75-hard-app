import { useEffect, useRef, useState } from 'react';
import { draftProfile, emptyEquipment } from '../data/defaults';
import { todayISO } from '../domain/dates';
import type { Profile } from '../model';
import { BodyFields, DietFields, EquipmentFields, ExtraFields, IdentityFields, TrainingFields } from '../components/ProfileFields';
import { useStore } from '../state/store';

const DRAFT_KEY = '75h.draft';

function loadDraft(): { step: number; profile: Profile } {
  const fresh = { step: 0, profile: draftProfile() };
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as { step?: number; profile?: Profile };
    if (!parsed.profile || typeof parsed.profile.name !== 'string') return fresh;
    return {
      step: typeof parsed.step === 'number' ? Math.min(7, Math.max(0, parsed.step)) : 0,
      profile: {
        ...draftProfile(),
        ...parsed.profile,
        equipment: { ...emptyEquipment(), ...parsed.profile.equipment },
        customItems: Array.isArray(parsed.profile.customItems) ? parsed.profile.customItems : [],
      },
    };
  } catch {
    return fresh;
  }
}

const TITLES = [
  'One day at a time',
  'Who’s logging?',
  'The diet',
  'What you can train with',
  'How your body is doing',
  'What you want from this',
  'Anything else on the list?',
  'You’re ready',
];

export function Onboarding() {
  const store = useStore();
  const starting = useRef(loadDraft()).current;
  const [step, setStep] = useState(starting.step);
  const [profile, setProfile] = useState(starting.profile);
  const [saving, setSaving] = useState(false);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const today = store.today || todayISO();

  const update = (next: Profile) => {
    profileRef.current = next;
    setProfile(next);
  };

  useEffect(() => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, profile }));
  }, [step, profile]);

  const nameOk = profile.name.trim().length > 0;
  const dateOk = Boolean(profile.startDate) && profile.startDate <= today;
  const canContinue = step !== 1 || (nameOk && dateOk);

  const finish = async () => {
    const current = profileRef.current;
    if (!current.name.trim() || !current.startDate || current.startDate > today) {
      setStep(1);
      return;
    }
    setSaving(true);
    await store.completeOnboarding(current);
    sessionStorage.removeItem(DRAFT_KEY);
    setSaving(false);
  };

  return (
    <div className="app-frame">
      {store.error ? (
        <div className="error-banner" role="alert">
          <p>{store.error}</p>
          <button type="button" onClick={store.clearError}>
            Dismiss
          </button>
        </div>
      ) : null}
      <header className="header">
        <div className="logo">
          <span className="logo-mark">75</span> Hard
        </div>
        {step > 0 ? <span className="day-pill">{step} of 7</span> : null}
      </header>
      <main className="main">
        <div className="stack">
          <h1>{TITLES[step]}</h1>
          {step === 0 ? (
            <div className="stack">
              <p className="lead">
                Two workouts, your diet, a gallon of water, ten pages, and a photo. This phone keeps the list.
              </p>
              <p>
                Your dad and your sister each use their own phone. Check-ins stay on the device they were written on.
              </p>
            </div>
          ) : null}
          {step === 1 ? <IdentityFields profile={profile} onChange={update} today={today} /> : null}
          {step === 2 ? <DietFields profile={profile} onChange={update} /> : null}
          {step === 3 ? <EquipmentFields profile={profile} onChange={update} /> : null}
          {step === 4 ? <BodyFields profile={profile} onChange={update} /> : null}
          {step === 5 ? <TrainingFields profile={profile} onChange={update} /> : null}
          {step === 6 ? <ExtraFields profile={profile} onChange={update} /> : null}
          {step === 7 ? (
            <div className="card stack">
              <p>
                <strong>{profile.name.trim() || 'You'}</strong> starts on {profile.startDate || today}.
              </p>
              <p>{profile.dietDescription || 'You can add the diet later.'}</p>
              <p className="hint">Export a backup from the You tab whenever you want a copy. Nothing is uploaded.</p>
            </div>
          ) : null}
          {step === 1 && !dateOk ? <p className="hint">Pick today, or a start date that has already arrived.</p> : null}
        </div>
      </main>
      <div className="footer-actions">
        {step > 0 ? (
          <button type="button" className="btn btn-ghost" onClick={() => setStep((value) => Math.max(0, value - 1))}>
            Back
          </button>
        ) : null}
        {step === 0 ? (
          <button type="button" className="btn btn-primary" onClick={() => setStep(1)}>
            Set up my challenge
          </button>
        ) : null}
        {step > 0 && step < 7 ? (
          <button type="button" className="btn btn-primary" disabled={!canContinue} onClick={() => setStep((value) => value + 1)}>
            Continue
          </button>
        ) : null}
        {step === 7 ? (
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void finish()}>
            Go to Day 1
          </button>
        ) : null}
      </div>
    </div>
  );
}
