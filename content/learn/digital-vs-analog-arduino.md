---
title: Arduino 上的数字与模拟 — 高、低和模拟读取 0–1023
description: Arduino UNO 上的数字与模拟：高和低，为什么 AnalogRead 给出 0-1023，如何将读数转换为伏特，以及引脚 D0-D13 与 A0-A5。尝试一下现场的 3D 效果。
lead: 按钮要么被按下，要么未被按下。旋钮可以位于两者之间的任何位置。这就是数字和模拟之间的全部区别——UNO 具有用于两者的引脚。
kind: guide
level: Beginner
order: 5
image: knob-hero.jpg
imageAlt: Arduino UNO 读取引脚 A0 上的电位计并调暗黄色 LED
og: digital-vs-analog-arduino-og.jpg
date: 2026-10-29
related: [pwm-explained-analogwrite, potentiometer-arduino, push-button-arduino, arduino-uno-pinout-explained]
---
# Arduino 上的数字与模拟

## 简短的回答

- **数字的** 只有 **二** 价值观： **HIGH** （约 5 V，也称为 1 或 true）和 **LOW** （0 V、0 或假）。按钮、开关、打开或关闭的 LED。
- **模拟** 可以是 **之间的任何值**。一个旋钮、一个光传感器、一个温度传感器。

在 Arduino UNO 上， `digitalRead()` 告诉您高或低，并且 `analogRead()` 测量 0 到 5 V 之间的电压，并为您提供一个数字 **0 至 1023**.

<svg viewBox="0 0 640 220" role="img" aria-label="图表：数字信号在 0 V 和 5 V 之间跳跃；模拟信号在它们之间的任何位置平滑移动" style="width:100%;height:auto;max-width:640px;display:block;margin:1rem auto;font-family:inherit">
  <rect x="10" y="10" width="620" height="200" rx="14" fill="#F8F4EB" stroke="#D8CFBC"/>
  <text x="40" y="40" font-size="15" fill="#14202E" font-weight="800">数字：仅高或低</text>
  <text x="340" y="40" font-size="15" fill="#14202E" font-weight="800">模拟：介于两者之间的任何东西</text>
  <line x1="40" y1="170" x2="290" y2="170" stroke="#8A7F68" stroke-width="1"/><line x1="340" y1="170" x2="600" y2="170" stroke="#8A7F68" stroke-width="1"/>
  <text x="34" y="74" font-size="11" text-anchor="end" fill="#4A5A6E">5 V</text><text x="34" y="174" font-size="11" text-anchor="end" fill="#4A5A6E">0 V</text>
  <polyline points="40,170 80,170 80,70 140,70 140,170 170,170 170,70 250,70 250,170 290,170" fill="none" stroke="#E2483D" stroke-width="3"/>
  <path d="M340 150 C 380 60, 420 60, 450 110 S 520 180, 560 90 L 600 80" fill="none" stroke="#0E7C86" stroke-width="3"/>
  <text x="165" y="198" font-size="12" text-anchor="middle" fill="#4A5A6E">digitalRead() → 高/低</text>
  <text x="470" y="198" font-size="12" text-anchor="middle" fill="#4A5A6E">AnalogRead() → 0 … 1023</text>
</svg>

## 数字：高和低

数字引脚可以是 **输出** 或一个 **输入**.

- 作为一个 **输出**, `digitalWrite(pin, HIGH)` 将 5 V 施加到其上并 `digitalWrite(pin, LOW)` 置 0 V。就是这样 [眨](/learn/blink-an-led/) 开关 LED。
- 作为一个 **输入**, `digitalRead(pin)` 查看引脚上的电压。 ATmega328P 计算以上所有内容 **3 V** 为 HIGH 且低于以下值 **1.5 V** 为低。在这两者之间，答案是无法保证的——所以请在一端保持清晰的信号。

这是我们的按钮项目的核心：

```cpp
int now = digitalRead(BUTTON);
digitalWrite(LED, now);
```

当您按下按钮时，该按钮会将 5 V 连接到引脚 2，因此 `digitalRead` 给出高电平，LED 复制它。当您放手时，10 kΩ 电阻器会将引脚拉至 0 V — 否则它会 *漂浮* （看 [上拉和下拉电阻](/learn/pull-up-pull-down-resistors/)).

## 模拟：0 至 1023

UNO 有一个小型测量电路，称为 **ADC** （模数转换器）。这是 **10位**，这意味着它将 0–5 V 分成 2^⁰ = **1024步**，编号为 0 到 1023。

