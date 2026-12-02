---
title: 电压、电流和电阻——适合 Arduino 初学者的欧姆定律
description: 用水管解释电压、电流和电阻，然后针对 Arduino 上的真实 LED 和电阻器得出欧姆定律 (V = I × R)。尝试一下现场的 3D 效果。
lead: 三个词可以解释您将构建的每个电路。想象一下管道中的水，学习一个微小的公式，您就可以自己计算出适合任何 LED 的电阻器。
kind: guide
level: Beginner
order: 4
image: blink-hero.jpg
imageAlt: 带有红色 LED 和 220 欧姆电阻的 Arduino UNO，该电路根据本指南中的欧姆定律计算得出
og: voltage-current-resistance-ohms-law-og.jpg
date: 2026-10-29
related: [what-is-a-resistor, blink-an-led, resistor-color-code, short-circuits-how-not-to-burn-your-arduino]
---
# 电压、电流和电阻

## 简短的回答

- **电压（V，伏特）** 是 *推* — 电力的推动力有多大。
- **电流（I，安培）** 是 *流动* — 每秒有多少电流通过电线。
- **电阻（R、欧姆、Ω）** 是 *缩小* — 零件阻碍流动的程度。

他们通过以下方式联系在一起 **欧姆定律**:

**V = I × R** ——或者，转身， **I = V ÷ R** 和 **R = V ÷ I**.

## 水的比喻

想象一下屋顶上的水箱、管道和水龙头。

<svg viewBox="0 0 640 260" role="img" aria-label="图示：水箱中的电压为电压，管道中的流量为电流，管道的狭窄部分为电阻" style="width:100%;height:auto;max-width:640px;display:block;margin:1rem auto;font-family:inherit">
  <rect x="10" y="10" width="620" height="240" rx="14" fill="#F8F4EB" stroke="#D8CFBC"/>
  <rect x="40" y="40" width="110" height="120" rx="8" fill="#FFFFFF" stroke="#4A5A6E" stroke-width="2"/>
  <rect x="42" y="70" width="106" height="88" rx="6" fill="#2563EB" opacity="0.75"/>
  <text x="95" y="185" font-size="15" text-anchor="middle" fill="#14202E" font-weight="800">电压</text>
  <text x="95" y="203" font-size="12" text-anchor="middle" fill="#4A5A6E">水有多高</text>
  <rect x="150" y="135" width="160" height="20" fill="#2563EB" opacity="0.75"/>
  <rect x="310" y="141" width="90" height="8" fill="#2563EB" opacity="0.75"/>
  <rect x="400" y="135" width="190" height="20" fill="#2563EB" opacity="0.75"/>
  <line x1="150" y1="133" x2="310" y2="133" stroke="#4A5A6E" stroke-width="2"/><line x1="150" y1="157" x2="310" y2="157" stroke="#4A5A6E" stroke-width="2"/>
  <line x1="310" y1="139" x2="400" y2="139" stroke="#E2483D" stroke-width="3"/><line x1="310" y1="151" x2="400" y2="151" stroke="#E2483D" stroke-width="3"/>
  <line x1="400" y1="133" x2="590" y2="133" stroke="#4A5A6E" stroke-width="2"/><line x1="400" y1="157" x2="590" y2="157" stroke="#4A5A6E" stroke-width="2"/>
  <text x="230" y="120" font-size="15" text-anchor="middle" fill="#14202E" font-weight="800">当前 →</text>
  <text x="230" y="185" font-size="12" text-anchor="middle" fill="#4A5A6E">有多少水流</text>
  <text x="355" y="120" font-size="15" text-anchor="middle" fill="#E2483D" font-weight="800">反抗</text>
  <text x="355" y="185" font-size="12" text-anchor="middle" fill="#4A5A6E">管道的狭窄部分</text>
  <text x="320" y="234" font-size="13" text-anchor="middle" fill="#0E7C86" font-weight="800">水箱越高→流量越大·管道越窄→流量越小</text>
</svg>

- 这 **水的高度** 水箱里是 **电压**。更高的坦克推得更猛烈。
- 这 **流动的水量** 通过管道是 **当前的**.
- A **狭窄部分** 管道的一个 **反抗**。它减慢了流速。

升高水箱（更高的电压）和更多的水流。使管道更窄（更多欧姆）和更少的水流。这就是欧姆定律。

> **你知道吗？** 电流需要一个完整的循环。水会从切开的管道中流出；电力就停止了。这就是为什么每个电路都从一个引脚开始，经过各个部件，然后返回到 **GND** （接地，0V）。

## 您将在 Arduino 中遇到的单元

