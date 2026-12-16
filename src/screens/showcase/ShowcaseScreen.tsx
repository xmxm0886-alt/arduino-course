import { useCallback, useEffect, useRef, useState } from 'react';
import type { Screen } from '../explorer/NavBar';
import { Header } from '../explorer/TopBar';
import starshipCover from './covers/starship.webp';
import drumCover from './covers/drum.webp';
import { feedback, type Summary } from './feedbackApi';
import { WorkFeedback } from './WorkFeedback';
import { feedbackExample } from './feedbackExamples';
import '../pages.css';
import './showcase.css';

const base = import.meta.env.BASE_URL;
const works = [
  {
    id: 'jianggu',
    authors: '24级数媒交互设计郭慧玲、24级数媒交互设计王瑜梓',
    title: '绛鼓传响',
    cover: base + 'showcase/jianggu/cover.jpg',
    interaction: '网页敲击或 Arduino UNO 串口',
    description: '用鼓、锣、镲探索新绛六处风物，逐关收集古绛长卷。',
    href: 'showcase/jianggu/index.html',
    action: '体验绛鼓传响',
  },
  {
    id: 'music-dream',
    authors: '24级数媒交互设计 史俐伟、24级数媒2班 白兆祥',
    title: '奇趣音乐乐园',
    cover: base + 'showcase/music-dream/1.jpg',
    interaction: '网页琴键或 Arduino USB 串口',
    description: '弹奏彩色琴键，体验旋律跟弹、试听和演奏回放，并查看课程展板与硬件实物。',
    href: 'showcase/music-dream/index.html',
    action: '体验音乐乐园',
  },
  {
    id: 'dongdong',
    authors: '24级数媒交互设计 杨泓景、24级数媒交互设计 胡毅',
    title: '咚咚心跳乐园',
    cover: base + 'showcase/dongdong/2.jpg',
    interaction: '模拟数据或 Arduino UNO 串口',
    description: '儿童心跳互动作品。体验心率与脉搏波形展示，浏览设计展板、产品效果图和实物搭建照片。',
    href: 'showcase/dongdong/index.html',
    action: '体验心跳乐园',
  },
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
    authors: '23级数媒4班武笑宇、23级数媒4班耿琪雯',
    title: '心率律动展板',
    cover: base + 'showcase/assets/hero.jpg',
    interaction: '互动模拟与实物演示',
    description: '观察模拟心率如何改变灯光和节奏，浏览仿生心脏装置的设计稿与实物演示。',
    href: 'showcase/heartbeat.html',
    action: '查看互动展板',
  },
];

export function ShowcaseScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  const params = new URLSearchParams(window.location.search);
  const exampleMode = params.get('feedback') !== 'live';
  const feedbackHref = (mode: 'example' | 'live') => {
    const next = new URLSearchParams(params);
    next.set('feedback', mode);
    return `${base}?${next}#/showcase`;
  };
  const [counts, setCounts] = useState<Record<string, Summary>>({});
  const [countError, setCountError] = useState('');
  const countVersion = useRef(0);
  const refreshCounts = useCallback(async () => {
    const version = ++countVersion.current;
    try {
      const next = await feedback.counts();
      if (version !== countVersion.current) return;
      setCounts(next);
      setCountError('');
    } catch {
      if (version === countVersion.current) setCountError('互动数据暂时无法加载。');
    }
  }, []);
  const updateCount = (id: string, value: Summary) => {
    countVersion.current++;
    setCounts((previous) => ({ ...previous, [id]: value }));
  };
  useEffect(() => {
    if (exampleMode) return;
    void refreshCounts();
    const refreshWhenVisible = () => { if (!document.hidden) void refreshCounts(); };
    window.addEventListener('focus', refreshWhenVisible);
    const timer = window.setInterval(refreshWhenVisible, 30000);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      window.clearInterval(timer);
    };
  }, [exampleMode, refreshCounts]);

  return (
    <main className="app page">
      <Header current="showcase" onNavigate={onNavigate} />
      <section className="page__body showcase-page" aria-label="课程成果">
        <div className="showcase-content">
          <nav className="showcase-feedback-mode" aria-label="作品评价视图">
            <a href={feedbackHref('example')} aria-current={exampleMode ? 'page' : undefined}>互评演示</a>
            <a href={feedbackHref('live')} aria-current={exampleMode ? undefined : 'page'}>实际互动</a>
          </nav>
          {countError && <p className="work-feedback__error" role="alert">
            {countError} <button type="button" onClick={() => void refreshCounts()}>重试</button>
          </p>}
          <ul className="showcase-cards">
            {works.map(work => (
              <li key={work.id}>
                <article className="showcase-card">
                  <a className="showcase-card__cover-link" href={base + work.href} target="_blank" rel="noopener" aria-labelledby={`showcase-${work.id}`}>
                    <img className="showcase-cover" src={work.cover} alt="" decoding="async" />
                  </a>
                  <div className="showcase-card__body">
                    <h3 id={`showcase-${work.id}`}>{work.title}</h3>
                    <WorkFeedback work={work} summary={counts[work.id]} example={exampleMode ? feedbackExample(work.id) ?? { likes: 0, comments: [] } : undefined}
                      onChange={(value) => updateCount(work.id, value)} />
                    <p className="showcase-card__author">作者：{'authors' in work ? work.authors : '待补充'}</p>
                    <p>{work.description}</p>
                    <p className="showcase-card__interaction">{work.interaction}</p>
                    <a className="showcase-card__action" href={base + work.href} target="_blank" rel="noopener">
                      {work.action}<span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
