import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Snowflake } from 'lucide-react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { OwnerWishesPanel } from './components/OwnerWishesPanel';
import { SnowCanvas } from './components/SnowCanvas';
import { ThailandRadarMap } from './components/ThailandRadarMap';
import { WishBoxCard } from './components/WishBoxCard';
import {
  ROUTE_STOPS,
  formatCountdown,
  getFlightSnapshot,
} from './data/thailand';
import { auth } from './firebase';

function isOwnerRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('admin') === '1' || params.has('owner')) return true;
  return window.location.hash === '#owner' || window.location.hash === '#admin';
}

export default function App() {
  const [snapshot, setSnapshot] = useState(() => getFlightSnapshot());
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [showOwnerView, setShowOwnerView] = useState<boolean>(() => isOwnerRoute());

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const logoClicksRef = useRef<number[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSnapshot(getFlightSnapshot());
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      if (isOwnerRoute()) setShowOwnerView(true);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleLogoTap = () => {
    const now = Date.now();
    const recent = logoClicksRef.current.filter((t) => now - t < 2000);
    recent.push(now);
    logoClicksRef.current = recent;
    if (recent.length >= 5) {
      logoClicksRef.current = [];
      setShowOwnerView((prev) => !prev);
    }
  };

  const exitOwnerView = () => {
    setShowOwnerView(false);
    if (typeof window !== 'undefined' && isOwnerRoute()) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState(null, '', cleanUrl);
    }
  };

  return (
    <div className="relative min-h-[100svh] overflow-x-hidden pb-12">
      <SnowCanvas enabled={snowEnabled} />

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7">
        {/* Festive Top Header */}
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-400/90 bg-gradient-to-r from-red-700 via-red-600 to-red-700 px-4 py-3.5 text-white shadow-xl sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <svg
              viewBox="0 0 40 40"
              className="h-9 w-9 shrink-0 select-none"
              aria-hidden="true"
              onClick={handleLogoTap}
            >
              <path d="M20 2 36 11v18L20 38 4 29V11Z" fill="#0F172A" />
              <path
                d="m20 10 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
                fill="#FDE68A"
              />
            </svg>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                ศูนย์ติดตามซานต้า NP-26
              </h1>
              <p className="text-xs text-amber-100 sm:text-sm">
                สัญญาณสดจากเลื่อนซานต้า · เวลาไทย{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {snapshot.thaiTime}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSnowEnabled((v) => !v)}
            aria-pressed={snowEnabled}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-amber-200/70 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap sm:text-sm"
          >
            <Snowflake className="h-4 w-4" />
            {snowEnabled ? 'หิมะ: เปิด' : 'หิมะ: ปิด'}
          </button>
        </header>

        {/* Main Responsive Two-Column Layout */}
        <main className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThailandRadarMap
              snapshot={snapshot}
              selectedStopId={selectedStopId}
              onSelectStop={setSelectedStopId}
            />
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            {showOwnerView ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={exitOwnerView}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-200/70 bg-black/25 px-3 py-1.5 text-xs font-semibold text-amber-50 backdrop-blur-sm transition-colors hover:bg-black/40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  กลับหน้าส่งคำอธิษฐาน
                </button>
                <OwnerWishesPanel authReady={authReady} user={user} />
              </div>
            ) : (
              <WishBoxCard />
            )}

            {/* Route Schedule Card */}
            <section
              aria-label="ลำดับเส้นทางบินในประเทศไทย"
              className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-5 shadow-xl"
            >
              <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-amber-200/80 pb-2.5">
                <h2 className="text-base font-bold text-red-700">
                  เส้นทางบินรอบประเทศไทย
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  20 นาที/รอบ
                </span>
              </div>

              <ol className="divide-y divide-amber-100">
                {ROUTE_STOPS.map((stop, idx) => {
                  const isFrom = idx === snapshot.legIndex;
                  const isTo = idx === (snapshot.legIndex + 1) % ROUTE_STOPS.length;
                  const isSelected = selectedStopId === stop.id;
                  return (
                    <li key={stop.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedStopId(isSelected ? null : stop.id)}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left transition-colors ${
                          isSelected ? 'bg-amber-100/70' : 'hover:bg-amber-50/70'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                              isTo
                                ? 'bg-red-600 text-white'
                                : isFrom
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-900">
                              {stop.name}
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {stop.landmarks}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          {isTo ? (
                            <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                              อีก {formatCountdown(snapshot.secondsLeft)}
                            </span>
                          ) : isFrom ? (
                            <span className="text-xs font-medium text-emerald-700">
                              เพิ่งออก
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                              {stop.lat.toFixed(1)}°N
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </main>

        <footer className="mt-8 text-center text-xs text-amber-100/80">
          ศูนย์ติดตามซานต้า NP-26 · ส่งต่อความสุขในเทศกาลคริสต์มาส
        </footer>
      </div>
    </div>
  );
}
