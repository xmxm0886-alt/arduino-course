---
title: HC-SR04超声波传感器引脚排列：VCC、TRIG、ECHO和GND解释
description: HC-SR04 超声波传感器的 4 个引脚解释：电源、10 µs 触发器、回波脉冲及其定时、范围和与 Arduino 的接线。尝试一下现场的 3D 效果。
lead: 四个引脚、两个银色“眼睛”和一个水晶 — HC-SR04 是业余爱好机器人中最受欢迎的距离传感器。以下是一次测量期间每个引脚的作用以及电线上发生的情况。
kind: component
level: Beginner
order: 115
image: hcsr04-3d.jpg
imageAlt: HC-SR04 超声波距离传感器，带有两个圆形传感器和四个引脚，在 3D 实验台中单独显示
og: hcsr04-part-og.jpg
date: 2026-10-29
parts: [uno, usb, jumpers, hcsr04]
related: [measure-distance-hc-sr04, arduino-parking-sensor, traffic-light-led-module, digital-vs-analog-arduino]
---
# HC-SR04超声波传感器

## 它是什么

HC-SR04 像蝙蝠一样通过声音测量距离。一个圆圆的“眼睛”很小 **扬声器** （标记为T），另一个 **麦克风** （右）。他们工作于 **40kHz** ——太高了，人们听不到。它测量自 **2厘米至4米** 并且只需要 **四针**.

本指南介绍的是传感器本身：其引脚和时序。有关分步计算的完整项目，请参阅 [使用 HC-SR04 测量距离](/learn/measure-distance-hc-sr04/). [以 3D 方式观看](/#/components/hcsr04).

## 引脚

从正面看，引脚在底部，从左到右：

| 别针 | 前往 | 方向 | 它的作用 |
|---|---|---|---|
| VCC | 5V | 力量 | 为传感器供电（约 15 mA） |
| TRIG | 数字引脚 (9) | Arduino → 传感器 | 10 µs 高脉冲启动一次测量 |
| ECHO | 数字引脚 (10) | 传感器 → Arduino | 只要声音回来就保持高电平 |
| GND | GND | 力量 | 地面 |

TRIG 是一个 **输入** 到传感器（Arduino 上的输出）。回声是一个 **输出** 来自传感器（Arduino 上的输入）。两者都是普通数字信号：只是高或低。

## 工作原理：一次测量，一步一步

以下是电线上发生的情况，与我们 3D 实验台模拟的时间相同：

1. **TRIG 变为高电平至少 10 µs**，然后低。较短的脉冲被忽略。
2. 传感器发送 **八次 40 kHz 声音** — 这需要一些时间（在我们的实验室中大约为 250 µs）。
3. **ECHO 变高。**
4. 声音击中物体并反弹回来。当麦克风听到声音时， **ECHO 变低**.
5. ECHO 为 HIGH 的时间是往返时间： **每厘米 58 µs** 的距离。

| 对象位于 | ECHO 保持高电平状态 |
|---|---|
| 2厘米 | 116 µs |
| 30厘米 | 1740 µs |
| 1 m | 5.8毫秒 |
| 4 m | 23.2 毫秒 |
| 范围内没有任何内容 | 约 38 ms（传感器放弃） |

为什么是58？声音每微秒传播约 0.0343 厘米。往返有两次行程，因此 1 厘米的成本为 2 ÷ 0.0343 ≈ 58 µs。

> **你知道吗？** 最长的回波为 38 毫秒，这就是您应该在测量之间等待的原因：过早发送下一个触发信号，上一个触发信号的延迟回波可能会欺骗您。

## 如何将其连接到 Arduino

无需面包板。四根跳线直接从传感器的引脚连接到 UNO：

1. **VCC→5V**
2. **TRIG → 引脚 9**
3. **ECHO → 引脚 10**
4. **接地 → 接地**

> **警告：** 交换 VCC 和 GND 可能会损坏传感器。在我们的 3D 实验台中，它会被烧毁——在那里尝试错误，而不是在你的办公桌上。它还至少需要 4.5 V 左右，因此 3.3 V 对于经典的 HC-SR04 来说是不够的。

::: 3d distance "拖动玩具车并在串口监视器上观察距离变化"

## 示例代码

组件页面的简短版本：

```cpp
void setup() {
  pinMode(9, OUTPUT);
  pinMode(10, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW);
  Serial.println(pulseIn(10, HIGH) / 58);
  delay(200);
}
```

- **`pinMode(9, OUTPUT)`** 对于TRIG， **`pinMode(10, INPUT)`** 对于 ECHO — 传感器驱动 ECHO，Arduino 只进行监听。
- **`digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW);`** 是 10 µs 触发脉冲。
- **`pulseIn(10, HIGH)`** 等待 ECHO 变为高电平，计算其保持高电平的时间，然后返回微秒。
- **`/ 58`** 将微秒转换为厘米。
- **`delay(200)`** 留下时间让旧的回声消退。

## 常见错误

- **始终为 0。** TRIG 和 ECHO 交换位置，或者 ECHO 未连接： `pulseIn()` 一秒后放弃并返回 0。
- **数量巨大，大约有655个。** 范围内没有任何东西 — 38 ms ÷ 58 约为 655。将其指向 4 m 内的某个物体。
- **读数跳跃。** 柔软的东西（布料、泡沫）会吸收声音，而倾斜的表面会将声音反射开。瞄准平坦且坚硬的物体。
- **非常慢的循环。** 如果没有回声开始，则每个 `pulseIn()` 等了整整一秒。传递超时： `pulseIn(10, HIGH, 30000)`.

## 自测题

::: quiz
? TRIG 脉冲必须有多长？
- 至少 10 µs *
- 正好 58 µs
- 一秒钟
= 10 µs 或更长的高脉冲开始测量。
? 哪个引脚应该是 Arduino 上的输入？
- ECHO *
- TRIG
- VCC
= 传感器驱动ECHO； Arduino 使用pulseIn() 读取它。
? ECHO 保持高电平 1160 µs。物体有多远？
- 20厘米 *
- 58 厘米
- 1160 厘米
= 1160 ÷ 58 = 20 厘米。
:::

## 常见问题

### HC-SR04上的TRIG引脚有什么作用？
它开始测量。将其保持为高电平 10 µs，传感器发送超声波脉冲，然后报告 ECHO 引脚上的回波。

### 我可以使用一根引脚同时用于 TRIG 和 ECHO 吗？
对于某些库，是的 - 引脚在输出和输入之间切换。像这里一样使用两个引脚更简单且更容易理解。

### 为什么我的 HC-SR04 读数为 0 厘米？
通常ECHO没有接线，TRIG和ECHO互换，或者传感器没有电源。根据引脚表检查四根电线。

### HC-SR04防水吗？
不需要。对于室外或潮湿的地方，请使用 JSN-SR04T 等密封传感器，其工作方式非常相似。

## 使用地点

它是 [测量距离](/learn/measure-distance-hc-sr04/) 和眼睛 [停车传感器](/learn/arduino-parking-sensor/)，其中一个 [交通灯模块](/learn/traffic-light-led-module/) 显示你们有多接近。
