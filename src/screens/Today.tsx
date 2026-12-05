import { useRef, useState, type ReactNode } from 'react';
import { firstName, formatLong, greeting } from '../domain/dates';
import { addPour, getLog, setWaterOz, toggleReading, toggleWorkout, undoPour, withPages } from '../domain/logs';
import { currentAttempt } from '../domain/progress';
import { coreDoneCount, ruleResults } from '../domain/rules';
import { READING_PAGES, WORKOUT_MIN, type Attempt, type CustomItem, type DayLog, type WorkoutEntry } from '../model';
import { WaterTracker } from '../components/WaterTracker';
import { CheckIcon, CommitText, Field, Modal } from '../components/ui';
import { useStore } from '../state/store';
import { uid } from '../lib/id';

function workoutHint(entry: WorkoutEntry, outdoor: boolean): string {
  if (!entry.done && !entry.type && entry.durationMin <= 0) {
    return outdoor ? '45 minutes outside' : '45 minutes';
  }
  const place = entry.location === 'outdoor' ? 'outdoor' : 'indoor';
  const minutes = entry.durationMin ? `${entry.durationMin} min` : 'time not set';
  return [entry.type || 'Workout', minutes, place].join(' · ');
}

function extraLabel(item: CustomItem): string {
  if (item.kind === 'steps' && item.target) {
    const amount = Number(item.target);
    return Number.isFinite(amount) ? `${amount.toLocaleString('en-US')} steps` : item.target;
  }
  if (item.kind === 'sleep' && item.target) return `${item.target} hours`;
  return item.target;
}

export function Today({ attemptId, date }: { attemptId: string; date: string }) {
  const store = useStore();
  const data = store.data;
  const attempt = data?.attempts.find((item) => item.id === attemptId) ?? null;
  if (!data || !attempt || !data.profile) {
    return (
      <section className="stack">
        <h1>That day isn’t in this log.</h1>
        <button type="button" className="btn" onClick={() => store.go({ name: 'today' })}>
          Back to today
        </button>
      </section>
    );
  }
  if (date > store.today) {
    return (
      <section className="stack">
        <h1>That day hasn’t started.</h1>
        <button type="button" className="btn" onClick={() => store.go({ name: 'today' })}>
          Back to today
        </button>
      </section>
    );
  }
  return <DayView attempt={attempt} date={date} />;
}

