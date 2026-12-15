import type { Category, Comment } from './feedbackApi';

type Example = { likes: number; comments: ReadonlyArray<readonly [Category, string]> };

const examples: Record<string, Example> = {
  jianggu: {
    likes: 9,
    comments: [
      ['idea', '用鼓、锣、镲解锁新绛风物，收集长卷的过程和题材挺搭。每解锁一处，如果多一句当地风物介绍，会更想把六处都看完。'],
      ['interaction', '第一次进入可以先提示「敲哪个、多久敲一次」。有一个简单的试敲回合，再进正式关卡会好上手些。'],
    ],
  },
  'music-dream': {
    likes: 12,
    comments: [
      ['interaction', '用发光的琴键提示下一个音，比记数字更容易跟。想试试给跟弹加一个慢速档，碰到连续几个音也能跟上。'],
      ['technical', '试听、跟弹、回放三个功能都能用到琴键。回放时如果同步点亮对应琴键，就能一边听一边看自己刚才按了什么。'],
      ['idea', '很适合让同学两人一组，一个弹，一个跟。如果能保存一小段自编的旋律，下一组就有新的曲子可以挑战。'],
    ],
  },
  dongdong: {
    likes: 7,
    comments: [
      ['interaction', '把心率数字和波形放在一起看挺直观。建议在读数旁明确写上「模拟」或「实测」，切换模式时更容易知道数据从哪来。'],
    ],
  },
  starship: {
    likes: 15,
    comments: [
      ['interaction', '手机上第一关可以先留一小段空路，让玩家试一下方向，再放出第一颗陨石。'],
      ['technical', '超声波用来控制飞船的想法很合适。接实物时可以测试手停在中间会不会抖动，再决定要不要给距离读数加一点平滑。'],
      ['idea', '三个星域如果各有一种代表性的障碍，过关时会更有换场景的感觉，也方便分关练习不同的操作。'],
    ],
  },
  drum: {
    likes: 6,
    comments: [
      ['interaction', '我最想探索的是鼓心和鼓边的声音差别。可以在鼓面上加一圈淡提示，让人第一次就知道两处都能敲。'],
      ['idea', '敲击之后点亮地标，比单独看一张地图更有参与感。地标亮起时顺带出现名字，就能把鼓点和地点记在一起。'],
    ],
  },
  heartbeat: {
    likes: 4,
    comments: [
      ['technical', '模拟心率会带动灯光和节奏，效果和原理可以一起讲。建议在展板上用一张小图标出「心率变化 → 程序换算 → 灯光反馈」，更容易从演示看懂控制逻辑。'],
    ],
  },
};

export function feedbackExample(work: string) {
  const example = examples[work];
  if (!example) return undefined;
  const comments: Comment[] = example.comments.map(([category, body], index) => ({
    id: index + 1, category, body, name: '互评示例', createdAt: 0, mine: false, parentId: null, parentName: null,
  }));
  return { likes: example.likes, comments };
}
