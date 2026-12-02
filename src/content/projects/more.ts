import type { PartInstance } from '../../circuit/types';
import { wire, type Project } from './types';

// Projects 9–16: a piano, motors, a thermostat, a servo, a stepper wheel, a plant monitor, a strength tester and a
// parking sensor.

// the mini piano's eight keys: buttons across the gap at columns 1, 4, … 22; each key's pin goes to the top of its
// first column, and its other side (two columns on, bottom half) goes to the ground rail
const KEY_COLS = [1, 4, 7, 10, 13, 16, 19, 22];
const keys: PartInstance[] = KEY_COLS.map((col, i) => ({ id: `button${i + 1}`, type: 'button', params: {}, at: { col, row: 'e' } }));
const keyWires = KEY_COLS.flatMap((col, i) => [wire(`uno.D${i + 2}`, `bb.${col}a`, i % 2 ? 'data' : 'signal'), wire(`bb.T-${col + 2}`, `bb.${col + 2}a`, 'ground')]);

// a TIP120 switching a motor from 5 V: base through 1 kΩ from pin 6, the motor between 5 V and the collector,
// a 1N4001 across the motor for the spike when it stops
const motorDriver = (motorId: string): { parts: PartInstance[]; wires: ReturnType<typeof wire>[] } => ({
  parts: [
    { id: 'npn1', type: 'npn', params: {}, at: { col: 20, row: 'c' } },          // B 20c, C 21c, E 22c
    { id: 'resistor1', type: 'resistor', params: { ohms: 1000 }, at: { col: 16, row: 'd' } }, // 16d … 20d
    { id: 'diode1', type: 'diode', params: {}, at: { col: 21, row: 'e' } },      // A 21e (collector), K 25e (5 V)
  ],
  wires: [
    wire('uno.D6', 'bb.16a'), wire('uno.5V', `${motorId}.+`, 'power'), wire(`${motorId}.-`, 'bb.21a', 'other'),
    wire('bb.22a', 'uno.GND', 'ground'), wire('uno.5V', 'bb.25a', 'power'),
  ],
});
const fanDriver = motorDriver('motor1');

