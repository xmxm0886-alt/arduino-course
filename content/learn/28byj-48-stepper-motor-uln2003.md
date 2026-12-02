---
title: 28BYJ-48 步进电机和 ULN2003 驱动器与 Arduino 的解释
description: 28BYJ-48 步进器及其 ULN2003 驱动器如何以精确的步数转动：2048 圈、四个线圈、IN1–IN4 接线和步进器库。尝试一下现场的 3D 效果。
lead: 普通电机只是旋转。步进器以精确的小点击移动——其中 2048 次转动一圈——所以你的 Arduino 总是准确地知道它在哪里。以下是世界上最便宜的踏步机的工作原理。
kind: component
level: Intermediate
order: 116
image: stepper-3d.jpg
imageAlt: 3D 实验室中显示的 28BYJ-48 步进电机连接到带有四个 LED 的 ULN2003 驱动板
og: stepper-part-og.jpg
date: 2026-10-29
parts: [uno, usb, breadboard, jumpers, stepper, button, resistor-10k]
related: [stepper-motor-arduino, how-a-servo-works, tip120-transistor-explained, dc-motor-explained]
---
# 28BYJ-48步进电机

## 它是什么

这 **28BYJ-48** 是带有变速箱的小型 5 V 步进电机，几乎总是与 **ULN2003驱动板**。它不是自由旋转，而是内转 **确切的步骤**: **2048 级台阶完成一整圈** 其轴。告诉它“512 步”，它每次都会精确转动四分之一圈，无需传感器。

