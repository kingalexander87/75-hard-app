import { useMemo, useState } from 'react';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { Modal } from '../components/ui';
import { formatPretty, formatTimeLabel } from '../domain/dates';
import { applySuggestion, getLog, loggedWorkouts, toggleWorkout } from '../domain/logs';
import { currentAttempt } from '../domain/progress';
import { buildSuggestion, exerciseIdeas, type WorkoutSuggestion } from '../domain/suggest';
import type { SuggestionSalt, WorkoutEntry } from '../model';
import { useStore } from '../state/store';

function seedFor(date: string, which: 'indoor' | 'outdoor', salt: SuggestionSalt): number {
  const value = salt.date === date ? salt[which] : 0;
  const text = `${date}|${which}|${value}`;
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  return hash;
}

export function Workouts() {
  const store = useStore();
  const data = store.data;
  const profile = data?.profile;
  const attempt = data ? currentAttempt(data.attempts) : null;
  const [pending, setPending] = useState<{ slot: 'workout1' | 'workout2'; suggestion: WorkoutSuggestion } | null>(null);
  const pair = useMemo(() => {
    if (!profile || !data) return null;
    return {
      indoor: buildSuggestion(profile, 'indoor', seedFor(store.today, 'indoor', data.salt)),
      outdoor: buildSuggestion(profile, 'outdoor', seedFor(store.today, 'outdoor', data.salt)),
    };
  }, [profile, data, store.today]);
  const ideas = useMemo(() => (profile ? exerciseIdeas(profile) : []), [profile]);

  if (!data || !profile || !attempt || !pair) return null;
  const log = getLog(data, attempt.id, store.today);
  const history = loggedWorkouts(data.logs);

  const patch = (slot: 'workout1' | 'workout2', mutate: (entry: WorkoutEntry) => WorkoutEntry) => {
    void store.updateLog(attempt.id, store.today, (latest) => ({ ...latest, [slot]: mutate(latest[slot]) }));
  };

  const saveSuggestion = (slot: 'workout1' | 'workout2', suggestion: WorkoutSuggestion) => {
    void store.updateLog(attempt.id, store.today, (latest) => applySuggestion(latest, slot, suggestion));
  };

  const ask = (slot: 'workout1' | 'workout2', suggestion: WorkoutSuggestion, entry: WorkoutEntry) => {
    if (entry.done && entry.type) setPending({ slot, suggestion });
    else saveSuggestion(slot, suggestion);
  };

  return (
    <div className="stack">
      <p className="kicker">Today’s suggestion</p>
      <h1>Two 45-minute workouts</h1>
      <p className="lead">
        One stays indoors if you want. The other is outside. Built from your equipment, level, limits, and what you like
        {profile.preferredWorkoutTime ? `, around ${formatTimeLabel(profile.preferredWorkoutTime)}` : ''}.
      </p>

      <SuggestionCard
        suggestion={pair.outdoor}
        action={log.workout2.done && log.workout2.type ? 'Replace outdoor workout' : 'Log this as the outdoor workout'}
        shuffleLabel="Shuffle outdoor workout"
        onShuffle={() => void store.shuffle('outdoor')}
        onSave={() => ask('workout2', pair.outdoor, log.workout2)}
        logged={log.workout2.done && log.workout2.type === pair.outdoor.workoutType}
      />
      <SuggestionCard
        suggestion={pair.indoor}
        action={log.workout1.done && log.workout1.type ? 'Replace workout 1' : 'Log this as workout 1'}
        shuffleLabel="Shuffle indoor workout"
        onShuffle={() => void store.shuffle('indoor')}
        onSave={() => ask('workout1', pair.indoor, log.workout1)}
        logged={log.workout1.done && log.workout1.type === pair.indoor.workoutType}
      />
      <button type="button" className="btn btn-ghost" onClick={() => void store.shuffle('both')}>
        Shuffle both
      </button>

      <section className="stack">
        <h2>Log today</h2>
        <article className="card stack">
          <label className="check-row">
            <input
              type="checkbox"
              checked={log.workout1.done}
              onChange={() => void store.updateLog(attempt.id, store.today, (latest) => toggleWorkout(latest, 'workout1'))}
            />
            <span>Workout 1 done</span>
          </label>
          <WorkoutEditor
            label="Workout 1"
            entry={log.workout1}
            outdoorRequired={false}
            onChange={(mutate) => patch('workout1', mutate)}
          />
        </article>
        <article className="card stack">
          <label className="check-row">
            <input
              type="checkbox"
              checked={log.workout2.done}
              onChange={() => void store.updateLog(attempt.id, store.today, (latest) => toggleWorkout(latest, 'workout2'))}
            />
            <span>Workout 2 done</span>
          </label>
          <WorkoutEditor
            label="Workout 2"
            entry={log.workout2}
            outdoorRequired
            onChange={(mutate) => patch('workout2', mutate)}
          />
        </article>
      </section>

      <section className="stack">
        <h2>Past workouts</h2>
        {history.length === 0 ? (
          <p className="hint">Logged workouts show up here, newest first.</p>
        ) : (
          <ul className="plain-list">
            {history.map((item) => (
              <li key={`${item.attemptId}-${item.date}-${item.slot}`}>
                <button
                  type="button"
                  className="history-row"
                  onClick={() => store.go({ name: 'day', attemptId: item.attemptId, date: item.date })}
                >
                  <strong>
                    {formatPretty(item.date)} · {item.slot === 'workout2' ? 'Workout 2' : 'Workout 1'}
                  </strong>
                  <span className="hint">
                    {item.entry.type || 'Workout'} · {item.entry.durationMin || 0} min · {item.entry.location}
                    {item.entry.note ? ` · ${item.entry.note.split('\n')[0]}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="stack">
        <h2>Exercise ideas</h2>
        <p className="hint">Moves that fit your equipment, skip your injuries, and lean toward what you like.</p>
        <ul className="plain-list">
          {ideas.map((exercise) => (
            <li key={exercise.id} className="idea-row">
              <strong>{exercise.name}</strong>
              <span className="hint">{exercise.cue}</span>
            </li>
          ))}
        </ul>
      </section>

      {pending ? (
        <Modal title="Replace today’s workout?" onClose={() => setPending(null)}>
          <p>
            This fills the {pending.slot === 'workout2' ? 'outdoor workout' : 'first workout'} with {pending.suggestion.title}.
          </p>
          <div className="split">
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                saveSuggestion(pending.slot, pending.suggestion);
                setPending(null);
              }}
            >
              Replace
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function SuggestionCard({
  suggestion,
  action,
  shuffleLabel,
  onShuffle,
  onSave,
  logged,
}: {
  suggestion: WorkoutSuggestion;
  action: string;
  shuffleLabel: string;
  onShuffle: () => void;
  onSave: () => void;
  logged: boolean;
}) {
  return (
    <article className="card stack suggestion">
      <p className="kicker">{suggestion.location === 'outdoor' ? 'Outside' : 'Indoors'} · 45 min</p>
      <h2>{suggestion.title}</h2>
      <p>{suggestion.why}</p>
      {suggestion.equipment.length ? <p className="hint">Uses {suggestion.equipment.join(', ')}.</p> : null}
      <ol className="blocks">
        {suggestion.blocks.map((block) => (
          <li key={block.name}>
            <strong>
              {block.name} · {block.minutes} min
            </strong>
            {block.detail ? <span>{block.detail}</span> : null}
            <ul>
              {block.items.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <span className="hint">{item.detail}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {logged ? <p className="hint">Logged on today.</p> : null}
      <div className="split">
        <button type="button" className="btn btn-ghost" onClick={onShuffle}>
          {shuffleLabel}
        </button>
        <button type="button" className="btn" onClick={onSave}>
          {action}
        </button>
      </div>
    </article>
  );
}
