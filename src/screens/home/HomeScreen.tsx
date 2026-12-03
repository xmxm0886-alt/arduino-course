import { projectThumb } from '../../content/projects/thumbs';
import type { Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import '../pages.css';
import './home.css';

const sections = [
  { page: 'projects', title: '课程实验', text: '按课程练习，从认识开发板开始，逐步完成接线和编程。' },
  { page: 'components', title: '元件介绍', text: '查看常用元件的用途、引脚和使用示例。' },
  { page: 'build', title: '自由搭建', text: '摆放元件、连接电路并运行代码，也可以导入或导出实验。' },
  { page: 'showcase', title: '课程成果', text: '查看课程作品和实验成果。' },
] as const;

export function HomeScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  return (
    <main className="app page" data-testid="home-screen">
      <Header current="home" onNavigate={onNavigate} />
      <div className="page__body">
        <div className="home-content">
          <section className="home-intro" aria-labelledby="home-title">
            <div>
              <h2 id="home-title">在浏览器里学习 Arduino</h2>
              <p>用 3D 工作台观察开发板和元件，搭建电路，运行 Arduino 代码，并查看程序如何控制灯光和传感器。</p>
              <button type="button" className="tile__open" onClick={() => onNavigate('projects')}>浏览课程实验</button>
            </div>
            <img src={projectThumb('board')} alt="" width={480} height={336} />
          </section>
          <div className="cards home-links">
            {sections.map(({ page, title, text }) => (
              <button key={page} className="tile home-link" type="button" onClick={() => onNavigate(page)}>
                <strong>{title}</strong>
                <span>{text}</span>
              </button>
            ))}
          </div>
          <a className="credit" href={`${import.meta.env.BASE_URL}about.html`}>许可信息</a>
        </div>
      </div>
    </main>
  );
}
