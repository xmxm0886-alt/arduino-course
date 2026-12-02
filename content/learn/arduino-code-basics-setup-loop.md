---
title: Arduino 代码基础知识 — setup()、loop()、变量、if 和 for 解释
description: 从零开始学习Arduino代码：setup()和loop()、变量、pinMode、digitalWrite、延迟、注释、分号、if和for，以及真实的例子。尝试一下 3D 模式。
lead: 每个 Arduino 程序都有相同的简单形状。了解构成大多数初学者程序的十几个单词 - 以及为什么缺少分号是世界上最常见的错误。
kind: guide
level: Beginner
order: 3
image: blink-hero.jpg
imageAlt: Arduino UNO 闪烁红色 LED，运行本指南中解释的代码
og: arduino-code-basics-setup-loop-og.jpg
date: 2026-10-29
related: [what-is-arduino, blink-an-led, arduino-serial-monitor-explained, digital-vs-analog-arduino]
---
# Arduino 代码基础知识

## 简短的回答

Arduino 程序称为 **程序**。每个程序都有两个部分：

- **`setup()`** 运行 **一次**，当开发板通电或按复位键时。你在这里准备东西。
- **`loop()`** 运行 **一次又一次，永远**，设置后立即。您的项目的行为位于此处。

```cpp
void setup() {
  // 只运行一次
}

void loop() {
  // 循环运行
}
```

其他一切——变量， `if`, `for` - 进入这两个内部（或上方）。

## 你的第一个真正的程序，逐行绘制

这是我们 Blink 项目的代码。它每秒打开和关闭引脚 13：

```cpp
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(LED, HIGH);   // 引脚输出 5 V，电流通过，LED 点亮
  Serial.println("on");
  delay(1000);
  digitalWrite(LED, LOW);    // 引脚输出 0 V，没有电流，LED 熄灭
  Serial.println("off");
  delay(1000);
}
```

| 线 | 它的作用 |
|---|---|
| `const int LED = 13;` | 给数字 13 一个名字，所以代码读起来像英语 |
| `pinMode(LED, OUTPUT);` | 引脚 13 将 *驾驶* 一些东西（没读过） |
| `Serial.begin(9600);` | 打开 [串口监视器](/learn/arduino-serial-monitor-explained/) 9600 波特率 |
| `digitalWrite(LED, HIGH);` | 在引脚上施加 5 V 电压 |
| `digitalWrite(LED, LOW);` | 将 0 V 置于引脚上 |
| `delay(1000);` | 等待 1000 毫秒 = 1 秒 |

::: 3d blink "这个确切的代码，在模拟 UNO 上运行 - 按“运行”，然后尝试更改延迟"

## 变量：带有名称的框

A **多变的** 是一个保存值的命名框。你可以说出它拥有什么样的值，给它一个名称，以及（通常）一个起始值：

```cpp
int blinks = 0;          // 整数
float celsius = 22.5;    // 带小数的数值
bool fanOn = false;      // 真或假
const int BUTTON = 2;    // const：值保持不变
```

| 类型 | 持有 | 例子 |
|---|---|---|
| `int` | UNO 上的整数，-32768 到 32767 | `int speed = 120;` |
| `long` | 更大的整数 | `long echo = pulseIn(ECHO, HIGH);` |
| `float` | 小数 | `float volts = 2.5;` |
| `bool` | `true` 或者 `false` | `bool fanOn = false;` |

做了一个变量 **外部** `setup()` 和 `loop()` （在顶部）在循环之间保持其值。这就是开发板会议项目的计数方式： `blinks = blinks + 1;` 每轮加一。

## 您最常使用的三个命令

- **`pinMode(pin, mode)`** — 将 pin 设置为 `OUTPUT`, `INPUT` 或者 `INPUT_PULLUP`。调用它 `setup()`.
- **`digitalWrite(pin, value)`** — 设置输出引脚 `HIGH` （5V）或 `LOW` (0 V).
- **`delay(ms)`** ——停顿了那么多毫秒。 1000 毫秒 = 1 秒。在等待期间，开发板不做任何其他事情。

