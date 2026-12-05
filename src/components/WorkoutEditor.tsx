import { WORKOUT_MIN, type WorkoutEntry } from '../model';
import { CommitText, Field } from './ui';

export function WorkoutEditor({
  label,
  entry,
  outdoorRequired,
  onChange,
}: {
  label: string;
  entry: WorkoutEntry;
  outdoorRequired: boolean;
  onChange: (mutate: (entry: WorkoutEntry) => WorkoutEntry) => void;
}) {
  return (
    <div className="stack">
      <Field label={`${label} type`}>
        <CommitText
          value={entry.type}
          onChange={(type) => onChange((current) => ({ ...current, type }))}
          placeholder="Walk, weights, ride…"
        />
      </Field>
      <Field
        label={`${label} minutes`}
        hint={entry.done && entry.durationMin < WORKOUT_MIN ? '75 Hard counts a workout at 45 minutes.' : undefined}
      >
        <input
          aria-label={`${label} minutes`}
          type="number"
          min={0}
          max={300}
          inputMode="numeric"
          value={entry.durationMin || ''}
          onChange={(event) =>
            onChange((current) => ({
              ...current,
              durationMin: event.target.value === '' ? 0 : Number(event.target.value),
            }))
          }
        />
      </Field>
      <div className="segment" role="group" aria-label={`${label} location`}>
        <button
          type="button"
          className={entry.location === 'indoor' ? 'on' : ''}
          aria-pressed={entry.location === 'indoor'}
          onClick={() => onChange((current) => ({ ...current, location: 'indoor' }))}
        >
          Indoor
        </button>
        <button
          type="button"
          className={entry.location === 'outdoor' ? 'on' : ''}
          aria-pressed={entry.location === 'outdoor'}
          onClick={() => onChange((current) => ({ ...current, location: 'outdoor' }))}
        >
          Outdoor
        </button>
      </div>
      {outdoorRequired && entry.location !== 'outdoor' ? (
        <p className="hint">Workout 2 has to be outside for the day to count.</p>
      ) : null}
      <Field label={`${label} note`}>
        <CommitText multiline value={entry.note} onChange={(note) => onChange((current) => ({ ...current, note }))} />
      </Field>
    </div>
  );
}
