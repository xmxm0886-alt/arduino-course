---
title: 带Arduino的SSD1306 OLED显示屏：I²C接线和绘图代码
description: 0.96" SSD1306 OLED 解释：通过两条 I²C 线实现 128 × 64 像素、A4/A5 接线、像素存储方式以及绘制文本和条形的代码。在 3D 模式下实时尝试。
lead: 只需两根数据线即可显示整个屏幕。 0.96 英寸的小型 OLED 显示屏可显示数字、文字、条形图和图片 - 非常适合为您的项目提供外观。以下是它的工作原理以及如何利用它进行绘制。
kind: component
level: Beginner
order: 117
image: oled-3d.jpg
imageAlt: 3D 实验台中显示的小型 0.96 英寸 OLED 显示模块，具有四个标记为 GND、VCC、SCL 和 SDA 的引脚
og: oled-part-og.jpg
date: 2026-10-29
parts: [uno, usb, jumpers, oled]
related: [plant-watering-monitor-soil-sensor-oled, capacitive-soil-moisture-sensor, digital-vs-analog-arduino, what-is-arduino]
---
# SSD1306 OLED显示屏

## 它是什么

这是一个小 **0.96英寸屏幕** 和 **128 × 64 像素**，由一个称为 **SSD1306**。每个像素都有自己的小光（这就是 OLED 的意思：有机 LED），因此没有背光 - 黑色才是真正的黑色，文本清晰明亮。

它与 Arduino 进行对话 **I²C**，一种发送数据的方法 **两根电线**。电源和接地总共有四个引脚。 [以 3D 方式观看](/#/components/oled).

## 它是如何运作的

### I²C：两根线，许多设备

I²C（即“I-squared-C”）使用一根线作为时钟， **SCL**，还有一个数据， **SDA**。电线上的每个设备都有一个 **地址**;该屏幕回答 **0x3C**。 Arduino 说“0x3C，听”，然后发送字节。在 UNO 上，I²C 位于固定引脚上： **SDA是A4** 和 **SCL是A5**.

### 记忆中的画面

屏幕保留图像 **1 KB** 内存大小：128 × 64 像素 ÷ 8 = 1024 字节。每个字节包含一列 **8像素** 彼此堆叠在一起，因此屏幕被分成 **8 个水平带** （称为 *页面*) 128 字节。

你的程序永远不会直接画在玻璃上。该库在 Arduino 的 RAM 中保留了该 1 KB 的副本，您可以将其绘制到该副本中，然后 **`display()` 发送整张图片** 一次性通过 I²C。我们的 3D 实验台逐字节模拟真实的 SSD1306 命令，因此 3D 屏幕准确显示您的代码发送的内容。

| | 数值 |
|---|---|
| 像素 | 128 × 64 |
| 记忆 | 1024字节（8页×128） |
| 文字大小为 1 | 6 × 8 像素一个字母：21 个字母 × 8 行 |
| 文字大小为 2 | 12×16像素：10个字母×4行 |
| I²C 地址 | 0x3C |

> **你知道吗？** 该 1 KB 副本使用 **一半** UNO 的 2 KB RAM。这就是为什么使用 OLED 的大型程序可能会突然耗尽内存。

## 引脚

| 别针 | 前往 | 它的作用 |
|---|---|---|
| GND | GND | 地面 |
| VCC | 5V | 电源（也可在 3.3 V 电压下工作） |
| SCL | A5 | I²C 时钟 |
| SDA | A4 | I²C 数据 |

## 如何将其连接到 Arduino

四根跳线，无面包板：

1. **接地 → 接地**
2. **VCC→5V**
3. **SCL → A5**
4. **SDA → A4**

> **警告：** 检查模块上打印的顺序 — 有些板将 VCC 放在第一位。如果接反，屏幕就会烧坏（在我们的 3D 实验台中，在现实生活中也经常如此）。

::: 3d plant "给植物浇水并观察 OLED 上的百分比和条形变化"

## 示例代码

从 [工厂监控器](/learn/plant-watering-monitor-soil-sensor-oled/)，它将土壤湿度显示为数字、条形图和情绪：

