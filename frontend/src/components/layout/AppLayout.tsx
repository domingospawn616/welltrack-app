import { NavLink, Outlet } from 'react-router';

const links = [
  { to: '/', label: 'Home' },
  { to: '/history', label: 'History' },
  { to: '/trends', label: 'Trends' },
  { to: '/settings', label: 'Settings' },
];

/** The frame around every signed-in screen. Navigation is at the bottom on phones, for thumbs. */
export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:bg-white focus:p-3">
        Skip to content
      </a>
      <header className="border-b border-sage-300 bg-white px-4 py-3">
        <p className="mx-auto max-w-2xl text-lg font-semibold text-teal-800">WellTrack</p>
      </header>

      <main id="content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="sticky bottom-0 border-t border-sage-300 bg-white pb-[env(safe-area-inset-bottom)] sm:order-first sm:border-t-0 sm:border-b"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {links.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-14 items-center justify-center border-t-4 text-sm ${
                    isActive
                      ? 'border-teal-700 bg-teal-50 font-semibold text-teal-800'
                      : 'border-transparent text-sage-700'
                  }`
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
