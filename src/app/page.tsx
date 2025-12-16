"use client";

import { useEffect, useMemo, useState } from "react";

type ExtendedScreen = Screen & {
  label?: string;
  isInternal?: boolean;
};

type ScreenDetails = {
  screens: ExtendedScreen[];
  currentScreen?: ExtendedScreen;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
};

declare global {
  interface Window {
    getScreenDetails?: () => Promise<ScreenDetails>;
  }
}

const toReadableLabel = (screen: ExtendedScreen, index: number) => {
  if (screen.label && screen.label.trim().length > 0) {
    return screen.label;
  }
  const parts = [] as string[];
  if (typeof screen.isInternal === "boolean") {
    parts.push(screen.isInternal ? "Built-in" : "External");
  }
  parts.push(`Screen ${index + 1}`);
  return parts.join(" · ");
};

export default function Home() {
  const [supported, setSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<ScreenDetails | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSupported(typeof window.getScreenDetails === "function");
  }, []);

  const refreshFromDetails = (screenDetails: ScreenDetails | null) => {
    setDetails(screenDetails);
  };

  const handleRequest = async () => {
    if (!window.getScreenDetails) return;
    setLoading(true);
    setError(null);
    try {
      const screenDetails = await window.getScreenDetails();
      refreshFromDetails(screenDetails);

      const sync = () => refreshFromDetails(screenDetails);
      screenDetails.addEventListener("screenschange", sync);
      screenDetails.addEventListener("currentscreenchange", sync);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "We could not read screen information.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const screens = useMemo(() => details?.screens ?? [], [details]);

  const primaryLabel = useMemo(() => {
    if (!details?.currentScreen) return "Unknown";
    const idx = screens.findIndex((s) => s === details.currentScreen);
    const safeIdx = idx >= 0 ? idx : 0;
    return toReadableLabel(details.currentScreen, safeIdx);
  }, [details, screens]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="flex w-full max-w-4xl flex-col gap-8 rounded-2xl bg-white/80 p-8 shadow-lg backdrop-blur dark:bg-zinc-900/70">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Multi-Monitor Toolkit
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              Detect connected displays
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Uses the Screen Enumeration API (Chrome/Edge desktop). The browser
              will prompt for permission before sharing monitor info.
            </p>
          </div>
          <button
            onClick={handleRequest}
            disabled={!supported || loading}
            className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-900 px-5 text-sm font-semibold text-white shadow-md transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Requesting permission..." : "Check monitors"}
          </button>
        </header>

        {!supported && (
          <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/30 dark:text-amber-100">
            Your browser does not expose the Screen Enumeration API yet. Try
            Chrome/Edge desktop (v120+) and ensure the site is served over HTTPS
            or localhost.
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/60 dark:bg-rose-950/30 dark:text-rose-100">
            {error}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
            <p className="text-sm text-zinc-500">Detected monitors</p>
            <p className="mt-1 text-4xl font-semibold">{screens.length}</p>
            <p className="mt-2 text-xs text-zinc-500">
              Grant access to see individual monitor geometry and flags.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
            <p className="text-sm text-zinc-500">Primary / current screen</p>
            <p className="mt-1 text-lg font-semibold">{primaryLabel}</p>
            <p className="mt-2 text-xs text-zinc-500">
              Updates when you move the window between displays.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Screens</h2>
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {screens.length > 0 ? "Live data" : "Awaiting permission"}
            </span>
          </div>

          <div className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {screens.length === 0 && (
              <div className="px-4 py-6 text-sm text-zinc-500">
                No screen data yet. Click "Check monitors" and approve the
                browser prompt to list displays.
              </div>
            )}

            {screens.map((screen, idx) => (
              <article
                key={idx}
                className="grid gap-2 px-4 py-3 sm:grid-cols-3 sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {toReadableLabel(screen, idx)}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {screen.isInternal === true
                      ? "Built-in display"
                      : screen.isInternal === false
                      ? "External display"
                      : "Type unknown"}
                  </p>
                </div>
                <div className="text-sm text-zinc-700 dark:text-zinc-300">
                  {screen.width} × {screen.height} px
                  <span className="text-xs text-zinc-500"> (full)</span>
                </div>
                <div className="text-sm text-zinc-700 dark:text-zinc-300">
                  Origin: {screen.availLeft}, {screen.availTop} · Available:{" "}
                  {screen.availWidth} × {screen.availHeight} px
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
