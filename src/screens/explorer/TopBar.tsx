import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { t } from '../../i18n/en';
import { NavBar, type Screen } from './NavBar';
import { useQualityStore } from '../../state/qualityStore';

// Dev builds and the on-device test build (vite --mode device) show the fps chip; tapping it cycles the quality tier.
export const SHOW_FPS = import.meta.env.DEV || import.meta.env.VITE_SHOW_FPS === '1';

const QUALITY_LABEL = { desktop: '高画质', phone: '标准画质', low: '低画质' };

function FpsChip() {
  const { tier, cycle } = useQualityStore();
  return <button type="button" className="fps" onClick={cycle} title="点击切换画质"><span id="fps">-- fps</span> · {QUALITY_LABEL[tier]}</button>;
}

export function Header({ current, onNavigate, onBackToCourses }: { current: Screen; onNavigate?(s: Screen): void; onBackToCourses?(): void }) {
  return (
    <header className="header">
      <div className="brand">
        <div className="brand__logo" aria-hidden>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="7" width="14" height="11" rx="3" /><path d="M12 7V4M9 12h.01M15 12h.01M9.5 15.5h5" /></svg>
        </div>
        <h1>{t('app.name')}</h1>
      </div>
      <NavBar current={current} onNavigate={onNavigate} />
      {SHOW_FPS && <FpsChip />}
      {onBackToCourses && <button className="header__back" type="button" onClick={onBackToCourses}>← 返回课程列表</button>}
    </header>
  );
}

// Development aid: writes the frame rate into the fps chip.
export function FpsProbe() {
  const acc = useRef({ t: 0, n: 0 });
  useFrame((_, dt) => {
    acc.current.t += dt; acc.current.n++;
    if (acc.current.t < 0.5) return;
    const el = document.getElementById('fps');
    if (el) el.textContent = `${Math.round(acc.current.n / acc.current.t)} fps`;
    acc.current = { t: 0, n: 0 };
  });
  return null;
}
