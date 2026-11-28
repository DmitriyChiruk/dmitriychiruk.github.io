import { useEffect, useState } from 'react';
import { Menu, Moon, QrCode, Sun, X } from 'lucide-react';
import QrModal from './QrModal';

interface Props {
  fullName: string;
  roleTitle: string;
  cvUrl?: string;
  cvFilename?: string;
  currentPath?: string;
}

const NAV_ITEMS = [
  { label: 'Home', href: '/', match: '/' },
  { label: 'Projects', href: '/projects', match: '/projects' },
  { label: 'Experience', href: '/#experience', match: '' },
  { label: 'Credentials', href: '/credentials', match: '/credentials' },
  { label: 'Contact', href: '/#contact', match: '' },
];

export default function Navbar({
  fullName,
  roleTitle,
  cvUrl,
  cvFilename,
  currentPath = '/',
}: Props) {
  const [dark, setDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem('portfolio-theme')) {
          document.documentElement.classList.toggle('dark', e.matches);
          setDark(e.matches);
        }
      } catch {
        // ignore
      }
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('portfolio-theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  const normalizedPath = currentPath.replace(/\/+$/, '') || '/';

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-zinc-800/80 bg-[#fafafa]/85 dark:bg-[#09090b]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a
            href="/"
            className="flex items-center gap-2.5 font-semibold text-slate-900 dark:text-zinc-100 tracking-tight"
          >
            <img src="/img/logoBold.svg" alt="" className="w-7 h-7 dark:invert" />
            <span className="text-sm sm:text-base">{fullName}</span>
          </a>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = item.match !== '' && normalizedPath === item.match;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-slate-900 dark:text-zinc-50 bg-slate-200/60 dark:bg-zinc-800/80'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Show QR code for quick sharing"
              aria-label="Show QR code"
            >
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">QR</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label="Toggle color theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {cvUrl && (
              <a
                href={cvUrl}
                download={cvFilename || 'CV.pdf'}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
              >
                Resume
              </a>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.match !== '' && normalizedPath === item.match;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-slate-100 dark:bg-zinc-900 text-blue-600 dark:text-blue-400'
                      : 'text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            {cvUrl && (
              <a
                href={cvUrl}
                download={cvFilename || 'CV.pdf'}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-2 text-center px-3 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              >
                Download CV
              </a>
            )}
          </div>
        )}
      </header>

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        fullName={fullName}
        roleTitle={roleTitle}
      />
    </>
  );
}
