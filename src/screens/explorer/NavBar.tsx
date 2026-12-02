import { t, type StringKey } from '../../i18n/en';

const ICONS: Record<string, string> = {
  home: 'M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  projects: 'M4 5h16v14H4zM4 9h16M9 5v14',
  components: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  build: 'M14 6l4 4-8 8H6v-4zM12 8l4 4',
  showcase: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M16 8h.01',
};

// shorter names for the phone's bottom bar, where five items share the width (the full name stays for screen readers)
const SHORT: Record<string, string | undefined> = { components: '元件' };

export type Screen = 'home' | 'projects' | 'components' | 'build' | 'showcase';

// Main navigation: a bottom bar on phones held upright, an icon rail on the left otherwise.
export function NavBar({ current = 'home', onNavigate }: { current?: Screen; onNavigate?(s: Screen): void }) {
  return (
    <nav className="navbar" aria-label={t('nav.main')}>
      {(['home', 'projects', 'components', 'build', 'showcase'] as const).map((id) => (
        <button key={id} type="button" aria-label={t(`nav.${id}` as StringKey)} aria-current={id === current ? 'page' : undefined}
          className={id === current ? 'is-on' : ''}
          onClick={() => onNavigate?.(id)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[id]} /></svg>
          <span className={SHORT[id] ? "navbar__long" : undefined}>{t(`nav.${id}` as StringKey)}</span>{SHORT[id] && <span className="navbar__short" aria-hidden>{SHORT[id]}</span>}
        </button>
      ))}
    </nav>
  );
}