function DayView({ attempt, date }: { attempt: Attempt; date: string }) {
  const store = useStore();
  const data = store.data!;
  const profile = data.profile!;
  const current = currentAttempt(data.attempts);
  const log = getLog(data, attempt.id, date);
  const results = ruleResults(log);
  const done = coreDoneCount(log);
  const nextId = results.find((rule) => !rule.met)?.id;
  const isToday = date === store.today && attempt.id === current?.id;
  const patch = (mutate: (latest: DayLog) => DayLog) => {
    void store.updateLog(attempt.id, date, mutate);
  };

  return (
    <div className="stack">
      {isToday ? (
        <div>
          <p className="kicker">{formatLong(date)}</p>
          <h1>
            {greeting()}, {firstName(profile.name)}
          </h1>
        </div>
      ) : (
        <div className="stack">
          <button type="button" className="btn btn-ghost" onClick={() => store.go({ name: 'today' })}>
            Back to today
          </button>
          <h1>{formatLong(date)}</h1>
          {attempt.id !== current?.id ? (
            <p className="hint">
              This is attempt {attempt.number}
              {attempt.reason === 'restart' ? ', which was restarted' : ''}. Edits stay in the history.
            </p>
          ) : null}
        </div>
      )}

      <div className="meter-block">
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${(done / 7) * 100}%` }} />
        </div>
        <p>
          <strong>{done} of 7</strong> core tasks{done === 7 ? '. This day counts.' : '.'}
        </p>
      </div>

      <TaskCard
        title="Workout 1"
        hint={workoutHint(log.workout1, false)}
        done={results[0]?.met ?? false}
        next={nextId === 'workout1'}
        toggleLabel="Workout 1 done"
        onToggle={() => patch((latest) => toggleWorkout(latest, 'workout1'))}
      >
        <WorkoutEditor
          label="Workout 1"
          entry={log.workout1}
          outdoorRequired={false}
          onChange={(mutate) => patch((latest) => ({ ...latest, workout1: mutate(latest.workout1) }))}
        />
        {isToday ? (
          <button type="button" className="btn btn-ghost" onClick={() => store.go({ name: 'ideas' })}>
            See today’s suggestion
          </button>
        ) : null}
      </TaskCard>

      <TaskCard
        title="Workout 2"
        hint={workoutHint(log.workout2, true)}
        done={results[1]?.met ?? false}
        next={nextId === 'workout2'}
        toggleLabel="Workout 2 done"
        onToggle={() => patch((latest) => toggleWorkout(latest, 'workout2'))}
      >
        <WorkoutEditor
          label="Workout 2"
          entry={log.workout2}
          outdoorRequired
          onChange={(mutate) => patch((latest) => ({ ...latest, workout2: mutate(latest.workout2) }))}
        />
      </TaskCard>

      <TaskCard
        title="Diet"
        hint={log.dietFollowed ? 'Followed, no cheat meal' : 'No cheat meals'}
        done={log.dietFollowed}
        next={nextId === 'diet'}
        toggleLabel="Diet done"
        onToggle={() => patch((latest) => ({ ...latest, dietFollowed: !latest.dietFollowed }))}
      >
        {profile.dietDescription ? <p>{profile.dietDescription}</p> : <p className="hint">Add your diet on the You tab.</p>}
        {profile.foodsToAvoid ? <p className="hint">Avoid: {profile.foodsToAvoid}</p> : null}
        <Meals meals={log.meals} onChange={(mutate) => patch((latest) => ({ ...latest, meals: mutate(latest.meals) }))} />
        <Field label="Diet note">
          <CommitText
            multiline
            value={log.dietNote}
            onChange={(dietNote) => patch((latest) => ({ ...latest, dietNote }))}
            placeholder="Stuck to it."
          />
        </Field>
      </TaskCard>

      <TaskCard
        title="No alcohol"
        hint={log.noAlcohol ? 'None today' : 'Skip the drink'}
        done={log.noAlcohol}
        next={nextId === 'alcohol'}
        toggleLabel="No alcohol done"
        onToggle={() => patch((latest) => ({ ...latest, noAlcohol: !latest.noAlcohol }))}
      >
        <Field label="Alcohol note">
          <CommitText multiline value={log.alcoholNote} onChange={(alcoholNote) => patch((latest) => ({ ...latest, alcoholNote }))} />
        </Field>
      </TaskCard>

      <section className={nextId === 'water' ? 'task next' : 'task'}>
        <div className="task-head">
          <span className={log.waterOz >= 128 ? 'check on' : 'check'} aria-hidden="true">
            {log.waterOz >= 128 ? <CheckIcon /> : null}
          </span>
          <div>
            <h2 className="task-title">Water</h2>
            <p className="task-hint">
              {log.waterOz} / 128 oz
            </p>
          </div>
        </div>
        <WaterTracker
          ounces={log.waterOz}
          canUndo={log.pours.length > 0 || log.waterOz > 0}
          note={log.waterNote}
          onAdd={(ounces) => patch((latest) => addPour(latest, ounces))}
          onUndo={() => patch((latest) => undoPour(latest))}
          onSet={(ounces) => patch((latest) => setWaterOz(latest, ounces))}
          onNote={(waterNote) => patch((latest) => ({ ...latest, waterNote }))}
        />
      </section>

      <TaskCard
        title="Reading"
        hint={log.bookTitle ? `${log.bookTitle} · ${log.pagesRead} pages` : `${log.pagesRead} of ${READING_PAGES} pages`}
        done={log.pagesRead >= READING_PAGES}
        next={nextId === 'reading'}
        toggleLabel="Reading done"
        onToggle={() => patch((latest) => toggleReading(latest))}
      >
        <Field label="Book">
          <CommitText
            value={log.bookTitle}
            onChange={(bookTitle) => patch((latest) => ({ ...latest, bookTitle }))}
            placeholder="Non-fiction title"
          />
        </Field>
        <Field label="Pages" hint="10 pages is the rule. Unchecking clears the count and keeps the title.">
          <div className="split">
            <input
              aria-label="Pages"
              type="number"
              min={0}
              max={500}
              inputMode="numeric"
              value={log.pagesRead || ''}
              onChange={(event) =>
                patch((latest) => withPages(latest, event.target.value === '' ? 0 : Number(event.target.value)))
              }
            />
            <button type="button" className="btn" onClick={() => patch((latest) => withPages(latest, latest.pagesRead + 10))}>
              Add 10 pages
            </button>
          </div>
        </Field>
        <Field label="Reading note">
          <CommitText
            multiline
            value={log.readingNote}
            onChange={(readingNote) => patch((latest) => ({ ...latest, readingNote }))}
          />
        </Field>
      </TaskCard>

      <PhotoCard log={log} next={nextId === 'photo'} attemptId={attempt.id} date={date} />

      {profile.customItems.length ? (
        <div className="stack">
          <h2>Extras</h2>
          <p className="hint">Missing an extra does not reset the 75 days.</p>
          {profile.customItems.map((item) => {
            const check = log.custom[item.id] ?? { done: false, note: '' };
            return (
              <TaskCard
                key={item.id}
                title={item.label}
                hint={extraLabel(item) || (check.done ? 'Done' : 'Optional')}
                done={check.done}
                next={false}
                toggleLabel={`${item.label} done`}
                onToggle={() =>
                  patch((latest) => ({
                    ...latest,
                    custom: {
                      ...latest.custom,
                      [item.id]: { done: !(latest.custom[item.id]?.done ?? false), note: latest.custom[item.id]?.note ?? '' },
                    },
                  }))
                }
              >
                <Field label={`${item.label} note`}>
                  <CommitText
                    multiline
                    value={check.note}
                    onChange={(note) =>
                      patch((latest) => ({
                        ...latest,
                        custom: {
                          ...latest.custom,
                          [item.id]: { done: latest.custom[item.id]?.done ?? false, note },
                        },
                      }))
                    }
                  />
                </Field>
              </TaskCard>
            );
          })}
        </div>
      ) : null}

      <RulesButton />
      <p className="hint">Tap a row for the details and a note. A day counts when all seven core tasks are done.</p>
    </div>
  );
}

function TaskCard({
  title,
  hint,
  done,
  next,
  toggleLabel,
  onToggle,
  children,
}: {
  title: string;
  hint: string;
  done: boolean;
  next: boolean;
  toggleLabel: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className={next ? 'task next' : 'task'}>
      <div className="task-head">
        <button type="button" className={done ? 'check on' : 'check'} aria-pressed={done} aria-label={toggleLabel} onClick={onToggle}>
          {done ? <CheckIcon /> : null}
        </button>
        <button type="button" className="task-open" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <span className="task-title">{title}</span>
          <span className="task-hint">{hint}</span>
        </button>
      </div>
      {open ? <div className="editor">{children}</div> : null}
    </section>
  );
}

function WorkoutEditor({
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

function Meals({
  meals,
  onChange,
}: {
  meals: DayLog['meals'];
  onChange: (mutate: (meals: DayLog['meals']) => DayLog['meals']) => void;
}) {
  const [name, setName] = useState('');
  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onChange((current) => [...current, { id: uid(), name: trimmed }]);
    setName('');
  };
  return (
    <div className="stack">
      <Field label="Meal">
        <div className="split">
          <input
            aria-label="Meal name"
            value={name}
            placeholder="Chicken, rice, greens"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                add();
              }
            }}
          />
          <button type="button" className="btn" onClick={add}>
            Add meal
          </button>
        </div>
      </Field>
      <ul className="plain-list">
        {meals.map((meal) => (
          <li key={meal.id}>
            <span>{meal.name}</span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onChange((current) => current.filter((item) => item.id !== meal.id))}
            >
              Remove {meal.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PhotoCard({
  log,
  next,
  attemptId,
  date,
}: {
  log: DayLog;
  next: boolean;
  attemptId: string;
  date: string;
}) {
  const store = useStore();
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const url = store.photoUrl(log.photoId);
  return (
    <section className={next ? 'task next' : 'task'}>
      <div className="task-head">
        <button
          type="button"
          className={log.photoId ? 'check on' : 'check'}
          aria-pressed={Boolean(log.photoId)}
          aria-label="Progress photo done"
          onClick={() => {
            if (!log.photoId) camera.current?.click();
            else setOpen(true);
          }}
        >
          {log.photoId ? <CheckIcon /> : null}
        </button>
        <button type="button" className="task-open" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <span className="task-title">Progress photo</span>
          <span className="task-hint">{log.photoId ? 'Saved on this phone' : 'Take one today'}</span>
        </button>
      </div>
      <div className="editor">
        {url ? <img className="photo-preview" src={url} alt={`Progress photo for ${formatLong(date)}`} /> : null}
        <div className="split">
          <button type="button" className="btn" onClick={() => camera.current?.click()}>
            Take photo
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => library.current?.click()}>
            Choose photo
          </button>
        </div>
        {log.photoId ? (
          <button type="button" className="btn btn-ghost" onClick={() => void store.deletePhoto(log.photoId as string)}>
            Remove photo
          </button>
        ) : null}
        {open ? (
          <Field label="Photo note">
            <CommitText
              multiline
              value={log.photoNote}
              onChange={(photoNote) => store.updateLog(attemptId, date, (latest) => ({ ...latest, photoNote }))}
            />
          </Field>
        ) : null}
        <input
          ref={camera}
          className="file-input"
          aria-label="Take progress photo"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void store.addPhoto(attemptId, date, file);
            event.target.value = '';
          }}
        />
        <input
          ref={library}
          className="file-input"
          aria-label="Choose progress photo"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void store.addPhoto(attemptId, date, file);
            event.target.value = '';
          }}
        />
      </div>
    </section>
  );
}

function RulesButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        Daily rules
      </button>
      {open ? (
        <Modal title="The daily list" onClose={() => setOpen(false)}>
          <ul className="rules">
            <li>Two workouts, 45 minutes each. Workout 2 is outdoors.</li>
            <li>Follow your diet. No cheat meals.</li>
            <li>No alcohol.</li>
            <li>Drink one gallon of water, 128 ounces.</li>
            <li>Read 10 pages of a non-fiction book.</li>
            <li>Take a progress photo.</li>
          </ul>
          <p>Miss a day and the challenge starts again at Day 1. This app keeps the days you already logged.</p>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Close
          </button>
        </Modal>
      ) : null}
    </>
  );
}
