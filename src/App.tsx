import { Onboarding } from './screens/Onboarding';
import { Shell } from './screens/Shell';
import { useStore } from './state/store';

export function App() {
  const store = useStore();
  if (!store.ready || !store.data) {
    return (
      <div className="app-frame">
        <div className="splash">
          <p className="splash-mark">75</p>
          <p>Opening your log…</p>
        </div>
      </div>
    );
  }
  const onboarded = store.data.settings.onboardingComplete && store.data.profile;
  return (
    <>
      {onboarded ? <Shell /> : <Onboarding />}
      {store.toast ? (
        <div className="toast" role="status">
          {store.toast}
        </div>
      ) : null}
    </>
  );
}