```cpp
#include <OLED.h>
OLED screen;
const int SENSOR = A0;
const int DRY = 520, WET = 260;   // 干燥空气和水中的读数

void setup() {
  screen.begin();
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(SENSOR);
  int percent = constrain(map(raw, DRY, WET, 0, 100), 0, 100);
  Serial.println(percent);

  screen.clearDisplay();
  screen.setTextSize(3);
  screen.setCursor(0, 0);
  screen.print(percent);
  screen.print("%");
  screen.drawRect(0, 28, 128, 10, WHITE);
  screen.fillRect(2, 30, percent * 124 / 100, 6, WHITE);
  screen.setTextSize(2);
  screen.setCursor(0, 46);
  if (percent < 30) screen.print("Water me!");
  else if (percent > 85) screen.print("Too wet!");
  else screen.print("Happy :)");
  screen.display();
  delay(500);
}
```

- **`#include <OLED.h>`** 和 **`OLED screen;`** — 我们 3D 实验台的小型 OLED 库。 **`screen.begin()`** 将屏幕设置在地址 0x3C 处。
- **`clearDisplay()`** 擦除 RAM 中的副本（尚未擦除玻璃）。
- **`setTextSize(3)`** 将字母设为 18 × 24 像素； **`setCursor(0, 0)`** 将下一个文本放在左上角。 x 向右移动，y 向右移动 **向下**.
- **`drawRect(0, 28, 128, 10, WHITE)`** 绘制轮廓：x、y、宽度、高度。 **`fillRect(...)`** 填满一个——这里是一个酒吧 `percent * 124 / 100` 像素长。
- **`display()`** 发送完成的图片。忘记它，屏幕就永远不会改变。

> **提示：** 在真实的板上，安装 **阿达水果 SSD1306** 图书馆。它的绘图函数具有相同的名称（`clearDisplay`, `setTextSize`, `setCursor`, `print`, `drawRect`, `fillRect`, `display`）；只是开始不同： `Adafruit_SSD1306 screen(128, 64, &Wire, -1);`， 然后 `screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);` 和 `screen.setTextColor(WHITE);`.

## 常见错误

- **屏幕保持黑色。** 不 `display()` 调用、SDA 和SCL 交换、或者地址错误。大多数 0.96" 模块使用 0x3C；少数使用 0x3D。
- **旧文本仍然存在。** 称呼 `clearDisplay()` 在绘制新的框架之前，或者在旧的框架上绘制新的框架。
- **文字超出边缘。** 尺寸为 2 时，一行只能容纳 10 个字母；其余部分换行到下一行。
- **其他引脚上的 SDA/SCL。** 在 UNO 上，I²C 仅位于 A4 和 A5 上（也复制到 AREF 旁边的两个引脚）。

## 自测题

::: quiz
? OLED 的 SDA 线连接到哪个 UNO 引脚？
- A4 *
- A5
- 引脚 13
= 在UNO上，SDA是A4，SCL是A5。
? 您绘制了文本，但屏幕没有变化。缺什么？
- 展示（） *
- 清除显示()
- 设置文本大小()
= 绘图发生在 RAM 中； display() 将图片发送到屏幕。
? 一张128×64的图片需要多少字节？
- 1024 *
- 8192
- 128
= 128 × 64 像素 ÷ 每字节 8 像素 = 1024 字节。
:::

## 常见问题

### SSD1306 OLED 的 I²C 地址是多少？
几乎总是 **0x3C**。有些模块使用0x3D（通常在背面标记“0x7A/0x78”，这是相同的地址，写法不同）。 I²C 扫描仪程序可以肯定地告诉您。

### 我可以将 OLED 与其他 I²C 传感器一起使用吗？
是的。 I²C 是共享总线：多个设备挂在相同的 SDA 和 SCL 线上，每个设备都有自己的地址。

### 为什么我的 OLED 显示屏是上下颠倒的？
可通过命令翻转屏幕；图书馆提供 `setRotation(2)` (Adafruit) 将其旋转 180°。

## 使用地点

OLED是OLED的脸面 [工厂监控器](/learn/plant-watering-monitor-soil-sensor-oled/)，连同 [电容式土壤湿度传感器](/learn/capacitive-soil-moisture-sensor/).
