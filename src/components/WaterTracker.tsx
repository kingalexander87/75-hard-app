import { useState } from 'react';
import { WATER_OZ } from '../model';
import { CommitText, Field } from './ui';

const POURS = [8, 12, 16, 32];

function cups(ounces: number): string {
  const value = Math.round((ounces / 8) * 10) / 10;
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${text} ${value === 1 ? 'cup' : 'cups'}`;
}

export function WaterTracker({
  ounces,
  canUndo,
  note,
  onAdd,
  onUndo,
  onSet,
  onNote,
}: {
  ounces: number;
  canUndo: boolean;
  note: string;
  onAdd: (ounces: number) => void;
  onUndo: () => void;
  onSet: (ounces: number) => void;
  onNote: (note: string) => void;
}) {
  const [custom, setCustom] = useState('');
  const pct = Math.min(1, ounces / WATER_OZ);
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dash = `${circumference * pct} ${circumference}`;
  return (
    <div className="water">
      <div className="water-meter">
        <svg viewBox="0 0 120 120" className="ring" aria-hidden="true">
          <circle className="ring-track" cx="60" cy="60" r={radius} />
          <circle className="ring-value" cx="60" cy="60" r={radius} strokeDasharray={dash} />
        </svg>
        <div className="water-readout">
          <strong>{Math.round(ounces)}</strong>
          <span>of {WATER_OZ} oz</span>
          <span>{cups(ounces)}</span>
        </div>
      </div>
      <p className="hint">
        {ounces >= WATER_OZ ? 'That’s the gallon.' : '16 cups makes a gallon. Tap to add what you drank.'}
      </p>
      <div className="pour-row">
        {POURS.map((amount) => (
          <button key={amount} type="button" className="btn" aria-label={`Add ${amount} ounces`} onClick={() => onAdd(amount)}>
            +{amount}
          </button>
        ))}
      </div>
      <div className="split">
        <button type="button" className="btn btn-ghost" onClick={onUndo} disabled={!canUndo}>
          Undo last pour
        </button>
      </div>
      <div className="split custom-pour">
        <input
          aria-label="Custom ounces"
          inputMode="numeric"
          type="number"
          min={1}
          max={200}
          placeholder="oz"
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
        />
        <button
          type="button"
          className="btn"
          onClick={() => {
            const amount = Number(custom);
            if (!Number.isFinite(amount) || amount <= 0) return;
            onAdd(amount);
            setCustom('');
          }}
        >
          Add
        </button>
      </div>
      <details className="details">
        <summary>Set total ounces</summary>
        <SetTotal ounces={ounces} onSet={onSet} />
      </details>
      <Field label="Note">
        <CommitText ariaLabel="Water note" value={note} onChange={onNote} multiline placeholder="Bottle at the desk, glass with lunch…" />
      </Field>
    </div>
  );
}

function SetTotal({ ounces, onSet }: { ounces: number; onSet: (ounces: number) => void }) {
  const [value, setValue] = useState(String(Math.round(ounces)));
  return (
    <div className="split">
      <input
        aria-label="Total ounces"
        inputMode="numeric"
        type="number"
        min={0}
        max={2000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button
        type="button"
        className="btn"
        onClick={() => {
          const next = Number(value);
          if (!Number.isFinite(next) || next < 0) return;
          onSet(next);
        }}
      >
        Update total
      </button>
    </div>
  );
}