非常适合奖品轮、钟针或宠物喂食器。 [以 3D 方式观看](/#/components/stepper).

## 它是如何运作的

电机内部有 **四个线圈** （称为 A、B、C 和 D）围绕磁铁。按正确的顺序打开线圈，磁铁就会从一个线圈拉到另一个线圈，每次轻轻一点。以相反的顺序交换它们，它就会向后转动。停止切换，它保持静止。

电机内部的每一声咔嗒声都很微小，约1:64的变速箱使其更加精细。结果： **每回合 2048 个完整步数**，或 360° ÷ 2048 ≈ **每步 0.18°**.

### 全步序列

Arduino Stepper 库开关 **一次两个线圈**，像这样移动：

| 步 | 线圈开启 | 驱动器 LED 亮起 |
|---|---|---|
| 0 | A + B | A, B |
| 1 | B + C | B, C |
| 2 | C + D | C, D |
| 3 | D + A | D, A |

然后回到步骤 0——四步，一遍又一遍。我们的 3D 实验室观察 IN 引脚并以完全相同的方式移动轴，并且驱动器板的 **LED A-D** 灯显示哪些线圈已打开。

### 为什么要驱动板？

每个线圈需要的电流远远超过 Arduino 引脚所能提供的电流。驱动板上的ULN2003芯片 **七个达林顿晶体管** — 的小表兄弟 [TIP120](/learn/tip120-transistor-explained/) — 加上保护二极管。 Arduino 的引脚仅告诉它要切换哪个线圈；电源来自董事会 **+** 和 **−** 引脚。

## 针脚

| 驱动销 | 前往 | 它的作用 |
|---|---|---|
| IN1 | 引脚 8 | 开关线圈A |
| IN2 | 引脚 9 | 开关线圈 B |
| IN3 | 引脚 10 | 开关线圈C |
| IN4 | 引脚 11 | 开关线圈D |
| + | 5V | 线圈电源 |
| − | GND | 地面 |

电机本身插入驱动板上的白色五针插座 - 它只能以一种方式安装。

## 如何将其连接到 Arduino

1. **IN1 → 8、IN2 → 9、IN3 → 10、IN4 → 11。**
2. 司机 **+ → 5V**， 司机 **− → 接地**.
3. 对于奖轮项目，面包板上的一个按钮：一侧 **5V**，另一个到 **引脚 2**，有一个 **10 kΩ** 电阻器从引脚2的一侧到 **GND** （下拉，因此引脚在按下之前读为低电平）。

> **警告：** 驱动器至少需要约 4.5 V，并且 **+** 和 **−** 不得更换 - 反向接线的模块在我们的 3D 实验室中会被烧毁，在您的办公桌上也可能会被烧毁。

::: 3d wheel "按下按钮：轮盘旋转一整圈并正好落在奖品上"

## 示例代码

这 [旋转轮子项目](/learn/stepper-motor-arduino/):

```cpp
#include <Stepper.h>
const int TURN = 2048;          // 每转一圈的步数
const int SEGMENTS = 8;
const int BUTTON = 2;
const char* PRIZES[] = { "50", "100", "200", "AGAIN", "500", "x2", "1000", "JACKPOT" };
Stepper wheel(TURN, 8, 10, 9, 11); // IN1, IN3, IN2, IN4
int at = 0;                     // 指针当前指向的区段

void setup() {
  pinMode(BUTTON, INPUT);
  wheel.setSpeed(12);           // 每分钟转数
  randomSeed(analogRead(A0));
  Serial.begin(9600);
  Serial.println("Press the button!");
}

void loop() {
  if (digitalRead(BUTTON) == HIGH) {
    int prize = random(SEGMENTS);
    int ahead = (prize - at + SEGMENTS) % SEGMENTS;
    wheel.step(TURN + ahead * (TURN / SEGMENTS));
    at = prize;
    Serial.print("Landed on ");
    Serial.println(PRIZES[at]);
  }
}
```

- **`Stepper wheel(TURN, 8, 10, 9, 11);`** — 奇数顺序 **IN1、IN3、IN2、IN4** 不是拼写错误。它使库的模式切换线圈A+B、B+C、C+D、D+A，如上表所示。对于 8、9、10、11，电机只会发出蜂鸣声。
- **`wheel.setSpeed(12);`** — 每分钟转 12 圈，因此转一圈需要 5 秒。
- **`TURN / SEGMENTS`** — 2048 ÷ 8 = 每个奖品段 256 步。
- **`wheel.step(...)`** — 节目一整轮，加上获得奖品所需的任意片段。它就停在那里。

## 常见错误

- **它发出嗡嗡声，但不转动。** 代码中引脚的顺序错误 - 对 8-11 上的 IN1-IN4 使用 8、10、9、11。
- **它会跳过或停止。** 速度太高了。 28BYJ-48 速度慢；保持每分钟 10-15 圈左右。
- **程序的其余部分冻结。** `step()` 在完成所有步骤之前不会返回。如果您需要同时做其他事情，请分成小块移动。
## 检查一下自己

::: quiz
? 28BYJ-48 需要多少步才能完成一整圈？
- 2048 *
- 360
- 64
= 步进器库计算输出轴一圈的 2048 个完整步数。
? 为什么会有ULN2003驱动板？
- 线圈需要的电流超过引脚所能提供的电流 *
- 它使电机更安静
- 它将代码转换为步骤
= 它的达林顿晶体管开关线圈；引脚仅指示哪些引脚。
? 四分之一圈是多少步？
- 512 *
- 90
- 256
= 2048 ÷ 4 = 512.
:::

## 常见问题

### 步进机和伺服机有什么区别？
伺服电机转动到 0° 到 180° 的角度，并用内部传感器将其固定。步进器可以向任一方向永远转动，计算精确的步数，但没有传感器——它相信没有遗漏任何一步。

### 每转 2048 步还是 4096 步？
两者都是对的。 Stepper 库使用完整步数（一圈 2048 个）。依次切换一个和两个线圈会产生半步（一圈 4096 个），这更平滑，但需要不同的库。

### 我可以通过 Arduino 为 28BYJ-48 供电吗？
USB 上的一个电机非常适合学习。对于多个电机，为驱动器提供自己的 5 V 电源，并将其 GND 连接到 Arduino 的 GND。

## 使用地点

它旋转奖品轮盘 [转动轮子](/learn/stepper-motor-arduino/)。对于只需要快速角度的电机，请参见 [伺服系统的工作原理](/learn/how-a-servo-works/).