export const MORE: Project[] = [
  {
    id: 'piano',
    title: 'Mini piano',
    summary: 'Eight keys and a buzzer: play Do Re Mi.',
    about: 'Each key joins its pin to GND when pressed. The UNO’s own pull-up resistors keep the pins HIGH otherwise, so no resistors are needed. The sketch finds the key that is down and plays its note until you let go.',
    learn: ["INPUT_PULLUP 模式下按下按键通常读到低电平", "通过循环依次检查多个输入", "使用 noTone() 停止声音"],
    tryIt: ["打开声音，点击场景中的按键", "演奏一段熟悉的旋律", "将频率加倍，尝试升高一个八度"],
    build: {
      parts: [...keys, { id: 'buzzer1', type: 'buzzer', params: {}, at: { col: 26, row: 'b' } }],
      wires: [...keyWires, wire('uno.GND', 'bb.T-2', 'ground'), wire('uno.D10', 'bb.26a'), wire('bb.29a', 'uno.GND', 'ground')],
      code: `const int BUZZER = 10;
const int KEYS[] = { 2, 3, 4, 5, 6, 7, 8, 9 };
const int NOTES[] = { 262, 294, 330, 349, 392, 440, 494, 523 };   // C D E F G A B C
const char* NAMES[] = { "Do", "Re", "Mi", "Fa", "Sol", "La", "Ti", "Do" };
int playing = -1;

void setup() {
  for (int i = 0; i < 8; i++) pinMode(KEYS[i], INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int down = -1;
  for (int i = 0; i < 8; i++) {
    if (digitalRead(KEYS[i]) == LOW) down = i;   // 按下时读取为低电平
  }
  if (down != playing) {
    playing = down;
    if (playing < 0) noTone(BUZZER);
    else {
      tone(BUZZER, NOTES[playing]);
      Serial.println(NAMES[playing]);
    }
  }
}
`,
    },
  },
  {
    id: 'motor',
    title: 'Control a motor',
    summary: 'A transistor lets a pin drive a motor, and PWM sets its speed.',
    about: 'A pin can give about 20 mA, but a motor wants hundreds. A TIP120 transistor does the heavy lifting: a small current into its base lets a big current flow from 5 V through the motor. PWM switches it fast to set the speed. The diode protects against the spike when the motor stops.',
    learn: ["了解电机为什么需要驱动电路", "使用 PWM 调节输出", "认识续流二极管的保护作用"],
    tryIt: ["运行程序，观察电机转速变化", "观察仿真对不正确接线的提示", "尝试让电机保持中等转速"],
    build: {
      parts: [{ id: 'motor1', type: 'motor', params: { load: 'fan' }, at: { x: 75, z: -72 } }, ...fanDriver.parts],
      wires: fanDriver.wires,
      code: `const int MOTOR = 6;   // 带 ~ 的 PWM 引脚，通过三极管驱动

void setup() {
  pinMode(MOTOR, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  for (int speed = 0; speed <= 255; speed += 15) {
    analogWrite(MOTOR, speed);
    Serial.print("speed ");
    Serial.println(speed);
    delay(150);
  }
  delay(1500);
  analogWrite(MOTOR, 0);
  Serial.println("stop");
  delay(1500);
}
`,
    },
  },
  {
    id: 'thermostat',
    title: 'Thermostat',
    summary: 'A temperature sensor turns a fan on when it gets warm.',
    about: 'The TMP36 gives 0.5 V at 0 °C and 10 mV more for every degree. The sketch turns the reading into degrees, and switches the fan on above 30 °C and off again below 28 °C — the gap stops it flicking on and off.',
    learn: ["将传感器读数换算为温度", "使用带小数的 float 数值", "使用两个阈值减少频繁切换"],
    tryIt: ["移动场景中的热源", "在传感器窗口调整温度", "将温度上下限改为 25 °C 和 23 °C"],
    build: {
      parts: [
        { id: 'tmp361', type: 'tmp36', params: {}, at: { col: 4, row: 'c' } },
        { id: 'motor1', type: 'motor', params: { load: 'fan' }, at: { x: 75, z: -72 } },
        ...fanDriver.parts,
      ],
      wires: [wire('uno.5V', 'bb.4a', 'power'), wire('bb.5a', 'uno.A0', 'data'), wire('bb.6a', 'uno.GND', 'ground'), ...motorDriver('motor1').wires],
      inputs: { tmp361: { celsius: 24 } },
      code: `const int SENSOR = A0;
const int FAN = 6;
bool fanOn = false;

void setup() {
  pinMode(FAN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float volts = analogRead(SENSOR) * 5.0 / 1023.0;
  float celsius = (volts - 0.5) * 100.0;
  if (celsius > 30) fanOn = true;
  if (celsius < 28) fanOn = false;
  analogWrite(FAN, fanOn ? 220 : 0);
  Serial.print(celsius, 1);
  Serial.println(fanOn ? " C  fan ON" : " C  fan off");
  delay(300);
}
`,
    },
  },
  {
    id: 'servo',
    title: 'Sweep a servo',
    summary: 'A servo turns to any angle you ask for.',
    about: 'A servo has a motor, gears and a sensor inside, so it knows where it is. Tell it an angle from 0° to 180° and it turns there and holds it. The Servo library makes the pulses it understands: 1.5 ms means the middle.',
    learn: ["使用 #include 引入程序库", "使用 servo.attach() 和 servo.write()", "通过 for 循环递增或递减"],
    tryIt: ["运行程序，观察舵机摆动", "让舵机停在 45°、90° 和 135°", "调整摆动速度"],
    build: {
      parts: [{ id: 'servo1', type: 'servo', params: {}, at: { x: 30, z: -72 } }],
      wires: [wire('uno.D9', 'servo1.SIG'), wire('uno.5V', 'servo1.V+', 'power'), wire('servo1.GND', 'uno.GND', 'ground')],
      code: `#include <Servo.h>
Servo arm;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 2) {
    arm.write(angle);
    delay(15);
  }
  Serial.println("180");
  for (int angle = 180; angle >= 0; angle -= 2) {
    arm.write(angle);
    delay(15);
  }
  Serial.println("0");
}
`,
    },
  },
  {
    id: 'wheel',
    title: 'Spin the wheel',
    summary: 'A stepper motor stops exactly on a prize.',
    about: 'A stepper motor turns in exact steps — 2048 make one full turn of this one — so the program always knows where it is. Press the button and the wheel spins a whole turn plus a random number of segments, and lands right in the middle of one.',
    learn: ["步进电机按照步数转动", "random() 可生成随机结果", "记录当前位置并计算转动步数"],
    tryIt: ["按按钮启动转盘", "观察驱动板上的指示灯", "让电机停止前多转两圈"],
    build: {
      parts: [
        { id: 'stepper1', type: 'stepper', params: { load: 'wheel' }, at: { x: 40, z: -72 } },
        { id: 'button1', type: 'button', params: {}, at: { col: 10, row: 'e' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 10000 }, at: { col: 12, row: 'c' } },
      ],
      wires: [
        wire('uno.D8', 'stepper1.IN1'), wire('uno.D9', 'stepper1.IN2', 'data'), wire('uno.D10', 'stepper1.IN3', 'extra'), wire('uno.D11', 'stepper1.IN4', 'other'),
        wire('uno.5V', 'stepper1.+', 'power'), wire('stepper1.-', 'uno.GND', 'ground'),
        wire('uno.5V', 'bb.10a', 'power'), wire('uno.D2', 'bb.12a', 'data'), wire('bb.16a', 'uno.GND', 'ground'),
      ],
      code: `#include <Stepper.h>
const int TURN = 2048;          // 每转一圈的步数
const int SEGMENTS = 8;
const int BUTTON = 2;
const char* PRIZES[] = { "50", "100", "200", "AGAIN", "500", "x2", "1000", "JACKPOT" };
Stepper wheel(TURN, 8, 10, 9, 11); // IN1, IN3, IN2, IN4
int at = 0;                     // 指针当前指向的区段

void setup() {
  pinMode(BUTTON, INPUT);
  wheel.setSpeed(12);           // 每分钟转数
  randomSeed(analogRead(A0));
  Serial.begin(9600);
  Serial.println("Press the button!");
}

void loop() {
  if (digitalRead(BUTTON) == HIGH) {
    int prize = random(SEGMENTS);
    int ahead = (prize - at + SEGMENTS) % SEGMENTS;
    wheel.step(TURN + ahead * (TURN / SEGMENTS));
    at = prize;
    Serial.print("Landed on ");
    Serial.println(PRIZES[at]);
  }
}
`,
    },
  },
  {
    id: 'plant',
    title: 'Smart plant',
    summary: 'A soil sensor and a little screen tell you when to water.',
    about: 'A capacitive sensor in the soil gives a lower voltage the wetter the soil is. map() turns that into a percentage, and an OLED screen shows it with a bar and a mood. Let the soil dry out, then water the plant.',
    learn: ["使用 map() 和 constrain() 处理读数", "在 OLED 屏幕显示文字和图形", "认识 I²C 的 SDA、SCL 两条信号线"],
    tryIt: ["将浇水壶移向花盆", "在传感器窗口修改土壤湿度", "调整提醒浇水的条件"],
    build: {
      parts: [
        { id: 'soil1', type: 'soil', params: {}, at: { x: -60, z: -72 } },
        { id: 'oled1', type: 'oled', params: {}, at: { x: 30, z: -72 } },
      ],
      wires: [
        wire('uno.5V', 'soil1.VCC', 'power'), wire('soil1.GND', 'uno.GND', 'ground'), wire('soil1.AOUT', 'uno.A0', 'data'),
        wire('uno.5V', 'oled1.VCC', 'power'), wire('oled1.GND', 'uno.GND', 'ground'), wire('uno.A4', 'oled1.SDA', 'extra'), wire('uno.A5', 'oled1.SCL', 'other'),
      ],
      inputs: { soil1: { moisture: 25 } },
      code: `#include <OLED.h>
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
`,
    },
  },
  {
    id: 'strength',
    title: 'Strength tester',
    summary: 'Press the pad: a servo needle shows how hard, a bell rings at the top.',
    about: 'A force-sensing resistor’s resistance falls as you press harder. With a 10 kΩ resistor to GND, A0 reads higher the harder you push. A servo swings a needle to show it, the needle holds your best for a moment, and a hard enough press rings the bell.',
    learn: ["利用分压电路读取压力变化", "使用 millis() 计时", "记录并比较最佳成绩"],
    tryIt: ["按压场景中的压力垫", "在传感器窗口调整压力", "修改目标值，让挑战更容易"],
    build: {
      parts: [
        { id: 'fsr1', type: 'fsr', params: {}, at: { col: 5, row: 'c' } },
        { id: 'resistor1', type: 'resistor', params: { ohms: 10000 }, at: { col: 6, row: 'd' } },
        { id: 'buzzer1', type: 'buzzer', params: {}, at: { col: 20, row: 'b' } },
        { id: 'servo1', type: 'servo', params: {}, at: { x: 30, z: -72 } },
      ],
      wires: [
        wire('uno.5V', 'bb.5a', 'power'), wire('bb.6a', 'uno.A0', 'data'), wire('bb.10a', 'uno.GND', 'ground'),
        wire('uno.D8', 'bb.20a'), wire('bb.23a', 'uno.GND', 'ground'),
        wire('uno.D9', 'servo1.SIG', 'extra'), wire('uno.5V', 'servo1.V+', 'power'), wire('servo1.GND', 'uno.GND', 'ground'),
      ],
      code: `#include <Servo.h>
Servo needle;
const int PAD = A0, BELL = 8;
const int RING_AT = 880;
int best = 0;
unsigned long bestAt = 0;
bool rung = false;

void setup() {
  needle.attach(9);
  Serial.begin(9600);
}

void loop() {
  int force = analogRead(PAD);
  if (force >= best || millis() - bestAt > 1500) { best = force; bestAt = millis(); } // 保持最高值 1.5 秒
  needle.write(map(best, 0, 1023, 0, 180));
  if (best >= RING_AT && !rung) { tone(BELL, 1568, 400); rung = true; Serial.println("DING!"); }
  if (best < RING_AT - 100) rung = false;
  Serial.println(force);
  delay(40);
}
`,
    },
  },
  {
    id: 'parking',
    title: 'Parking sensor',
    summary: 'Distance sensor + traffic light: green, yellow, STOP.',
    about: 'Put it all together: the distance sensor watches the obstacle, and a traffic-light module shows green when there is room, yellow when it gets close, and red when it is time to stop. Comparisons choose which light is on.',
    learn: ["将传感器输入与灯光输出组合", "使用比较运算与逻辑运算", "复用之前学过的程序"],
    tryIt: ["将障碍物拖近传感器", "让黄灯在 40 厘米处开始亮起", "增加蜂鸣器作为近距离提示"],
    build: {
      parts: [
        { id: 'hcsr041', type: 'hcsr04', params: {}, at: { x: 150, z: 5 }, rot: 270 }, // facing the open right side: its obstacle stays off the breadboard
        { id: 'traffic1', type: 'traffic', params: {}, at: { col: 15, row: 'c' } },
      ],
      wires: [
        wire('uno.5V', 'hcsr041.VCC', 'power'), wire('uno.D9', 'hcsr041.TRIG', 'other'), wire('hcsr041.ECHO', 'uno.D10', 'data'), wire('hcsr041.GND', 'uno.GND', 'ground'),
        wire('uno.D4', 'bb.15a'), wire('uno.D3', 'bb.16a', 'extra'), wire('uno.D2', 'bb.17a', 'data'), wire('bb.18a', 'uno.GND', 'ground'),
      ],
      inputs: { hcsr041: { cm: 50 } },
      code: `const int TRIG = 9, ECHO = 10;
const int RED = 4, YELLOW = 3, GREEN = 2;

long distanceCm() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long cm = distanceCm();
  digitalWrite(GREEN, cm > 30);
  digitalWrite(YELLOW, cm > 15 && cm <= 30);
  digitalWrite(RED, cm <= 15);
  Serial.print(cm);
  Serial.println(" cm");
  delay(80);
}
`,
    },
  },
];
