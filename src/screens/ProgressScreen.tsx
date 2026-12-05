import { useEffect, useState } from 'react';
import { formatLong, formatPretty } from '../domain/dates';
import {
  calendarCells,
  countComplete,
  currentAttempt,
  dayNumber,
  displayDay,
  historyCells,
  isAttemptComplete,
  logsForAttempt,
  streak,
} from '../domain/progress';
import type { Attempt } from '../model';
import { Modal } from '../components/ui';
import { useStore } from '../state/store';

export function ProgressScreen() {
  const store = useStore();
  const data = store.data;
  const profile = data?.profile;
  const attempt = data ? currentAttempt(data.attempts) : null;
  const [lightbox, setLightbox] = useState<{ id: string; url: string; date: string } | null>(null);
  const [confirmAnother, setConfirmAnother] = useState(false);

  useEffect(() => {
    return () => {
      if (lightbox) URL.revokeObjectURL(lightbox.url);
    };
  }, [lightbox]);

  if (!data || !profile || !attempt) return null;
  const logs = logsForAttempt(data.logs, attempt.id);
  const cells = calendarCells(attempt.startDate, store.today, logs);
  const done = countComplete(logs);
  const runStreak = streak(attempt.startDate, store.today, logs);
  const finished = attempt.reason === 'completed' || isAttemptComplete(attempt, logs);
  const past = data.attempts.slice(0, -1);

  const openPhoto = async (id: string, date: string) => {
    const url = await store.photoFullUrl(id);
    if (!url) return;
    setLightbox({ id, url, date });
  };

  return (
    <div className="stack">
      <p className="kicker">{attempt.number > 1 ? `Attempt ${attempt.number}` : 'This attempt'}</p>
      <div className="hero">
        <p className="hero-num">{finished ? 75 : displayDay(attempt.startDate, store.today)}</p>
        <p className="hero-denom">of 75</p>
      </div>
      <p className="streak">
        {runStreak === 0 ? 'Streak starts when a full day is checked.' : runStreak === 1 ? '1 day streak' : `${runStreak} day streak`}
      </p>
      <p className="hint">
        {done} complete {done === 1 ? 'day' : 'days'} in this attempt. Started {formatPretty(attempt.startDate)}.
      </p>

      {finished ? (
        <section className="celebrate stack">
          <p className="kicker">You did it</p>
          <h2>75 days, kept.</h2>
          <p>Both workouts, the diet, the water, the pages, and the photos.</p>
          <button type="button" className="btn" onClick={() => setConfirmAnother(true)}>
            Start another 75
          </button>
        </section>
      ) : null}

      <div className="legend">
        <span><i className="swatch complete" /> Done</span>
        <span><i className="swatch today" /> Today</span>
        <span><i className="swatch missed" /> Missed</span>
        <span><i className="swatch future" /> Ahead</span>
      </div>
      <div className="grid75">
        {cells.map((cell) => (
          <button
            key={cell.date}
            type="button"
            className={`cell ${cell.state}${cell.started && cell.state !== 'complete' ? ' started' : ''}`}
            disabled={cell.state === 'future'}
            aria-label={`Day ${cell.day}, ${cell.state}`}
            onClick={() => store.go({ name: 'day', attemptId: attempt.id, date: cell.date })}
          >
            {cell.day}
          </button>
        ))}
      </div>

      <section className="stack">
        <h2>Progress photos</h2>
        {store.photos.length === 0 ? (
          <p className="hint">Photos you take stay on this phone. They’ll show up here.</p>
        ) : (
          <div className="photo-grid">
            {store.photos.map((photo) => {
              const url = store.photoUrl(photo.id);
              const owner = data.attempts.find((item) => item.id === photo.attemptId);
              const day = owner ? dayNumber(owner.startDate, photo.date) : null;
              return (
                <button key={photo.id} type="button" onClick={() => void openPhoto(photo.id, photo.date)}>
                  {url ? <img src={url} alt="" /> : null}
                  <span>
                    {formatPretty(photo.date)}
                    {day && day > 0 && day <= 75 ? ` · Day ${day}` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {past.length ? (
        <section className="stack">
          <h2>Earlier attempts</h2>
          {past.map((item) => (
            <PastAttempt key={item.id} attempt={item} />
          ))}
        </section>
      ) : null}

      {lightbox ? (
        <Modal title={formatLong(lightbox.date)} onClose={() => setLightbox(null)}>
          <img className="lightbox-img" src={lightbox.url} alt={`Progress photo for ${formatLong(lightbox.date)}`} />
          <div className="split">
            <button type="button" className="btn btn-ghost" onClick={() => setLightbox(null)}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                void store.deletePhoto(lightbox.id);
                setLightbox(null);
              }}
            >
              Delete photo
            </button>
          </div>
        </Modal>
      ) : null}

      {confirmAnother ? (
        <Modal title="Start another 75?" onClose={() => setConfirmAnother(false)}>
          <p>Today becomes Day 1. This finished attempt stays in your history.</p>
          <div className="split">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmAnother(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setConfirmAnother(false);
                void store.startAnother();
              }}
            >
              Start Day 1
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function PastAttempt({ attempt }: { attempt: Attempt }) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const logs = logsForAttempt(store.data?.logs ?? [], attempt.id);
  const cells = historyCells(attempt, logs);
  const done = countComplete(logs);
  return (
    <article className="card stack">
      <p>
        <strong>Attempt {attempt.number}</strong> · {formatPretty(attempt.startDate)}
        {attempt.endDate ? ` – ${formatPretty(attempt.endDate)}` : ''}
      </p>
      <p className="hint">
        {done} complete {done === 1 ? 'day' : 'days'} · {attempt.reason === 'completed' ? 'Finished' : 'Restarted'}
      </p>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen((value) => !value)}>
        {open ? 'Hide days' : 'View days'}
      </button>
      {open ? (
        <div className="grid75">
          {cells.map((cell) => (
            <button
              key={cell.date}
              type="button"
              className={`cell ${cell.state}`}
              aria-label={`Attempt ${attempt.number} day ${cell.day}, ${cell.state}`}
              onClick={() => store.go({ name: 'day', attemptId: attempt.id, date: cell.date })}
            >
              {cell.day}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
