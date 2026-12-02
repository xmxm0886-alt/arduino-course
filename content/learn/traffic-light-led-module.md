---
title: 带 Arduino 的交通灯 LED 模块：接线、引脚和代码
description: 交通灯 LED 模块说明：内置 220 Ω 电阻的红、黄、绿 LED、其 4 个引脚、接线和代码。尝试一下现场的 3D 效果。
lead: 一块小板上有三个 LED、三个电阻和一个接地引脚。连接四个跳线，您的 Arduino 就可以发出“开始”、“减速”和“停止”的指令——无需额外的零件。
kind: component
level: Beginner
order: 112
image: traffic-3d.jpg
imageAlt: 3D 实验台中显示的小型交通灯模块，带有红色、黄色和绿色 LED 以及四个引脚
og: traffic-part-og.jpg
date: 2026-10-29
parts: [uno, usb, breadboard, jumpers, traffic]
related: [arduino-parking-sensor, how-an-led-works, what-is-a-resistor, blink-an-led]
---
# 交通灯模块

## 它是什么

交通灯模块是一块小板，上面有 **红色的**, a **黄色的** 和一个 **绿色的** LED，每个都有其 **自带220Ω电阻** 已经焊接上了。它有四个引脚： **R**, **Y**, **G** 和 **GND**。将每种颜色连接到 Arduino 引脚，GND 到 GND，然后就完成了——没有松动的电阻，也不用想知道哪条腿长。

它非常适合交通灯（当然），但也适用于任何三级信号：电池满/半/低，距离远/近/停止，温度正常/温暖/热。 [以 3D 方式观看](/#/components/traffic).

## 它是如何运作的

每种颜色只是一个 LED 和一个电阻，从它的引脚到共享的 **GND**。当Arduino设置一个引脚时 **HIGH** (5 V)，电流流过该电阻和 LED，颜色亮起。 **LOW** (0 V) 然后它就变暗了。

电阻器设置电流。每种颜色需要稍微不同的电压来点亮（其 *正向电压*），其余 5 V 电压落在 220 Ω 电阻上：

| 颜色 | LED电压 | 左边为电阻 | 电流（÷220Ω） |
|---|---|---|---|
| 红色的 | 1.9 V | 3.1 V | 约 14 毫安 |
| 黄色的 | 2.0 V | 3.0 V | 约13.6毫安 |
| 绿色的 | 2.1 V | 2.9 V | 约13.2毫安 |

这三个引脚的电流均远低于 20 mA，因此您可以安全地同时点亮所有三个引脚。如果您对这个金额不熟悉，请阅读 [LED 的工作原理](/learn/how-an-led-works/) 和 [电阻器的作用是什么](/learn/what-is-a-resistor/).

> **你知道吗？** 由于三个LED共用一个GND引脚，这种模块是“共阴极”：HIGH表示亮。其他一些模块的接线方式相反，因此请务必检查。

## 引脚

| 别针 | 前往 | 它的作用 |
|---|---|---|
| R | 数字引脚（停车传感器中的 D4） | 红色 LED，高 = 亮 |
| Y | 数字引脚 (D3) | 黄色 LED，高 = 亮 |
| G | 数字引脚 (D2) | 绿色 LED，高 = 亮 |
| GND | GND | 三者共享回报 |

## 如何将其连接到 Arduino

在停车传感器项目中，模块位于面包板中，其四个腿分成四个条带：

1. **R** 条带 → **引脚 4**.
2. **Y** 条带 → **引脚 3**.
3. **G** 条带 → **引脚 2**.
4. **GND** 脱衣舞 → UNO 的 **GND**.

任何数字引脚都可以工作；您只需更改代码中的数字即可。无需额外的电阻——它们已经在板上了。

::: 3d parking "将障碍物拖近：绿色，然后黄色，然后红色"

## 示例代码

这是 [停车传感器](/learn/arduino-parking-sensor/) 程序。 HC-SR04 测量距离，模块显示您的距离：

```cpp
const int TRIG = 9, ECHO = 10;
const int RED = 4, YELLOW = 3, GREEN = 2;

long distanceCm() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long cm = distanceCm();
  digitalWrite(GREEN, cm > 30);
  digitalWrite(YELLOW, cm > 15 && cm <= 30);
  digitalWrite(RED, cm <= 15);
  Serial.print(cm);
  Serial.println(" cm");
  delay(80);
}
```

- **`const int RED = 4, YELLOW = 3, GREEN = 2;`** 命名三个引脚，因此代码的其余部分读起来就像一个句子。
- **`pinMode(..., OUTPUT)`** 对于每种颜色——Arduino 驱动它们。
- **`digitalWrite(GREEN, cm > 30);`** 这是一个巧妙的技巧：比较要么为真（1，高），要么为假（0，低），因此灯光只是跟随答案。
- **`cm > 15 && cm <= 30`** — `&&` 意思是“和”：黄色仅在 16 至 30 厘米之间。
- 对于任何距离，这三个条件之一都成立，因此只有一盏灯亮。

> **试一试：** 制作一个真正的交通灯：绿色 2 秒，黄色 0.8 秒，红色 2 秒，一遍又一遍， `digitalWrite` 和 `delay`。然后按 3D 实验台中的“播放”并检查您的时间。

## 常见错误

- **什么也没有亮。** GND 未连接。所有三种颜色都通过该一根引脚返回。
- **灯光颜色错误。** 两根信号线互换。将代码中的引脚编号与 R/Y/G 标签进行比较。
- **“为了安全”添加第二个电阻。** 它可以工作，但 LED 灯会变暗。 220 Ω 已经在板上了。
- **引脚保留为输入。** 忘记 `pinMode(..., OUTPUT)` LED 灯即使有也只能微弱地发光。

## 自测题

::: quiz
? 该模块需要额外的电阻吗？
- 不，每个 LED 已经有一个 220 Ω 电阻 *
- 是的，每种颜色一个 220 Ω
- 是的，GND 上有一个 10 kΩ
= 电阻器内置在模块板上。
? 红色 LED 从 5 V 引脚获取的电流大约是多少？
- 约14毫安 *
- 约220毫安
- 约1.9毫安
= (5 − 1.9) V ÷ 220 Ω ≈ 14 mA。
? What does digitalWrite(GREEN, cm > 30) do when cm is 50?
- Turns green on, because 50 > 30 is true (HIGH) *
- 绿色熄灭
- 将绿色亮度设置为 30
= 真正的比较计数为 1，即 HIGH。
:::

## 常见问题

### 我可以使用 PWM 调暗交通灯 LED 吗？
是的。将颜色连接到 ~ 引脚（3、5、6、9、10 或 11）并使用 `analogWrite(pin, 0–255)`。引脚 3 是 PWM 引脚，因此驻车传感器接线中的黄色已经褪色。

### 交通灯模块可以使用3.3V板吗？
通常是的，但调光器：3.3 V 时，仅为电阻器留下约 1.2-1.4 V，因此每个 LED 获得大约 6 mA 的电流。

### 我可以用松散的 LED 构建同样的东西吗？
当然：三个 LED、三个 220 Ω 电阻器和一个面包板。该模块仅节省了六个引脚和三个电阻。

## 使用地点

该模块是显示 [停车传感器](/learn/arduino-parking-sensor/)。要了解该项目的传感器部分，请阅读 [HC-SR04 引脚排列指南](/learn/hc-sr04-ultrasonic-sensor-pinout/).
