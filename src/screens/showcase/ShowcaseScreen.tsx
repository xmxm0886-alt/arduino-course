import { NavBar, type Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import starshipCover from './covers/starship.webp';
import drumCover from './covers/drum.webp';
import '../pages.css';
import './showcase.css';

const base = import.meta.env.BASE_URL;
const works = [
  {
    id: 'starship',
    title: '隔空飞船',
    cover: starshipCover,
    interaction: '触屏、键盘或 Arduino 串口',
    description: '驾驶飞船穿过三个星域、躲避陨石。连接超声波传感器后，可用手势控制方向。',
    href: 'showcase/starship/index.html',
    action: '开始飞行',
  },
  {
    id: 'drum',
    title: '一鼓千年',
    cover: drumCover,
    interaction: '点击鼓面或按空格键',
    description: '敲击鼓面的不同位置，听绛州鼓乐的不同音色，看古城地标随鼓点亮起。',
    href: 'showcase/drum.html',
    action: '体验敲鼓',
  },
  {
    id: 'heartbeat',
    title: '心率律动展板',
    cover: base + 'showcase/assets/hero.jpg',
    interaction: '互动模拟与实物演示',
    description: '观察模拟心率如何改变灯光和节奏，浏览仿生心脏装置的设计稿与实物演示。',
    href: 'showcase/heartbeat.html',
    action: '查看互动展板',
  },
];

export function ShowcaseScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  return (
    <main className="app page">
      <NavBar current="showcase" onNavigate={onNavigate} />
      <Header />
      <section className="page__body showcase-page" aria-labelledby="showcase-title">
        <div className="showcase-content">
          <div className="showcase-intro">
            <h2 id="showcase-title">课程成果</h2>
            <p id="showcase-open-hint">所选作品会在新窗口或标签页打开。</p>
          </div>
          <ul className="showcase-cards">
            {works.map(work => (
              <li key={work.id}>
                <a className="showcase-card" href={base + work.href} target="_blank" rel="noopener" aria-labelledby={`showcase-${work.id}`} aria-describedby="showcase-open-hint">
                  <img className="showcase-cover" src={work.cover} alt="" decoding="async" />
                  <div className="showcase-card__body">
                    <h3 id={`showcase-${work.id}`}>{work.title}</h3>
                    <p>{work.description}</p>
                    <p className="showcase-card__interaction">{work.interaction}</p>
                    <span className="showcase-card__action">{work.action}<span aria-hidden="true">↗</span></span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
