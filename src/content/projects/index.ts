import { LED_LESSON } from './ledLesson';
import { BASICS } from './basics';
import { MORE } from './more';
import { COURSE_EXTRAS } from './courseExtras';
import { SOUND_LIGHT } from './soundLight';
import type { Project } from './types';
export type { Project } from './types';
const zh: Record<string,[string,string,string]> = {
 board:['认识 Arduino 主板','观察 UNO 的组成与板载 LED。','学习 UNO 引脚、板载 LED 和串口输出。'],
 blink:['点亮并闪烁 LED','认识 LED 极性、限流电阻和数字输出。','数字口通过电阻控制 LED，电流返回 GND；电阻用于限流。'],
 button:['按钮控制 LED','学习输入、下拉电阻与高低电平。','按住按钮后输入状态改变，松开时下拉电阻帮助输入保持低电平。'],
 knob:['电位器与 PWM 调光','旋转旋钮，观察亮度变化。','模拟口读取电位器滑动端，PWM 改变 LED 的平均亮度。'],
 rgb:['RGB 三色灯','观察红绿蓝三路输出。','分别控制红、绿、蓝通道，改变它们的亮度来混合颜色。'],
 'night-light':['光敏电阻与小夜灯','光线变化控制灯光。','光敏电阻与固定电阻组成分压电路，通过模拟口读取变化。'],
 distance:['超声波测距','观察回波测距和串口读数。','HC-SR04 测量回波时间来估算距离；真实测量受物体和环境影响。'],
 tune:['蜂鸣器播放音调','使用程序控制音调。','程序周期性改变输出，让蜂鸣器产生声音。'],
 piano:['迷你电子琴','用按钮与蜂鸣器弹奏。','扫描按钮输入，按不同按键播放不同音调。'],
 motor:['控制直流电机','学习电机驱动与保护。','使用驱动元件控制电机电流，并考虑电感断电时的保护。'],
 thermostat:['温度与风扇','读取温度并控制风扇。','温度传感器读数进入程序，达到条件后控制风扇。'],
 servo:['舵机角度控制','观察舵机转向指定角度。','程序发送控制信号，舵机转到相应位置。'],
 wheel:['步进电机转盘','用步进电机驱动转盘。','驱动电路按顺序控制线圈，使转盘逐步转动。'],
 plant:['智能植物监测','模拟土壤湿度与显示。','读取湿度并在屏幕显示植物状态；模拟数值并非真实测量。'],
 strength:['压力挑战','通过压力传感器控制反馈。','压力改变传感器电阻，程序读取变化并控制输出。'],
 parking:['超声波停车提醒','将距离检测与交通灯组合。','根据测得的距离区间切换提示灯。']};
// 从基础输入输出逐步进入传感器和综合项目。
const order = [
 'board','course-heartbeat','blink','lesson-led-flow','lesson-led-blink','lesson-led-button','lesson-sound-light','course-sos','course-breathe',
 'button','course-button-toggle','course-counter','knob','course-knob-speed','course-five-bright',
 'rgb','course-rgb-moods','tune','course-music','piano','night-light','course-light-alarm',
 'distance','course-distance-zones','servo','course-servo-positions','motor','course-fan-levels',
 'thermostat','course-temp-alarm','parking','course-parking','wheel','plant','strength'
];
export const PROJECTS: Project[] = [...BASICS, ...MORE, ...COURSE_EXTRAS, ...LED_LESSON, SOUND_LIGHT].sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id)).map(p => { const t=zh[p.id]; return t ? {...p,title:t[0],summary:t[1],about:t[2]} : p; });
export const projectById = (id: string) => PROJECTS.find((p) => p.id === id);
