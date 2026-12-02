import { NavBar, type Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import '../pages.css';
import './showcase.css';

const base = import.meta.env.BASE_URL;
const works = [
  { icon: '✦', title: '隔空飞船', description: '手机按住屏幕左右按钮躲避障碍，电脑也可连接 Arduino 体验超声波控制。', href: base + 'showcase/starship/index.html', action: '打开游戏' },
  { icon: '鼓', title: '一鼓千年', description: '敲击屏幕上的鼓，观察鼓点、振动波形和粒子反馈，探索绛州鼓乐。', href: base + 'showcase/drum.html', action: '体验敲鼓' },
  { icon: '♡', title: '心率律动展板', description: '触摸心脏模型，观察模拟心率如何改变光效和节奏，并查看装置设计。', href: base + 'showcase/heartbeat.html', action: '打开互动展板' },
];

export function ShowcaseScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  return <main className="app page">
    <NavBar current="showcase" onNavigate={onNavigate} />
    <Header />
    <section className="page__body showcase-page">
      <div className="page__intro"><h2>课程成果</h2><p>体验把距离、敲击和心率信号转成屏幕反馈的课程作品。</p></div>
      <ul className="cards showcase-cards">
        {works.map(work => <li className="tile" key={work.title}>
          <span className="showcase-icon" aria-hidden>{work.icon}</span>
          <h3>{work.title}</h3><p>{work.description}</p>
          <a className="tile__open" href={work.href}>{work.action}</a>
        </li>)}
      </ul>
    </section>
  </main>;
}
