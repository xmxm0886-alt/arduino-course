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
const starlightCover = base + 'showcase/music-dream/cover.jpg?v=f156260f';
const clinicCover = base + 'showcase/dongdong/cover.jpg?v=bd9f9bc8';
const works = [
  {
    id: 'jianggu',
    authors: '24级数媒交互设计郭慧玲、24级数媒交互设计王瑜梓',
    title: '绛鼓传响',
    cover: base + 'showcase/jianggu/cover.jpg',
    interaction: '网页敲击或 Arduino UNO 串口',
    description: '敲响鼓、锣和镲，逐关探索新绛的六处风物，收集古绛长卷。可以直接在网页试敲，也可连接 Arduino 实物操作。',
    href: 'showcase/jianggu/index.html',
    media: { video: base + 'showcase/jianggu/demo.mp4', board: base + 'showcase/jianggu/poster.jpg' },
  },
  {
    id: 'music-dream',
    authors: '24级数媒交互设计 史俐伟、24级数媒2班 白兆祥',
    title: '星光按键乐园',
    cover: starlightCover,
    interaction: '触屏、键盘 1–8 或 Arduino UNO 串口',
    description: '用八个彩色琴键体验旋律跟弹、快速反应、序列记忆和颜色配对。可以试听儿歌、录制和回放演奏，挑战结束后查看成绩。',
    href: 'showcase/music-dream/index.html?v=57881dfc',
    media: {
      video: base + 'showcase/music-dream/demo.mp4?v=42eebd55',
      poster: starlightCover,
      board: base + 'showcase/music-dream/board.jpg?v=44937c56',
    },
  },
  {
    id: 'dongdong',
    authors: '24级数媒交互设计 杨泓景、24级数媒交互设计 胡毅',
    title: '咚咚诊所',
    cover: clinicCover,
    interaction: '模拟数据或 Arduino UNO 串口',
    description: '观察心率数值和脉搏波形，带着心跳宠物扑扑挑战三关，收集爱心、星星和勋章。可连接 Arduino，也可直接使用模拟数据体验。',
    href: 'showcase/dongdong/index.html?v=6fee721d',
    media: {
      video: base + 'showcase/dongdong/demo.mp4?v=69def757',
      poster: clinicCover,
      board: base + 'showcase/dongdong/1.jpg?v=c8aafaf1',
    },
  },
  {
    id: 'xinjiang-lantern',
    title: '灯映新绛',
    authors: '24级数字媒体艺术2班范琳雁、24级数字媒体艺术2班郑斌倩',
    cover: base + 'showcase/xinjiang-lantern/cover.jpg?v=fd8d9ea6',
    interaction: '摄像头手势、鼠标或触屏',
    description: '用手势聚拢光粒子，点亮并转动新绛花灯。还可以切换灯会场景、猜灯谜，或为点亮的花灯写下一句心愿。',
    href: 'showcase/xinjiang-lantern/index.html',
    media: { video: base + 'showcase/xinjiang-lantern/demo.mp4', board: base + 'showcase/xinjiang-lantern/board.jpg' },
  },
  {
    id: 'jiangxiang-blind-box',
    title: '绛响盲盒',
    authors: '王美淑',
    cover: base + 'showcase/jiangxiang-blind-box/cover.jpg',
    interaction: '网页敲击或 Arduino 串口',
    description: '敲击鼓心和左右鼓边，唤醒《秦王点兵》《滚核桃》《喜庆腰鼓》三出剪纸小戏，点亮三款盲盒。双手同按可触发合奏。',
    href: 'showcase/jiangxiang-blind-box/index.html',
    media: {
      video: base + 'showcase/jiangxiang-blind-box/demo.mp4?v=6b5b3f1f',
      poster: base + 'showcase/jiangxiang-blind-box/cover.jpg',
      board: base + 'showcase/jiangxiang-blind-box/board.jpg',
    },
  },
  {
    id: 'jiangzhou-four-arts',
    title: '绛州四艺，砚鼓面塑',
    authors: '24级数字媒体艺术2班张育森、24级数字媒体艺术2班刘安涛',
    cover: base + 'showcase/jiangzhou-four-arts/cover.jpg?v=528202a8',
    interaction: '网页模拟或 Arduino UNO 串口',
    description: '把澄泥砚、木版年画、绛州鼓乐和新绛面塑做成四关互动。研墨、晒色、击节和赋彩后，叠加色层完成一幅绛州年画。',
    href: 'showcase/jiangzhou-four-arts/index.html',
    media: { video: base + 'showcase/jiangzhou-four-arts/demo.mp4', board: base + 'showcase/jiangzhou-four-arts/board.jpg' },
  },
  {
    id: 'starship',
    title: '隔空飞船',
    cover: starshipCover,
    interaction: '触屏、键盘或 Arduino 串口',
    description: '驾驶飞船穿过三个星域，转向躲避前方陨石。可以用触屏或键盘操控，连接超声波传感器后还可以换成手势控制。',
    href: 'showcase/starship/index.html',
    media: { video: base + 'showcase/starship/demo.mp4', preview: starshipCover, recording: true },
  },
  {
    id: 'drum',
    title: '一鼓千年',
    cover: drumCover,
    interaction: '点击鼓面或按空格键',
    description: '点击鼓心、鼓边等位置，聆听不同的绛州鼓乐音色。敲击时古城地标随鼓点亮起，按下空格键也可以体验。',
    href: 'showcase/drum.html',
    media: { video: base + 'showcase/assets/drum-demo.mp4', preview: drumCover, recording: true },
  },
  {
    id: 'heartbeat',
    authors: '23级数媒4班武笑宇、23级数媒4班耿琪雯',
    title: '心率律动展板',
    cover: base + 'showcase/assets/hero.jpg',
    interaction: '互动模拟与实物演示',
    description: '调节模拟心率，观察仿生心脏装置的灯光与节奏如何随之变化。结合设计稿和实物演示，可以看清装置各部分的作用。',
    href: 'showcase/heartbeat.html',
    media: { video: base + 'showcase/assets/demo.mp4', board: base + 'showcase/assets/heartbeat-board.jpg' },
  },
];

