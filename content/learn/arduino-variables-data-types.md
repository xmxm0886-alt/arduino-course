---
title: Arduino 变量和数据类型 - int、long、float、bool、解释
description: 适合初学者的 Arduino 变量：int、long、unsigned long、float、byte、bool 和 char，它们在 UNO 上的范围、溢出、整数除法、const 和作用域。
lead: 变量是一个保存数字的命名框。在 Arduino UNO 上，盒子的大小比在计算机上更重要，并且选择错误的盒子是所有“我的代码做了一些奇怪的事情”问题的一半原因。
kind: guide
level: Beginner
order: 14
image: board-hero.jpg
imageAlt: 3D Arduino UNO 板，中间存储变量的 ATmega328P 芯片
og: arduino-variables-data-types-og.jpg
date: 2026-11-07
related: [arduino-code-basics-setup-loop, millis-vs-delay-arduino, arduino-map-constrain-function, arduino-serial-monitor-explained]
---
# Arduino 变量和数据类型

## 简短的回答

A **多变的** 是保存值的内存块的名称。你可以通过写它来制作一个 **类型**， 它是 **姓名**，和（通常）一个起始值：

```cpp
int count = 0;
```

这 **类型** 表示盒子适合什么样的值以及它可以达到多大。在 UNO 上，您最需要的是 **`int`** 对于 ±32,767 以内的整数， **`unsigned long`** 时间从 `millis()`, **`float`** 对于带小数的数字，以及 **`bool`** 对于真/假。

## 类型，在一张表中

UNO 的芯片（ATmega328P）是一个 **8位** 微控制器仅 **2 KB** 变量的内存。所以它的类型比笔记本电脑上的要小：

| 类型 | 尺寸 | 持有 | 用它来 |
|---|---|---|---|
| `bool` | 1字节 | `true` 或者 `false` | 开/关，按下/未按下 |
| `byte` | 1字节 | 0 … 255 | `analogWrite()` 值，小计数器 |
| `char` | 1字节 | 一个字母，比如 `'A'` | 文本，一次一个字符 |
| `int` | 2字节 | −32,768 … 32,767 | 引脚、读数、大多数数字 |
| `unsigned int` | 2字节 | 0 … 65,535 | 永远不会为负的计数 |
| `long` | 4字节 | 约±21亿 | 大数字，距离以 µs 为单位 |
| `unsigned long` | 4字节 | 0 … 4,294,967,295 | **次从 `millis()`** |
| `float` | 4字节 | 小数，大约 6-7 位 | 伏特、温度 |

> **你知道吗？** 在UNO上， `double` 完全一样 `float`：4个字节，约7位数字。在笔记本电脑上， `int` 是 4 个字节；在 UNO 上只有 2。仅出于这个原因，从 PC 程序复制的代码就可能会被破坏。

## 溢出：当盒子太小时

如果一个数字增长超过其类型的顶部，它不会停止。它 **环绕** 到底部，就像汽车的里程表：

```cpp
int x = 32767;
x = x + 1;
Serial.println(x);   // 输出 -32768！
```

这在两个经典的地方吸引了人们：

- **计时器。** `int t = millis();` 32.7 秒后中断，因为 `millis()` 已超过 32,767。使用 `unsigned long` （看 [毫秒（）与延迟（）](/learn/millis-vs-delay-arduino/)).
- **乘法。** `int area = 200 * 200;` 应该是 40,000，但这对于一个 `int`，UNO 给出 -25,536。写 `long area = 200L * 200;` （这 `L` 使数学发生在 `long`).

## 整数除法：缺少小数

当你除两个整数时，答案也是一个整数。分数是 **掉落**，不四舍五入：

| 代码 | 结果 |
|---|---|
| `7 / 2` | 3 |
| `1 / 3` | 0 |
| `7.0 / 2` | 3.5 |
| `analogRead(A0) * 5 / 1023` | 0 … 5，仅以整伏为单位 |
| `analogRead(A0) * 5.0 / 1023.0` | 0.00 … 5.00 V ✓ |