阅读的工作方式相同： `digitalRead(pin)` 给出 `HIGH` 或者 `LOW`， 和 `analogRead(A0)` 给出 0 到 1023 之间的数字（参见 [数字与模拟](/learn/digital-vs-analog-arduino/)).

## 注释和分号

- **评论** 是人类的笔记。开发板无视他们。 `//` 开始一行注释； `/* … */` 换行几行。
- **每个语句都以分号结尾 `;`** ——就像句子中的句号。打开块的行 `{` （喜欢 `void loop() {` 或者 `if (…) {`） 做 **不是** 买一个。

> **警告：** `expected ';' before …` 这是初学者最常看到的错误。编译器通常指向这一行 *后* 缺少分号的那一个——请排成一行。

大小写也很重要： `digitalwrite` 不是 `digitalWrite`， 和 `high` 不是 `HIGH`.

## 如果：做出决定

`if` 仅当条件为真时才运行块； `else` 当它不运行时运行。这是我们的夜灯项目：

```cpp
if (light < DARK) {
  // 环境越暗，小夜灯越亮
  analogWrite(LED, map(light, 0, DARK, 255, 30));
} else {
  analogWrite(LED, 0);
}
```

您可以使用的比较： `<` `>` `<=` `>=` `==` （等于）和 `!=` （不等于）。

> **提示：** `=` *商店* 一个值； `==` *比较* 两个值。写作 `if (x = 5)` 是一个经典的错误——它总是被认为是正确的。

## for：多次做某事

A `for` 循环在计数时重复一个块。它分为三个部分：从哪里开始、何时继续以及如何迈进。来自我们的电机项目：

```cpp
for (int speed = 0; speed <= 255; speed += 15) {
  analogWrite(MOTOR, speed);
  Serial.print("speed ");
  Serial.println(speed);
  delay(150);
}
```

读作：“开始 `speed` 为 0；尽管 `speed` 小于或等于255，运行该块；然后添加 15"。电机以 18 级加速。

## 功能：您自己的命令

您可以将行捆绑到您自己的命令中。 RGB 项目执行此操作，因此主要代码保持简短：

```cpp
void setColor(int r, int g, int b) {
  analogWrite(RED, r);
  analogWrite(GREEN, g);
  analogWrite(BLUE, b);
}
```

现在 `setColor(255, 0, 0);` 使红色。 `void` 意味着该函数没有返回任何内容。

## 自测题

::: quiz
? setup() 运行了多少次？
- 一次，当板启动或重置时 *
- 永远，一次又一次
- 每秒一次
= setup() 运行一次； Loop() 是永远重复的循环。
? 哪一行是正确的 Arduino 代码？
- 数字写入（13，高）； *
- 数字写入（13，高）
- 数字写入（13，高）
= 名称区分大小写，每个语句都以分号结尾。
? What does for (int i = 0; i < 3; i++) do?
- 运行该块 3 次，其中 i = 0, 1, 2 *
- 永远运行它的块
- 等待3秒
= i starts at 0, the block runs while i < 3, and i++ adds one each time.
:::

## 常见问题

### Arduino 中的设置和循环有什么区别？
`setup()` 在开始时运行一次 - 使用它 `pinMode()` 和 `Serial.begin()`. `loop()` 只要开发板有权力，就会不断地运行——把你的项目一直在做的事情放在那里。

### Arduino 程序可以在没有 Loop() 的情况下工作吗？
不，两者都有 `setup()` 和 `loop()` 必须存在，否则代码将无法编译。如果你没有什么可重复的，那就离开 `loop()` 空的： `void loop() {}`.

### 为什么我的 Arduino 代码显示“未在此范围内声明”？
您使用了编译器不知道的名称：通常是拼写错误（`led` 与 `LED`)、在另一个块内创建的变量，或者缺失的 `#include` 对于一个图书馆。检查拼写以及变量的创建位置。

### 延迟（）不好吗？
不是为了学习。但在一个 `delay()` 该板无法注意到按钮按下。较大的项目使用 `millis()` （自开始以来的时间）同时做几件事。
