import { useEffect, useSyncExternalStore } from 'react';
import { CarFront, CircleUser, Map as MapIcon, Moon, Route, Sun, Ticket, type LucideIcon } from 'lucide-react';
import { Link } from '../components/Link';
import { Logo } from '../components/Navbar';
import { isAppPath, useLocationKey } from '../lib/router';
import { useAccount } from './account';
import { AccountScreen } from './screens/AccountScreen';
import { AdminScreen } from './screens/AdminScreen';
import { AirportScreen } from './screens/AirportScreen';
import { DayScreen } from './screens/DayScreen';
import { DriverScreen } from './screens/DriverScreen';
import { CarScreen } from './screens/CarScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { MapScreen } from './screens/MapScreen';
import { PlanScreen } from './screens/PlanScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';
import { RentScreen } from './screens/RentScreen';
import { TripScreen } from './screens/TripScreen';
import { TripsScreen } from './screens/TripsScreen';
import { Tour } from './features/Tour';
import { useStrings } from './i18n';
import { useIdentity } from './identity';
import { themeStore, useDark, useRole } from './store';
import { Toaster } from './ui';

type Tab = 'plan' | 'map' | 'rent' | 'trips' | 'account';

const TABS: { id: Tab; label: string; path: string; icon: LucideIcon }[] = [
  { id: 'plan', label: 'Plan', path: '/app', icon: Route },
  { id: 'map', label: 'Live map', path: '/app/map', icon: MapIcon },
  { id: 'rent', label: 'Rent', path: '/app/rent', icon: CarFront },
  { id: 'trips', label: 'Trips', path: '/app/trips', icon: Ticket },
  { id: 'account', label: 'Account', path: '/app/account', icon: CircleUser },
];

/** Screens where the map fills the page and the header floats over it on phones. */
const MAP_PATHS = ['/app', '/app/plan', '/app/go', '/app/day', '/app/airport', '/app/map'];

const onlineSubscribe = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
};
const useOnline = () => useSyncExternalStore(onlineSubscribe, () => navigator.onLine, () => true);

const ROUTES: Record<string, { tab: Tab; title: string }> = {
  '/app': { tab: 'plan', title: 'Plan a trip' },
  '/app/plan': { tab: 'plan', title: 'Your options' },
  '/app/go': { tab: 'plan', title: 'Your trip' },
  '/app/day': { tab: 'plan', title: 'Plan your day' },
  '/app/airport': { tab: 'plan', title: 'Flying into Lagos' },
  '/app/driver': { tab: 'plan', title: 'Driver days' },
  '/app/map': { tab: 'map', title: 'Live map' },
  '/app/rent': { tab: 'rent', title: 'Rent a car' },
  '/app/rent/car': { tab: 'rent', title: 'Car details' },
  '/app/trips': { tab: 'trips', title: 'Your trips' },
  '/app/account': { tab: 'account', title: 'Account' },
  '/app/admin': { tab: 'account', title: 'Staff dashboard' },
  '/app/privacy': { tab: 'account', title: 'Privacy' },
  '/app/login': { tab: 'account', title: 'Log in' },
};

// Planning needs an account. The live trip stays open, because people share its
// link with family who may not have one.
const OPEN_PLAN_PATHS = ['/app/go'];


