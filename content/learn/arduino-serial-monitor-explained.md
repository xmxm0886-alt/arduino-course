---
title: Arduino 串口监视器解释 — Serial.print、波特率和输入
description: Arduino 串口监视器的工作原理：Serial.begin(9600)、print 与 println、读取您键入的内容并使用它快速查找错误。尝试一下现场的 3D 效果。
lead: 串口监视器是 Arduino 的声音。它让开发板告诉你它在做什么，并让你反驳。这也是找出项目失败原因的最快方法。
kind: guide
level: Beginner
order: 7
image: knob-hero.jpg
imageAlt: 带有电位计的 Arduino UNO，将其读数打印到串口监视器
og: arduino-serial-monitor-explained-og.jpg
date: 2026-10-29
related: [arduino-code-basics-setup-loop, potentiometer-arduino, meet-the-arduino-uno-board, measure-distance-hc-sr04]
---
# Arduino 串口监视器

## 简短的回答

这 **串口监视器** 是一个窗口，显示 Arduino 通过 USB 电缆发送的文本。您只需要三行：

```cpp
void setup() {
  Serial.begin(9600);              // 以 9600 波特率打开串口
  Serial.println("Hello from the UNO!");
}

void loop() {
}
```

`Serial.begin(9600)` 打开连接； `Serial.println()` 发送一行文本。打开串口监视器（在 Arduino IDE 中：右上角的放大镜按钮，或者 **工具 → 串口监视器**），将其设置为 **9600波特率**，然后出现该消息。

## “串行”和“波特”是什么意思

**串行** 意味着这些位沿着一根电线一个接一个地传输，就像人们排成一排穿过一扇门一样。在 UNO 上，该线是引脚 **D0（RX，接收）** 和 **D1（TX，发送）**，板上的一个小芯片变成了 USB。

这 **波特率** 是速度： **9600波特率** 是每秒 9600 位——大约每秒 960 个字母。这对于消息和传感器读数来说已经足够了。

| 波特 | 每秒大约有多少个字符 |
|---|---|
| 9600 | 960 |
| 57600 | 5760 |
| 115200 | 11 520 |

> **警告：** 中的数字 `Serial.begin()` 以及串口监视器中选择的编号 **必须匹配**。如果他们不这样做，你会看到类似的乱码 `ÿ⸮⸮x⸮`.

## print 与 println

- **`Serial.print(x)`** 发送 `x` 并保持在同一条线上。
- **`Serial.println(x)`** 发送 `x` 然后开始新的一行。

将它们混合起来，由几块组成一条整齐的线条。这是来自我们的 Knob 项目：

```cpp
Serial.print("knob ");
Serial.print(reading);
Serial.print("  ->  LED ");
Serial.println(brightness);
```

它打印像这样的行 `knob 512  ->  LED 127`。您可以打印带引号、整数和小数的文本。 `Serial.print(celsius, 1)` 打印小数点后一位数字 - Thermostat 项目使用它来显示 `24.3 C  fan off`.

::: 3d knob "按“运行”并转动旋钮：每个读数都出现在串口监视器中"

## 用它来查找错误

串口监视器是初学者最好的调试工具。当某事不起作用时， **打印开发板认为正在发生的事情**:

- **代码还在运行吗？** 打印 `"setup done"` 结束时 `setup()`。如果您从未看到它，则说明板未运行您的程序。
- **传感器读数是多少？** 打印原始数字。如果光传感器总是显示0或1023，则接线错误，而不是代码错误。
- **哪条路做了 `if` 去？** 在每个分支内打印： `Serial.println("dark");` / `Serial.println("bright");`.
- **按钮变了吗？** 仅在值更改时打印，例如我们的 Push-a-button 项目：

```cpp
int now = digitalRead(BUTTON);
digitalWrite(LED, now);
if (now != was) {         // 仅在状态变化时输出
  Serial.println(now == HIGH ? "pressed" : "released");
  was = now;
}
```

> **提示：** 添加一个短 `delay(100)` （或更多）到打印的循环。如果没有它，主板每秒会打印数千行，并且窗口滚动得太快而无法阅读。

## 读取您输入的内容

串口监视器有两种工作方式：在顶部的框中键入内容，按“发送”（或 Enter）键，文本就会发送到板上。 `Serial.available()` 告诉你有多少个角色已经到达； `Serial.read()` 需要其中之一。

这是一个小程序，可将电路板的 LED 与字母切换 **1** 和 **0**:

```cpp
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Send 1 for on, 0 for off");
}

void loop() {
  if (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '1') {
      digitalWrite(LED_BUILTIN, HIGH);
      Serial.println("LED on");
    }
    if (c == '0') {
      digitalWrite(LED_BUILTIN, LOW);
      Serial.println("LED off");
    }
  }
}
```

您输入的每个字符都会单独到达，包括不可见的字符 **换行符** 在线的末尾 - 这就是我们检查的原因 `'1'` 和 `'0'` 并忽略其他一切。读取一个整数，例如 `120`， 使用 `Serial.parseInt()`.

> **试一试：** 在我们的 3D 实验台中，打开 [构建台](/#/build)，粘贴此程序，按“运行”，然后在串口监视器的 *发送文本到黑板* 盒子。它在末尾发送一个换行符，就像 Arduino IDE 一样。

## 串行绘图仪

Arduino IDE 还有一个 **串行绘图仪** (**工具 → 串行绘图仪**）。它会绘制您打印的数字的实时图表，每行一个。打印传感器读数 `Serial.println(reading);` 并将其视为波浪——非常适合旋钮、光传感器和距离传感器。

## 常见错误

- **什么也没有出现。** 你忘了 `Serial.begin(9600);` 在 `setup()`，或监视器已关闭，或选择了错误的端口。
- **胡言乱语。** 波特率不匹配。将两者都设置为 9600。
- **当电路使用引脚 0 和 1 时，上传失败。** 这些引脚是串行线。将零件移至引脚 2-13。
- **所有内容都打印在一条长线上。** 使用 `println`， 不是 `print`，对于最后一块。

## 自测题

::: quiz
? Serial.begin(9600) 是做什么的？
- 以每秒 9600 位的速度打开串口连接 *
- 等待 9600 毫秒
- 打印数字 9600
= 开始串口通信；串口监视器还必须设置为 9600 波特。
? Serial.print 和 Serial.println 有什么区别？
- println 在文本后开始一个新行 *
- print 比 println 快
- println 只打印数字
= 打印保持在同一行； println 结束该行。
? 串口监视器显示奇怪的符号。最可能的原因是什么？
- 波特率不匹配 *
- LED 朝后
- USB 线太长
= 在 Serial.begin() 和监视器中设置相同的速度。
:::

## 常见问题

### 为什么我的 Arduino 串口监视器没有显示任何内容？
检查四件事： `Serial.begin(9600)` 是在 `setup()`，显示器的波特率为9600，在工具→端口下选择正确的COM端口，你的代码实际上达到了 `Serial.print` 线。

### 我应该为 Arduino 使用什么波特率？
9600 是经典选择，几乎适用于每个初学者项目。当您快速打印大量数据时，请使用 115200。只需确保程序和显示器使用相同的值即可。

### 使用串口监视器时可以使用引脚 0 和 1 吗？
最好不要。在 UNO 上，引脚 0 (RX) 和 1 (TX) 承载 USB 串行数据，因此它们上的部件可能会阻止上传和乱码消息。

### Serial.print 会减慢我的 Arduino 速度吗？
一点。在 9600 波特率下，每个字符发送大约需要 1 毫秒，如果发送缓冲区已满， `Serial.print` 等待。减少打印频率，或使用更快的波特率。