export function ShowcaseScreen({ onNavigate }: { onNavigate(screen: Screen): void }) {
  const exampleMode = new URLSearchParams(window.location.search).get('feedback') === 'example';
  const [counts, setCounts] = useState<Record<string, Summary>>({});
  const [countError, setCountError] = useState('');
  const countVersion = useRef(0);
  const changedAt = useRef<Record<string, number>>({});
  const refreshCounts = useCallback(async () => {
    const version = ++countVersion.current;
    try {
      const next = await feedback.counts().catch(async () => {
        await new Promise(resolve => window.setTimeout(resolve, 1200));
        if (version !== countVersion.current) return {};
        return feedback.counts();
      });
      if (version !== countVersion.current) return;
      setCounts(previous => {
        const merged = { ...previous };
        for (const [id, summary] of Object.entries(next as Record<string, Summary>)) {
          if ((changedAt.current[id] ?? -1) < version) merged[id] = summary;
        }
        return merged;
      });
      setCountError('');
    } catch {
      if (version === countVersion.current) setCountError('互动数量暂未同步，请尝试点赞或评论。');
    }
  }, []);
  const updateCount = (id: string, value: Summary) => {
    changedAt.current[id] = countVersion.current;
    setCounts((previous) => ({ ...previous, [id]: value }));
  };
  useEffect(() => {
    if (exampleMode) return;
    void refreshCounts();
    const refreshWhenVisible = () => { if (!document.hidden) void refreshCounts(); };
    window.addEventListener('focus', refreshWhenVisible);
    window.addEventListener('online', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    const timer = window.setInterval(refreshWhenVisible, 30000);
    return () => {
      countVersion.current++;
      window.removeEventListener('focus', refreshWhenVisible);
      window.removeEventListener('online', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.clearInterval(timer);
    };
  }, [exampleMode, refreshCounts]);

  return (
    <main className="app page">
      <Header current="showcase" onNavigate={onNavigate} />
      <section className="page__body showcase-page" aria-label="课程成果">
        <div className="showcase-content">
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
                    <p className="showcase-card__author">作者：{'authors' in work ? work.authors : '待补充'}</p>
                    <p className="showcase-card__description">{work.description}</p>
                    <p className="showcase-card__interaction">{work.interaction}</p>
                    <WorkFeedback work={work} experienceHref={base + work.href} media={work.media} summary={counts[work.id]}
                      example={exampleMode ? feedbackExample(work.id) ?? { likes: 0, comments: [] } : undefined}
                      onChange={(value) => updateCount(work.id, value)} />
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