export default function HopApp() {
  const key = useLocationKey();
  const role = useRole();
  const me = useIdentity();
  const s = useStrings();
  const online = useOnline();
  const dark = useDark();
  const url = new URL(key, window.location.origin);
  const path = url.pathname.replace(/\/$/, '') || '/app';
  const route = ROUTES[path] ?? ROUTES['/app'];
  const q = url.searchParams;
  const { user, ready, demo } = useAccount();
  const needsLogin = route.tab === 'plan' && !OPEN_PLAN_PATHS.includes(path) && !user && !demo;
  const login = path === '/app/login' || needsLogin;
  const title = login ? 'Log in' : route.title;

  useEffect(() => {
    document.title = `${title} · Hop`;
  }, [title]);

  // Page background and browser chrome follow the theme (the landing page stays light)
  useEffect(() => {
    const bg = dark ? '#121211' : '#F3F1EC';
    document.documentElement.style.background = bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    return () => {
      document.documentElement.style.background = '';
    };
  }, [dark]);

  if (login) {
    const asked = q.get('next') ?? '/app';
    const next = needsLogin ? key : isAppPath(asked) && !asked.startsWith('/app/login') ? asked : '/app';
    return (
      <div className={`hop-app min-h-svh bg-paper text-ink ${dark ? 'hop-dark' : ''}`}>
        {/* Blank for a moment, until we know whether they're already logged in */}
        {ready && <LoginScreen next={next} reset={path === '/app/login' && q.get('reset') === '1'} />}
      </div>
    );
  }

  let screen;
  switch (path) {
    case '/app/plan': screen = <PlanScreen params={q} />; break;
    case '/app/go': screen = <TripScreen key={key} params={q} />; break;
    case '/app/day': screen = <DayScreen params={q} />; break;
    case '/app/airport': screen = <AirportScreen params={q} />; break;
    case '/app/driver': screen = <DriverScreen />; break;
    case '/app/map': screen = <MapScreen />; break;
    case '/app/rent': screen = <RentScreen params={q} />; break;
    case '/app/rent/car': screen = <CarScreen id={q.get('id') ?? ''} params={q} />; break;
    case '/app/trips': screen = <TripsScreen />; break;
    case '/app/account': screen = <AccountScreen />; break;
    case '/app/admin': screen = <AdminScreen />; break;
    case '/app/privacy': screen = <PrivacyScreen />; break;
    default: screen = <HomeScreen params={q} />;
  }

  return (
    <div className={`hop-app min-h-svh bg-paper text-ink ${dark ? 'hop-dark' : ''}`}>
      <header className={`sticky top-0 z-30 flex h-14 items-center justify-between gap-3 px-5 sm:px-6 lg:bg-paper ${MAP_PATHS.includes(path) ? 'pointer-events-none lg:pointer-events-auto' : 'bg-paper/92 backdrop-blur'}`}>
        <Link to="/app" className="pointer-events-auto -ml-2 flex min-h-11 items-center gap-2.5 rounded-full px-2" aria-label="Hop, plan a trip">
          <Logo />
          <span className="text-[13px] text-muted">Demo</span>
        </Link>
        <nav className="hidden items-center gap-1 text-[14px] lg:flex" aria-label="App">
          {TABS.map((t) => (
            <Link
              key={t.id}
              to={t.path}
              aria-current={route.tab === t.id ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-4 ${route.tab === t.id ? 'bg-ink/6 font-medium text-ink' : 'text-muted hover:text-ink'}`}
            >
              {s.tabs[t.id]}
            </Link>
          ))}
        </nav>
        {/* On phones both of these live in the Account tab */}
        <div className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => themeStore.set(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink"
          >
            {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          <Link to="/app/account" className="inline-flex min-h-11 items-center gap-2 rounded-full pr-1 pl-2 text-[13px] text-muted hover:text-ink" aria-label={role === 'admin' ? 'Account, staff view on' : 'Account'}>
            <span className="hidden sm:inline">{role === 'admin' ? 'Staff view' : me.name}</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-signal text-[13px] font-semibold text-[#0E0F0C]">{me.initial}</span>
          </Link>
        </div>
      </header>

      {!online && (
        <p role="status" className="relative z-30 bg-paper px-5 py-2 text-center text-[14px]">
          You’re offline. Hop can’t find new routes until you’re back online.
        </p>
      )}

      <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">{screen}</div>

      {/* Phones: tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="App"
      >
        <ul className="grid grid-cols-5">
          {TABS.map((t) => {
            const active = route.tab === t.id;
            return (
              <li key={t.id}>
                <Link
                  to={t.path}
                  aria-current={active ? 'page' : undefined}
                  className={`hop-press flex h-16 flex-col items-center justify-center gap-1 text-[12px] transition-colors ${active ? 'font-semibold text-signal-deep' : 'text-muted'}`}
                >
                  <t.icon className="h-[23px] w-[23px]" strokeWidth={active ? 2.2 : 1.7} aria-hidden="true" />
                  {s.tabs[t.id]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {path === '/app' && <Tour />}
      <Toaster />
      {/* Dialogs render here, above the tab bar and inside the theme */}
      <div id="hop-layer" />
    </div>
  );
}
