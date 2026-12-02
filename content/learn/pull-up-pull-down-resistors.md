---
title: Arduino 上的上拉和下拉电阻 — 以及 INPUT_PULLUP
description: 为什么按钮输入需要下拉或上拉电阻：浮动引脚、10 kΩ 下拉和 Arduino 内置 INPUT_PULLUP，附代码。尝试一下现场的 3D 效果。
lead: 你连接一个按钮，运行代码，LED 就会自动闪烁——即使没有人触摸任何东西。引脚悬空。一个 10 kΩ 电阻器（或代码中的一个字）可以很好地解决这个问题。
kind: guide
level: Beginner
order: 8
image: button-hero.jpg
imageAlt: 面包板上有一个 Arduino UNO，带有按钮、10 kΩ 下拉电阻和绿色 LED
og: pull-up-pull-down-resistors-og.jpg
date: 2026-10-29
related: [push-button-arduino, how-a-push-button-works, digital-vs-analog-arduino, what-is-a-resistor]
---
# 上拉和下拉电阻

## 简短的回答

连接到的输入引脚 **没有什么** 是 **漂浮的**：它会拾取电噪声并随机读取高电平和低电平。一个 **下拉电阻** （接地）或 **上拉电阻** （至 5 V）在未按下按钮时为引脚提供清晰的默认值。

- **下拉：** 从引脚到一个 10 kΩ 电阻 **GND** → 引脚读数 **LOW** 直到您按下；按钮将其连接至 5 V → **HIGH**.
- **引体向上：** 从引脚到一个电阻 **5 V** → 引脚读数 **HIGH** 直到您按下；按钮将其连接至 GND → **LOW**.

UNO 甚至内置了上拉电阻。用 `pinMode(pin, INPUT_PULLUP)` 并且您根本不需要额外的电阻。

## 针为什么会浮在水面上

输入引脚非常“轻”：它几乎不消耗电流，因此它只 *听* 到电压。将其连接至 5 V，读数为 HIGH；将其连接至 GND，读数为低电平。但按钮仅连接引脚 **当你按下它时**。当你松开手时，销钉就没有连接到任何东西——而没有连接到任何东西的电线就像一根微小的天线。你附近的手、墙上的电源线或隔壁的别针都可以推动它。

> **你知道吗？** 当您只需在电线附近挥动手时，浮动引脚甚至会发生变化。有些人认为他们的主板坏了——它只是漂浮着。

## 下拉菜单：我们的按钮项目是如何做到的

<svg viewBox="0 0 640 260" role="img" aria-label="图表：5 V 通过按钮到达引脚 2； 10 kΩ 电阻将引脚 2 连接到 GND" style="width:100%;height:auto;max-width:640px;display:block;margin:1rem auto;font-family:inherit">
  <rect x="10" y="10" width="620" height="240" rx="14" fill="#F8F4EB" stroke="#D8CFBC"/>
  <text x="80" y="50" font-size="15" text-anchor="middle" fill="#E2483D" font-weight="800">5 V</text>
  <line x1="80" y1="60" x2="80" y2="100" stroke="#14202E" stroke-width="3"/>
  <circle cx="80" cy="104" r="4" fill="#14202E"/><circle cx="80" cy="156" r="4" fill="#14202E"/>
  <line x1="80" y1="104" x2="104" y2="150" stroke="#14202E" stroke-width="3"/>
  <text x="112" y="134" font-size="13" fill="#4A5A6E">按钮</text>
  <line x1="80" y1="156" x2="80" y2="170" stroke="#14202E" stroke-width="3"/>
  <line x1="80" y1="170" x2="420" y2="170" stroke="#14202E" stroke-width="3"/>
  <circle cx="300" cy="170" r="5" fill="#14202E"/>
  <rect x="420" y="155" width="110" height="30" rx="6" fill="#0E7C86"/>
  <text x="475" y="175" font-size="14" text-anchor="middle" fill="#FFFFFF" font-weight="800">引脚 2</text>
  <line x1="300" y1="170" x2="300" y2="182" stroke="#14202E" stroke-width="3"/>
  <polyline points="300,182 290,186 310,192 290,198 310,204 290,210 300,214" fill="none" stroke="#14202E" stroke-width="3"/>
  <text x="320" y="204" font-size="13" fill="#4A5A6E">10 kΩ 下拉</text>
  <line x1="300" y1="214" x2="300" y2="224" stroke="#14202E" stroke-width="3"/>
  <line x1="284" y1="224" x2="316" y2="224" stroke="#2563EB" stroke-width="3"/><line x1="290" y1="230" x2="310" y2="230" stroke="#2563EB" stroke-width="3"/><line x1="296" y1="236" x2="304" y2="236" stroke="#2563EB" stroke-width="3"/>
  <text x="330" y="240" font-size="13" fill="#2563EB" font-weight="800">GND</text>
  <text x="200" y="60" font-size="13" fill="#14202E" font-weight="800">释放：电阻器将引脚 2 拉至 0 V → 低电平</text>
  <text x="200" y="82" font-size="13" fill="#14202E" font-weight="800">按下：按钮连接引脚 2 至 5 V → 高电平</text>
