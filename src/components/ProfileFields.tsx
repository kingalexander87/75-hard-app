import { useState } from 'react';
import { EQUIPMENT_OPTIONS, GOAL_CHIPS, LEVELS, TIME_PRESETS, WORKOUT_OPTIONS } from '../domain/options';
import { formatTimeLabel } from '../domain/dates';
import { uid } from '../lib/id';
import type { CustomItem, EquipmentPreset, Profile, WorkoutPreference } from '../model';
import { CommitText, Field } from './ui';

function togglePreset(profile: Profile, preset: EquipmentPreset): Profile {
  const has = profile.equipment.presets.includes(preset);
  const presets = has
    ? profile.equipment.presets.filter((item) => item !== preset)
    : [...profile.equipment.presets, preset];
  if (!has && preset === 'full-gym') {
    for (const extra of ['dumbbells', 'bench', 'bike', 'treadmill', 'bands', 'full-gym'] as EquipmentPreset[]) {
      if (!presets.includes(extra)) presets.push(extra);
    }
  }
  return { ...profile, equipment: { ...profile.equipment, presets } };
}

function togglePref(profile: Profile, key: 'likedWorkouts' | 'dislikedWorkouts', pref: WorkoutPreference): Profile {
  const selected = profile[key].includes(pref);
  const next = selected ? profile[key].filter((item) => item !== pref) : [...profile[key], pref];
  const other = key === 'likedWorkouts' ? 'dislikedWorkouts' : 'likedWorkouts';
  return { ...profile, [key]: next, [other]: profile[other].filter((item) => item !== pref) };
}

export function IdentityFields({ profile, onChange, today }: { profile: Profile; onChange: (profile: Profile) => void; today: string }) {
  return (
    <div className="stack">
      <Field label="Your name">
        <CommitText value={profile.name} maxLength={40} onChange={(name) => onChange({ ...profile, name })} placeholder="Alex" />
      </Field>
      <Field label="Start date" hint="Day 1 is this date. You can change it later.">
        <input
          type="date"
          max={today}
          value={profile.startDate}
          onChange={(event) => onChange({ ...profile, startDate: event.target.value })}
        />
      </Field>
    </div>
  );
}

export function DietFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  return (
    <div className="stack">
      <Field label="Diet" hint="Whatever you’re following. The daily check is simply: no cheat meals.">
        <CommitText
          multiline
          value={profile.dietDescription}
          onChange={(dietDescription) => onChange({ ...profile, dietDescription })}
          placeholder="High protein, no added sugar, meals I cook at home"
        />
      </Field>
      <Field label="Foods to avoid or allergies">
        <CommitText
          multiline
          value={profile.foodsToAvoid}
          onChange={(foodsToAvoid) => onChange({ ...profile, foodsToAvoid })}
          placeholder="Peanuts, shellfish"
        />
      </Field>
    </div>
  );
}

