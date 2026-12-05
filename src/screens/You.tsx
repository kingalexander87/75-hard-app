import { useState } from 'react';
import { parseBackup, type BackupFile } from '../data/backup';
import { formatTimeLabel } from '../domain/dates';
import type { AccentId, Reminder, ThemeChoice } from '../model';

const ACCENTS: { id: AccentId; label: string }[] = [
  { id: 'orange', label: 'Orange' },
  { id: 'blue', label: 'Blue' },
  { id: 'purple', label: 'Purple' },
  { id: 'red', label: 'Red' },
  { id: 'ocean', label: 'Teal blue' },
];
import { useInstall } from '../components/useInstall';
import { BodyFields, DietFields, EquipmentFields, ExtraFields, IdentityFields, TrainingFields } from '../components/ProfileFields';
import { Modal } from '../components/ui';
import {
  notificationPermission,
  reminderPlatform,
  requestNotificationPermission,
} from '../notifications/reminders';
import { useStore } from '../state/store';

export function You() {
  const store = useStore();
  const data = store.data;
  const profile = data?.profile;
  const install = useInstall();
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [permission, setPermission] = useState(notificationPermission);
  if (!data || !profile) return null;
  const settings = data.settings;
  const platform = reminderPlatform();

  const download = async () => {
    const backup = await store.buildBackup();
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `75-hard-backup-${store.today}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <p className="kicker">On this phone</p>
      <h1>{profile.name}</h1>
      <p className="hint">Edits save on this phone. The other person’s phone has its own log.</p>

      {install.standalone ? (
        <section className="card">
          <h2>Home screen</h2>
          <p>75 Hard is installed on this phone.</p>
        </section>
      ) : (
        <section className="card stack">
          <h2>Add to your home screen</h2>
          {install.canInstall ? (
            <button type="button" className="btn" onClick={() => void install.install()}>
              Install
            </button>
          ) : null}
          <InstallSteps kind={install.kind} />
        </section>
      )}

      <section className="stack">
        <h2>Profile</h2>
        <IdentityFields profile={profile} today={store.today} onChange={(next) => void store.saveProfile(next)} />
        <DietFields profile={profile} onChange={(next) => void store.saveProfile(next)} />
        <EquipmentFields profile={profile} onChange={(next) => void store.saveProfile(next)} />
        <BodyFields profile={profile} onChange={(next) => void store.saveProfile(next)} />
        <TrainingFields profile={profile} onChange={(next) => void store.saveProfile(next)} />
        <p className="hint">The first-workout reminder has its own time below.</p>
        <ExtraFields profile={profile} onChange={(next) => void store.saveProfile(next)} />
      </section>

      <section className="stack">
        <h2>Appearance</h2>
        <div className="segment" role="radiogroup" aria-label="Theme">
          {(['system', 'light', 'dark'] as ThemeChoice[]).map((theme) => (
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={settings.theme === theme}
              className={settings.theme === theme ? 'on' : ''}
              onClick={() => void store.saveSettings({ ...settings, theme })}
            >
              {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
        <p className="field-label">Accent</p>
        <div className="chips" role="radiogroup" aria-label="Accent color">
          {ACCENTS.map((accent) => (
            <button
              key={accent.id}
              type="button"
              role="radio"
              aria-checked={settings.accent === accent.id}
              className={settings.accent === accent.id ? 'chip on' : 'chip'}
              onClick={() => void store.saveSettings({ ...settings, accent: accent.id })}
            >
              <span className={`swatch accent-${accent.id}`} aria-hidden="true" />
              {accent.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h2>Reminders</h2>
        <p>{reminderCopy(platform)}</p>
        <label className="check-row">
          <input
            type="checkbox"
            checked={settings.remindersEnabled}
            onChange={(event) => void store.saveSettings({ ...settings, remindersEnabled: event.target.checked })}
          />
          <span>Nudge me while the app is open</span>
        </label>
        {platform === 'notifications' ? (
          <button
            type="button"
            className="btn"
            onClick={() => void requestNotificationPermission().then(setPermission)}
          >
            {permission === 'granted' ? 'Notifications are on' : 'Allow notifications'}
          </button>
        ) : null}
        {settings.reminders.map((reminder) => (
          <ReminderRow
            key={reminder.id}
            reminder={reminder}
            onChange={(next) =>
              void store.saveSettings({
                ...settings,
                reminders: settings.reminders.map((item) => (item.id === next.id ? next : item)),
              })
            }
          />
        ))}
      </section>

      <section className="card stack">
        <h2>Backup</h2>
        <p>A JSON file with your profile, days, and photos. Keep it somewhere you trust.</p>
        <button type="button" className="btn" onClick={() => void download()}>
          Download backup
        </button>
        <label className="btn btn-ghost file-label">
          Import backup
          <input
            aria-label="Import backup file"
            type="file"
            accept="application/json,.json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              try {
                setPending(parseBackup(JSON.parse(await file.text())));
              } catch (error) {
                store.report(error instanceof Error ? error.message : 'Could not read that backup.');
              }
            }}
          />
        </label>
      </section>

      <section className="card stack">
        <h2>Shared check-ins</h2>
        <p>
          Your log stays on this phone. A later version can let you opt in so you and your family see each other’s days.
          That sync is not turned on.
        </p>
      </section>

      <section className="stack">
        <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>
          Erase this phone’s log
        </button>
      </section>

      {pending ? (
        <Modal title="Replace this phone’s log?" onClose={() => setPending(null)}>
          <p>
            This backup has {pending.data.logs.length} logged {pending.data.logs.length === 1 ? 'day' : 'days'} and{' '}
            {pending.photos.length} {pending.photos.length === 1 ? 'photo' : 'photos'}. It replaces what is stored here.
          </p>
          <div className="split">
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const backup = pending;
                setPending(null);
                void store.importBackup(backup);
              }}
            >
              Replace this phone’s log
            </button>
          </div>
        </Modal>
      ) : null}

      {confirmReset ? (
        <Modal title="Erase everything on this phone?" onClose={() => setConfirmReset(false)}>
          <p>Profile, days, and photos on this phone are removed. Download a backup first if you want a copy.</p>
          <div className="split">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setConfirmReset(false);
                void store.resetAll();
              }}
            >
              Yes, erase everything
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function ReminderRow({ reminder, onChange }: { reminder: Reminder; onChange: (reminder: Reminder) => void }) {
  return (
    <div className="reminder">
      <label className="check-row">
        <input
          type="checkbox"
          checked={reminder.enabled}
          onChange={(event) => onChange({ ...reminder, enabled: event.target.checked })}
        />
        <span>
          {reminder.label}
          <span className="hint"> {formatTimeLabel(reminder.time)}</span>
        </span>
      </label>
      <input
        aria-label={`${reminder.label} time`}
        type="time"
        value={reminder.time}
        onChange={(event) => onChange({ ...reminder, time: event.target.value })}
      />
    </div>
  );
}

function InstallSteps({ kind }: { kind: 'ios' | 'android' | 'other' }) {
  return (
    <div className="stack">
      {kind === 'ios' ? <IosSteps /> : null}
      {kind === 'android' ? <AndroidSteps /> : null}
      {kind === 'other' ? (
        <>
          <IosSteps />
          <AndroidSteps />
        </>
      ) : (
        <details>
          <summary>Other phones</summary>
          {kind === 'ios' ? <AndroidSteps /> : <IosSteps />}
        </details>
      )}
    </div>
  );
}

function IosSteps() {
  return (
    <ol className="rules">
      <li>Open this page in Safari.</li>
      <li>Tap Share.</li>
      <li>Tap Add to Home Screen.</li>
    </ol>
  );
}

function AndroidSteps() {
  return (
    <ol className="rules">
      <li>Open this page in Chrome.</li>
      <li>Tap the menu.</li>
      <li>Tap Add to Home screen, or Install app.</li>
    </ol>
  );
}

function reminderCopy(platform: 'ios' | 'notifications' | 'in-app'): string {
  if (platform === 'ios') {
    return 'iPhone can’t schedule a local reminder from this app without a server, and there isn’t one. You’ll get an in-app nudge while 75 Hard is open. For an alarm that fires when the app is closed, add one in the Clock app.';
  }
  if (platform === 'notifications') {
    return 'Android can show a notification while this app is open. A reliable alarm when the app is closed needs the phone’s Clock app. There is no server sending pushes.';
  }
  return 'This browser can show an in-app nudge while 75 Hard is open. Use the phone’s Clock app for an alarm when the app is closed.';
}
