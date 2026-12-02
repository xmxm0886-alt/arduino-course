---
title: PWM 解释 — Arduino AnalogWrite、占空比和 ~ 引脚
description: PWM 的解释很简单：占空比意味着什么，analogWrite 0–255 如何调暗 LED 并设置电机速度，以及哪些 UNO 引脚可以执行此操作（3、5、6、9、10、11）。
lead: Arduino 引脚只能完全打开或完全关闭，但它可以平稳地调暗 LED 并以半速运行电机。诀窍是切换速度快于你的眼睛跟不上的速度。这是它的工作原理。
kind: guide
level: Beginner
order: 6
image: rgb-hero.jpg
imageAlt: Arduino UNO 在具有三个 PWM 引脚的 RGB LED 上混合颜色
og: pwm-explained-analogwrite-og.jpg
date: 2026-10-29
related: [digital-vs-analog-arduino, rgb-led-arduino, dc-motor-transistor-arduino, potentiometer-arduino]
---
# 脉宽调制解释

## 简短的回答

**PWM（脉宽调制）** 切换引脚 **开关速度非常快** — 大多数 UNO 引脚上每秒大约 490 次。它所占用的时间份额称为 **占空比**。 LED 在 25% 的时间内亮起时看起来大约亮四分之一；电机获得四分之一的推力。

在 Arduino 上你可以使用它 **`analogWrite(pin, value)`**， 在哪里 `value` 来自 **0** （始终关闭）至 **255** （始终开启）。它仅适用于标记的引脚 **~**: **3、5、6、9、10 和 11** 关于联合国组织。

## 一张图片中的占空比

<svg viewBox="0 0 640 250" role="img" aria-label="图表：占空比为 25%、50% 和 100% 的三个 PWM 信号以及 AnalogWrite 值 64、128 和 255" style="width:100%;height:auto;max-width:640px;display:block;margin:1rem auto;font-family:inherit">
  <rect x="10" y="10" width="620" height="230" rx="14" fill="#F8F4EB" stroke="#D8CFBC"/>
  <g font-size="13" fill="#14202E" font-weight="800">
    <text x="30" y="58">25 %</text><text x="30" y="128">50 %</text><text x="30" y="198">100 %</text>
  </g>
  <g font-size="12" fill="#4A5A6E">
    <text x="30" y="74">值 64</text><text x="30" y="144">值 128</text><text x="30" y="214">值 255</text>
  </g>
  <polyline points="110,75 110,40 170,40 170,75 290,75 290,40 350,40 350,75 470,75 470,40 530,40 530,75 600,75" fill="none" stroke="#E2483D" stroke-width="3"/>
  <polyline points="110,145 110,110 230,110 230,145 350,145 350,110 470,110 470,145 600,145" fill="none" stroke="#E2483D" stroke-width="3"/>
  <polyline points="110,215 110,180 600,180" fill="none" stroke="#E2483D" stroke-width="3"/>
  <text x="600" y="34" font-size="11" text-anchor="end" fill="#0E7C86" font-weight="800">平均值 ≈ 1.25 V</text>
  <text x="600" y="104" font-size="11" text-anchor="end" fill="#0E7C86" font-weight="800">平均值 ≈ 2.5V</text>
  <text x="600" y="174" font-size="11" text-anchor="end" fill="#0E7C86" font-weight="800">5 V</text>
</svg>

该引脚始终为 5 V 或 0 V。变化的是 **多长时间** 每个脉冲持续 — *宽度* 脉，故名。平均电压为：

**平均值 = 5 V × 值 ÷ 255**

| `analogWrite` 价值 | 工作周期 | 平均电压 | LED 看起来…… |
|---|---|---|---|
| 0 | 0 % | 0 V | 离开 |
| 64 | 25 % | ≈ 1.25 V | 暗淡 |
| 128 | 50 % | ≈ 2.5 V | 中等的 |
| 191 | 75 % | ≈ 3.75 V | 明亮的 |
| 255 | 100 % | 5 V | 满的 |

为什么是255？ UNO 的 PWM 为 **8位**：2⁸ = 256 级，编号为 0 到 255。

## 为什么有效：你的眼睛和马达都很慢

在每秒 490 个脉冲的情况下，每个开关周期大约需要 2 毫秒。您的眼睛看不到那么快的闪烁，因此它会平均光线：短脉冲看起来暗淡，长脉冲看起来明亮。电机的速度甚至更慢——它的旋转质量使推力平稳到稳定的速度。