加上小数点 **一** 的数字（`5.0`）并且整个计算是在 `float`。我们的 [TMP36温度计](/learn/tmp36-temperature-sensor-explained/) 正是需要这个才能将读数转换为度数。

## const：永远不会改变的值

程序运行时，引脚号和设置永远不会改变。标记它们 **`const`**:

```cpp
const int LED = 13;
const int DARK = 400;   // 低于此阈值时视为黑暗
```

这有两件好事。你可以写 `LED` 到处都是而不是光秃秃的 `13`，因此更改引脚是一项编辑。如果你不小心写了 `LED = 5;` 之后，编译器会因错误而停止你。我们 3D 实验台的每个项目都是这样开始的。

## 变量所在的位置：作用域

变量的写入位置决定了谁可以看到它以及它的持续时间：

```cpp
int presses = 0;          // 全局变量：各函数均可访问，程序运行期间一直存在

void loop() {
  int reading = analogRead(A0);   // 局部变量：仅在 loop() 内可访问，每次循环都会重新创建
  if (reading > 500) presses = presses + 1;
}
```

- A **全球的** 变量（在任何函数之外）在循环之间保持其值 `loop()`。将其用于您计数或记住的事情。
- A **当地的** 变量（内部 `{ }`) 每次都是新鲜创建的。使用它来阅读您现在只需要的内容。

一个经典的错误：推杆 `int presses = 0;` *里面* `loop()`。它每回合都会重置为 0，因此计数永远不会增加。 （如果你想要一个能记住的局部变量，请写 `static int presses = 0;`.)

## 常见错误

- **次在 `int`.** 32.7 秒后，计时器出错。使用 `unsigned long` 对于任何来自 `millis()`.
- **小数消失。** `5 / 1023` 是 0。写 `5.0 / 1023.0`.
- **一个永远不会计数的计数器。** 里面声明了 `loop()` 并每回合重置。将其移至上方 `setup()`.
- **`=` 而不是 `==`.** `if (x = 5)` 将 x 设置为 5（并且始终为真）。为了比较，写 `if (x == 5)`.
- **大阵。** `int data[1000];` 占用了 2048 字节中的 2000 个字节，并且主板以奇怪的方式崩溃。使用 `byte` 如果值合适，或者存储较少。

## 自测题

::: quiz
? 在 UNO 上打印什么：int x = 32767; x = x + 1;
- -32768 *
- 32768
- 0
= UNO 上的 int 为 2 个字节，从顶部 (32,767) 绕行到底部 (−32,768)。
? 哪种类型应该保存 millis() 的值？
- 无符号长 *
- 整数
- 漂浮
= millis() 返回一个无符号长整型； int 在大约 33 秒后溢出。
? Arduino 代码中的 7 / 2 是什么？
- 3 *
- 3.5
- 4
= 两个整数相除会去掉分数。写 7.0 / 2 得到 3.5。
:::

## 常见问题

### Arduino 中 int 和 long 有什么区别？
在UNO上， `int` 是 2 个字节（−32,768 到 32,767）并且 `long` 为 4 字节（约 ±21 亿）。使用 `long` 当一个数字可以增长到超过 32,767 时，例如微秒 `pulseIn()` 或大乘法。

### 为什么我的 Arduino 变量会重置？
它可能是在里面声明的 `loop()`，因此每轮都会再次创建。在上面声明一下 `setup()` （全局），或添加 `static` 在它的前面。

### 我应该在 Arduino 上使用 float 还是 int？
使用 `int` （或者 `long`）只要整数足够：它们更快、更准确。使用 `float` 仅适用于实数小数，例如伏特或°C。 UNO 没有小数硬件，所以 `float` 数学比较慢。

### Arduino UNO 有多少内存用于变量？
2 KB（2048 字节）SRAM。 Arduino IDE 显示每次上传后全局变量的使用量。保留大表格的文本 `F("…")` 或者 `PROGMEM` 来保存它。

## 下一步

查看工作类型 [Arduino 代码基础知识：setup() 和loop()](/learn/arduino-code-basics-setup-loop/)，然后使用 `unsigned long` 真正在 [毫秒（）与延迟（）](/learn/millis-vs-delay-arduino/).
