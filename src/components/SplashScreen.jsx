import { icons } from '../assets/icons';

export default function SplashScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4">
      <div className="flex flex-col items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-brand shadow-lg shadow-brand/25">
          <img src={icons.logoBook} alt="Studyplan" className="size-9" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Studyplan</h1>
          <p className="mt-1 text-xs text-ink-3">Preparing your local workspace…</p>
        </div>
        <div className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-line">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-brand" />
        </div>
      </div>
    </div>
  );
}
