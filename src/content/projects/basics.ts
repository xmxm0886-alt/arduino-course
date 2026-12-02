import { wire, type Project } from './types';

// Projects 1–8: the board, lights, a button, a knob, colours, light, distance, sound.
export const BASICS: Project[] = [
  {
    id: 'board',
    title: 'Meet the board',
    summary: 'The board on its own: its built-in LED and the serial monitor.',
    about: 'Before any wiring, the UNO can already do something: pin 13 is joined to a tiny LED marked L on the board. This sketch blinks it and writes a line to the serial monitor every time, so you can see the program running.',
    learn: ["setup() 执行一次，loop() 循环执行", "LED_BUILTIN 对应开发板上的板载灯", "Serial.println() 向电脑发送文字"],
    tryIt: ["运行程序，观察 13 号引脚附近的 L 灯", "将两个等待时间改为 200 毫秒，再运行", "添加计数器，统计闪烁次数"],
    build: {
      parts: [],
      wires: [],
      code: `// 板载 L 指示灯连接到 13 号引脚。
int blinks = 0;

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Hello from the UNO!");
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);
  blinks = blinks + 1;
  Serial.print("Blinks: ");
  Serial.println(blinks);
}
`,
    },
  },
  {
    id: 'blink',
    title: 'Blink an LED',
    summary: 'Your first circuit: an LED and a resistor on pin 13.',
    about: 'Pin 13 sends current through a red LED and a 220 Ω resistor back to GND. The resistor keeps the current small enough for the LED and the pin. Switching the pin on and off makes the LED blink.',
    learn: ["digitalWrite() 控制数字引脚的高低电平", "认识 LED 正负极：长脚通常为正极", "了解 LED 为什么需要串联限流电阻"],
    tryIt: ["运行程序并观察 LED", "修改等待时间，让灯闪得更快", "改接 12 号引脚，并同步修改程序"],
    build: {
      parts: [
        { id: 'led1', type: 'led', params: { color: 'red' }, at: { col: 8, row: 'd' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 220 }, at: { col: 9, row: 'b' } },
      ],
      wires: [wire('uno.D13', 'bb.8a'), wire('bb.13a', 'uno.GND', 'ground')],
      code: `const int LED = 13;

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
`,
    },
  },
  {
    id: 'button',
    title: 'Push a button',
    summary: 'A button switches the LED: your first input.',
    about: 'The button joins 5 V to pin 2 while you hold it. When you let go, a 10 kΩ “pull-down” resistor holds pin 2 at 0 V, so the pin never floats. The sketch copies what pin 2 reads to the LED on pin 13.',
    learn: ["digitalRead() 读取数字口高低电平", "下拉电阻帮助输入保持稳定的低电平", "学习根据状态变化作出反应"],
    tryIt: ["在 3D 场景中按住按钮并观察 LED", "保持按钮按下并观察串口监视器", "尝试实现按一次开灯、再按一次关灯"],
    build: {
      parts: [
        { id: 'button1', type: 'button', params: {}, at: { col: 10, row: 'e' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 10000 }, at: { col: 12, row: 'c' } },
        { id: 'led1', type: 'led', params: { color: 'green' }, at: { col: 20, row: 'd' } },
        { id: 'resistor2', type: 'resistor', params: { ohms: 220 }, at: { col: 21, row: 'b' } },
      ],
      wires: [
        wire('uno.5V', 'bb.10a', 'power'), wire('uno.D2', 'bb.12a', 'data'), wire('bb.16a', 'uno.GND', 'ground'),
        wire('uno.D13', 'bb.20a'), wire('bb.25a', 'uno.GND', 'ground'),
      ],
      code: `const int BUTTON = 2;
const int LED = 13;
int was = LOW;

void setup() {
  pinMode(BUTTON, INPUT);   // 10 kΩ 下拉电阻将引脚保持为低电平
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int now = digitalRead(BUTTON);
  digitalWrite(LED, now);
  if (now != was) {         // 仅在状态变化时输出
    Serial.println(now == HIGH ? "pressed" : "released");
    was = now;
  }
}
`,
    },
  },
  {
    id: 'knob',
    title: 'Turn a knob',
    summary: 'A potentiometer sets the LED’s brightness.',
    about: 'A potentiometer is a resistor with a sliding contact. Its outer legs go to 5 V and GND, so the middle leg gives any voltage in between. analogRead() turns that voltage into 0–1023, and analogWrite() dims the LED with PWM.',
    learn: ["analogRead() 在 A0 读取 0–1023 的数值", "analogWrite() 在 PWM 引脚输出 0–255", "map() 可转换数值范围"],
    tryIt: ["在 3D 场景中拖动并旋转电位器", "在电位器窗口输入 512", "尝试让旋钮控制 LED 的闪烁速度"],
    build: {
      parts: [
        { id: 'pot1', type: 'pot', params: {}, at: { col: 5, row: 'c' } },
        { id: 'led1', type: 'led', params: { color: 'yellow' }, at: { col: 15, row: 'd' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 220 }, at: { col: 16, row: 'b' } },
      ],
      wires: [
        wire('uno.5V', 'bb.5a', 'power'), wire('bb.7a', 'uno.A0', 'data'), wire('bb.9a', 'uno.GND', 'ground'),
        wire('uno.D9', 'bb.15a'), wire('bb.20a', 'uno.GND', 'ground'),
      ],
      code: `const int KNOB = A0;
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
`,
    },
  },
  {
    id: 'rgb',
    title: 'Mix colours',
    summary: 'One RGB LED, three pins, every colour.',
    about: 'An RGB LED holds a red, a green and a blue LED under one lens, sharing the minus leg. Each colour has its own resistor and its own PWM pin; mixing their brightness makes new colours — red and green make yellow.',
    learn: ["同时控制三路 PWM 输出", "红绿蓝光叠加可混合不同颜色", "使用函数组织程序"],
    tryIt: ["运行程序，观察颜色变化", "通过 setColor() 设置喜欢的颜色", "尝试让灯光缓慢渐变"],
    build: {
      parts: [
        { id: 'rgb1', type: 'rgb', params: {}, at: { col: 10, row: 'e' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 220 }, at: { col: 10, row: 'd' } },
        { id: 'resistor2', type: 'resistor', params: { ohms: 220 }, at: { col: 12, row: 'c' } },
        { id: 'resistor3', type: 'resistor', params: { ohms: 220 }, at: { col: 13, row: 'b' } },
      ],
      wires: [
        wire('uno.D9', 'bb.14a'), wire('uno.D10', 'bb.16a', 'extra'), wire('uno.D11', 'bb.17a', 'data'), wire('bb.11a', 'uno.GND', 'ground'),
      ],
      code: `const int RED = 9, GREEN = 10, BLUE = 11;

void setColor(int r, int g, int b) {
  analogWrite(RED, r);
  analogWrite(GREEN, g);
  analogWrite(BLUE, b);
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  setColor(255, 0, 0);   Serial.println("red");    delay(800);
  setColor(255, 160, 0); Serial.println("orange"); delay(800);
  setColor(255, 255, 0); Serial.println("yellow"); delay(800);
  setColor(0, 255, 0);   Serial.println("green");  delay(800);
  setColor(0, 120, 255); Serial.println("sky");    delay(800);
  setColor(140, 0, 255); Serial.println("purple"); delay(800);
}
`,
    },
  },
  {
    id: 'night-light',
    title: 'Night light',
    summary: 'A light sensor switches an LED on when it gets dark.',
    about: 'A light-dependent resistor (LDR) conducts better in bright light. With a 10 kΩ resistor it forms a divider: more light gives a higher voltage on A0. When the reading drops, it is getting dark, and the LED comes on — the darker, the brighter.',
    learn: ["分压电路可将电阻变化转换为电压变化", "使用 if / else 进行条件判断", "认识判断条件中的阈值"],
    tryIt: ["移动台灯，观察光线变化", "在传感器窗口调整光照值", "修改程序中的 400，观察变化"],
    build: {
      parts: [
        { id: 'ldr1', type: 'ldr', params: {}, at: { col: 5, row: 'c' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 10000 }, at: { col: 7, row: 'd' } },
        { id: 'led1', type: 'led', params: { color: 'white' }, at: { col: 18, row: 'd' } },
        { id: 'resistor2', type: 'resistor', params: { ohms: 220 }, at: { col: 19, row: 'b' } },
      ],
      wires: [
        wire('uno.5V', 'bb.5a', 'power'), wire('bb.7a', 'uno.A0', 'data'), wire('bb.11a', 'uno.GND', 'ground'),
        wire('uno.D9', 'bb.18a'), wire('bb.23a', 'uno.GND', 'ground'),
      ],
      inputs: { ldr1: { lux: 300 } },
      code: `const int SENSOR = A0;
const int LED = 9;
const int DARK = 400;   // 低于此阈值时视为黑暗

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(SENSOR);   // 光线越亮，读数越大
  Serial.print("light ");
  Serial.println(light);
  if (light < DARK) {
    // 环境越暗，小夜灯越亮
    analogWrite(LED, map(light, 0, DARK, 255, 30));
  } else {
    analogWrite(LED, 0);
  }
  delay(200);
}
`,
    },
  },
  {
    id: 'distance',
    title: 'Measure distance',
    summary: 'Ultrasound echoes tell you how far away things are.',
    about: 'The distance sensor sends a short burst of ultrasound when TRIG gets a 10 µs pulse, then holds ECHO high until the echo comes back. Sound needs about 58 µs to travel 1 cm and back, so pulseIn() ÷ 58 is the distance in centimetres.',
    learn: ["使用 delayMicroseconds() 产生短脉冲", "使用 pulseIn() 测量回波时间", "根据时间估算距离"],
    tryIt: ["拖动障碍物，使其靠近或远离传感器", "在传感器窗口输入距离", "距离小于 10 厘米时输出提示"],
    build: {
      parts: [{ id: 'hcsr041', type: 'hcsr04', params: {}, at: { x: 150, z: 5 }, rot: 270 }], // facing the open right side
      wires: [
        wire('uno.5V', 'hcsr041.VCC', 'power'), wire('uno.D9', 'hcsr041.TRIG'), wire('hcsr041.ECHO', 'uno.D10', 'data'), wire('hcsr041.GND', 'uno.GND', 'ground'),
      ],
      inputs: { hcsr041: { cm: 30 } },
      code: `const int TRIG = 9;
const int ECHO = 10;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, HIGH);       // 用 10 µs 脉冲触发一次测量
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long echo = pulseIn(ECHO, HIGH); // 回波高电平的持续时间，单位为 µs
  long cm = echo / 58;
  Serial.print(cm);
  Serial.println(" cm");
  delay(150);
}
`,
    },
  },
  {
    id: 'tune',
    title: 'Play a tune',
    summary: 'A buzzer plays notes stored in an array.',
    about: 'A passive buzzer clicks every time its pin changes. tone() flips the pin hundreds of times a second — the faster, the higher the note. The tune is two arrays: the notes’ frequencies and how long each one lasts.',
    learn: ["使用 tone() 控制频率和时长", "学习数组和 for 循环", "音调与频率有关，例如 A 为 440 Hz"],
    tryIt: ["开启声音并运行程序", "改变播放节奏", "编写一段自己的旋律"],
    build: {
      parts: [{ id: 'buzzer1', type: 'buzzer', params: {}, at: { col: 15, row: 'b' } }],
      wires: [wire('uno.D8', 'bb.15a'), wire('bb.18a', 'uno.GND', 'ground')],
      code: `const int BUZZER = 8;
// 贝多芬《欢乐颂》：E E F G G F E D C C D E E D D
const int NOTES[] = { 330, 330, 349, 392, 392, 349, 330, 294, 262, 262, 294, 330, 330, 294, 294 };
const int BEATS[] = { 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2 };
const int COUNT = 15;
const int BEAT = 300; // ms

void setup() {
  Serial.begin(9600);
}

void loop() {
  for (int i = 0; i < COUNT; i++) {
    int ms = BEATS[i] * BEAT;
    tone(BUZZER, NOTES[i], ms - 30);
    Serial.println(NOTES[i]);
    delay(ms);
  }
  delay(1500);
}
`,
    },
  },
];