| 数量 | 象征 | 单元 | 典型的 Arduino 值 |
|---|---|---|---|
| 电压 | V | 伏特（V） | 5 V 来自引脚或 5V 引脚，3.3 V 来自 3.3V 引脚 |
| 当前的 | I | 放大器（A） | LED：10–20 mA；引脚限制：40 mA |
| 反抗 | R | 欧姆（Ω） | LED 为 220 Ω，按钮为 10 kΩ |

**1毫安** （毫安）= 0.001 A，因此 20 mA = 0.02 A。 **1 kΩ** （千欧姆）= 1000 Ω，因此 10 kΩ = 10 000 Ω。

## 工作示例：LED 电阻

LED 不是普通电阻器：它“消耗”固定电压，称为其 **正向电压**，并让尽可能多的电流通过。所以我们在环路中放置一个电阻来设置电流。以下是我们 3D 实验台使用的正向电压：

| LED颜色 | 正向电压 |
|---|---|
| 红色的 | 1.9 V |
| 黄色的 | 2.0 V |
| 绿色的 | 2.1 V |
| 蓝色、白色 | 3.0 V |

**5 V 引脚上的红色 LED 带有 220 Ω 电阻** （闪烁项目）：

| 步 | 在职的 | 结果 |
|---|---|---|
| 留给电阻的电压 | 5 V − 1.9 V | 3.1 V |
| 电流（I = V ÷ R） | 3.1 V ÷ 220 Ω | ≈ 0.014 A = **14毫安** |

14 mA 明亮且安全：LED 可以满足约 20 mA 的电流，而引脚的限制为 40 mA。

**自己选择电阻。** 假设您想要通过一个约 15 mA **蓝色的** 引领：

| 步 | 在职的 | 结果 |
|---|---|---|
| 留给电阻的电压 | 5 V − 3.0 V | 2.0 V |
| 电阻（R = V ÷ I） | 2.0 V ÷ 0.015 A | ≈ 133 Ω |
| 最接近的共同值（圆 **向上**) | — | **150 Ω** |

总是圆的 **向上** 到您拥有的下一个值 - 调暗一点就可以了，电流太大则不行。 220 Ω 也可以工作并提供约 9 mA 的电流。

**如果忘记电阻怎么办？** 那么几乎没有什么可以限制电流。在我们实验室的模型中，只剩下引脚自身的电阻（约 25 Ω）和 LED 电阻（约 15 Ω）：(5 − 1.9) V ÷ 40 Ω ≈ **78毫安**。我们的实验室会在超过 50 mA 的电流下烧毁 LED，因此它会爆裂。

::: 3d blink "引脚 13 上有红色 LED 和 220 Ω 电阻 — 按“运行”并观察电流"

## 功率：电阻器变热的原因

功率是指零件每秒转化为热（或光）的能量： **P = V × I**，单位为瓦 (W)。上面的 220 Ω 电阻器：3.1 V × 0.014 A ≈ 0.044 W。普通小电阻器的额定值为 1/4 W (0.25 W)，因此可以保持凉爽。 5 V 和 0.5 A 的电机使用 2.5 W — 远远超过引脚所能提供的功率，这就是电机需要晶体管的原因（请参阅 [直流电机项目](/learn/dc-motor-transistor-arduino/)).

## 自测题

::: quiz
? 用水来比喻，水流是什么？
- 有多少水流过管道 *
- 水箱有多高
- 管道有多窄
= 电流就是流量；电压是推力（水箱高度）；阻力是收窄。
? 电阻器两端电压为 3 V，电流为 0.01 A。它的电阻是多少？
- 300 Ω *
- 30 Ω
- 0.03 Ω
= R = V ÷ I = 3 ÷ 0.01 = 300 Ω.
? 您计算出 LED 的电阻为 133 Ω。您应该使用哪个电阻？
- 150 Ω，下一个值 *
- 100 Ω，下一个值
- 根本没有电阻
= 总结：略小的电流总是安全的。
:::

## 常见问题

### 简单来说，欧姆定律是什么？
通过某个部件的电流等于其两端的电压除以其电阻：I = V ÷ R。电压加倍，电流加倍；电阻加倍，电流减半。

### 为什么 Arduino 的 LED 需要一个电阻？
LED 一旦点亮就几乎没有电阻，因此它本身会吸收过多的电流并烧毁，并可能损坏引脚。该电阻器将电流限制在安全的 10–20 mA。

### Arduino 引脚可以提供多少毫安电流？
ATmega328P 的绝对限制是每个引脚 40 mA，大约 20 mA 是一个舒适的工作值。任何更大的东西——电机、LED 灯条——都需要晶体管或单独的电源。

### 更高的电压比更高的电流更危险吗？
造成损坏的是电流，但较高的电压会在相同的电阻上推动更多的电流。 Arduino 的 5 V 电压触摸无害；市电不是——切勿将 Arduino 项目连接到它。
