import { PART_CATEGORIES } from './partCatalog';
import type { PartType } from '../circuit/types';

// The component library: every part a learner can use, explained (our own words; values from typical data sheets).
export type ComponentInfo = {
  name: string;
  category: 'board' | 'basic' | 'output' | 'sensor';
  overview: string;
  points: string[];
  pins: { pin: string; does: string }[];
  specs: { label: string; value: string }[];
  example: string; // a short sketch that uses it
};
export type ComponentId = PartType | 'uno' | 'breadboard';

const ORIGINAL_COMPONENTS: Record<ComponentId, ComponentInfo> = {
  uno: {
    name: 'UNO R3 开发板', category: 'board',
    overview: 'Arduino 项目的控制中心，可读取传感器并控制灯光、电机等输出设备。',
    points: ['14 digital pins (6 can dim with PWM, marked ~)', '6 analog inputs, A0–A5, read 0–5 V as 0–1023', 'Powered from USB or a 7–12 V jack'],
    pins: [
      { pin: 'D0–D13', does: 'Digital inputs and outputs (D0, D1 also carry the serial monitor)' },
      { pin: '~3 ~5 ~6 ~9 ~10 ~11', does: 'PWM: analogWrite() 0–255' },
      { pin: 'A0–A5', does: 'Analog inputs; A4 = SDA and A5 = SCL for I²C' },
      { pin: '5V · 3.3V', does: 'Power for your parts' },
      { pin: 'GND', does: 'Ground — every circuit returns here' },
    ],
    specs: [
      { label: '微控制器', value: 'ATmega328P, 16 MHz' }, { label: '闪存 / 内存', value: '32 KB / 2 KB' },
      { label: '引脚电流', value: '建议 20 mA（绝对最大 40 mA）' }, { label: '工作电压', value: '5 V' },
    ],
    example: 'void setup() {\n  pinMode(LED_BUILTIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(500);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(500);\n}\n',
  },
  breadboard: {
    name: '面包板', category: 'board',
    overview: '无需焊接即可搭建电路；中间区域每组五孔相连，中央沟槽两侧分开。',
    points: ['Holes in the same column, a–e, are connected', 'The gap in the middle separates a–e from f–j', 'The + and − rails run the whole length'],
    pins: [{ pin: 'a–e, f–j', does: 'Five holes joined in each column' }, { pin: '+ / − rails', does: 'Power and ground along the edges' }],
    specs: [{ label: '尺寸', value: '半尺寸，30 列' }, { label: '孔间距', value: '2.54 mm (0.1")' }],
    example: '// No code: the breadboard just connects things.\nvoid setup() {}\nvoid loop() {}\n',
  },
  led: {
    name: 'LED 灯', category: 'basic',
    overview: '发光二极管有正负极，接入电路时应串联合适的限流电阻。',
    points: ['Long leg to the pin, short leg towards GND', 'About 10–20 mA is plenty', 'Colours need different voltages (red ≈ 2 V, blue ≈ 3 V)'],
    pins: [{ pin: 'Anode (+)', does: 'The long leg: current goes in here' }, { pin: 'Cathode (−)', does: 'The short leg, flat side: current comes out' }],
    specs: [{ label: '尺寸', value: '5 mm' }, { label: '正向电压', value: '红色约 1.9 V，蓝色或白色约 3.0 V' }, { label: '电流', value: '示例模型约 20 mA；实际限值请查阅元件数据表' }],
    example: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(1000);\n  digitalWrite(13, LOW);\n  delay(1000);\n}\n',
  },
  resistor: {
    name: '电阻', category: 'basic',
    overview: '电阻可限制电流，也可用于分压和稳定输入信号。',
    points: ['Works either way round', 'Current = voltage ÷ resistance (Ohm’s law)', 'Bands: digit, digit, multiplier, tolerance'],
    pins: [{ pin: 'Leg 1, leg 2', does: 'Either way round' }],
    specs: [{ label: '可选阻值', value: '220 Ω, 1 kΩ, 10 kΩ' }, { label: '功率', value: '¼ W' }, { label: '误差', value: '±5 %（金色色环）' }],
    example: '// An LED with a 220 Ω resistor: (5 V − 2 V) ÷ 220 Ω ≈ 14 mA\nvoid setup() {\n  pinMode(9, OUTPUT);\n  digitalWrite(9, HIGH);\n}\nvoid loop() {}\n',
  },
  button: {
    name: '按钮', category: 'basic',
    overview: '按下按钮时，开关的两侧接通；松开后断开。请根据实物确认引脚连通关系。',
    points: ['Read it with digitalRead()', 'Needs a pull-down resistor, or INPUT_PULLUP', 'With INPUT_PULLUP, pressed reads LOW'],
    pins: [{ pin: 'Legs 1 · 3', does: 'Always joined (across the gap)' }, { pin: 'Legs 2 · 4', does: 'Always joined' }, { pin: '1 ↔ 2', does: 'Joined while pressed' }],
    specs: [{ label: '尺寸', value: '6 × 6 mm' }, { label: '按键抖动', value: '按下时可能有几毫秒的抖动' }],
    example: 'void setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, digitalRead(2) == LOW);\n}\n',
  },
  pot: {
    name: '电位器', category: 'basic',
    overview: '旋转旋钮会改变中间引脚的电压，可用于调节亮度或控制游戏。',
    points: ['Turn it in 3D, or set it in its window', 'analogRead() gives 0–1023', 'Great for setting speed, brightness, angle'],
    pins: [{ pin: 'Outer legs', does: '5 V and GND' }, { pin: 'Middle (wiper)', does: 'The voltage you set — to an analog pin' }],
    specs: [{ label: '电阻', value: '10 kΩ' }, { label: '旋转范围', value: '270°' }],
    example: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println(analogRead(A0));\n  delay(100);\n}\n',
  },
  diode: {
    name: '二极管', category: 'basic',
    overview: '电流主要沿一个方向流动，可用于保护电机驱动电路。',
    points: ['The band marks the cathode', 'About 0.7 V is lost across it', 'Protects transistors from motor spikes'],
    pins: [{ pin: 'Anode (A)', does: 'Current goes in' }, { pin: 'Cathode (K, band)', does: 'Current comes out' }],
    specs: [{ label: '类型', value: '1N4001' }, { label: '正向电压', value: '≈ 0.7 V' }, { label: '电流', value: '1 A' }],
    example: '// No code: the diode protects the circuit by itself.\nvoid setup() {}\nvoid loop() {}\n',
  },
  npn: {
    name: '晶体管（TIP120）', category: 'basic',
    overview: '通过较小的控制信号驱动较大电流的负载，可用于控制电机。',
    points: ['Base through 1 kΩ to a pin', 'Load between 5 V and the collector', 'Emitter to GND'],
    pins: [{ pin: 'B (base)', does: 'The control input (through 1 kΩ)' }, { pin: 'C (collector)', does: 'To the motor’s minus side' }, { pin: 'E (emitter)', does: 'To GND' }],
    specs: [{ label: '类型', value: 'NPN 达林顿管，TO-220 封装' }, { label: '导通电压', value: '基极与发射极之间约 1.4 V' }, { label: '电流', value: '最大额定值需结合散热和数据表核对' }],
    example: 'void setup() {\n  pinMode(6, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(6, 180);   // motor speed through the transistor\n}\n',
  },
  rgb: {
    name: 'RGB 三色灯', category: 'output',
    overview: '红、绿、蓝三种发光单元可混合颜色，每路通常需要独立的限流电阻。',
    points: ['The longest leg is the shared cathode (−)', 'One 220 Ω resistor per colour', 'Red + green = yellow, all three = white'],
    pins: [{ pin: 'R', does: 'Red (+)' }, { pin: 'K (longest)', does: 'Shared minus, to GND' }, { pin: 'G', does: 'Green (+)' }, { pin: 'B', does: 'Blue (+)' }],
    specs: [{ label: '类型', value: '5 mm，共阴极' }, { label: '正向电压', value: '红色约 2 V，绿色和蓝色约 3 V' }],
    example: 'void setup() {}\n\nvoid loop() {\n  analogWrite(9, 255);  // red\n  analogWrite(10, 120); // a little green\n  analogWrite(11, 0);   // no blue: orange\n}\n',
  },
  buzzer: {
    name: '蜂鸣器', category: 'output',
    overview: '通过控制电信号使蜂鸣器发出提示音或音调。',
    points: ['tone(pin, Hz) and noTone(pin)', 'A4 = 440 Hz; double it for an octave up', 'Passive: it needs a changing signal'],
    pins: [{ pin: '+', does: 'To a pin' }, { pin: '−', does: 'To GND' }],
    specs: [{ label: '类型', value: '12 mm 无源压电式' }, { label: '范围', value: '约 100 Hz–10 kHz' }],
    example: 'void setup() {}\n\nvoid loop() {\n  tone(8, 440, 200);\n  delay(400);\n  tone(8, 660, 200);\n  delay(400);\n}\n',
  },
  traffic: {
    name: '交通信号灯', category: 'output',
    overview: '由红、黄、绿指示灯组成，可模拟交通灯的变化。',
    points: ['One pin per colour', 'Resistors are built in', 'Good for traffic lights, signals, warnings'],
    pins: [{ pin: 'R', does: 'Red' }, { pin: 'Y', does: 'Yellow' }, { pin: 'G', does: 'Green' }, { pin: 'GND', does: 'Ground' }],
    specs: [{ label: '发光二极管', value: '3 个 5 mm LED，各配 220 Ω 电阻' }],
    example: 'void setup() {\n  for (int p = 2; p <= 4; p++) pinMode(p, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(2, HIGH); delay(2000); digitalWrite(2, LOW);\n  digitalWrite(3, HIGH); delay(800);  digitalWrite(3, LOW);\n  digitalWrite(4, HIGH); delay(2000); digitalWrite(4, LOW);\n}\n',
  },
  motor: {
    name: '直流电机', category: 'output',
    overview: '通电后旋转，需要合适的驱动电路和电源，不应直接连接 Arduino 引脚驱动。',
    points: ['Never straight on a pin: use a TIP120', 'analogWrite() sets the speed', 'Swap its wires to spin the other way'],
    pins: [{ pin: '+', does: 'To 5 V' }, { pin: '−', does: 'To the transistor’s collector' }],
    specs: [{ label: '类型', value: '130 型小电机，3–6 V' }, { label: '电流', value: '全速时约 0.5 A' }],
    example: 'void setup() {\n  pinMode(6, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(6, 255); delay(2000);\n  analogWrite(6, 0);   delay(2000);\n}\n',
  },
  servo: {
    name: '舵机', category: 'output',
    overview: '可通过控制信号转到指定角度，并保持在目标位置。',
    points: ['#include <Servo.h>', 'servo.attach(pin), servo.write(angle)', 'Brown GND, red 5 V, orange signal'],
    pins: [{ pin: 'GND (brown)', does: 'Ground' }, { pin: 'V+ (red)', does: '5 V' }, { pin: 'SIG (orange)', does: 'Pulses from a pin' }],
    specs: [{ label: '类型', value: '9 g 微型舵机' }, { label: '范围', value: '0–180°' }, { label: '控制脉冲', value: '每 20 ms 一个 0.5–2.4 ms 脉冲' }],
    example: '#include <Servo.h>\nServo arm;\n\nvoid setup() {\n  arm.attach(9);\n}\n\nvoid loop() {\n  arm.write(0);   delay(1000);\n  arm.write(180); delay(1000);\n}\n',
  },
  stepper: {
    name: '步进电机', category: 'output',
    overview: '按一定步距逐步旋转，需配合适合型号的驱动板使用。',
    points: ['#include <Stepper.h>', 'Stepper m(2048, 8, 10, 9, 11)', 'm.step(n) turns exactly n steps'],
    pins: [{ pin: 'IN1–IN4', does: 'To four pins' }, { pin: '+ · −', does: '5 V and GND' }],
    specs: [{ label: '电机', value: '28BYJ-48, 5 V' }, { label: '驱动板', value: 'ULN2003 驱动板，带 A–D 指示灯' }, { label: '步数', value: '每圈 2048 步' }],
    example: '#include <Stepper.h>\nStepper m(2048, 8, 10, 9, 11);\n\nvoid setup() {\n  m.setSpeed(10);\n}\n\nvoid loop() {\n  m.step(512);   // a quarter turn\n  delay(500);\n}\n',
  },
  oled: {
    name: 'OLED 显示屏', category: 'output',
    overview: '小型显示屏可显示文字和图形，常通过 I²C 与开发板通信。',
    points: ['#include <OLED.h>', 'print() text, drawRect(), fillRect()', 'Nothing shows until display()'],
    pins: [{ pin: 'GND · VCC', does: 'Ground and 5 V' }, { pin: 'SCL', does: 'To A5' }, { pin: 'SDA', does: 'To A4' }],
    specs: [{ label: '尺寸', value: '0.96 英寸，128 × 64 像素' }, { label: '地址', value: '0x3C (I²C)' }],
    example: '#include <OLED.h>\nOLED screen;\n\nvoid setup() {\n  screen.begin();\n  screen.setTextSize(2);\n  screen.print("Hello!");\n  screen.display();\n}\n\nvoid loop() {}\n',
  },
  ldr: {
    name: '光敏电阻', category: 'sensor',
    overview: '阻值随光线变化，可与固定电阻组成分压电路，供模拟引脚读取。',
    points: ['LDR from 5 V to A0, 10 kΩ from A0 to GND', 'Brighter = higher reading', 'Move the desk lamp, or set lux in its window'],
    pins: [{ pin: 'Leg 1, leg 2', does: 'Either way round' }],
    specs: [{ label: '电阻', value: '10 勒克斯时约 10 kΩ，黑暗时约 1 MΩ' }],
    example: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println(analogRead(A0)); // brighter = higher\n  delay(200);\n}\n',
  },
  tmp36: {
    name: '温度传感器', category: 'sensor',
    overview: 'TMP36 的输出电压随温度变化，可由模拟输入读取。',
    points: ['Flat face towards you: +Vs, Vout, GND', '°C = (volts − 0.5) × 100', 'Point the hairdryer at it, or set °C in its window'],
    pins: [{ pin: 'VS', does: '5 V' }, { pin: 'OUT', does: 'To an analog pin' }, { pin: 'GND', does: 'Ground' }],
    specs: [{ label: '范围', value: '−40 … 125 °C' }, { label: '输出', value: '每摄氏度 10 mV；25 °C 时 750 mV' }],
    example: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  float volts = analogRead(A0) * 5.0 / 1023.0;\n  Serial.println((volts - 0.5) * 100.0);\n  delay(500);\n}\n',
  },
  fsr: {
    name: '压力传感器', category: 'sensor',
    overview: '受到的压力变化时阻值随之变化，可通过分压电路读取。',
    points: ['FSR from 5 V to A0, 10 kΩ from A0 to GND', 'Press the pad in 3D and drag down to push harder', 'Not a precise scale — great for “how hard”'],
    pins: [{ pin: 'Leg 1, leg 2', does: 'Either way round' }],
    specs: [{ label: '感应垫', value: '直径 18 mm' }, { label: '电阻', value: '100 g 时约 10 kΩ，1 kg 时约 1 kΩ' }],
    example: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println(analogRead(A0)); // harder = higher\n  delay(100);\n}\n',
  },
  hcsr04: {
    name: '超声波测距模块', category: 'sensor',
    overview: '通过发送超声波并测量回波时间来估算距离。',
    points: ['10 µs pulse on TRIG', 'pulseIn(ECHO, HIGH) ÷ 58 = cm', 'Works from 2 cm to 4 m'],
    pins: [{ pin: 'VCC · GND', does: '5 V and ground' }, { pin: 'TRIG', does: 'From a pin: start a measurement' }, { pin: 'ECHO', does: 'To a pin: the echo’s length' }],
    specs: [{ label: '范围', value: '2 cm – 4 m' }, { label: '频率', value: '40 kHz' }],
    example: 'void setup() {\n  pinMode(9, OUTPUT);\n  pinMode(10, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW);\n  Serial.println(pulseIn(10, HIGH) / 58);\n  delay(200);\n}\n',
  },
  sound: {
    name: '声音传感器', category: 'sensor',
    overview: '三针数字声音检测模块。麦克风把声音变成电信号，比较电路判断信号是否达到设定阈值，并通过 DO 引脚输出高、低电平。',
    points: [
      '蓝色电位器用于调节触发阈值。阈值越低，越容易被较轻的声音触发。',
      '仿真中可调节「模拟声强」和「触发阈值」。声强达到阈值时，DO 输出 HIGH，低于阈值时回到 LOW。百分比为仿真刻度。',
      '接实物时先观察安静和拍手时的电平，再调整电位器。不同模块的有效电平可能不同。',
    ],
    pins: [
      { pin: 'VCC', does: '电源，按本实验接线图接 UNO 5 V。' },
      { pin: 'GND', does: '地线，与 UNO 共地。' },
      { pin: 'DO（OUT）', does: '数字输出，声控灯实验接 UNO D3，用 digitalRead(3) 读取。' },
    ],
    specs: [{ label: '课程接线电压', value: '5 V' }, { label: '信号', value: '数字输出（HIGH / LOW）' }, { label: '灵敏度', value: '阈值可调' }],
    example: 'void setup() {\n  pinMode(3, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println(digitalRead(3));\n  delay(100);\n}\n',
  },
  soil: {
    name: '土壤湿度传感器', category: 'sensor',
    overview: '可检测土壤湿度变化，实际读数需要根据传感器和环境进行校准。',
    points: ['Wetter = lower reading', 'map(reading, 520, 260, 0, 100) gives %', 'Water the plant with the watering can'],
    pins: [{ pin: 'GND · VCC', does: 'Ground and 5 V' }, { pin: 'AOUT', does: 'To an analog pin' }],
    specs: [{ label: '类型', value: '电容式，模拟输出' }, { label: '读数', value: '干燥时约 520，浸水时约 260' }],
    example: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int percent = map(analogRead(A0), 520, 260, 0, 100);\n  Serial.println(constrain(percent, 0, 100));\n  delay(500);\n}\n',
  },
};

