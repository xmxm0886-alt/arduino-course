import { wire, type Project } from './types';

export const SOUND_LIGHT: Project = {
  id: 'lesson-sound-light',
  title: '声控灯实验',
  summary: '拍手一次开灯，再拍一次关灯，体验数字输入与状态切换。',
  about: '声音传感器的数字输出接入 D3，Arduino 每检测到一次新的高电平，就切换 D2 上的 LED。3D 电路用按钮代替传感器的数字输出，「模拟拍手」和麦克风都可驱动这个输入。',
  learn: [
    '用 digitalRead() 读取声音传感器的数字输出。',
    '只在低电平变为高电平时切换灯光，并用 500 毫秒的间隔防止重复触发。',
    '实物接线：声音传感器 VCC 接 5 V、GND 接 GND、DO 接 D3。D2 接 LED 正极，LED 负极经 220 Ω 电阻接 GND。',
  ],
  tryIt: [
    '点击「运行」，等待程序开始运行。',
    '点击「模拟拍手」点亮 LED，间隔片刻再点击一次让它熄灭。',
    '也可以点击「开启麦克风」，授权后在安静环境中拍手。观察灯光和串口中的 LED ON / LED OFF。',
  ],
  build: {
    parts: [
      { id: 'button1', type: 'button', params: {}, at: { col: 10, row: 'e' } },
      { id: 'resistor1', type: 'resistor', params: { ohms: 10000 }, at: { col: 12, row: 'c' } },
      { id: 'led1', type: 'led', params: { color: 'green' }, at: { col: 20, row: 'd' } },
      { id: 'resistor2', type: 'resistor', params: { ohms: 220 }, at: { col: 21, row: 'b' } },
    ],
    wires: [
      wire('uno.5V', 'bb.10a', 'power'),
      wire('uno.D3', 'bb.12a', 'data'),
      wire('bb.16a', 'uno.GND', 'ground'),
      wire('uno.D2', 'bb.20a'),
      wire('bb.25a', 'uno.GND', 'ground'),
    ],
    code: `const int SOUND_PIN = 3;
const int LED_PIN = 2;
const unsigned long TRIGGER_INTERVAL = 500;
bool ledOn = false;
int lastSound = LOW;
unsigned long lastTrigger = 0;
bool triggered = false;

void setup() {
  pinMode(SOUND_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  Serial.begin(9600);
  Serial.println("Ready");
}

void loop() {
  int sound = digitalRead(SOUND_PIN);
  unsigned long now = millis();

  // 只处理上升沿，持续的声音信号不会反复切换灯光
  if (sound == HIGH && lastSound == LOW &&
      (!triggered || now - lastTrigger >= TRIGGER_INTERVAL)) {
    ledOn = !ledOn;
    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
    Serial.println(ledOn ? "LED ON" : "LED OFF");
    lastTrigger = now;
    triggered = true;
  }
  lastSound = sound;
}
`,
  },
};
