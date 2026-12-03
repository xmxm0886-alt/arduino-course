import type { Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import { BoardStage } from './BoardStage';
import '../pages.css';
import './home.css';

export function HomeScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  return (
    <main className="app page home-page" data-testid="home-screen">
      <Header current="home" onNavigate={onNavigate} />
      <div className="page__body">
        <div className="home-content">
          <section className="home-intro" aria-labelledby="home-title">
            <h2 id="home-title">Arduino 教学实验台</h2>
            <p>在 3D 工作台上认识元件、练习接线、编写 Arduino 程序，并观察运行结果。</p>
            <div className="home-intro__actions">
              <button type="button" onClick={() => onNavigate('projects')}>查看课程实验</button>
              <button type="button" onClick={() => onNavigate('build')}>进入自由搭建</button>
            </div>
          </section>
          <BoardStage />
          <footer className="home-credit">Made By 郭晓敏，仅做教学使用，请勿用于商业用途</footer>
        </div>
      </div>
    </main>
  );
}
