---
title: Arduino millis() 与delay() — 一次做两件事，不停顿
description: 为什么delay()会冻结您的Arduino，millis()如何工作，以及让一个程序同时闪烁、读取按钮和发出蜂鸣声的无延迟闪烁模式。
lead: Delay() 是每个人首先要学习的东西，也是第一个遇到问题的东西。在等待期间，您的 Arduino 无法看到按钮或读取传感器。 millis() 解决了这个问题，并且该模式只需要四行。
kind: guide
level: Beginner
order: 12
image: blink-hero.jpg
imageAlt: Arduino UNO 在面包板上闪烁红色 LED
og: millis-vs-delay-arduino-og.jpg
date: 2026-11-07
related: [arduino-code-basics-setup-loop, blink-an-led, push-button-arduino, arduino-variables-data-types]
---
# 毫秒（）与延迟（）

## 简短的回答

**`delay(ms)`** 使整个程序停止那么多毫秒。没有其他的运行。 **`millis()`** 不会阻止任何事情：它只是告诉你 **自开发板启动以来已经过去了多少毫秒**。你每次都检查时钟 `loop()`，并且仅在经过足够的时间后才采取行动。

使用 `delay()` 用于微小测试。使用 `millis()` 当你的程序需要完成时 **同时做两件事**，就像 LED 闪烁一样 *和* 注意一个按钮。

## 延迟()的问题

这是来自的 Blink 程序 [我们的第一个项目](/learn/blink-an-led/):

```cpp
void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

花费的差不多 **所有的时间都在等待**。每转一圈 `loop()` 需要 2 秒，其中只有几微秒是真正的工作。现在向其添加一个按钮：

```cpp
void loop() {
  if (digitalRead(2) == LOW) Serial.println("pressed!");
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
```

按钮已读取 **每 2 秒一次**。当板子在里面时快速按下它 `delay()` 媒体根本就没有注意到。这就是为什么游戏、机器人或警报器都是用 `delay()` 感觉缓慢且“聋”。

| | `delay(1000)` | `millis()` |
|---|---|---|
| 它的作用 | 等待 1 秒，不执行任何操作 | 返回自开始以来的时间，以毫秒为单位 |
| 程序的其余部分是否可以运行？ | **不** | **是的** |
| 适合 | 快速测试，短暂暂停 | 任何有不止一份工作的事情 |

## millis() 的工作原理

在 UNO 的芯片内部，计时器一直在滴答作响，即使在代码运行时也是如此。 `millis()` 读到：

- 重置后立即 `millis()` 是关于 **0**;
- 1秒后，大约 **1000**;
- 1分钟后，大约 **60000**.

它返回一个 **`unsigned long`**，从 0 到 4,294,967,295 的整数。这足够大了 **约49.7天**。然后它会翻转到 0 并重新开始。 （更多关于为什么这不是问题的信息请参见下文。）

> **提示：** 始终将时间存储在 `unsigned long`。一个 `int` UNO 停在 32,767，仅 32.7 秒 `millis()`。看 [变量和数据类型](/learn/arduino-variables-data-types/).

## 模式：不延迟地闪烁

想想厨房定时器。你不能盯着烤箱看20分钟。你看看时钟，做其他事情，并时常检查： *“距离我开始已经过去20分钟了吗？”*

```cpp
const int LED = 13;
const unsigned long EVERY = 1000;   // 两次状态切换之间的毫秒数
unsigned long last = 0;             // LED 上一次切换状态的时间
bool on = false;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  if (millis() - last >= EVERY) {   // 是否已过 1 秒？
    last = millis();                // 记录本次切换的时间
    on = !on;                       // flip
    digitalWrite(LED, on);
  }
  // 程序无需等待，loop() 中的其他代码每秒可运行数千次
}
```

逐行：

- **`unsigned long last = 0;`** 记得 *什么时候* 我们最后完成了这项工作。
- **`millis() - last >= EVERY`** 问道：“从那以后多久了？”并将其与 1000 毫秒进行比较。
- **`last = millis();`** 再次启动计时器。
- **`on = !on;`** 翻转 `true` 到 `false` 然后回来； `digitalWrite(LED, on)` 将其写入引脚。

LED 与以前一样闪烁，但是 `loop()` 永远不会停止。现在它每秒运行数万次，大多数情况下它只是检查时钟并继续前进。

## 同时做两份工作

现在给每项工作 **它自己的** `last` 变量及其自己的区间：

```cpp
const int LED = 13, BUTTON = 2;
unsigned long ledAt = 0, printAt = 0;
bool on = false;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);   // 按下时为低电平
  Serial.begin(9600);
}