export function EquipmentFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const [weight, setWeight] = useState('');
  const [custom, setCustom] = useState('');
  const unit = profile.equipment.weightUnit;
  const showWeights = profile.equipment.presets.includes('dumbbells') || profile.equipment.presets.includes('full-gym');
  return (
    <div className="stack">
      <p className="hint">Bodyweight is always available. Outdoors covers parks, trails, and hills. A plain walk still works without it.</p>
      <div className="chips" role="group" aria-label="Equipment">
        {EQUIPMENT_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={profile.equipment.presets.includes(option.id) ? 'chip on' : 'chip'}
            aria-pressed={profile.equipment.presets.includes(option.id)}
            onClick={() => onChange(togglePreset(profile, option.id))}
          >
            {option.label}
          </button>
        ))}
      </div>
      {profile.equipment.presets.includes('full-gym') ? (
        <p className="hint">Full gym counts as weights, a bench, a bike, a treadmill, and bands.</p>
      ) : null}
      {showWeights ? (
        <div className="stack">
          <div className="segment" role="group" aria-label="Weight unit">
            {(['lb', 'kg'] as const).map((choice) => (
              <button
                key={choice}
                type="button"
                aria-pressed={unit === choice}
                className={unit === choice ? 'on' : ''}
                onClick={() => onChange({ ...profile, equipment: { ...profile.equipment, weightUnit: choice } })}
              >
                {choice}
              </button>
            ))}
          </div>
          <Field label={`Dumbbell weights (${unit})`} hint="Add each weight you actually have.">
            <div className="split">
              <input
                aria-label="Dumbbell weight"
                inputMode="decimal"
                type="number"
                min={1}
                step="0.5"
                value={weight}
                placeholder="15"
                onChange={(event) => setWeight(event.target.value)}
              />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const value = Number(weight);
                  if (!Number.isFinite(value) || value <= 0) return;
                  const rounded = Math.round(value * 10) / 10;
                  if (profile.equipment.dumbbellWeights.includes(rounded)) {
                    setWeight('');
                    return;
                  }
                  onChange({
                    ...profile,
                    equipment: {
                      ...profile.equipment,
                      dumbbellWeights: [...profile.equipment.dumbbellWeights, rounded].sort((a, b) => a - b),
                    },
                  });
                  setWeight('');
                }}
              >
                Add weight
              </button>
            </div>
          </Field>
          <div className="chips">
            {profile.equipment.dumbbellWeights.map((value) => (
              <button
                key={value}
                type="button"
                className="chip on"
                onClick={() =>
                  onChange({
                    ...profile,
                    equipment: {
                      ...profile.equipment,
                      dumbbellWeights: profile.equipment.dumbbellWeights.filter((item) => item !== value),
                    },
                  })
                }
              >
                {value} {unit} ×
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <Field label="Other equipment" hint="Kettlebell, jump rope, rower, pool…">
        <div className="split">
          <input
            aria-label="Custom equipment"
            value={custom}
            placeholder="Jump rope"
            onChange={(event) => setCustom(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addCustomEquipment();
              }
            }}
          />
          <button type="button" className="btn" onClick={addCustomEquipment}>
            Add equipment
          </button>
        </div>
      </Field>
      <div className="chips">
        {profile.equipment.custom.map((item) => (
          <button
            key={item}
            type="button"
            className="chip on"
            onClick={() =>
              onChange({
                ...profile,
                equipment: { ...profile.equipment, custom: profile.equipment.custom.filter((entry) => entry !== item) },
              })
            }
          >
            {item} ×
          </button>
        ))}
      </div>
    </div>
  );

  function addCustomEquipment() {
    const label = custom.trim();
    if (!label) return;
    if (profile.equipment.custom.some((item) => item.toLowerCase() === label.toLowerCase())) {
      setCustom('');
      return;
    }
    onChange({ ...profile, equipment: { ...profile.equipment, custom: [...profile.equipment.custom, label] } });
    setCustom('');
  }
}

export function BodyFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  return (
    <div className="stack">
      <div className="stack" role="radiogroup" aria-label="Fitness level">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            type="button"
            role="radio"
            aria-checked={profile.fitnessLevel === level.id}
            className={profile.fitnessLevel === level.id ? 'choice on' : 'choice'}
            onClick={() => onChange({ ...profile, fitnessLevel: level.id })}
          >
            <strong>{level.label}</strong>
            <span>{level.detail}</span>
          </button>
        ))}
      </div>
      <Field label="Injuries or limits" hint="We’ll skip moves that load these. Say it plainly, like “sore left knee”.">
        <CommitText
          multiline
          value={profile.injuries}
          onChange={(injuries) => onChange({ ...profile, injuries })}
          placeholder="Sore left knee, no jumping"
        />
      </Field>
    </div>
  );
}

