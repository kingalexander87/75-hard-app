# 75 Hard

A mobile-first Progressive Web App for the 75 Hard challenge. It installs to a phone’s home screen and works offline. There is no account and no server. Each person’s log stays on their own phone.

Live site (after GitHub Pages is enabled): <https://kingalexander87.github.io/75-hard-app/>

## Install

Open the site once while you have a connection so the app can save itself for offline use.

### iPhone

1. Open the link in **Safari** (the Chrome app on iPhone cannot add a home-screen app).
2. Tap the **Share** button.
3. Tap **Add to Home Screen**, then **Add**.

### Android

1. Open the link in **Chrome**.
2. Tap the Chrome menu (three dots).
3. Tap **Add to Home screen** or **Install app**.

## What a day includes

A day counts only when all of these are done:

- Workout 1, at least 45 minutes
- Workout 2, at least 45 minutes and outdoors
- The diet, with no cheat meal
- No alcohol
- 128 ounces of water (one gallon)
- 10 pages of non-fiction
- A progress photo, stored on the phone

Extra items (steps, sleep, vitamins, or anything custom) are optional. Missing one does not reset the challenge.

If a past day in the current attempt was missed, the app asks you to restart at Day 1. Confirming keeps the old days in Progress under earlier attempts. If the only gap is yesterday, you can log it first.

## Workout ideas

The Workouts tab builds two 45-minute sessions from a built-in exercise list: one indoor, one outdoor. It uses the equipment, fitness level, injuries, likes, dislikes, and goal from the profile, and it skips moves that load an injured area. Shuffle replaces a suggestion. Logging it fills that workout on today. The same page is where you edit today’s two workouts and look back at earlier ones. Today’s checklist still shows both slots and links here.

Appearance has Light, Dark, and System, saved on this phone, plus an accent color: orange, blue, purple, red, or teal blue. The default is navy with an amber accent.

## Reminders

Reminders are optional and only nudge while the app is open.

- **iPhone:** a home-screen web app cannot schedule a local notification without a push server. This app has no server, so iPhone shows an in-app nudge only while it is open. For an alarm when the app is closed, use the Clock app.
- **Android:** after you allow notifications, Chrome can show one while the app is open. A dependable alarm when the app is closed still belongs in the Clock app.

## Backup

On the You tab, **Download backup** saves a JSON file (profile, days, and photos). **Import backup** replaces the log on that phone. Use this before a new phone or a browser wipe. Photos are resized before they are stored so a backup stays reasonable.

## Develop

```bash
npm install
npm test
npm run dev
```

The dev server uses the same `/75-hard-app/` base path as production. `npm run build` typechecks and writes `dist/`. `npm run preview` serves that build.

## GitHub Pages

Pushes to `main` run `.github/workflows/pages.yml`, which builds the app and deploys with `configure-pages`, `upload-pages-artifact`, and `deploy-pages`.

Pages has to be switched on once in the repo:

**Settings → Pages → Build and deployment → Source: GitHub Actions**

Until that is set, the workflow can succeed and still have nowhere to publish. The public URL is <https://kingalexander87.github.io/75-hard-app/>.

## Data and a future sync

Profile, settings, attempts, and day logs are JSON in `localStorage` (`75h.v1`). Photos are blobs in IndexedDB (`75-hard`). The repository talks to a `SyncAdapter`. The shipped adapter is local-only: it accepts change records and does not send them anywhere. A later opt-in adapter can upload those records so two people can see each other’s check-ins without changing how a day is stored.

## Manual QA checklist

These were run against `npm run build` in Chrome at a phone size (390×844), including an offline reload:

- Onboarding saves a name, start date, diet, equipment (including dumbbell weights), level, injuries, goal, likes and dislikes, preferred time, and an extra item
- Today checks off both workouts, diet, alcohol, water (tap to add and undo), reading, and a progress photo, and shows 7 of 7
- Notes and edits stick after a reload
- A missed day asks for a restart, keeps history, and Day 1 starts today after confirm
- Progress shows the day count, streak, 75-day grid, and photo gallery
- Workouts suggests an indoor and an outdoor 45-minute workout, shuffle changes one, and logging it fills today’s workout
- Profile edits, light and dark theme, export, and import round-trip
- Reminders can be turned on, with the iPhone limitation written in the app
- The production build loads as a PWA and opens again while offline
