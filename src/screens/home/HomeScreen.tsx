import { useEffect, useState } from 'react';
import { componentThumb } from '../../content/projects/thumbs';
import type { Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import '../pages.css';
import './home.css';

const steps = [
  { title: '查看元件', description: '在 3D 视图中查看开发板、面包板和元件。' },
  { title: '连接引脚', description: '选择接线点，观察跳线连接的位置。' },
  { title: '运行程序', description: '在代码面板中编辑并运行 Arduino 程序。' },
  { title: '观察结果', description: '在工作台中观察输出状态和电路的变化。' },
];

function WorkbenchTour() {
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [step, setStep] = useState(() => playing ? 0 : steps.length - 1);
  const last = step === steps.length - 1;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (last) setPlaying(false);
      else setStep(step + 1);
    }, 2100);
    return () => window.clearTimeout(timer);
  }, [playing, step, last]);

  return (
    <section className="tour" aria-label="工作台操作演示" data-step={step}>
      <div className="tour__bar">
        <h3>工作台操作演示</h3>
        <button type="button" onClick={() => {
          if (playing) setPlaying(false);
          else {
            if (last) setStep(0);
            setPlaying(true);
          }
        }}>{playing ? '暂停' : last ? '重播' : '继续播放'}</button>
      </div>
      <div className="tour__frame" aria-hidden="true">
        <div className="tour__bench">
          <img className="tour__uno" src={componentThumb('uno')} alt="" width={480} height={336} />
          <img className="tour__breadboard" src={componentThumb('breadboard')} alt="" width={480} height={336} />
          <div className="tour__wire tour__wire--upper" />
          <div className="tour__wire tour__wire--lower" />
          <div className="tour__signal" />
        </div>
        <div className="tour__editor">
          <div className="tour__editor-title">Arduino 代码 <span>{last ? '已运行' : '运行'}</span></div>
          <code><span>void setup() {'{'}</span><span>  pinMode(13, OUTPUT);</span><span>  digitalWrite(13, HIGH);</span><span>{'}'}</span><span>void loop() {'{}'}</span></code>
          <div className="tour__output">数字引脚 13 <b>{last ? '高电平' : '—'}</b></div>
        </div>
      </div>
      <div className="tour__steps" role="group" aria-label="演示步骤">
        {steps.map(({ title }, index) => (
          <button type="button" key={title} aria-pressed={index === step} onClick={() => {
            setPlaying(false);
            setStep(index);
          }}>{title}</button>
        ))}
      </div>
      <p className="tour__description">{steps[step].description}</p>
    </section>
  );
}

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
          <WorkbenchTour />
        </div>
      </div>
    </main>
  );
}