// 面向课堂的中文说明；程序关键字和引脚代号保持原样。
const CHINESE_DETAILS: Partial<Record<ComponentId, Pick<ComponentInfo, 'points' | 'pins'>>> = {
  "uno": {
    "points": [
      "14 个数字引脚，其中带 ~ 的 6 个支持 PWM",
      "A0–A5 可读取模拟电压，默认转换为 0–1023",
      "可通过 USB 或符合规格的外部电源供电"
    ],
    "pins": [
      {
        "pin": "D0–D13",
        "does": "数字输入与输出；D0、D1 也用于串口通信"
      },
      {
        "pin": "~3、~5、~6、~9、~10、~11",
        "does": "支持 PWM，可用 analogWrite() 控制"
      },
      {
        "pin": "A0–A5",
        "does": "模拟输入；A4、A5 也分别用于 I²C 的 SDA、SCL"
      },
      {
        "pin": "5V · 3.3V",
        "does": "为符合规格的元件提供电源"
      },
      {
        "pin": "GND",
        "does": "电源公共地"
      }
    ]
  },
  "breadboard": {
    "points": [
      "中央区域每组 5 个孔内部相连",
      "中央沟槽两侧互不相连",
      "电源轨的连通方式请根据面包板实物核对"
    ],
    "pins": [
      {
        "pin": "a–e、f–j",
        "does": "中央区域每组五孔相连"
      },
      {
        "pin": "+ / − 电源轨",
        "does": "用于分配电源；使用前请确认是否中间断开"
      }
    ]
  },
  "led": {
    "points": [
      "LED 有正负极，通常长脚为正极",
      "必须串联合适的限流电阻",
      "不同颜色的正向压降不同"
    ],
    "pins": [
      {
        "pin": "A（正极）",
        "does": "通常为长脚，接向电源或输出端"
      },
      {
        "pin": "K（负极）",
        "does": "通常为短脚，接向 GND"
      }
    ]
  },
  "resistor": {
    "points": [
      "电阻通常没有方向限制",
      "可用于限流、分压和上下拉",
      "色环用于标识阻值与误差"
    ],
    "pins": [
      {
        "pin": "两端引脚",
        "does": "无正负极，可按任意方向连接"
      }
    ]
  },
  "button": {
    "points": [
      "按下时接通两侧，松开后断开",
      "使用上拉或下拉电阻避免输入悬空",
      "不同按钮的引脚排列可能不同，请以实物为准"
    ],
    "pins": [
      {
        "pin": "1、3",
        "does": "该模型中始终相连"
      },
      {
        "pin": "2、4",
        "does": "该模型中始终相连"
      },
      {
        "pin": "1 与 2",
        "does": "按下时接通，松开后断开"
      }
    ]
  },
  "pot": {
    "points": [
      "两侧接电源与地，中间滑动端输出可变电压",
      "可用 analogRead() 读取",
      "适合调节亮度、速度或位置"
    ],
    "pins": [
      {
        "pin": "两侧引脚",
        "does": "分别接 5V 和 GND"
      },
      {
        "pin": "中间滑动端 W",
        "does": "输出变化的电压，可接模拟输入"
      }
    ]
  },
  "diode": {
    "points": [
      "二极管有方向，色环通常标示阴极",
      "电机电路中可用于吸收断电时的感应电压",
      "选型须满足电压和电流要求"
    ],
    "pins": [
      {
        "pin": "A（阳极）",
        "does": "二极管正向导通时电流流入端"
      },
      {
        "pin": "K（阴极）",
        "does": "通常位于色环一侧"
      }
    ]
  },
  "npn": {
    "points": [
      "TIP120 是达林顿晶体管，可作为电机开关",
      "控制端需要合适的基极限流电阻",
      "感性负载需配置续流二极管并核对电源"
    ],
    "pins": [
      {
        "pin": "B（基极）",
        "does": "通过限流电阻接控制信号"
      },
      {
        "pin": "C（集电极）",
        "does": "连接负载的低侧"
      },
      {
        "pin": "E（发射极）",
        "does": "连接 GND"
      }
    ]
  },
  "rgb": {
    "points": [
      "该仿真元件为共阴极 RGB 灯",
      "红、绿、蓝三路分别串联限流电阻",
      "改变各路亮度可以混合颜色"
    ],
    "pins": [
      {
        "pin": "R",
        "does": "红色通道正极"
      },
      {
        "pin": "K",
        "does": "公共阴极，接 GND"
      },
      {
        "pin": "G",
        "does": "绿色通道正极"
      },
      {
        "pin": "B",
        "does": "蓝色通道正极"
      }
    ]
  },
  "buzzer": {
    "points": [
      "该仿真元件为无源蜂鸣器",
      "用 tone() 产生音调，用 noTone() 停止",
      "实际有源和无源蜂鸣器的驱动方式不同"
    ],
    "pins": [
      {
        "pin": "+",
        "does": "信号或电源正极，依型号接线"
      },
      {
        "pin": "−",
        "does": "连接 GND"
      }
    ]
  },
  "traffic": {
    "points": [
      "模型包含红、黄、绿三路 LED",
      "该模型已包含每路限流电阻",
      "真实模块需核对是否内置电阻"
    ],
    "pins": [
      {
        "pin": "R",
        "does": "红灯控制端"
      },
      {
        "pin": "Y",
        "does": "黄灯控制端"
      },
      {
        "pin": "G",
        "does": "绿灯控制端"
      },
      {
        "pin": "GND",
        "does": "公共地"
      }
    ]
  },
  "motor": {
    "points": [
      "电机需要适当的驱动电路和供电",
      "电机不应直接由 Arduino 引脚驱动",
      "使用晶体管驱动时需配置续流二极管"
    ],
    "pins": [
      {
        "pin": "电机两端",
        "does": "连接到符合电机额定参数的供电与驱动电路"
      }
    ]
  },
  "servo": {
    "points": [
      "舵机通过控制脉冲转到指定角度",
      "可使用 Servo 库生成控制信号",
      "供电能力不足时使用合适独立电源并与主板共地"
    ],
    "pins": [
      {
        "pin": "GND（通常为棕色）",
        "does": "接电源负极并与主板共地"
      },
      {
        "pin": "V+（通常为红色）",
        "does": "按舵机规格供电"
      },
      {
        "pin": "SIG（通常为橙色）",
        "does": "连接控制信号引脚"
      }
    ]
  },
  "stepper": {
    "points": [
      "步进电机通过驱动板控制线圈",
      "该模型使用 28BYJ-48 与 ULN2003 驱动板",
      "步数和速度应依电机及减速比核对"
    ],
    "pins": [
      {
        "pin": "IN1–IN4",
        "does": "连接四个控制引脚"
      },
      {
        "pin": "+、−",
        "does": "连接驱动板所需电源和地"
      }
    ]
  },
  "oled": {
    "points": [
      "OLED 可显示文字和简单图形",
      "该仿真模型使用 I²C 通信",
      "示例库属于仿真环境，实际模块需要匹配驱动库"
    ],
    "pins": [
      {
        "pin": "VCC · GND",
        "does": "接符合模块规格的电源与地"
      },
      {
        "pin": "SCL",
        "does": "UNO 上通常接 A5"
      },
      {
        "pin": "SDA",
        "does": "UNO 上通常接 A4"
      }
    ]
  },
  "ldr": {
    "points": [
      "光线变化会引起阻值变化",
      "可与固定电阻组成分压电路",
      "读数变化方向取决于分压接法"
    ],
    "pins": [
      {
        "pin": "两端引脚",
        "does": "通常无极性；需结合固定电阻接入分压电路"
      }
    ]
  },
  "tmp36": {
    "points": [
      "该仿真元件是 TMP36 模拟温度传感器，不等同于 DHT11",
      "输出电压随温度变化",
      "实际传感器型号、引脚和换算公式应分别核对"
    ],
    "pins": [
      {
        "pin": "VS",
        "does": "连接符合型号规格的电源"
      },
      {
        "pin": "OUT",
        "does": "模拟电压输出，连接模拟输入"
      },
      {
        "pin": "GND",
        "does": "接地"
      }
    ]
  },
  "fsr": {
    "points": [
      "压力变化引起阻值变化",
      "配合固定电阻组成分压电路",
      "适合检测压力变化，不能直接当精密电子秤"
    ],
    "pins": [
      {
        "pin": "两端引脚",
        "does": "通常无极性；配合电阻接成分压电路"
      }
    ]
  },
  "hcsr04": {
    "points": [
      "TRIG 接收短脉冲后触发测距",
      "ECHO 的高电平持续时间可用于估算距离",
      "测量结果会受角度与材质影响"
    ],
    "pins": [
      {
        "pin": "VCC",
        "does": "5 V 电源"
      },
      {
        "pin": "GND",
        "does": "接地"
      },
      {
        "pin": "TRIG",
        "does": "接数字输出，用于触发测量"
      },
      {
        "pin": "ECHO",
        "does": "接数字输入，读取回波脉冲"
      }
    ]
  },
  "soil": {
    "points": [
      "该仿真元件为模拟输出的电容式湿度传感器",
      "读数随湿度变化，变化方向视型号和接法而定",
      "使用前应在干、湿环境下校准"
    ],
    "pins": [
      {
        "pin": "VCC · GND",
        "does": "连接符合模块规格的电源与地"
      },
      {
        "pin": "AOUT",
        "does": "模拟输出，连接模拟输入"
      }
    ]
  }
};

export const COMPONENTS = Object.fromEntries(
  Object.entries(ORIGINAL_COMPONENTS).map(([id, info]) => [id, { ...info, ...CHINESE_DETAILS[id as ComponentId] }])
) as Record<ComponentId, ComponentInfo>;

export const COMPONENT_ORDER: { key: 'board' | 'basic' | 'output' | 'sensor'; ids: ComponentId[] }[] = [
  { key: 'board', ids: ['uno'] },
  ...PART_CATEGORIES.map(({ key, types }) => ({ key, ids: [...types] })),
];