export function TrainingFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  return (
    <div className="stack">
      <Field label="Main goal">
        <CommitText
          value={profile.mainGoal}
          onChange={(mainGoal) => onChange({ ...profile, mainGoal })}
          placeholder="Feel stronger and more energetic"
        />
      </Field>
      <div className="chips" aria-label="Goal ideas">
        {GOAL_CHIPS.map((goal) => (
          <button
            key={goal}
            type="button"
            className={profile.mainGoal === goal ? 'chip on' : 'chip'}
            aria-pressed={profile.mainGoal === goal}
            onClick={() => onChange({ ...profile, mainGoal: goal })}
          >
            {goal}
          </button>
        ))}
      </div>
      <p className="field-label">Workouts you like</p>
      <div className="chips" role="group" aria-label="Workouts you like">
        {WORKOUT_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={profile.likedWorkouts.includes(option.id) ? 'chip on' : 'chip'}
            aria-pressed={profile.likedWorkouts.includes(option.id)}
            onClick={() => onChange(togglePref(profile, 'likedWorkouts', option.id))}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="field-label">Workouts to skip</p>
      <div className="chips" role="group" aria-label="Workouts to skip">
        {WORKOUT_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={profile.dislikedWorkouts.includes(option.id) ? 'chip on' : 'chip'}
            aria-pressed={profile.dislikedWorkouts.includes(option.id)}
            onClick={() => onChange(togglePref(profile, 'dislikedWorkouts', option.id))}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="field-label">Preferred workout time</p>
      <div className="chips" role="group" aria-label="Preferred workout time">
        {TIME_PRESETS.map((preset) => (
          <button
            key={preset.time}
            type="button"
            className={profile.preferredWorkoutTime === preset.time ? 'chip on' : 'chip'}
            aria-pressed={profile.preferredWorkoutTime === preset.time}
            onClick={() => onChange({ ...profile, preferredWorkoutTime: preset.time })}
          >
            {preset.label}
            <span className="chip-sub">{formatTimeLabel(preset.time)}</span>
          </button>
        ))}
      </div>
      <Field label="Exact time">
        <input
          type="time"
          value={profile.preferredWorkoutTime}
          onChange={(event) => onChange({ ...profile, preferredWorkoutTime: event.target.value })}
        />
      </Field>
    </div>
  );
}

function kindItem(kind: 'steps' | 'sleep' | 'vitamins'): CustomItem {
  if (kind === 'steps') return { id: uid(), kind, label: 'Steps', target: '8000' };
  if (kind === 'sleep') return { id: uid(), kind, label: 'Sleep', target: '7' };
  return { id: uid(), kind, label: 'Vitamins', target: '' };
}

export function ExtraFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const [custom, setCustom] = useState('');
  const toggleKind = (kind: 'steps' | 'sleep' | 'vitamins') => {
    if (profile.customItems.some((item) => item.kind === kind)) {
      onChange({ ...profile, customItems: profile.customItems.filter((item) => item.kind !== kind) });
      return;
    }
    onChange({ ...profile, customItems: [...profile.customItems, kindItem(kind)] });
  };
  return (
    <div className="stack">
      <p className="hint">These are yours. Missing one does not reset the 75 days.</p>
      <div className="chips" role="group" aria-label="Extra checklist items">
        {(
          [
            ['steps', 'Steps'],
            ['sleep', 'Sleep'],
            ['vitamins', 'Vitamins'],
          ] as const
        ).map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            className={profile.customItems.some((item) => item.kind === kind) ? 'chip on' : 'chip'}
            aria-pressed={profile.customItems.some((item) => item.kind === kind)}
            onClick={() => toggleKind(kind)}
          >
            {label}
          </button>
        ))}
      </div>
      {profile.customItems
        .filter((item) => item.kind === 'steps' || item.kind === 'sleep')
        .map((item) => (
          <Field key={item.id} label={item.kind === 'steps' ? 'Step target' : 'Sleep hours'}>
            <input
              inputMode="numeric"
              type="number"
              min={1}
              value={item.target}
              onChange={(event) =>
                onChange({
                  ...profile,
                  customItems: profile.customItems.map((entry) =>
                    entry.id === item.id ? { ...entry, target: event.target.value } : entry,
                  ),
                })
              }
            />
          </Field>
        ))}
      <Field label="Custom item">
        <div className="split">
          <input
            aria-label="Custom checklist item"
            value={custom}
            placeholder="Protein shake"
            onChange={(event) => setCustom(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                add();
              }
            }}
          />
          <button type="button" className="btn" onClick={add}>
            Add item
          </button>
        </div>
      </Field>
      <ul className="plain-list">
        {profile.customItems
          .filter((item) => item.kind === 'custom')
          .map((item) => (
            <li key={item.id}>
              <span>{item.label}</span>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onChange({ ...profile, customItems: profile.customItems.filter((entry) => entry.id !== item.id) })}
              >
                Remove {item.label}
              </button>
            </li>
          ))}
      </ul>
    </div>
  );

  function add() {
    const label = custom.trim();
    if (!label) return;
    onChange({
      ...profile,
      customItems: [...profile.customItems, { id: uid(), kind: 'custom', label, target: '' }],
    });
    setCustom('');
  }
}
