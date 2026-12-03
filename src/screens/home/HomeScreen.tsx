import { useState } from 'react';
import { projectThumb, componentThumb } from '../../content/projects/thumbs';
import type { Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import '../pages.css';
import './home.css';

const sections = [
  { page: 'projects', part: 'led', title: '课程实验', text: '从认识开发板开始，逐步完成接线和编程。' },
  { page: 'components', part: 'button', title: '元件介绍', text: '查阅常用元件的用途、引脚和使用示例。' },
  { page: 'build', part: 'breadboard', title: '自由搭建', text: '搭建自己的电路，运行代码并保存实验。' },
  { page: 'showcase', part: null, title: '课程成果', text: '浏览课程作品和实验成果。' },
] as const;

export function HomeScreen({ onNavigate, onOpenExperiment }: { onNavigate(screen: Screen): void; onOpenExperiment(): void }) {
  const [powered, setPowered] = useState(false);
  return (
    <main className="app page home-page" data-testid="home-screen">
      <Header current="home" onNavigate={onNavigate} />
      <div className="page__body">
        <div className="home-content">
          <section className="home-intro" aria-labelledby="home-title">
            <div className="home-intro__copy">
              <h2 id="home-title">用代码点亮<br /><em>你的第一块电路</em></h2>
              <p>在浏览器里接线、编写 Arduino 程序，并在 3D 工作台上观察电路的变化。</p>
              <div className="home-intro__actions">
                <button type="button" onClick={() => onNavigate('projects')}>浏览课程实验 <span aria-hidden="true">→</span></button>
                <button type="button" onClick={() => onNavigate('build')}>进入自由搭建</button>
              </div>
            </div>
            <div className="home-demo" data-powered={powered}>
              <div className="home-demo__head">
                <span>LED 电路预览</span>
                <button type="button" aria-pressed={powered} onClick={() => setPowered(value => !value)}>电路电源</button>
              </div>
              <div className="home-demo__scene" aria-hidden="true">
                <img className="home-demo__board" src={projectThumb('board')} alt="" width={480} height={336} />
                <span className="home-demo__trace" />
                <span className="home-demo__light"><img src={componentThumb('led')} alt="" width={96} height={96} /></span>
              </div>
              <div className="home-demo__foot">
                <span role="status"><i aria-hidden="true" />{powered ? 'LED 已点亮' : 'LED 未点亮'}</span>
                <button type="button" onClick={onOpenExperiment}>打开 LED 闪烁实验 <span aria-hidden="true">↗</span></button>
              </div>
            </div>
          </section>
          <div className="home-links">
            {sections.map(({ page, part, title, text }) => (
              <button key={page} className="home-link" type="button" onClick={() => onNavigate(page)}>
                <span className="home-link__icon" aria-hidden="true">
                  {part ? <img src={componentThumb(part)} alt="" width={48} height={48} /> : (
                    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M16 8h.01" /></svg>
                  )}
                </span>
                <span className="home-link__copy"><strong>{title}</strong><span>{text}</span></span>
                <span className="home-link__arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