void loop() {
  // 任务 1：每 500 毫秒切换 LED
  if (millis() - ledAt >= 500) {
    ledAt = millis();
    on = !on;
    digitalWrite(LED, on);
  }
  // 任务 2：每 2 秒输出时间
  if (millis() - printAt >= 2000) {
    printAt = millis();
    Serial.print("running for ");
    Serial.print(millis() / 1000);
    Serial.println(" s");
  }
  // 任务 3：持续检查按钮状态
  if (digitalRead(BUTTON) == LOW) Serial.println("pressed!");
}
```

每个 `if` 是一个自己的小时钟。您可以根据需要添加任意数量。这就是实际项目的工作方式：机器人读取其传感器、驱动其电机并闪烁状态灯，所有这些都是“同时”进行的。

> **你知道吗？** 我们的 [强度测试仪项目](/learn/force-sensor-strength-tester-arduino/) 使用这个精确的想法可以在其指针上保持最佳读数 1.5 秒而不停止： `millis() - bestAt > 1500`.

::: 3d strength "按下垫：针保持最佳状态 1.5 秒，用 millis() 计时"

## 49天展期不是问题

约49.7天后 `millis()` 从 4,294,967,295 回到 0。许多初学者担心 `millis() - last` 然后变为负值。事实并非如此。因为这两个数字都是 `unsigned long`，减法 **也环绕** 并且仍然给出了正确的答案。

| `last` | `millis()` | `millis() - last` |
|---|---|---|
| 4,294,967,000 | 4,294,967,200 | 200 |
| 4,294,967,000 | 104（翻转后） | **400** ✓ |

规则： **总是写 `millis() - last >= interval`**。从来不写 `millis() >= last + interval`;该版本在翻转时中断。

## 常见错误

- **将时间存储在 `int`.** 它在 32.7 秒后溢出，并且你的计时器变得奇怪。使用 `unsigned long`.
- **遗忘 `last = millis();`.** 这 `if` 每一次都成真，工作就会不间断地进行。
- **长时间搅拌 `delay()`.** 一 `delay(2000)` 任何地方每个计时器都会停止 2 秒。删除它，或者把它也变成一个计时器。
- **使用 `millis()` 时间很短。** 对于微秒（如 HC-SR04 的 10 µs 脉冲）使用 `micros()` 或者 `delayMicroseconds()`.

## 自测题

::: quiz
? millis() 返回什么？
- 自开发板启动以来的毫秒数 *
- 一天中的时间
- 最后一次delay()花了多长时间
= millis()在复位时从0开始计数，大约每秒1000次。
? 为什么在延迟（1000）的程序中按钮感觉“聋”？
- 开发板陷入等待状态，无法读取引脚 *
- 延迟（）关闭引脚
- 按钮需要一个电阻
= 在delay()期间，程序中没有其他任何东西运行，因此短按可能会发生并在看不见的情况下结束。
? 哪种变量类型应该保存 millis() 的时间？
- 无符号长 *
- 整数
- 字节
= UNO 上的 int 停止于 32,767（大约 33 秒）； unsigned long 持续约 49.7 天。
:::

## 常见问题

### millis()比delay()更准确吗？
两者都使用相同的计时器，因此它们同样准确：与主板的 16 MHz 时钟完全相同，在 UNO 上每小时可能会漂移几秒。对于真实时钟，请添加 RTC 模块。不同之处在于 `millis()` 让其他代码随着时间的流逝而运行。

### 49 天后 millis() 会发生什么？
它会翻转到 0。如果你总是与 `millis() - last >= interval` 使用 `unsigned long` 变量，您的计时器在翻转期间继续工作。

### 我可以在同一个程序中使用delay()和millis()吗？
是的，短暂的延迟（几毫秒）就可以了。但一个长 `delay()` 阻止一切，包括你的 `millis()` 计时器，因此请保持较短的时间。

### millis() 和 micros() 有什么区别？
`micros()` 计算微秒（百万分之一秒）并在大约 70 分钟后翻转。在 UNO 上，它以 4 µs 的步长移动。在非常短的时间内使用它。

## 下一步

将按钮定时器置于工作状态 [按钮项目](/learn/push-button-arduino/)，然后了解原因 `unsigned long` 事关 [Arduino 变量和数据类型](/learn/arduino-variables-data-types/).
