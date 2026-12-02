---
title: 什么是电位器？旋钮如何与 Arduino 对话
description: 电位计的内部工作原理、它的三个支脚的作用以及analogRead() 如何将旋钮变为 0-1023 来调暗 LED。尝试一下 3D 现场直播。$
lead: 音量旋钮、调光器、玩具车的油门——它们都是电位器。这是为您的 Arduino 提供您用手选择的编号的最简单方法，它教会了您将使用的一半传感器背后的想法。
kind: component
level: Beginner
order: 104
image: pot-3d.jpg
imageAlt: 3D 10 kΩ 旋转电位器，带有旋钮和三个连续的腿
og: pot-part-og.jpg
date: 2026-10-29
parts: [pot, uno, breadboard, led, resistor-220, jumpers]
related: [potentiometer-arduino, digital-vs-analog-arduino, pwm-explained-analogwrite, voltage-current-resistance-ohms-law]
---
# 什么是电位器？

## 它是什么

A **电位器** （简称“pot”）是一个电阻器 **滑动接触** 您可以通过转动旋钮来移动。它有三条腿。放 **5 V 和 GND 在两个外腿上**，以及 **中腿** - 这 *雨刮器* — 给出介于两者之间的任何电压，具体取决于旋钮的位置。读取模拟引脚上的电压，您的 Arduino 就会知道旋钮的位置。 [以 3D 方式观看](/#/components/pot).

## 内部如何运作

内部是电阻材料制成的弯曲轨道， **10 kΩ** 从一端到另一端，连接到两个外腿。当您转动旋钮时，连接到中腿的小金属刷会沿着轨道滑动（大约 **270°**).

刷子将轨道分成两部分，它们一起形成一个 **分压器**：雨刷器获得与其沿轨道距离相匹配的 5 V 电压。

| 旋钮位置 | 雨刷电压 | `analogRead()` | LED 亮度（`map` 至 0–255) |
|---|---|---|---|
| 一直到GND端 | 0 V | 0 | 0（关闭） |
| 四分之一 | 1.25 V | 约 256 | 约 63 |
| 半 | 2.5 V | 约 512 | 约 127 |
| 一直到5V端 | 5 V | 1023 | 255（已满） |

整个走线始终位于 5V 和 GND 之间，因此始终有小电流流过：5V ÷ 10,000 Ω = **0.5毫安**。这是很小的——即使你一直转动旋钮也是安全的。

## 引脚

| 别针 | 它的作用 |
|---|---|
| 外腿1 | 5V |
| 中腿（雨刮器） | 您设置的电压 - 模拟引脚，例如A0 |
| 外腿2 | GND |

哪个外脚接 5V，哪个外脚接 GND 仅决定方向：交换它们并右转会使数字向下而不是向上。

| 规格 | 数值 |
|---|---|
| 反抗 | 10 kΩ |
| 转动 | 270° |

## 如何将其连接到 Arduino

这是接线的 [电位器项目](/learn/potentiometer-arduino/):

1. 将锅推入面包板，每条腿各成一排。
2. **5V** → 第一个外腿。
3. 这 **中腿** → **A0**.
4. 另一条外腿 → **GND**.
5. 查看结果： **引脚 9** （a ~ PWM 引脚）→ 黄色 LED 的长脚、短脚 → 220 Ω 电阻 → GND。

## 示例代码

旋钮项目的具体代码：

```cpp
const int KNOB = A0;
const int LED = 9;   // 带 ~ 的引脚支持 PWM 调光

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(KNOB);                // 0 … 1023
  int brightness = map(reading, 0, 1023, 0, 255); // 0 … 255
  analogWrite(LED, brightness);
  Serial.print("knob ");
  Serial.print(reading);
  Serial.print("  ->  LED ");
  Serial.println(brightness);
  delay(100);
}
```

- **`analogRead(KNOB)`** 测量雨刮器的电压并给出 0 (0 V) 至 1023 (5 V)。
- **`map(reading, 0, 1023, 0, 255)`** 范围为一的尺度 `analogWrite()` 想要。
- **`analogWrite(LED, brightness)`** 使用 PWM 调暗 LED — 读取 [脉宽调制解释](/learn/pwm-explained-analogwrite/).

::: 3d knob "在 3D 中拖动旋钮：A0 上的读数和 LED 的亮度如下"

> **试一试：** 在 3D 实验台中，在旋钮的数字框中键入 512，并检查 LED 的亮度是否约为一半。

## 常见错误

- **中间脚接 5V 或 GND。** 读数停留在 1023 或 0。抽头必须连接到模拟引脚。
- **读取数字引脚。** `analogRead()` 仅适用于 A0–A5。
- **在引脚上调光，无需〜。** `analogWrite()` 引脚 7 或 13 上的仅完全打开或关闭。使用 3、5、6、9、10 或 11。
- **数字跳跃一两个。** 正常——微小的噪音。忽略微小的变化，或者对几个读数进行平均。

## 自测题

::: quiz
? 电位计的哪一条腿连接到模拟引脚？
- 一条外腿
- 中腿（雨刮器） *
- 任何一条腿
= 外脚接5V和GND；雨刮器给出两者之间的电压。
? 擦拭器电压为 2.5 V。analogRead() 提供什么信息？
- 255
- 512 *
- 2500
= 0–5 V 变为 0–1023，因此 5 V 的一半约为 1023 的一半。
? 为什么旋钮代码使用map()？
- AnalogRead() 给出 0–1023，但 AnalogWrite() 需要 0–255 *
- 使 LED 闪烁
- 将伏特转换为欧姆
= map() 将一个数字范围缩放到另一个数字范围。
:::

## 常见问题

### 电位器在 Arduino 项目中起什么作用？
它将旋钮位置转换为 0 至 5 V 之间的电压。 `analogRead()` 将其转换为 0-1023，您可以使用它来设置亮度、速度、角度或阈值。

### Arduino 应该使用什么值的电位器？
10 kΩ 是标准选择。大约 1 kΩ 到 100 kΩ 之间的任何电阻都可以；非常小的值会浪费电流，而非常大的值会产生噪音较大的读数。

### 为什么我的电位器只能转半圈，或者跳动？
通常是面包板上的支脚松动，或者刮擦器连接到外部引脚。将所有三个支脚用力推入，并检查中间的支脚是否到达 A0。

### 电位器和可变电阻一样吗？
几乎。电位器有三个引脚并给出电压；如果仅使用雨刮器和一个外腿，它就成为可变电阻器（有时称为变阻器）。

## 使用地点

将其放入 [电位器项目](/learn/potentiometer-arduino/)，然后看到相同的分隔线想法与光一起工作 [夜灯](/learn/night-light-ldr-arduino/).
