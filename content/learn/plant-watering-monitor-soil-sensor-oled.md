---
title: 使用 Arduino 的植物浇水监控器 — 土壤传感器和 OLED 屏幕
description: 构建智能植物监视器：电容式土壤湿度传感器、map() 到百分比，以及显示条形图和情绪的 128×64 I²C OLED。尝试一下现场的 3D 效果。
lead: 你的植物无法告诉你它渴了，但你的 Arduino 可以。土壤传感器测量花盆的湿润程度，小屏幕显示湿度、条形图和情绪：“给我浇水！”、“快乐:)”或“太湿了！”。
kind: project
project: plant
number: 14
level: Intermediate
build: 20 分钟
order: 14
image: plant-hero.jpg
imageAlt: Arduino UNO，在花盆中配有电容式土壤湿度传感器和显示湿度百分比的 OLED 屏幕
og: plant-og.jpg
date: 2026-10-29
parts: [uno, usb, soil, oled, jumpers]
related: [capacitive-soil-moisture-sensor, ssd1306-oled-display-arduino, digital-vs-analog-arduino, arduino-thermostat-tmp36-fan]
---
# 智能工厂

## 你将构建什么

土壤传感器位于花盆中。 Arduino 每秒读取两次，将读数转换为 **水分百分比从 0 到 100 %**，并将其绘制在一个小 OLED 屏幕上：大数字的数字、填满的条形和一条消息。它要求低于 30% **“给我浇水！”**，超过 85% 会发出警告 **“太湿了！”**，其间是 **“快乐的 ：）”**.

农场、温室和智能花园在更大范围内使用相同的想法——通常在土壤干燥时自动打开水泵。

## 它是如何运作的

### 电容式土壤传感器

A **电容式** 土壤传感器土壤中没有裸露的金属。它的叶片是一个电容器：它附近的水会改变它可以容纳的电荷量，板上的一个小电路将其转化为电容器上的电压。 **AOUT** 别针。这个规则很容易记住： **土壤越湿=电压越低**.

| 土壤 | AOUT 电压 | `analogRead()` | 百分比 |
|---|---|---|---|
| 干燥空气 | ≈ 2.54 V | ≈ 520 | 0 % |
| 干燥的土壤（实验室的开始） | ≈ 2.22 V | ≈ 455 | 25 % |
| “给我浇水！”限制 | ≈ 2.16 V | ≈ 442 | 30 % |
| “太湿了！”限制 | ≈ 1.46 V | ≈ 299 | 85 % |
| 在水中 | ≈ 1.27 V | ≈ 260 | 100 % |

由于没有任何金属接触土壤，因此它不会像廉价的两脚传感器那样生锈。更多内容请参见 [电容式土壤传感器解释](/learn/capacitive-soil-moisture-sensor/).

### 从读数到百分比：map() 和 constrain()

`map(raw, 520, 260, 0, 100)` 将一个范围延伸到另一个范围：520 变为 0，260 变为 100，并且两者之间的所有内容均按直线缩放。注意范围 **向下** （520 到 260）而百分比则变化 **向上** — `map()` 对此感到高兴。

如果传感器在非常干燥的空气中读数为 530， `map()` 会给出-3%。 **`constrain(x, 0, 100)`** 限制 0 到 0 以下和 100 到 100 以上的任何内容。

### OLED 屏幕和 I²C

这 **0.96英寸有机发光二极管** 具有 128 × 64 的微小像素，可以自己发光——没有背光。它谈论了 **I²C**，一辆巴士只需要 **两根电线**: **SDA** （数据）和 **SCL** （钟）。在 Arduino UNO 上，它们是引脚 **A4** 和 **A5**。屏幕有一个地址 (0x3C)，因此其他 I²C 部件可以共享相同的两条电线。

该代码首先在UNO的内存中绘制一幅图，然后 **`display()`** 将整个图片一次性发送到屏幕上。

![OLED 屏幕特写，显示湿度百分比、条形图和消息](img/plant-close.jpg "顶部是大数字，中间是条形图，底部是植物的情绪。")

## 接线方式

无需面包板：两个模块都通过跳线直接连接到 UNO。

1. 土壤传感器： **VCC→5V**, **接地 → 接地**, **输出 → A0**.
2. 有机发光二极管： **VCC→5V**, **接地 → 接地**, **SDA → A4**, **SCL → A5**.
3. 将传感器的刀片推入土壤直至线 - 保持顶部的电子设备干燥。

| 零件销 | 前往 | 它的作用 |
|---|---|---|
| 土壤VCC | 5V | 为传感器供电（工作电压为 3.0 V 以上） |
| 土壤接地 | GND | 返回路径 |
| 土壤A输出 | A0 | 湿度，作为电压 |
| OLED VCC | 5V | 为屏幕供电 |
| OLED GND | GND | 返回路径 |
| OLED SDA | A4 | I²C数据 |
| OLED SCL | A5 | I²C时钟 |

![植物监视器原理图：土壤传感器连接至 5 V、GND 和 A0，OLED 连接至 5 V、GND、A4 和 A5](img/plant-schematic.png "3D 实验台接线选项卡中的原理图。")