> **你知道吗？** 引脚 5 和 6 以约 980 Hz 的频率运行 PWM，速度是引脚 3、9、10 和 11（约 490 Hz）的两倍。对于 LED 和电机来说，这没有什么区别。

## 哪些引脚可以做PWM

| UNO 引脚 | 脉宽调制（~）？ |
|---|---|
| 3, 5, 6, 9, 10, 11 | **是的** |
| 0, 1, 2, 4, 7, 8, 12, 13 | 否 — 仅完全打开或关闭 |
| A0–A5 | 不 |

看板子：PWM引脚有一点 **~** 印在他们的号码旁边。如果你 `analogWrite()` 一个非 PWM 引脚，它只会在值 128 及以上时打开，在低于 128 时关闭 - 无调光。请参阅 [UNO 引脚排列](/learn/arduino-uno-pinout-explained/) 对于每个引脚。

## 示例 1：使用旋钮调暗 LED

我们的旋钮项目读取电位计并设置引脚 9（a ~ 引脚）上的 LED 亮度：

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

`analogRead()` 给出 0–1023 但是 `analogWrite()` 想要 0–255，所以 `map()` 它们之间进行转换。这 [RGB LED 项目](/learn/rgb-led-arduino/) 同时使用三个 PWM 引脚（9、10、11）来混合任何颜色。

::: 3d knob "转动旋钮：亮度值从0到255，LED跟随"

## 示例 2：电机的速度

引脚无法直接为电机供电——它需要数百毫安。在我们的电机项目中，TIP120 晶体管完成繁重的工作，引脚 6 上的 PWM 可以快速打开和关闭它：

```cpp
for (int speed = 0; speed <= 255; speed += 15) {
  analogWrite(MOTOR, speed);
  Serial.print("speed ");
  Serial.println(speed);
  delay(150);
}
```

风扇逐渐加速。在我们的 3D 实验台中，小型电机全速消耗约 0.5 A 的电流，并且其速度遵循平均电流 - 因此 `analogWrite(6, 128)` 给出大约一半的速度。读 [带晶体管的直流电机](/learn/dc-motor-transistor-arduino/) 用于接线。

> **警告：** PWM 控制速度，而不是方向。要使电机反向运转，您需要 H 桥驱动芯片。

## 常见的 PWM 错误

- **使用不带 ~ 的引脚。** LED 只亮或灭。将其移至 3、5、6、9、10 或 11。
- **值超过 255。** `analogWrite(9, 1023)` 并不意味着“完整”——使用 `map()` 或除以 4。
- **舵机和音调。** 伺服库和 `tone()` 也使用芯片的定时器，因此某些引脚上的 PWM 在运行时可能会停止工作（使用伺服器，引脚 9 和 10）。

## 自测题

::: quiz
? AnalogWrite(9, 128) 的作用是什么？
- 大约一半的时间打开引脚 9 *
- 在引脚 9 上施加 128 V 电压
- 读取引脚 9 并给出 128
= 255 个中的 128 个占空比约为 50%，平均约为 2.5 V。
? 这些 UNO 引脚中哪些可以进行 PWM？
- 9 *
- 13
- 7
= PWM 引脚为 3、5、6、9、10 和 11，用 ~ 标记。
? 为什么快速闪烁的 LED 看起来很暗而不是闪烁？
- 眼睛对变化速度快于跟随速度的光线进行平均 *
- LED 获得较低的电压
- 电阻存储光
= 该引脚始终为 5 V 或 0 V；我们的眼睛对脉冲进行平均。
:::

## 常见问题

### AnalogWrite是真正的模拟输出吗？
否。UNO 没有真正的模拟输出： `analogWrite()` 产生快速 PWM 方波。对于以较低电压工作的 LED 和电机；如果需要平滑的电压，请添加电阻和电容滤波器。

### Arduino 的 PWM 频率是多少？
在 UNO 上，引脚 3、9、10 和 11 上约为 490 Hz，引脚 5 和 6 上约为 980 Hz。

### 为什么我的 LED 无法使用 AnalogWrite 变暗？
它可能位于没有 ~ 标记的引脚上。将其移至引脚 3、5、6、9、10 或 11 — 并更改代码中的数字。

### 我可以使用 PWM 来控制电机速度吗？
是的，但绝不是直接从引脚。使用晶体管（如 TIP120）或电机驱动器，并在电机上跨接一个二极管，并通过电阻器将 PWM 发送到晶体管的基极。
