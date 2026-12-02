---
title: Arduino map() 和 constrain() — 将任何读数转换为您需要的范围
description: Arduino map() 如何重新调整传感器读数（0–1023 到 0–255、0–180°、0–100 %）、其中的公式、向下舍入的原因以及何时添加 constrain()。
lead: 旋钮提供 0 到 1023。LED 需要 0 到 255，舵机需要 0 到 180，屏幕需要 0 到 100%。一行代码可以在它们之间进行转换，一旦你看到里面的算术，你就不会再感到惊讶了。
kind: guide
level: Beginner
order: 13
image: knob-hero.jpg
imageAlt: 带有电位计的 Arduino UNO 通过 map() 对 LED 进行调光
og: arduino-map-constrain-function-og.jpg
date: 2026-11-07
related: [potentiometer-arduino, digital-vs-analog-arduino, pwm-explained-analogwrite, plant-watering-monitor-soil-sensor-oled]
---
# 映射（）和约束（）

## 简短的回答

**`map(value, fromLow, fromHigh, toLow, toHigh)`** 获取一个范围中的数字并返回另一范围中的匹配数字。

```cpp
int brightness = map(reading, 0, 1023, 0, 255);
```

如果 `reading` 已过半（约 512）， `brightness` 也到了一半（127）。 **`constrain(x, low, high)`** 然后将数字保持在限制范围内，因此稍微超出范围的读数永远不会给出愚蠢的结果。

## 为什么你需要它

UNO 上的每个输入和输出都有自己的“范围”：

| 事物 | 范围 |
|---|---|
| `analogRead()` （旋钮、光传感器、土壤传感器） | 0 … 1023 |
| `analogWrite()` （LED亮度、电机转速） | 0 … 255 |
| `servo.write()` （角度） | 0 … 180 |
| 屏幕上的百分比 | 0 … 100 |

要让旋钮控制舵机，您需要将 1023 变为 180，将 512 变为 90，将 0 保持为 0。这正是 `map()` 做。

## 里面的公式

`map()` 是学校数学中的一行：

**结果 = (值 − fromLow) × (toHigh − toLow) ÷ (fromHigh − fromLow) + toLow**

让我们尝试一下 `map(512, 0, 1023, 0, 180)`:

| 步 | 算术 | 结果 |
|---|---|---|
| 距离旧范围有多远？ | 512 − 0 | 512 |
| 将其拉伸至新尺寸 | 512 × 180 | 92,160 |
| 除以旧尺寸 | 92,160 ÷ 1023 | 90（整数） |
| 迈向新的开始 | 90 + 0 | **90°** |

旋钮的一半就是舵机摆动的一半。 ✅

## 示例 1：旋钮使 LED 变暗

这是我们的代码 [旋钮项目](/learn/potentiometer-arduino/):

```cpp
int reading = analogRead(KNOB);                 // 0 … 1023
int brightness = map(reading, 0, 1023, 0, 255); // 0 … 255
analogWrite(LED, brightness);
```

`analogWrite()` 只能理解0到255，所以没有 `map()` 读数 1023 太大了。 （您还会看到一个快速快捷方式是 `reading / 4`，几乎是一样的。）

::: 3d knob "转动旋钮：map()将0-1023变成亮度0-255"

## 示例 2：范围可以向后运行

`map()` 不关心范围的走向。我们的 [夜灯](/learn/night-light-ldr-arduino/) 想要 LED **天黑时更亮**:

```cpp
analogWrite(LED, map(light, 0, DARK, 255, 30));
```

什么时候 `light` 为 0（漆黑），结果为 255，全亮度。什么时候 `light` 达到 `DARK` (400)，结果是 30，柔和的光芒。 “to”范围只是向下。

这 [土壤传感器](/learn/capacitive-soil-moisture-sensor/) 对“from”范围做同样的事情：湿润的土壤读取 *降低* （水中约260，干燥空气中约520），因此植物监测器使用 `map(raw, DRY, WET, 0, 100)` 和 `DRY = 520` 和 `WET = 260`.

## constrain()：将其保持在行内

`map()` 做 **不是** 停在范围的末端。如果土壤比您的“干”读数更干燥，例如 560，那么：

`map(560, 520, 260, 0, 100)` = **−15 %**

屏幕上的负百分比看起来很破碎。 `constrain()` 修正：

```cpp
int percent = constrain(map(raw, DRY, WET, 0, 100), 0, 100);
```

| `constrain(x, 0, 100)` 与 x = | 给出 |
|---|---|
| −15 | 0 |
| 42 | 42 |
| 118 | 100 |

这正是我们的路线 [植物浇水监测器](/learn/plant-watering-monitor-soil-sensor-oled/)。使用 `constrain()` 每当传感器的实际读数可能超过您测量的数字时。

## 问题：仅限整数

`map()` 与 **整数** (`long` 整数）。它截掉任何分数；它不圆。

- `map(1, 0, 10, 0, 3)` 给出 **0**，不是 0.3。
- `map(5, 0, 10, 0, 3)` 给出 **1**，不是 1.5。

对于 LED 亮度或伺服角度来说这很好。如果您需要小数，例如读数中的伏特，请使用以下命令进行数学计算 `float` 你自己：

```cpp
float volts = analogRead(A0) * 5.0 / 1023.0;   // 0.00 … 5.00 V
```

> **警告：** 绝不让 `fromLow` 平等的 `fromHigh`。该公式除以它们的差，除以零会产生垃圾。

## 常见错误

- **输出方向错误。** “从”或“到”范围是颠倒的。交换一个范围内的两个数字。
- **价值超出了极限。** `map()` 并不限制其结果。把它包起来 `constrain()`.
- **小数消失。** `map()` 仅是整数。使用 `float` 伏特和温度的数学。
- **舵机末端抖动。** 您的旋钮可能永远不会精确达到 0 或 1023。在 [串口监视器](/learn/arduino-serial-monitor-explained/) 并使用这些数字。

## 自测题

::: quiz
? map(1023, 0, 1023, 0, 255) 给出了什么？
- 255 *
- 1023
- 4
= 旧范围的顶部成为新范围的顶部。
? 土壤传感器读数为 560，但您的范围是 520 → 260。 constrain(map(560, 520, 260, 0, 100), 0, 100) 给出什么？
- 0 *
- −15
- 100
= 单独的map()给出-15； constrain() 将其保持在下限 0。
? map(5, 0, 10, 0, 3) 返回什么？
- 1 *
- 1.5
- 2
= map() 使用整数并去掉分数：15 ÷ 10 = 1。
:::

## 常见问题

### Arduino map() 可以处理小数吗？
不。 `map()` 使用整数并删除小数点后的任何内容。对于小数，请自己编写公式 `float` 变量。

### map() 可以反转范围吗？
是的。将数字按相反顺序排列，例如 `map(x, 0, 1023, 255, 0)`，大的输入给出小的输出。

### 为什么我的 map() 结果大于范围？
`map()` 不限制其输出。如果输入超出 `fromLow`–`fromHigh`，输出超出 `toLow`–`toHigh`。使用 `constrain()` 围绕它。

### map() 和 constrain() 有什么区别？
`map()` 将数字从一种比例转换为另一种比例。 `constrain()` 不转换任何东西；它只会将数字限制为最小值和最大值。它们经常一起使用。

## 下一步

构建 [旋钮项目](/learn/potentiometer-arduino/) 查看 `map()` 住，然后尝试 [植物浇水监测器](/learn/plant-watering-monitor-soil-sensor-oled/)，它使用 `map()` 和 `constrain()` 一起。