| A0 上的电压 | `analogRead(A0)` 给出 |
|---|---|
| 0 V | 0 |
| 1.25 V | 约 256 |
| 2.5 V | 约 512 |
| 3.75 V | 约 767 |
| 5 V | 1023 |

每一步为 5V ÷ 1024 ≈ **4.9毫伏** （毫伏）。要将读数转换回伏特，请乘以 5 再除以 1023 — 这正是我们的恒温器项目所做的：

```cpp
float volts = analogRead(SENSOR) * 5.0 / 1023.0;
float celsius = (volts - 0.5) * 100.0;
```

> **提示：** 写 `5.0` 和 `1023.0`， 不是 `5` 和 `1023`。仅使用整数时，除法会丢弃小数，大多数情况下会得到 0。

Knob 项目以相同的方式读取电位计并打印数字，因此您可以在转动时看到它从 0 移动到 1023：

```cpp
int reading = analogRead(KNOB);                // 0 … 1023
int brightness = map(reading, 0, 1023, 0, 255); // 0 … 255
```

`map()` 将一个范围重新调整为另一个范围 - 这里从输入的 0–1023 到 0–255 `analogWrite()` 想要。

::: 3d knob "拖动旋钮并在串口监视器中观察 AnalogRead() 从 0 到 1023 的计数"

## 哪些 UNO 引脚有何用途

| 引脚 | 数字输入/输出 | 模拟输入 | 笔记 |
|---|---|---|---|
| D0, D1 | 是的 | 不 | 还有 USB 串行链路 — 使用串行时避免使用它们 |
| D2–D13 | 是的 | 不 | D3、D5、D6、D9、D10、D11 也做 PWM (~) |
| A0–A5 | 是（如引脚 14–19） | **是的** | 唯一可以测量电压的引脚 |

因此：按钮几乎可以安装在任何引脚上，但旋钮或光传感器除外 **必须** 继续 A0–A5。如果用完，A 引脚也可以用作普通数字引脚 - `digitalWrite(A0, HIGH)` 很好。

## AnalogWrite() 怎么样？

这个名字有点误导。 UNO 无法输出真实的中间电压。 `analogWrite()` 非常快地打开和关闭引脚（**PWM**）这样一个LED *看起来* 半亮或电机以半速运行。只适用于六 **~** 引脚。阅读全文 [脉宽调制解释](/learn/pwm-explained-analogwrite/).

| | 读 | 写 |
|---|---|---|
| 数字的 | `digitalRead()` → 高/低 | `digitalWrite()` → 5 V / 0 V |
| 模拟 | `analogRead()` → 0–1023 (A0–A5) | `analogWrite()` → 0–255 PWM（~ 引脚） |

## 自测题

::: quiz
? AnalogRead() 在 Arduino UNO 上返回什么范围的数字？
- 0 至 1023 *
- 0 至 255
- 0 到 5
= UNO 的 ADC 为 10 位：1024 步，编号为 0 到 1023。
? 哪些引脚可以使用 AnalogRead() 测量电压？
- A0至A5 *
- 任何标记的引脚~
- D0至D13
= 仅模拟输入引脚 A0–A5 连接到 ADC。
? AnalogRead(A0) 给出 512。A0 上的电压大约是多少？
- 2.5 V *
- 5 V
- 0.5 V
= 512 是 1023 的一半，所以大约是 5 V 的一半。
:::

## 常见问题

### Arduino 上的模拟引脚和数字引脚有什么区别？
数字引脚只能识别两种状态：高电平 (5 V) 和低电平 (0 V)。模拟引脚 A0–A5 还可以测量 0 到 5 V 之间的任何电压，以 0 到 1023 之间的数字表示。

### 我可以将模拟引脚用作数字引脚吗？
是的。 A0–A5 的工作方式与数字引脚完全相同（它们在芯片内部编号为 14–19）： `pinMode(A0, OUTPUT)` 和 `digitalWrite(A0, HIGH)` 两者都有效。

### 为什么analogRead给出1023而不是1024？
因为计数是从 0 开始的。10 位转换器有 1024 个不同的值，它们的编号为 0、1、2 … 1023。

### 当没有连接任何设备时，为什么我的 AnalogRead 值会跳跃？
未连接的引脚是 *漂浮的*：它会拾取来自您的手和附近电线的噪音。正确连接传感器，并为每个输入提供通向 5 V 或 GND 的清晰路径。
