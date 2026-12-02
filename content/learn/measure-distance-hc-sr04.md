---
title: 使用Arduino和HC-SR04超声波传感器测量距离
description: HC-SR04 超声波传感器如何通过声音测量距离：连接到 Arduino UNO、pulseIn() 代码解释以及数学。尝试一下现场的 3D 效果。
lead: 蝙蝠可以做到这一点，停车传感器可以做到这一点，十五分钟后您的 Arduino 也会做到这一点 - 用您听不到的声音测量距离。在 3D 实验台中拖动玩具车并观察数字的变化。
kind: project
project: distance
number: 7
level: Beginner
build: 15 分钟
order: 7
image: distance-hero.jpg
imageAlt: Arduino UNO 连接到 HC-SR04 超声波距离传感器，前面有一辆玩具车
og: distance-og.jpg
date: 2026-10-29
parts: [uno, usb, hcsr04, jumpers]
related: [blink-an-led, what-is-a-breadboard]
---
# 测量距离

## 你将构建什么

Arduino 发出一阵超声波，监听回声，然后将距离（以厘米为单位）打印到串口监视器 - 大约每秒七次。它是每个避开墙壁的机器人和每辆倒车时发出蜂鸣声的汽车的核心。

## 超声波如何测量距离

HC-SR04 有两个圆形“眼睛”：一个是小眼睛 **扬声器** （发射机，T），另一个 **麦克风** （接收者，R）。他们工作于 **40kHz** ——太高了，人们听不到。

1. Arduino 发送一个短信号 **10微秒脉冲** 到 **TRIG** 别针。
2. 传感器通过发送八次 40 kHz 声音来做出响应。
3. 然后它保持其 **ECHO** 引脚高，直到声音从某物反弹回来。
4. Arduino 测量 **ECHO 保持高电平多长时间**。那个时间就是距离。

![HC-SR04 传感器向玩具车发送脉冲的特写](img/distance-close.jpg "声音消失，从汽车上弹回，然后又回来。")

## 数学：从微秒到厘米

声音的传播速度约为 **每秒343米** 在室温下——即每微秒 0.0343 厘米。

回波时间覆盖行程 **那里和回来**，所以我们除以二：

| 步 | 公式 |
|---|---|
| 声音传播的距离 | 时间×0.0343厘米/微秒 |
| 到物体的距离 | 时间 × 0.0343 ÷ 2 |
| 简化版 | 时间 ÷ 58 |

所以一个持续的回声 **1740 µs** 意味着 1740 ÷ 58 = **30厘米**.

> **你知道吗？** 每升高 1 °C，声音的速度就会加快约 0.6 m/s。为了进行精确的工作，还可以测量温度 - 尝试将其与 TMP36 项目结合起来。

## 接线方式

HC-SR04 有四个引脚。无需面包板：四根跳线直接从传感器连接到 UNO。

| 传感器引脚 | 前往 | 它的作用 |
|---|---|---|
| VCC | 5V | 传感器电源 |
| TRIG | 引脚 9 | Arduino 开始测量 |
| ECHO | 引脚 10 | 传感器报告回波时间 |
| GND | GND | 电流返回路径 |

![连接到 Arduino 的距离传感器示意图](img/distance-schematic.png "3D 实验台接线选项卡中的原理图。")

> **警告：** 交换 VCC 和 GND 可能会损坏传感器。在我们的 3D 实验台中它会燃烧 - 首先在那里安全地尝试。

## 代码，一行一行

```cpp
const int TRIG = 9;
const int ECHO = 10;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, HIGH);       // 用 10 µs 脉冲触发一次测量
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long echo = pulseIn(ECHO, HIGH); // 回波高电平的持续时间，单位为 µs
  long cm = echo / 58;
  Serial.print(cm);
  Serial.println(" cm");
  delay(150);
}
```

- **`const int TRIG = 9;`** 为引脚编号命名，因此代码读起来像英语，并且引脚更改就是一次编辑。
- **`pinMode(TRIG, OUTPUT)`** — Arduino 驱动 TRIG。 **`pinMode(ECHO, INPUT)`** — 传感器驱动 ECHO，Arduino 仅监听。
- **`digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);`** 产生 10 µs 触发脉冲。 `delayMicroseconds` 就像 `delay`，但精细一千倍。
- **`pulseIn(ECHO, HIGH)`** 等待 ECHO 变为高电平，计算它保持高电平的时间，并以微秒为单位返回该时间。
- **`echo / 58`** 将时间转换为厘米（参见上面的数学）。 `long` 使用是因为时间可能大于 `int` 成立。
- **`delay(150)`** 为旧回波在下一次测量之前提供消退时间。

## 常见错误

- **读数为 0 或非常大的数字。** 范围内没有任何物体（2 cm 至 4 m）、表面柔软（布料吸收声音）或处于陡峭角度。
- **TRIG 和 ECHO 交换了。** 该代码触发了错误的引脚并且 `pulseIn` 永远等待。检查上表。
- **测量速度太快。** 如果没有 `delay`，旧的回声可能会被误认为是新的。

## 进阶练习

1. 打印 **“太近了！”** 当距离小于10厘米时。
2. 显示距离 **英寸** 也是（将回波时间除以 148）。
3. 添加一个 LED，当物体距离小于 20 厘米时该 LED 会亮起——这就是停车传感器。然后与 **停车传感器** 3D 实验台中的项目。

## 自测题

::: quiz
? Arduino 通过测量什么来了解距离？
- ECHO 引脚保持高电平多长时间 *
- 回声有多大
- TRIG 引脚上的电压
= 声音返回的时间越长，ECHO 保持高电平的时间就越长，物体距离就越远。
? 为什么我们要将回波时间除以 58 来得到厘米？
- 声音传播 1 厘米并返回大约需要 58 µs *
- 传感器的计数时间为 58 秒
- 58 是声速，单位为 cm/s
= 343 m/s 为 0.0343 cm/μs；那里和后面每厘米的距离为 2 厘米：2 ÷ 0.0343 ≈ 58 µs。
? Arduino发送的触发脉冲有多长？
- 10微秒 *
- 10毫秒
- 1秒
= digitalWrite 高电平、delayMicroseconds(10)、digitalWrite 低电平：10 µs 脉冲启动每次测量。
:::

## 常见问题

### HC-SR04 可以测量多远？
约2厘米至400厘米。距离小于 2 厘米时，回声会在传感器准备好监听之前返回。

### 它可以在 3.3 V 板上工作吗？
经典的 HC-SR04 需要 5 V。对于 3.3 V 板，请寻找 HC-SR04P，或在 ECHO 上使用电平转换器。

### 为什么要除以58？
因为声音需要大约 58 µs 才能传播 1 厘米并返回（单程 29 µs）。

## 下一步

结合传感和控制：利用距离来点亮交通灯 **停车传感器** 项目，或准确学习 [面包板如何连接您的零件](/learn/what-is-a-breadboard/).