> **警告：** 如果交换模块上的 VCC 和 GND，模块可能会被损坏——在我们的 3D 实验台中，它会被烧毁。阅读引脚上的标签，而不是电线颜色。

## 代码，一行一行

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

- **`#include <OLED.h>`** 和 **`OLED screen;`** — 我们的 3D 实验台自己的 SSD1306 屏幕小​​型 OLED 库（有关真实硬件，请参阅下面的问题）。
- **`const int DRY = 520, WET = 260;`** — 你的传感器有两个 **校准** 读数：在干燥空气和一杯水中。
- **`screen.begin()`** 通过 I²C 地址 0x3C 唤醒屏幕。
- **`constrain(map(raw, DRY, WET, 0, 100), 0, 100)`** — 读数变为 0–100%，并被固定，因此永远不会超出范围。
- **`screen.clearDisplay()`** 擦除内存中的图片（尚未擦除屏幕）。
- **`setTextSize(3)`** — 每个字母在尺寸 1 时为 6 × 8 像素，因此尺寸 3 使它们为 18 × 24。 **`setCursor(0, 0)`** 从左上角开始。
- **`drawRect(0, 28, 128, 10, WHITE)`** 在整个宽度上绘制条形的轮廓，向下 28 像素。 **`fillRect(2, 30, percent * 124 / 100, 6, WHITE)`** 填充它：在 100% 时，填充宽度为 124 像素，在 50% 时填充宽度为 62。
- **`if … else if … else`** 只选择一条消息。
- **`screen.display()`** 最后将整张128×64的图片发送到屏幕上。

## 常见错误

- **屏幕保持黑色。** SDA 和 SCL 交换（SDA → A4，SCL → A5），或 `display()` 丢失了——在你调用它之前什么也没有显示。
- **百分比始终为 0 或 100。** 您的传感器的读数不同。校准：打印 `raw` 在干燥空气和水中，并将这些数字放入 `DRY` 和 `WET`.
- **数字跳来跳去。** 传感器仅被推入一点，或者土壤松动。将其推入线并压紧其周围的土壤。
- **旧像素保留在屏幕上。** 你忘了 `clearDisplay()` 在每个循环的开始处。

## 进阶练习

1. 改变 **“给我浇水！”** 限制为 40%。
2. 将原始读数以及百分比打印到串口监视器，以及 **校准** 你自己的 `DRY` 和 `WET`.
3. 在引脚上添加一个 LED，当植物需要水时该 LED 会亮起（请参阅 [闪烁 LED](/learn/blink-an-led/)).
4. 在 3D 实验台中，按住 **喷壶** 越过锅并观察条形填满；然后在传感器窗口中输入湿度值。

## 自测题

::: quiz
? 土壤变得更湿。传感器的读数会发生什么变化？
- 它上升
- 它下降了 *
- 它保持不变
= 土壤越湿润，电容式传感器提供的电压越低：干燥空气中约为 520，水中约为 260。
? I²C OLED 使用哪两个 UNO 引脚？
- 2 和 3
- A0和A1
- A4 (SDA) 和 A5 (SCL) *
= 在 Arduino UNO 上，I²C 位于 A4（SDA，数据）和 A5（SCL，时钟）上。
? constrain(x, 0, 100) 有什么作用？
- 使 x 保持在 0 到 100 之间 *
- 将 x 转换为百分比
- 将 x 舍入为整数
= 任何低于 0 的值都变为 0，任何高于 100 的值都变为 100。
:::

## 常见问题

### 我应该在真正的 Arduino 上使用哪个库来实现 OLED？
我们的 3D 实验台使用自己的小型 `OLED.h` 库，因此代码保持简短。在真实的板上，安装 **阿达水果 SSD1306** 和 **阿达水果 GFX** 来自图书馆管理员。它们具有相同的绘图功能—— `clearDisplay()`, `setTextSize()`, `setCursor()`, `drawRect()`, `fillRect()`, `display()` - 但设置更长： `Adafruit_SSD1306 screen(128, 64, &Wire, -1);` 和 `screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);`，加上 `screen.setTextColor(WHITE);`。看 [SSD1306 OLED 指南](/learn/ssd1306-oled-display-arduino/).

### 如何校准电容式土壤湿度传感器？
打印 `analogRead(A0)` 到串口监视器。将传感器放在干燥空气中并记下数字（您的 `DRY`），然后将其放在一杯水中，直到线为止，并注意（您的 `WET`）。每个传感器都略有不同。

### Arduino可以自己给植物浇水吗？
是的 - 添加一个小型 5 V 水泵，通过晶体管驱动，就像 [直流电机项目](/learn/dc-motor-transistor-arduino/)，当百分比低于限制时将其打开几秒钟。

### 为什么电容式传感器比电阻式传感器更好？
电阻传感器使电流穿过两个裸露金属插脚之间的土壤，这些金属插脚在几周内就会腐蚀。电容式传感器是密封的，因此经久耐用。

## 下一步

接下来，测量 **力量** 代替水分：构建 [带有力传感器、伺服针和铃的强度测试仪](/learn/force-sensor-strength-tester-arduino/).