</svg>

在我们的 Push-a-button 项目中，按钮加入 **5 V 至引脚 2** 当你握住它时， **10kΩ电阻** 将引脚 2 连接到 **GND** 一直。代码很简单 `INPUT`:

```cpp
const int BUTTON = 2;
const int LED = 13;
int was = LOW;

void setup() {
  pinMode(BUTTON, INPUT);   // 10 kΩ 下拉电阻将引脚保持为低电平
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int now = digitalRead(BUTTON);
  digitalWrite(LED, now);
  if (now != was) {         // 仅在状态变化时输出
    Serial.println(now == HIGH ? "pressed" : "released");
    was = now;
  }
}
```

**发布：** 没有电流流过电阻器，因此引脚 2 处于 0 V → **LOW**.
**按下：** 引脚 2 直接连接至 5 V → **HIGH**。小电流也通过电阻流向 GND：

| | 在职的 | 结果 |
|---|---|---|
| 按下时通过下拉的电流 | 5 V ÷ 10 000 Ω | 0.5毫安 |

半毫安——没什么。这就是该值“大”的原因：大到足以几乎不浪费电流，小到足以消除噪声。

::: 3d button "按住按钮：引脚 2 变为高电平，LED 随之亮起；放开，下拉将其恢复为低电平"

> **警告：** 切勿用普通电线替换下拉装置。按下按钮会将 5 V 电压直接连接到 GND——短路。电阻器可以保证该路径的安全。

## INPUT_PULLUP：不需要电阻

ATmega328P 的每个引脚内部都有一个上拉电阻（介于 20 到 50 kΩ 之间 — 我们的 3D 实验台使用 35 kΩ）。将其打开 `INPUT_PULLUP`，然后将按钮连接到引脚和 **GND**。现在逻辑颠倒了： **低表示按下**.

```cpp
const int BUTTON = 2;
const int LED = 13;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);   // 内部上拉电阻使 2 号引脚保持高电平
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BUTTON) == LOW) {   // LOW = pressed
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
```

| | 下拉（我们的按钮项目） | 输入上拉 |
|---|---|---|
| 额外零件 | 10kΩ电阻 | 没有任何 |
| 按钮转到 | 5 V | GND |
| 未按下读取 | LOW | HIGH |
| 按下读取 | HIGH | LOW |

许多制造商更喜欢 INPUT_PULLUP：少一个零件和一根电线。下拉一开始更容易理解，因为按下=高。

> **试一试：** 在 3D 实验台中，打开按钮项目，删除 10 kΩ 电阻和 5 V 电线，将按钮从引脚 2 连接到 GND，然后更改 `INPUT` 到 `INPUT_PULLUP`。记得翻转逻辑。

## 您还能在哪里遇到拉电阻

- **光传感器和 FSR：** 10 kΩ电阻器中 [夜灯](/learn/night-light-ldr-arduino/) 完成类似的工作——与传感器一起形成一个 *分压器*.
- **I²C 显示器和传感器：** 两根 I²C 线需要上拉；大多数模块都带有它们。
- **复位引脚：** UNO 的 RESET 引脚有一个上拉电阻，因此只有当按钮将其拉至 GND 时，电路板才会复位。

## 自测题

::: quiz
? 浮动输入引脚读取什么？
- 随机高值和低值 *
- 始终处于低位
- 永远1023
= 在没有任何连接的情况下，它会接收噪音并可以读取任何内容。
? 使用 INPUT_PULLUP 和一个接地按钮，按下按钮时引脚会读取什么？
- LOW *
- HIGH
- 它漂浮着
= 内部电阻保持高电平；按下将其连接至 GND，因此读数为低电平。
? 为什么下拉通常是 10 kΩ 而不是 10 Ω？
- 当按下按钮时，较大的值几乎不会浪费电流 *
- 10 Ω 电阻不存在
- 它使 LED 更亮
= 5V ÷ 10kΩ 为 0.5mA； 5 V ÷ 10 Ω 就是 500 mA——短路。
:::

## 常见问题

### Arduino 上的按钮需要电阻吗？
是的，可以是外部下拉或上拉（通常值为 10 kΩ），也可以是内置下拉或上拉，通过 `pinMode(pin, INPUT_PULLUP)`。如果没有一根，销钉会漂浮并给出随机读数。

### 我应该使用什么值的上拉电阻？
10 kΩ 是按钮的标准选择。大约 4.7 kΩ 到 47 kΩ 之间的任何电阻都可以；值越小，抗噪声性能越好，但会浪费更多电流。

### INPUT_PULLUP 是否比外部电阻更好？
对于 Arduino 上的按钮，通常是的：它不需要额外的部件。请记住，逻辑是相反的——按下时读数为低。

### 为什么我的按钮会随机工作？
几乎总是浮动引脚：电阻器丢失，在面包板的错误条中，或者 `INPUT_PULLUP` 未设置。当按钮弹起时，检查引脚是否有通向 GND 或 5 V 的路径。
