import type { Category, Comment } from './feedbackApi';

type Example = { likes: number; comments: ReadonlyArray<readonly [Category, string]> };

const examples: Record<string, Example> = {
  jianggu: {
    likes: 23,
    comments: [
      ['idea', '用鼓、锣、镲解锁新绛风物，收集长卷的过程和题材挺搭。每解锁一处，如果多一句当地风物介绍，会更想把六处都看完。'],
      ['interaction', '第一次进入可以先提示「敲哪个、多久敲一次」。有一个简单的试敲回合，再进正式关卡会好上手些。'],
      ['technical', '三个乐器接入硬件后，最好分别有一个输入指示。哪一路没有响应，现场就能先判断是传感器没读到，还是关卡规则没满足。'],
      ['interaction', '长卷可以留几格淡色轮廓，解锁一处就点亮一格。中途回来时，一眼就知道还差哪些地方。'],
    ],
  },
  'music-dream': {
    likes: 19,
    comments: [
      ['interaction', '用发光的琴键提示下一个音，比记数字更容易跟。想试试给跟弹加一个慢速档，碰到连续几个音也能跟上。'],
      ['technical', '试听、跟弹、回放三个功能都能用到琴键。回放时如果同步点亮对应琴键，就能一边听一边看自己刚才按了什么。'],
      ['idea', '很适合让同学两人一组，一个弹，一个跟。如果能保存一小段自编的旋律，下一组就有新的曲子可以挑战。'],
      ['interaction', '跟弹时可以用不同的提示区分「按错键」和「按对了但慢了一拍」。两种错误分开提示，下一次练习就知道该改什么。'],
      ['technical', '如果展示时没带 Arduino，网页琴键也能作为试弹入口。建议在串口连接按钮旁提示当前输入方式，让观众知道现在是网页操作还是硬件操作。'],
    ],
  },
  dongdong: {
    likes: 12,
    comments: [
      ['interaction', '把心率数字和波形放在一起看挺直观。建议在读数旁明确写上「模拟」或「实测」，切换模式时更容易知道数据从哪来。'],
      ['interaction', '面向小朋友的话，可以把开头那句操作提示写得更短，比如「手指放好，等一会儿再看波形」，旁边配一个放置手指的小图。'],
      ['technical', '采集时如果手指滑开，希望画面能提示重新放好，并清掉已经失效的读数。这样观众更容易理解波形为什么突然断了。'],
    ],
  },
  starship: {
    likes: 28,
    comments: [
      ['interaction', '手机上第一关可以先留一小段空路，让玩家试一下方向，再放出第一颗陨石。'],
      ['technical', '超声波用来控制飞船的想法很合适。接实物时可以测试手停在中间会不会抖动，再决定要不要给距离读数加一点平滑。'],
      ['idea', '三个星域如果各有一种代表性的障碍，过关时会更有换场景的感觉，也方便分关练习不同的操作。'],
      ['interaction', '撞到陨石后要是能立刻重试这关，就可以在刚才的位置多练几次转向。'],
      ['technical', '手势控制可以先做一个左右边界校准，让玩家移动手掌试一次。手离传感器太远时，也可以在画面上给一句提示。'],
      ['interaction', '手机端的操作区可以给拇指留点空间。试着让同学单手玩一关，看看转向时会不会挡住飞船前面的陨石。'],
    ],
  },
  drum: {
    likes: 16,
    comments: [
      ['interaction', '我最想探索的是鼓心和鼓边的声音差别。可以在鼓面上加一圈淡提示，让人第一次就知道两处都能敲。'],
      ['idea', '敲击之后点亮地标，比单独看一张地图更有参与感。地标亮起时顺带出现名字，就能把鼓点和地点记在一起。'],
      ['technical', '触屏敲击和空格键两种玩法都可以保留。按住空格时可以检查会不会连续发声，免得一次按键触发好几下鼓点。'],
      ['interaction', '展示现场如果比较吵，除了音色，也可以用一圈扩散的光提示敲击位置。观众戴不戴耳机都能看懂自己刚敲了哪里。'],
    ],
  },
  heartbeat: {
    likes: 10,
    comments: [
      ['technical', '模拟心率会带动灯光和节奏，效果和原理可以一起讲。建议在展板上用一张小图标出「心率变化 → 程序换算 → 灯光反馈」，更容易从演示看懂控制逻辑。'],
      ['idea', '可以安排两个对比场景，让观众先看较慢的节奏，再看加快后的灯光。两段放在一起，作品的控制关系更容易讲清楚。'],
      ['interaction', '实物演示旁可以配一张内部结构小图，用相同的颜色把灯光部件和展板上的控制步骤对应起来。看完演示后，观众可以顺着图找到灯光是怎么控制的。'],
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
