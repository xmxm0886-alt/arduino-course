/* ==========================================================================
   绛州四艺 · 砚鼓画塑  ——  交互逻辑
   --------------------------------------------------------------------------
   ▸ Arduino 通过 Web Serial 以 115200 波特率通信
   ▸ 上行：S,<A0>,<A1>   下行：L,r,g,b / D,freq,dur / P / X / T
   ▸ 无硬件时自动进入模拟模式，可完整游玩
   ========================================================================== */
(() => {
'use strict';

/* ---------------------------------------------------------------- 基础工具 */
const $  = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp  = (a, b, t) => a + (b - a) * t;
const nowMs = () => performance.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => Math.round(n).toLocaleString('zh-CN');

/* 全局错误兜底：任何异常都提示出来，避免静默白屏 */
window.addEventListener('error', e => {
  console.error(e.error || e.message);
  toast('运行异常：' + (e.message || '未知'));
});

/* ---------------------------------------------------------------- 提示条 */
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
}

/* ---------------------------------------------------------------- 音频引擎 */
const AU = {
  ctx: null, master: null, noiseBuf: null, ready: false,
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.34;
    this.master.connect(this.ctx.destination);
    // 预生成噪声
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    this.ready = true;
  },
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  noise(t, dur, gain, hp = 800, lp = 6000) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hpf = this.ctx.createBiquadFilter(); hpf.type = 'highpass'; hpf.frequency.value = hp;
    const lpf = this.ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = lp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hpf).connect(lpf).connect(g).connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  },
  /* 鼓心：低频下潜 + 鼓皮噪声 */
  drum(vol = 1, pitch = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(180 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(46 * pitch, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95 * vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.36);
    this.noise(t, 0.09, 0.30 * vol, 400, 2200);
  },
  /* 鼓边：清脆木击 */
  rim(vol = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(1180, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.05);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42 * vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.10);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.12);
    this.noise(t, 0.045, 0.22 * vol, 1800, 9000);
  },
  /* 木板节拍 */
  tick(vol = .5) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.03, 0.10 * vol, 2400, 7000);
  },
  /* 套色成功的清音 */
  chime(base = 660) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    [0, 0.08, 0.16].forEach((off, i) => {
      const o = this.ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = base * (i === 0 ? 1 : i === 1 ? 1.25 : 1.5);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.exponentialRampToValueAtTime(0.22, t + off + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.7);
      o.connect(g).connect(this.master);
      o.start(t + off); o.stop(t + off + 0.75);
    });
  },
  /* 按键轻响 */
  ui(freq = 880) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.10, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.2);
  },
  /* 研墨的沙沙声 */
  grind(vol = .4) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.09, 0.055 * vol, 300, 1400);
  }
};

/* ---------------------------------------------------------------- 硬件桥 */
const HW = {
  mode: 'idle',            // idle | connecting | live | sim
  port: null, reader: null, writer: null,
  raw: { a0: 1023, a1: 1023 },
  sm:  { a0: 1023, a1: 1023 },
  moist: 0, light: 0,      // 归一化 0..1
  lightPrev: 0,
  lastRx: 0, rxCount: 0, hz: 0,
  version: '',
  waveOn: false,
  transport: 'serial',      // serial | http（本地桥）
  userSim: false,           // 玩家主动选择模拟模式
  /* 4 秒滚动窗口：用来判断某个通道是不是"死"的 */
  win: { a0min: 1023, a0max: 0, a1min: 1023, a1max: 0, a0Range: 0, a1Range: 0, t: 0 },
  _ledAt: 0, _ledPending: null,
  _q: null, _pumping: false,

  cal: (() => {
    const d = { mDry: 820, mWet: 300, lDark: 60, lBright: 960 };
    try { return Object.assign(d, JSON.parse(localStorage.getItem('jz.cal') || '{}')); }
    catch (e) { return d; }
  })(),
  saveCal() { try { localStorage.setItem('jz.cal', JSON.stringify(this.cal)); } catch (e) {} },

  /* ---- 串口连接 ---- */
  async connect() {
    if (!('serial' in navigator)) {
      throw new Error('当前浏览器不支持 Web Serial，请使用 Chrome / Edge');
    }
    this.mode = 'connecting';
    updateHwChip();
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200, bufferSize: 2048 });
    this.port = port;
    this.writer = port.writable.getWriter();

    // 读循环
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    this.reader = decoder.readable.getReader();
    this._readLoop();

    // 握手
    await sleep(1600);                 // UNO 打开串口会复位
    this.write('P');
    const deadline = nowMs() + 3000;
    while (nowMs() < deadline) {
      if (this.rxCount > 3) break;
      await sleep(100);
    }
    if (this.rxCount < 3) {
      throw new Error('未收到数据：请确认 Arduino 已烧录固件并选择正确串口');
    }
    this.mode = 'live';
    this.lastRx = nowMs();
    updateHwChip();
    startWatchdog();
    return true;
  },

  async _readLoop() {
    let buf = '';
    try {
      while (true) {
        const { value, done } = await this.reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          this._handleLine(line);
        }
        if (buf.length > 4096) buf = '';
      }
    } catch (e) {
      console.warn('串口读取中断', e);
    }
  },

  _handleLine(line) {
    if (!line) return;
    if (line[0] === 'S' && line[1] === ',') {
      const p = line.split(',');
      if (p.length >= 3) {
        const a0 = parseInt(p[1], 10), a1 = parseInt(p[2], 10);
        if (!isNaN(a0) && !isNaN(a1)) {
          this.raw.a0 = a0; this.raw.a1 = a1;
          this.rxCount++; this.lastRx = nowMs();
          scope.push(a0, a1);
        }
      }
    } else if (line.startsWith('P,OK')) {
      this.version = line.split(',')[2] || '';
    } else if (line.startsWith('V,')) {
      this.version = line.slice(2);
    }
  },

  write(cmd) {
    // 本地桥模式：命令走 HTTP 队列，避免并发连接堆积
    if (this.transport === 'http') {
      this._q = cmd;
      if (this._pumping) return;
      this._pumping = true;
      const step = () => {
        const c = this._q; this._q = null;
        if (!c) { this._pumping = false; return; }
        fetch('/api/cmd?c=' + encodeURIComponent(c), { cache: 'no-store' })
          .catch(() => {}).then(() => setTimeout(step, 8));
      };
      step();
      return;
    }
    if (!this.writer) return;
    try { this.writer.write(new TextEncoder().encode(cmd + '\n')).catch(() => {}); } catch (e) {}
  },
  led(r, g, b) {
    r = clamp(r | 0, 0, 255); g = clamp(g | 0, 0, 255); b = clamp(b | 0, 0, 255);
    const t = nowMs();
    this._ledPending = [r, g, b];
    if (t - this._ledAt < 45) return;
    this._ledAt = t;
    this.write(`L,${r},${g},${b}`);
  },
  beep(freq, dur) { this.write(`D,${Math.round(freq)},${Math.round(dur)}`); },
  stopSound() { this.write('X'); },
  setBuzzerType(t) { this.write('T,' + (t ? 1 : 0)); },
  allOff() { this.write('R'); },

  /* ---- 数值归一化 ---- */
  normMoist(v) {
    const { mDry, mWet } = this.cal;
    if (mDry === mWet) return 0;
    return clamp((mDry - v) / (mDry - mWet), 0, 1);
  },
  normLight(v) {
    const { lDark, lBright } = this.cal;
    if (lDark === lBright) return 0;
    return clamp((v - lDark) / (lBright - lDark), 0, 1);
  },

  /* ---- 每帧更新 ---- */
  tick(dt) {
    if (this.mode === 'live') {
      const s = 0.22;
      this.sm.a0 = lerp(this.sm.a0, this.raw.a0, s);
      this.sm.a1 = lerp(this.sm.a1, this.raw.a1, s);
      this.moist = this.normMoist(this.sm.a0);
      this.light = this.normLight(this.sm.a1);
    } else if (this.mode === 'sim') {
      // 模拟：水份自然阴干，可由「蘸水」补充
      SIM.moist = clamp(SIM.moist - 0.022 * dt, 0, 1);
      this.moist = SIM.moist;
      this.light = SIM.light;
      this.sm.a0 = lerp(1023, 300, this.moist);
      this.sm.a1 = lerp(this.cal.lDark, this.cal.lBright, this.light);
      this.raw.a0 = this.sm.a0; this.raw.a1 = this.sm.a1;
    }
    // 掌风击鼓：光量骤降
    if (this.waveOn && this.mode === 'live' && G.stage === 3) {
      const d = this.light - this.lightPrev;
      if (d < -0.17 && nowMs() - this._waveAt > 230) {
        this._waveAt = nowMs();
        S3.hit(0, 0);
      }
    }
    this.lightPrev = this.light;

    // 4 秒窗口内的峰峰值，用来识别"通道死了"
    const w = this.win;
    if (this.mode === 'live') {
      if (this.raw.a1 < w.a1min) w.a1min = this.raw.a1;
      if (this.raw.a1 > w.a1max) w.a1max = this.raw.a1;
      if (this.raw.a0 < w.a0min) w.a0min = this.raw.a0;
      if (this.raw.a0 > w.a0max) w.a0max = this.raw.a0;
      if (!w.t) w.t = nowMs();
      if (nowMs() - w.t >= 4000) {
        w.a1Range = w.a1max - w.a1min;
        w.a0Range = w.a0max - w.a0min;
        w.a1min = 1023; w.a1max = 0; w.a0min = 1023; w.a0max = 0;
        w.t = nowMs();
      }
    }
  },
  _waveAt: 0
};

/* ---------------------------------------------------------------- 本地串口桥
   由 serve.ps1 提供：网页用 HTTP 直接读 COM3，无需 Web Serial 弹窗
   GET /api/health · /api/sensors · /api/cmd */
const Bridge = {
  ok: false, port: '', seq: -1, timer: null, busy: false, fails: 0,
  async probe() {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return false;
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      if (!r.ok) throw new Error('no');
      const j = await r.json();
      this.ok = !!j.ok;
      this.port = j.port || '';
      return this.ok;
    } catch (e) { this.ok = false; return false; }
  },
  start() {
    if (this.timer) return;
    this.poll();
    this.timer = setInterval(() => this.poll(), 60);
  },
  stop() { clearInterval(this.timer); this.timer = null; },
  async poll() {
    if (this.busy) return;
    this.busy = true;
    try {
      const r = await fetch('/api/sensors', { cache: 'no-store' });
      const j = await r.json();
      this.fails = 0;
      if (j && typeof j.a0 === 'number') {
        HW.raw.a0 = j.a0; HW.raw.a1 = j.a1;
        if (j.seq !== this.seq) {
          this.seq = j.seq; HW.rxCount++; HW.lastRx = nowMs();
          if (HW.mode !== 'live' && !HW.userSim) { HW.mode = 'live'; updateHwChip(); }
        }
        scope.push(j.a0, j.a1);
      }
    } catch (e) {
      if (++this.fails > 12) this.stop();
    } finally { this.busy = false; }
  }
};

/* 串口看门狗：掉线自动转模拟 */
let watchdogTimer = null;
function startWatchdog() {
  clearInterval(watchdogTimer);
  watchdogTimer = setInterval(() => {
    if (HW.mode !== 'live') return;
    if (nowMs() - HW.lastRx > 4000) {
      toast('串口数据中断，已切换为模拟模式');
      HW.mode = 'sim';
      updateHwChip();
      SIM.reset();
    }
  }, 2000);
}

function updateHwChip() {
  const chip = $('#hwChip'), txt = $('#hwText');
  chip.classList.remove('is-live', 'is-sim');
  if (HW.mode === 'live') { chip.classList.add('is-live'); txt.textContent = 'Arduino 已连接'; }
  else if (HW.mode === 'sim') { chip.classList.add('is-sim'); txt.textContent = '模拟模式'; }
  else if (HW.mode === 'connecting') { txt.textContent = '连接中…'; }
  else { txt.textContent = '未连接'; }
  const srcA = $('#mSrc'), srcB = $('#lSrc');
  if (srcA) { srcA.textContent = HW.mode === 'live' ? '传感器 A0' : '模拟信号'; srcA.classList.toggle('is-sim', HW.mode !== 'live'); }
  if (srcB) { srcB.textContent = HW.mode === 'live' ? '传感器 A1' : '模拟信号'; srcB.classList.toggle('is-sim', HW.mode !== 'live'); }
}

/* 模拟传感器模型 */
const SIM = {
  moist: 0.72,
  light: 0.62,
  reset() { this.moist = 0.72; this.light = 0.62; },
  spray() { this.moist = clamp(this.moist + 0.20, 0, 1); }
};

/* ---------------------------------------------------------------- 示波器 */
const scope = {
  a: new Float32Array(120), b: new Float32Array(120), n: 0,
  push(a0, a1) {
    this.a[this.n % 120] = a0 / 1023;
    this.b[this.n % 120] = a1 / 1023;
    this.n++;
  },
  draw() {
    const cv = $('#scope'); if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const draw = (arr, color) => {
      ctx.beginPath();
      ctx.strokeStyle = color; ctx.lineWidth = 1.2;
      for (let i = 0; i < 120; i++) {
        const v = arr[(this.n + i) % 120];
        const x = (i / 119) * W;
        const y = H - 3 - v * (H - 6);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    };
    draw(this.a, 'rgba(43,95,125,.75)');
    draw(this.b, 'rgba(217,148,47,.8)');
  }
};
setInterval(() => scope.draw(), 60);

/* ---------------------------------------------------------------- 游戏状态 */
const G = {
  stage: 0,          // 0 入场 1..4 关卡 5 尾声
  score: 0,
  parts: { s1: 0, s2: 0, s3: 0, s4: 0 },
  wave: false
};

const VIEWS = { intro: 'viewIntro', 1: 'viewS1', 2: 'viewS2', 3: 'viewS3', 4: 'viewS4', end: 'viewEnd' };

function showView(key) {
  const target = VIEWS[key];
  $$('.view').forEach(v => {
    if (v.id === target) return;
    if (v.classList.contains('is-active')) {
      v.classList.remove('is-active');
      v.classList.add('is-leaving');
      setTimeout(() => v.classList.remove('is-leaving'), 400);
    }
  });
  const el = document.getElementById(target);
  el.classList.remove('is-leaving');
  // 强制重排以重播入场动画
  void el.offsetWidth;
  el.classList.add('is-active');
}

function setStep(n) {
  $$('.step').forEach(s => {
    const i = +s.dataset.step;
    s.classList.remove('is-active', 'is-done', 'is-idle');
    if (i < n) s.classList.add('is-done');
    else if (i === n) s.classList.add('is-active');
    else s.classList.add('is-idle');
  });
}

function addScore(v) {
  G.score += v;
  const el = $('#scoreVal');
  el.textContent = fmt(G.score);
  el.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'ease-out' });
}

function setHint(txt) { $('#hintText').innerHTML = '<span class="hint-key">※</span> ' + txt; }

/* ---------------------------------------------------------------- 第一艺 研墨 */
const S1 = {
  ink: 0, fitSum: 0, fitN: 0, moved: 0,
  dragging: false, lastAng: null, quality: 0, finished: false,
  band: [0.58, 0.82],

  enter() {
    this.ink = 0; this.fitSum = 0; this.fitN = 0; this.moved = 0;
    this.finished = false; this.dragging = false; this.lastAng = null;
    this._dryHint = false;
    if (HW.mode === 'sim') SIM.moist = 0.72;
    this.render();
    $('#railTip').textContent = HW.mode === 'live'
      ? '墨锭画圈研磨，越接近宜湿区，出墨越快。'
      : '墨锭画圈研磨；点「蘸水润砚」补水。';
    setHint('按住砚台画圈研磨 · 水份落在绿区时出墨最快');
    updateHwChip();
  },

  bind() {
    const art = $('#artS1'), hint = $('#grindHint');
    const toSvg = e => {
      const svg = art.querySelector('svg');
      const r = svg.getBoundingClientRect();
      // viewBox 520x520，等比
      const scale = Math.min(r.width, r.height) / 520;
      const ox = r.left + (r.width - 520 * scale) / 2;
      const oy = r.top + (r.height - 520 * scale) / 2;
      return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
    };
    const angleAt = (x, y) => Math.atan2(y - 292, x - 260);

    const down = e => {
      if (this.finished) return;
      const p = toSvg(e);
      const d = Math.hypot(p.x - 260, (p.y - 292) * 1.3);
      if (d > 210) return;
      this.dragging = true;
      this.lastAng = angleAt(p.x, p.y);
      hint.classList.add('is-off');
      $('.ink-stick').classList.add('is-grinding');
      art.setPointerCapture?.(e.pointerId);
      AU.grind(1);
      moveStick(p.x, p.y);
    };
    const move = e => {
      if (!this.dragging || this.finished) return;
      const p = toSvg(e);
      moveStick(p.x, p.y);
      const a = angleAt(p.x, p.y);
      let d = a - this.lastAng;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      d = clamp(d, -0.65, 0.65);
      this.lastAng = a;
      this.moved += Math.abs(d);
      if (Math.abs(d) > 0.02) spawnRipple(p.x, p.y);
      if (Math.abs(d) > 0.03) AU.grind(0.5);
    };
    const up = () => {
      this.dragging = false; this.lastAng = null;
      $('.ink-stick').classList.remove('is-grinding');
    };

    art.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    $('#btnWater').addEventListener('click', () => {
      AU.ui(520);
      if (HW.mode === 'sim') { SIM.spray(); toast('已蘸水 · 砚堂水份上升'); }
      else if (HW.mode === 'live') toast('请把土壤湿度探头浸入水中一下再取出');
      else toast('请先连接装置或选择模拟模式');
    });
  },

  update(dt) {
    if (this.finished) return;
    const m = HW.moist;
    const fit = m >= this.band[0] && m <= this.band[1] ? 1.5
      : (m > this.band[0] - 0.14 && m < this.band[1] + 0.14) ? 0.9 : 0.62;

    // 太干时点一句，别让玩家摸不着头脑
    if (m < 0.18 && !this._dryHint) {
      this._dryHint = true;
      toast(HW.mode === 'live' ? '砚堂偏干：把湿度探头蘸一下水，出墨会快很多' : '砚堂偏干：点「蘸水润砚」补水', 3000);
    }

    if (this.moved > 0) {
      const gain = this.moved * 0.015 * fit;
      this.ink = clamp(this.ink + gain, 0, 1);
      this.fitSum += fit * this.moved; this.fitN += this.moved;
      this.moved = 0;
    }
    this.render();
    if (this.ink >= 0.999) this.finish();
  },

  render() {
    const mk = 110 - this.ink * 196;
    const liq = $('#inkLiquid');
    if (liq) liq.setAttribute('transform', `translate(0,${mk.toFixed(1)})`);
    // 液面宽度随砚堂椭圆收窄，才有"墨在池中"的立体感
    const surf = $('#inkSurface');
    if (surf) {
      const absY = 287 + mk;
      const k = 1 - Math.pow((absY - 292) / 104, 2);
      surf.setAttribute('rx', (k > 0 ? 150 * Math.sqrt(k) : 0).toFixed(1));
    }
    const ring = $('#inkRing');
    if (ring) ring.style.strokeDashoffset = (326.7 * (1 - this.ink)).toFixed(1);
    const pct = $('#inkPct');
    if (pct) pct.innerHTML = Math.round(this.ink * 100) + '<em>%</em>';

    const m = HW.moist;
    $('#mPct').textContent = Math.round(m * 100) + '%';
    $('#mFill').style.height = (m * 100) + '%';
    $('#mFill').style.background = (m >= this.band[0] && m <= this.band[1])
      ? 'linear-gradient(180deg, rgba(74,150,110,.95), rgba(38,96,68,.95))'
      : 'linear-gradient(180deg, rgba(58,110,140,.95), rgba(30,66,92,.95))';
    $('#mBand').style.bottom = (this.band[0] * 100) + '%';
    $('#mBand').style.height = ((this.band[1] - this.band[0]) * 100) + '%';
  },

  finish() {
    this.finished = true;
    $('.ink-stick')?.classList.remove('is-grinding');
    const q = this.fitN > 0 ? clamp(this.fitSum / this.fitN, 0, 1) : 0.3;
    this.quality = q;
    const pts = Math.round(100 + q * 200);
    G.parts.s1 = pts;
    addScore(pts);
    AU.chime(720);
    HW.led(30, 60, 90);
    toast(`墨成 · 研墨品质 ${Math.round(q * 100)}%　+${pts}`);
    setTimeout(() => enterStage(2), 1500);
  }
};

function moveStick(x, y) {
  const g = $('#inkStick');
  if (!g) return;
  const nx = clamp(x, 150, 370), ny = clamp(y, 220, 360);
  g.setAttribute('transform', `translate(${nx.toFixed(1)},${ny.toFixed(1)})`);
}
function spawnRipple(x, y) {
  const layer = $('#rippleLayer');
  if (!layer || layer.childElementCount > 8) return;
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 10);
  c.setAttribute('class', 'ripple');
  layer.appendChild(c);
  setTimeout(() => c.remove(), 1000);
}

/* ---------------------------------------------------------------- 第二艺 晒版 */
const S2 = {
  plan: [
    { layer: 1, name: '墨线版', band: [0.00, 0.22], need: 1.4, tip: '「墨线版」需在暗处落版' },
    { layer: 2, name: '朱砂版', band: [0.28, 0.50], need: 1.5, tip: '「朱砂版」宜弱光慢晒' },
    { layer: 3, name: '藤黄版', band: [0.56, 0.78], need: 1.6, tip: '「藤黄版」需中等进光' },
    { layer: 4, name: '石青版', band: [0.84, 1.00], need: 1.7, tip: '「石青版」要足光定色' }
  ],
  idx: 0, exp: 0, timeSum: 0, doneCount: 0, finished: false,
  manual: false, manualLight: 0.1,
  _watch: { min: 1023, max: 0, t: 0 },

  enter() {
    this.idx = 0; this.exp = 0; this.timeSum = 0; this.doneCount = 0; this.finished = false;
    this._watch = { min: 1023, max: 0, t: nowMs() };
    this._autoDone = false;
    this.reveal = 0;
    this.renderPrint();
    $$('#layerStrip .ls-item').forEach(i => i.classList.remove('is-on'));
    if (!this._bound) {
      this._bound = true;
      $('#btnManualLight').addEventListener('click', () => this.setManual(!this.manual));
    }
    this.syncManualUI();
    this.syncUI();
    setHint(HW.mode === 'live'
      ? '用手掌遮住光敏电阻来调节进光量 · 停在目标区间填满进度'
      : '在画面上下移动鼠标来调节进光量 · 停在目标区间填满进度');
  },

  /* 年画显影：径向揭示 + 四段色相推进（墨线 -> 朱 -> 黄 -> 全彩） */
  renderPrint() {
    const art = $('#printArt');
    const paper = $('#printPaper');
    if (!art) return;
    const n = clamp(this.reveal || 0, 0, 4);
    const r = [0, 30, 55, 80, 108][n];
    art.style.setProperty('--reveal', r + '%');
    const filters = [
      'grayscale(1) contrast(1.75) brightness(.85)',
      'grayscale(1) contrast(1.7) brightness(.92)',
      'sepia(.85) saturate(2.0) hue-rotate(-14deg) contrast(1.1)',
      'sepia(.45) saturate(1.7) hue-rotate(12deg) contrast(1.05)',
      'none'
    ];
    art.style.filter = filters[n];
    paper?.classList.toggle('is-done', n >= 4);
  },

  /* 光敏不可用时的兜底：鼠标 / 方向键控光 */
  setManual(on, auto) {
    this.manual = !!on;
    if (on) {
      this.manualLight = clamp(HW.light, 0, 1);
      if (this.manualLight > 0.95) this.manualLight = 0.1;
    }
    this.syncManualUI();
    if (auto) toast('光敏读数始终不变，已自动切换为「鼠标控光」· 建议检查 A1 的 10kΩ 下拉电阻', 4600);
    else toast(on ? '已切换为鼠标控光：上下移动鼠标 / ↑↓' : '已切回光敏电阻控光');
  },

  syncManualUI() {
    const b = $('#btnManualLight');
    if (b) b.classList.toggle('is-on', this.manual);
    const s = $('#manualState');
    if (s) s.textContent = this.manual ? '开' : '关';
    const tip = $('#railTip2');
    if (tip) tip.textContent = this.manual
      ? '上下移动鼠标（或 ↑↓ 方向键）调节光量。'
      : '手掌靠近/离开光敏电阻即可调节曝光。停留至色层满格。';
    const tag = $('#lSrc');
    if (tag) {
      tag.textContent = this.manual ? '手动控光' : (HW.mode === 'live' ? '传感器 A1' : '模拟信号');
      tag.classList.toggle('is-sim', this.manual || HW.mode !== 'live');
    }
  },

  syncUI() {
    const p = this.plan[this.idx];
    if (!p) return;
    $('#lNeed').textContent = `目标 ${Math.round(p.band[0] * 100)}–${Math.round(p.band[1] * 100)}%`;
    $('#lBand').style.left = (p.band[0] * 100) + '%';
    $('#lBand').style.width = ((p.band[1] - p.band[0]) * 100) + '%';
    $('#expLabel').textContent = p.name.replace('版', '');
    $('#expNote').innerHTML = `<b>${p.name}</b> ${p.tip}`;
    $('#expNote').style.borderLeftColor = ['', '#1c1a17', '#b7352a', '#d9942f', '#2b5f7d'][p.layer];
  },

  update(dt) {
    if (this.finished) return;
    const p = this.plan[this.idx];

    // 光敏"死了"（窗口内峰峰值 < 4）→ 自动切鼠标控光，别让关卡卡死
    if (HW.mode === 'live' && !this.manual && !this._autoDone) {
      const v = HW.raw.a1;
      if (v < this._watch.min) this._watch.min = v;
      if (v > this._watch.max) this._watch.max = v;
      if (nowMs() - this._watch.t > 2600) {
        if (this._watch.max - this._watch.min < 4) { this._autoDone = true; this.setManual(true, true); }
        else this._watch = { min: 1023, max: 0, t: nowMs() };
      }
    }

    const L = this.manual ? this.manualLight : HW.light;
    const inBand = L >= p.band[0] && L <= p.band[1];

    if (inBand) {
      this.exp = clamp(this.exp + dt / p.need, 0, 1);
      this.timeSum += dt;
      $('#printPaper')?.classList.add('is-exposing');
    } else {
      this.exp = clamp(this.exp - dt * 0.55, 0, 1);
      $('#printPaper')?.classList.remove('is-exposing');
    }

    $('#expRing').style.strokeDashoffset = (326.7 * (1 - this.exp)).toFixed(1);
    $('#expPct').innerHTML = Math.round(this.exp * 100) + '<em>%</em>';
    $('#lPct').textContent = Math.round(L * 100) + '%';
    $('#lNeedle').style.left = `calc(${(L * 100).toFixed(1)}% - 1px)`;
    $('#lFill').style.width = '0';
    $('#printHand').style.opacity = clamp((0.55 - L) / 0.55, 0, 1) * 0.85;
    $('#printGlow').style.opacity = clamp((L - 0.55) / 0.45, 0, 1) * 0.55;

    if (this.exp >= 0.999) this.completeLayer();
  },

  completeLayer() {
    const p = this.plan[this.idx];
    this.reveal = Math.min(4, (this.reveal || 0) + 1);
    this.renderPrint();
    $$('#layerStrip .ls-item')[this.idx]?.classList.add('is-on');
    AU.chime(520 + this.idx * 90);
    HW.led(255, 255, 255);
    toast(`${p.name} 落版`);
    this.idx++; this.exp = 0;
    if (this.idx >= this.plan.length) this.finish();
    else this.syncUI();
  },

  finish() {
    this.finished = true;
    const ideal = 1.4 + 1.5 + 1.6 + 1.7;
    const q = clamp(ideal / Math.max(ideal, this.timeSum), 0.3, 1);
    const pts = Math.round(60 + q * 190);
    G.parts.s2 = pts;
    addScore(pts);
    AU.chime(880);
    HW.led(200, 160, 80);
    toast(`四色归位 · 套色品质 ${Math.round(q * 100)}%　+${pts}`);
    setTimeout(() => enterStage(3), 1600);
  }
};

/* ---------------------------------------------------------------- 第三艺 击鼓 */
const S3 = {
  bpm: 104,
  notes: [], doms: {}, laneEls: [],
  startAt: 0, running: false, finished: false,
  combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0,
  hitY: 300, lead: 0, lastBeat: -1, countdownShown: 0,

  /* 传统鼓乐节奏型：8 分音符网格，每小节 8 格 */
  bars: [
    [[0, 0], [2, 0], [4, 0], [6, 0]],
    [[0, 0], [2, 0], [4, 0], [6, 0], [7, 1]],
    [[0, 0], [1, 1], [2, 0], [3, 1], [4, 0], [5, 1], [6, 0], [7, 1]],
    [[0, 0], [1, 0], [2, 1], [3, 0], [4, 0], [5, 1], [6, 0], [7, 0]],
    [[0, 0], [3, 1], [4, 0], [7, 1]],
    [[0, 0], [1, 0], [2, 0], [4, 1], [6, 0], [7, 0]],
    [[0, 1], [1, 1], [2, 1], [3, 1], [4, 0], [6, 0]],
    [[0, 0], [2, 0], [3, 1], [4, 0], [6, 0], [7, 1]],
    [[0, 0], [2, 1], [3, 0], [4, 0], [5, 1], [6, 0], [7, 1]]
  ],

  enter() {
    AU.init(); AU.resume();
    this.notes = []; this.doms = {};
    this.combo = 0; this.maxCombo = 0; this.perfect = 0; this.good = 0; this.miss = 0;
    this.running = false; this.finished = false; this.lastBeat = -1; this.pts = 0;
    $('#lanes').querySelectorAll('.note').forEach(n => n.remove());
    this.updateUI();
    this.layout();

    // 生成谱面
    const beat = 60000 / this.bpm;
    const eighth = beat / 2;
    const leadIn = 2600;
    let t = 0;
    this.bars.forEach(bar => {
      bar.forEach(([slot, lane]) => {
        this.notes.push({ t: t + slot * eighth, lane, judged: false, dom: null });
      });
      t += beat * 4;
    });
    this.notes.sort((a, b) => a.t - b.t);
    this.startAt = nowMs() + leadIn;
    this.length = t + 900;

    setHint('音符落到判线时按 空格（鼓心）/ J（鼓边）· 也可直接点击轨道');
    if (HW.mode === 'live' && HW.waveOn) toast('掌风击鼓已开：挥手遮光即可击鼓');
    this.running = true;
  },

  layout() {
    const lanes = $('#lanes');
    if (!lanes) return;
    this.hitY = lanes.clientHeight * 0.70;
    $('#judgeLine').style.top = this.hitY + 'px';
    this.laneEls = Array.from(lanes.querySelectorAll('.lane'));
  },

  update() {
    if (!this.running) return;
    const t = nowMs() - this.startAt;

    // 倒计时
    if (t < 0) {
      const c = Math.ceil(-t / 800);
      if (c !== this.countdownShown && c <= 3) {
        this.countdownShown = c;
        this.feedback(c > 0 ? String(c) : '起');
        AU.tick(1);
      }
      return;
    }
    this.countdownShown = 0;

    // 节拍器
    const beat = 60000 / this.bpm;
    const bt = Math.floor(t / beat);
    if (bt !== this.lastBeat && t < this.length - 600) {
      this.lastBeat = bt;
      AU.tick(0.35);
    }

    // 生成 / 定位
    const speed = 0.42; // px per ms
    for (const n of this.notes) {
      if (n.judged) continue;
      if (!n.dom) {
        const spawnT = n.t - (this.hitY + 70) / speed;
        if (t >= spawnT) {
          const el = document.createElement('div');
          el.className = 'note';
          el.dataset.lane = n.lane;
          el.innerHTML = `<div class="n-shape"><span>${n.lane === 0 ? '●' : '◆'}</span></div>`;
          this.laneEls[n.lane].appendChild(el);
          n.dom = el;
        } else continue;
      }
      const y = this.hitY - (n.t - t) * speed;
      n.dom.style.top = y.toFixed(1) + 'px';
      if (t > n.t + 190) { this.judgeNote(n, 'miss'); }
    }

    // 收尾
    if (t > this.length) this.finish();
  },

  hit(lane, offset = 0) {
    if (!this.running) return;
    const t = nowMs() - this.startAt;
    let best = null, bestDt = 1e9;
    for (const n of this.notes) {
      if (n.judged || n.lane !== lane) continue;
      const dt = Math.abs(n.t - t);
      if (dt < bestDt && dt <= 190) { best = n; bestDt = dt; }
    }
    // 无论是否命中都打鼓（手感和声音）
    this.visualHit(lane);
    if (!best) { AU.tick(0.6); return; }
    const grade = bestDt <= 55 ? 'perfect' : bestDt <= 120 ? 'good' : 'ok';
    this.judgeNote(best, grade);
  },

  judgeNote(n, grade) {
    if (n.judged) return;
    n.judged = true;
    if (n.dom) { n.dom.classList.add('is-judged'); setTimeout(() => n.dom?.remove(), 220); }

    let p = 0;
    if (grade === 'perfect') {
      this.perfect++; this.combo++; p = 10;
      this.feedback('完美', 'perfect');
    } else if (grade === 'good') {
      this.good++; this.combo++; p = 6;
      this.feedback('良', 'good');
    } else if (grade === 'ok') {
      this.good++; this.combo++; p = 3;
      this.feedback('可', 'ok');
    } else {
      this.miss++; this.combo = 0;
      this.feedback('失', 'miss');
    }
    // 过程分只占 60，剩余在关卡结算时补齐，保证分数只增不减
    if (p) {
      const add = Math.max(0, Math.min(p, 60 - this.pts));
      this.pts += add;
      if (add) addScore(add);
    }
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.updateUI();
  },

  visualHit(lane) {
    const drum = $('.drum');
    drum?.classList.add('is-hit');
    setTimeout(() => drum?.classList.remove('is-hit'), 80);
    const aura = $('#drumAura');
    if (aura) { aura.classList.remove('is-burst'); void aura.offsetWidth; aura.classList.add('is-burst'); }
    const laneHit = $('#laneHit' + lane);
    if (laneHit) {
      laneHit.style.height = '46%';
      setTimeout(() => { laneHit.style.height = '0'; }, 90);
    }
    if (lane === 0) {
      AU.drum(1); HW.led(190, 40, 30); HW.beep(150, 70);
    } else {
      AU.rim(1); HW.led(210, 140, 40); HW.beep(900, 45);
    }
  },

  feedback(text, cls) {
    const fb = $('#judgeFb');
    if (!fb) return;
    fb.textContent = text;
    fb.style.color = cls === 'perfect' ? '#b7352a' : cls === 'good' ? '#c8862a' : cls === 'ok' ? '#2b5f7d' : '#8a7a63';
    fb.classList.remove('is-show');
    void fb.offsetWidth;
    fb.classList.add('is-show');
  },

  updateUI() {
    $('#comboVal').textContent = this.combo;
    $('#stPerfect').textContent = this.perfect;
    $('#stGood').textContent = this.good;
    $('#stMiss').textContent = this.miss;
    const total = this.notes.length || 1;
    const acc = ((this.perfect + this.good * 0.7) / total) * 100;
    $('#accFill').style.width = clamp(acc, 0, 100) + '%';
    $('#accVal').textContent = this.perfect + this.good + this.miss > 0 ? acc.toFixed(1) + '%' : '--';
    if (this.combo > 0 && this.combo % 10 === 0) {
      const c = $('.combo-card');
      c.classList.remove('is-hot'); void c.offsetWidth; c.classList.add('is-hot');
    }
  },

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.running = false;
    const total = this.notes.length || 1;
    const acc = (this.perfect + this.good * 0.7) / total;
    const target = Math.round(clamp(acc, 0, 1) * 300);
    addScore(target - this.pts);       // 把过程分补齐/收敛到本关满分 300
    this.pts = target;
    G.parts.s3 = target;
    AU.drum(1); setTimeout(() => AU.drum(0.8), 180);
    HW.stopSound();
    toast(`鼓罢 · 准确率 ${(acc * 100).toFixed(1)}%　+${target}`);
    setTimeout(() => enterStage(4), 1700);
  }
};

/* ---------------------------------------------------------------- 第四艺 面塑 */
const S4 = {
  targets: [
    { name: '朱砂虎头', rgb: [181, 77, 64],  img: 'assets/mian-1.jpg' },
    { name: '藤黄虎头', rgb: [198, 140, 64], img: 'assets/mian-2.jpg' },
    { name: '石青虎头', rgb: [82, 117, 129], img: 'assets/mian-3.jpg' }
  ],
  round: 0, hold: 0, delta: 999, results: [], locked: false, finished: false,

  enter() {
    this.round = 0; this.hold = 0; this.results = []; this.locked = false; this.finished = false;
    this.pts = 0;
    this.setRound(0);
    setHint('拖动三条色条调色 · 与目标色误差 ≤ 18 并保持 1 秒');
    this.bindOnce();
    this.onSlide();
  },

  bindOnce() {
    if (this._bound) return;
    this._bound = true;
    ['R', 'G', 'B'].forEach(k => {
      $('#sl' + k).addEventListener('input', () => this.onSlide());
    });
  },

  setRound(i) {
    this.round = i;
    const t = this.targets[i];
    if (!t) return;
    const card = $('#mianCard'), img = $('#mianImg');
    if (card) card.classList.remove('is-done');
    if (img) img.src = t.img;
    $('#targetSwatch').style.background = `rgb(${t.rgb})`;
    $('#targetName').textContent = t.name;
    $('#roundNo').textContent = i + 1;
    $$('#roundDots i').forEach((d, k) => {
      d.classList.toggle('is-done', k < i);
      d.classList.toggle('is-now', k === i);
    });
    this.hold = 0;
    $('#matchRing').style.strokeDashoffset = 326.7;
    $('#matchPct').innerHTML = '0<em>%</em>';
  },

  onSlide() {
    const r = +$('#slR').value, g = +$('#slG').value, b = +$('#slB').value;
    $('#vR').textContent = r; $('#vG').textContent = g; $('#vB').textContent = b;
    const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
    $('#mixHex').textContent = hex.toUpperCase();
    $('#mixSwatch').style.background = hex;
    const tint = $('#mianTint');
    if (tint) tint.style.background = hex;
    HW.led(r, g, b);
    this.evaluate(r, g, b);
  },

  evaluate(r, g, b) {
    if (this.locked || this.finished) return;
    const t = this.targets[this.round];
    if (!t) return;
    const d = Math.max(Math.abs(r - t.rgb[0]), Math.abs(g - t.rgb[1]), Math.abs(b - t.rgb[2]));
    this.delta = d;
    $('#mixBadge').textContent = 'Δ ' + d;
    $('#mixBadge').classList.toggle('is-close', d <= 18);
  },

  update(dt) {
    if (this.locked || this.finished) return;
    const r = +$('#slR').value, g = +$('#slG').value, b = +$('#slB').value;
    this.evaluate(r, g, b);
    if (this.delta <= 18) {
      this.hold = clamp(this.hold + dt / 1.0, 0, 1);
      if (this.hold >= 1) this.lockRound();
    } else {
      this.hold = clamp(this.hold - dt * 1.4, 0, 1);
    }
    $('#matchRing').style.strokeDashoffset = (326.7 * (1 - this.hold)).toFixed(1);
    $('#matchPct').innerHTML = Math.round(this.hold * 100) + '<em>%</em>';
  },

  lockRound() {
    this.locked = true;
    const t = this.targets[this.round];
    this.results.push({ name: t.name, delta: this.delta });
    AU.chime(600 + this.round * 80);
    $('#mianCard')?.classList.add('is-done');
    const p = 30 + Math.max(0, 25 - this.delta);
    const add = Math.max(0, Math.min(p, 60 - this.pts));
    this.pts += add;
    if (add) addScore(add);
    toast(`「${t.name}」合色成功 · 误差 ${this.delta}`);
    const done = this.round + 1;
    $('#roundDots').children[this.round]?.classList.add('is-done');
    if (done >= this.targets.length) {
      setTimeout(() => this.finish(), 900);
    } else {
      setTimeout(() => {
        this.locked = false;
        this.setRound(done);
        // 新一局从暖面底色起步，避免一上来就是灰
        $('#slR').value = 195 + Math.floor(Math.random() * 50);
        $('#slG').value = 165 + Math.floor(Math.random() * 55);
        $('#slB').value = 120 + Math.floor(Math.random() * 60);
        this.onSlide();
      }, 900);
    }
  },

  finish() {
    this.finished = true;
    const avg = this.results.reduce((s, r) => s + r.delta, 0) / Math.max(1, this.results.length);
    const q = clamp(1 - avg / 120, 0, 1);
    const target = Math.round(clamp(60 + q * 180, 0, 250));
    addScore(target - this.pts);
    this.pts = target;
    G.parts.s4 = target;
    toast(`三色入面 · 合色精度 ${Math.round(q * 100)}%　+${target}`);
    setTimeout(() => enterEnd(), 1800);
  }
};

/* ---------------------------------------------------------------- 墨幕转场 */
const WIPE_META = {
  1: ['第 一 艺', '砚'],
  2: ['第 二 艺', '画'],
  3: ['第 三 艺', '鼓'],
  4: ['第 四 艺', '面'],
  5: ['四 艺 既 成', '成']
};
let wipeTimer = 0;
function runWipe(n) {
  const w = $('#wipe');
  if (!w) return;
  const meta = WIPE_META[n] || ['', ''];
  const k = $('#wipeKicker'), c = $('#wipeChar');
  if (k) k.textContent = meta[0];
  if (c) c.textContent = meta[1];
  w.classList.remove('is-on');
  void w.offsetWidth;
  w.classList.add('is-on');
  document.body.dataset.stage = String(n);
  clearTimeout(wipeTimer);
  wipeTimer = setTimeout(() => w.classList.remove('is-on'), 1150);
}

/* ---------------------------------------------------------------- 金尘 */
const Dust = {
  cvs: null, ctx: null, ps: [], w: 0, h: 0, raf: 0,
  init() {
    this.cvs = $('#dust');
    if (!this.cvs) return;
    this.ctx = this.cvs.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    for (let i = 0; i < 64; i++) this.ps.push(this.make(true));
    this.loop();
  },
  resize() {
    const d = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.cvs.width = Math.floor(this.w * d);
    this.cvs.height = Math.floor(this.h * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  },
  make(spread) {
    return {
      x: Math.random() * this.w,
      y: spread ? Math.random() * this.h : this.h + 24,
      r: Math.random() * 1.5 + 0.35,
      vy: -(Math.random() * 0.20 + 0.05),
      vx: (Math.random() - 0.5) * 0.10,
      a: Math.random() * 0.45 + 0.10,
      ph: Math.random() * 6.283,
      gold: Math.random() < 0.55
    };
  },
  loop() {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.w, this.h);
    const t = nowMs() / 1000;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i];
      p.y += p.vy; p.x += p.vx;
      if (p.y < -30 || p.x < -40 || p.x > this.w + 40) { this.ps[i] = this.make(false); continue; }
      const tw = 0.45 + 0.55 * Math.sin(p.ph + t * 1.7);
      const al = p.a * tw * 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fillStyle = p.gold
        ? `rgba(160,120,50,${(al * 0.85).toFixed(3)})`
        : `rgba(88,68,42,${(al * 0.80).toFixed(3)})`;
      ctx.fill();
      if (p.gold && p.r > 1.0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.6, 0, 6.283);
        ctx.fillStyle = `rgba(186,144,72,${(al * 0.12).toFixed(3)})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(() => this.loop());
  }
};

/* ---------------------------------------------------------------- 开场影像 */
let cineDone = false;
function initCine() {
  const cine = $('#cine');
  const video = $('#cineVideo');
  const skip = $('#cineSkip');
  if (!cine) return;

  const finish = () => {
    if (cineDone) return;
    cineDone = true;
    cine.classList.add('is-out');
    setTimeout(() => { cine.style.display = 'none'; }, 1100);
  };

  if (skip) skip.addEventListener('click', finish);
  // 点击画面任意处或按 Esc/空格 也可跳过
  cine.addEventListener('click', finish);
  window.addEventListener('keydown', e => {
    if (cineDone) return;
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      finish();
    }
  });
  if (video) {
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    try { video.currentTime = 0; } catch (e) {}
    const p = video.play();
    if (p && p.catch) p.catch(() => setTimeout(finish, 900));
  } else {
    finish();
  }
  // 兜底：无论发生什么，12.5 秒后一定进入
  setTimeout(finish, 12500);
}

/* ---------------------------------------------------------------- 流程控制 */
function enterStage(n) {
  G.stage = n;
  runWipe(n);
  setStep(n);
  showView(n);
  AU.ui(660 + n * 60);
  setHint(['', '按住砚台画圈研磨', '遮光控制进光量', '空格 / J 击鼓', '拖动色条调色'][n] || '');
  if (n === 1) S1.enter();
  if (n === 2) S2.enter();
  if (n === 3) S3.enter();
  if (n === 4) S4.enter();
}

function enterEnd() {
  G.stage = 5;
  runWipe(5);
  setStep(5);
  // 复制年画到尾声
  const wrap = $('#endPrintWrap');
  wrap.innerHTML = '<div class="end-print-paper"><img src="assets/print-phoenix.png" alt="百鸟朝凤"></div>';

  const breakdown = [
    ['澄泥研墨', G.parts.s1, 300],
    ['木版晒色', G.parts.s2, 250],
    ['鼓乐击节', G.parts.s3, 300],
    ['面塑赋彩', G.parts.s4, 250]
  ];
  $('#endScore').textContent = fmt(G.score);
  $('#endBreak').innerHTML = breakdown
    .map(([n, v, max]) => `<li><span>${n}</span><b>${v} / ${max}</b></li>`).join('');
  const rank = G.score >= 950 ? '一代名匠' : G.score >= 780 ? '绛州匠师' : G.score >= 550 ? '匠作学徒' : '初入门径';
  $('#endRank').textContent = rank;
  showView('end');
  setHint('四艺既成 · 感谢体验绛州非遗');
  AU.chime(520);
  setTimeout(() => AU.chime(780), 320);
  breatheLed();
  try { localStorage.setItem('jz.best', Math.max(G.score, +(localStorage.getItem('jz.best') || 0))); } catch (e) {}
}

let breathTimer = null;
function breatheLed() {
  clearInterval(breathTimer);
  let t = 0;
  breathTimer = setInterval(() => {
    t += 0.06;
    const k = (Math.sin(t) + 1) / 2;
    HW.led(200 * k + 20, 150 * k + 15, 60 * k + 10);
  }, 60);
}

/* ---------------------------------------------------------------- 硬件面板 */
function openHwPanel() {
  AU.init(); AU.resume();
  const m = HW.mode;
  const html = `
    <div class="hw-row">
      <span class="nm">连接状态</span>
      <span class="val" style="width:auto;color:${m === 'live' ? '#2f6b4c' : '#8a6413'}">
        ${m === 'live' ? '串口已连接 · ' + (HW.version || '正常') : m === 'sim' ? '模拟模式' : '未连接'}
      </span>
    </div>
    <div class="hw-row"><span class="nm">A0 土壤湿度</span>
      <div class="bar"><i id="hwBarA" style="background:linear-gradient(90deg,#6a9bb5,#2b5f7d)"></i></div>
      <span class="val" id="hwValA">${Math.round(HW.raw.a0)}</span></div>
    <div class="hw-row"><span class="nm">A1 光敏</span>
      <div class="bar"><i id="hwBarB" style="background:linear-gradient(90deg,#e8c27a,#d9942f)"></i></div>
      <span class="val" id="hwValB">${Math.round(HW.raw.a1)}</span></div>
    <div class="hw-row" style="border-bottom:none;padding-top:0">
      <span class="nm" style="font-size:10.5px">近 4 秒波动</span>
      <span style="flex:1;font-family:var(--sans);font-size:11.5px;color:#7a6c56">
        A1 <b id="hwRngB">--</b>　·　A0 <b id="hwRngA">--</b>
      </span>
    </div>
    <p style="font-size:11px;color:#8a6a3a;line-height:1.65;margin:2px 0 6px">
      数值一直纹丝不动 ＝ 这一路没真正接通。用手遮住光敏电阻，A1 的波动应大于 20。
    </p>

    <div style="margin:12px 0 4px;font-size:11.5px;color:#7a6c56;letter-spacing:1px">RGB 灯测试（D9 / D10 / D11）</div>
    <div class="hw-btns swatch-btns">
      <button data-led="255,0,0" style="background:#c13a2c" title="红"></button>
      <button data-led="0,180,60" style="background:#3f8a5f" title="绿"></button>
      <button data-led="0,60,220" style="background:#2b5f7d" title="蓝"></button>
      <button data-led="255,190,90" style="background:#e0a84a" title="暖白"></button>
      <button data-led="255,255,255" style="background:#f2ead6" title="白"></button>
      <button data-led="0,0,0" style="background:#1e1b17" title="灭"></button>
    </div>

    <div style="margin:12px 0 4px;font-size:11.5px;color:#7a6c56;letter-spacing:1px">蜂鸣器（D8）</div>
    <div class="hw-btns">
      <button data-beep="150,120">鼓心 · 低</button>
      <button data-beep="880,60">鼓边 · 高</button>
      <button data-beep="440,200">测试音</button>
      <button data-cmd="X">静音</button>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;color:#4b4438;margin-top:8px">
      <input type="checkbox" id="hwActiveBuzzer"> 我的蜂鸣器是「有源」模块（只有一声长鸣时勾选）
    </label>

    <div style="margin:14px 0 6px;font-size:11.5px;color:#7a6c56;letter-spacing:1px">传感器校准（原始值）</div>
    <div class="cal-grid">
      <label>干 <input type="number" id="calMDry" value="${HW.cal.mDry}"></label>
      <label>湿 <input type="number" id="calMWet" value="${HW.cal.mWet}"></label>
      <label>暗 <input type="number" id="calLDark" value="${HW.cal.lDark}"></label>
      <label>亮 <input type="number" id="calLBright" value="${HW.cal.lBright}"></label>
    </div>
    <div class="hw-btns">
      <button data-calget="mDry">取当前值为「干」</button>
      <button data-calget="mWet">取当前值为「湿」</button>
      <button data-calget="lDark">取当前值为「暗」</button>
      <button data-calget="lBright">取当前值为「亮」</button>
    </div>
    <p style="font-size:11.5px;color:#7a6c56;line-height:1.7;margin-top:8px">
      提示：先把探头放在空气中读「干」，再浸入水中读「湿」；光敏被手完全遮住读「暗」，拿到灯下读「亮」。
    </p>`;
  $('#modalTitle').textContent = '硬件自检 · 校准';
  $('#modalBody').innerHTML = html;
  $('#modalFoot').innerHTML = `<button class="btn btn-ghost" id="mCloseBtn">关闭</button>`;
  $('#modal').hidden = false;

  // 动态刷新数值
  clearInterval(window.__hwTimer);
  window.__hwTimer = setInterval(() => {
    const a = $('#hwBarA'), b = $('#hwBarB');
    if (!a) return;
    a.style.width = (HW.normMoist(HW.raw.a0) * 100) + '%';
    b.style.width = (HW.normLight(HW.raw.a1) * 100) + '%';
    $('#hwValA').textContent = Math.round(HW.raw.a0);
    $('#hwValB').textContent = Math.round(HW.raw.a1);
    const rB = $('#hwRngB'), rA = $('#hwRngA');
    if (rB) {
      rB.textContent = 'Δ' + HW.win.a1Range;
      rB.style.color = HW.win.a1Range > 8 ? '#2f6b4c' : '#b7352a';
    }
    if (rA) rA.textContent = 'Δ' + HW.win.a0Range;
  }, 120);

  $$('#modalBody [data-led]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [r, g, b] = btn.dataset.led.split(',').map(Number);
      HW.led(r, g, b);
      toast(HW.mode === 'live' ? '已发送灯光指令' : '模拟模式：无实物输出');
    });
  });
  $$('#modalBody [data-beep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [f, d] = btn.dataset.beep.split(',').map(Number);
      AU.init(); AU.resume(); AU.drum(f < 300 ? 1 : 0.6, f < 300 ? 1 : 1.6);
      HW.beep(f, d);
      toast(HW.mode === 'live' ? '已发送蜂鸣指令' : '模拟模式：无实物输出');
    });
  });
  $$('#modalBody [data-cmd]').forEach(btn => {
    btn.addEventListener('click', () => { HW.write(btn.dataset.cmd); });
  });
  $$('#modalBody [data-calget]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.calget;
      const v = (k[0] === 'm') ? Math.round(HW.raw.a0) : Math.round(HW.raw.a1);
      $('#' + { mDry: 'calMDry', mWet: 'calMWet', lDark: 'calLDark', lBright: 'calLBright' }[k]).value = v;
      HW.cal[k] = v; HW.saveCal();
      toast('已写入校准值');
    });
  });
  $('#hwActiveBuzzer').addEventListener('change', e => {
    HW.setBuzzerType(e.target.checked ? 1 : 0);
    toast(e.target.checked ? '已切换为有源蜂鸣器' : '已切换为无源蜂鸣器');
  });
  $('#mCloseBtn').addEventListener('click', closeModal);
}

function closeModal() {
  $('#modal').hidden = true;
  clearInterval(window.__hwTimer);
}

/* ---------------------------------------------------------------- 启动 */
let lastT = nowMs();
function loop() {
  const t = nowMs();
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;

  HW.tick(dt);

  // 底栏传感器读数
  const pA = HW.mode === 'idle' ? 0 : HW.normMoist(HW.raw.a0);
  const pB = HW.mode === 'idle' ? 0 : HW.normLight(HW.raw.a1);
  const ba = $('#ssBarA'), bb = $('#ssBarB');
  if (ba) ba.style.width = (pA * 100) + '%';
  if (bb) bb.style.width = (pB * 100) + '%';
  if ($('#ssValA')) $('#ssValA').textContent = HW.mode === 'idle' ? '--' : Math.round(pA * 100) + '%';
  if ($('#ssValB')) $('#ssValB').textContent = HW.mode === 'idle' ? '--' : Math.round(pB * 100) + '%';

  if (G.stage === 1) S1.update(dt);
  if (G.stage === 2) S2.update(dt);
  if (G.stage === 3) S3.update(dt);
  if (G.stage === 4) S4.update(dt);

  requestAnimationFrame(loop);
}

function initHardwareSupport() {
  const note = $('#introNote');
  const btn = $('#btnConnect');
  const canSerial = 'serial' in navigator;

  // 1) 本地桥（双击 start.bat 时可用，零点击直连串口）
  if (location.protocol.indexOf('http') === 0) {
    Bridge.probe().then(ok => {
      if (!ok) return;
      HW.transport = 'http';
      HW.version = (Bridge.port || 'COM3') + ' 本地桥';
      HW.mode = 'live';
      Bridge.start();
      startWatchdog();
      updateHwChip();
      btn.innerHTML = '<i class="btn-ico"></i>装置已就绪 · 启封';
      note.textContent = `本地桥接已连接 ${Bridge.port || '串口'} · 无需选择串口，直接开始`;
    });
    return;
  }

  // 2) Web Serial
  if (!canSerial) {
    note.textContent = '当前浏览器不支持串口连接，可以先用模拟模式体验。';
    btn.style.opacity = .5;
  } else if (location.protocol === 'file:') {
    note.textContent = '检测到以 file:// 打开，串口可能被禁用。建议双击 start.bat 启动。';
  } else {
    note.textContent = '就绪 · 点击「连接装置」后选择 Arduino 的串口（COM3）';
  }
}

function resetGame() {
  G.score = 0; G.stage = 0; G.parts = { s1: 0, s2: 0, s3: 0, s4: 0 };
  $('#scoreVal').textContent = '0';
  setStep(0);
  $$('#layerStrip .ls-item').forEach(i => i.classList.remove('is-on'));
  S1.ink = 0; S2.idx = 0; S2.reveal = 0; S4.round = 0;
  HW.led(0, 0, 0);
}

function startGame(mode) {
  AU.init(); AU.resume();
  resetGame();
  HW.userSim = (mode === 'sim');
  if (mode === 'sim') { HW.mode = 'sim'; SIM.reset(); updateHwChip(); }
  if (mode === 'live') { HW.mode = 'live'; updateHwChip(); }
  enterStage(1);
}

/* ---------------------------------------------------------------- 事件绑定 */
function bindIntro() {
  $('#btnConnect').addEventListener('click', async () => {
    AU.init(); AU.resume();
    if (Bridge.ok) { startGame('live'); return; }
    if (!('serial' in navigator)) {
      toast('浏览器不支持串口，已进入模拟模式');
      startGame('sim');
      return;
    }
    const btn = $('#btnConnect');
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.innerHTML = '正在连接…';
    try {
      await HW.connect();
      toast('装置已连接 · ' + (HW.version ? '固件 v' + HW.version : '就绪'));
      startGame('live');
    } catch (e) {
      console.warn(e);
      toast((e.message || '连接失败') + '，可先用模拟模式体验', 3200);
      btn.disabled = false;
      btn.innerHTML = old;
    }
  });

  $('#btnSim').addEventListener('click', () => startGame('sim'));
  $('#btnSelfTest').addEventListener('click', openHwPanel);
  $('#btnGear').addEventListener('click', openHwPanel);
  $('#modalX').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

  $('#btnAgain').addEventListener('click', () => { resetGame(); showView('intro'); setStep(0); clearInterval(breathTimer); HW.led(0,0,0); });
  $('#btnBackHome').addEventListener('click', () => { resetGame(); showView('intro'); setStep(0); clearInterval(breathTimer); HW.led(0,0,0); });
}

function bindKeys() {
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key;

    if (k === 'Escape') { closeModal(); return; }
    if (G.stage === 3) {
      if (k === ' ' || k === 'Spacebar') { e.preventDefault(); S3.hit(0); }
      else if (k === 'j' || k === 'J') { e.preventDefault(); S3.hit(1); }
    }
    if ((k === 's' || k === 'S') && G.stage === 1) { e.preventDefault(); $('#btnWater').click(); }
  });

  // 点击轨道击鼓
  $('#lanes').addEventListener('pointerdown', e => {
    if (G.stage !== 3) return;
    const lane = e.target.closest('.lane');
    if (!lane) return;
    S3.hit(+lane.dataset.lane);
  });

  // 鼠标控光：模拟模式直接用，光敏失灵时由「鼠标控光」开关接管
  const artS2 = $('.art-s2');
  if (artS2) {
    artS2.addEventListener('pointermove', e => {
      if (G.stage !== 2) return;
      const r = artS2.getBoundingClientRect();
      const v = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
      if (HW.mode === 'sim') SIM.light = v;
      else if (S2.manual) S2.manualLight = v;
    });
  }
  window.addEventListener('keydown', e => {
    if (G.stage !== 2) return;
    let d = 0;
    if (e.key === 'ArrowUp') d = 0.05;
    if (e.key === 'ArrowDown') d = -0.05;
    if (!d) return;
    if (HW.mode === 'sim') { SIM.light = clamp(SIM.light + d, 0, 1); e.preventDefault(); }
    else if (S2.manual) { S2.manualLight = clamp(S2.manualLight + d, 0, 1); e.preventDefault(); }
  });

  window.addEventListener('resize', () => {
    if (G.stage === 3) S3.layout();
  });

  // 掌风击鼓开关
  $('#btnWave').addEventListener('click', () => {
    HW.waveOn = !HW.waveOn;
    $('#btnWave').classList.toggle('is-on', HW.waveOn);
    $('#waveState').textContent = HW.waveOn ? '开' : '关';
    if (HW.waveOn && HW.mode !== 'live') toast('掌风击鼓需要连接实物光敏电阻');
    AU.ui(HW.waveOn ? 760 : 480);
  });
}

/* ---------------------------------------------------------------- 启动 */
function boot() {
  S1.bind();
  bindIntro();
  bindKeys();
  initHardwareSupport();
  updateHwChip();
  setStep(0);
  document.body.dataset.stage = '0';
  requestAnimationFrame(loop);

  // 视觉层
  try { Dust.init(); } catch (e) { console.warn('dust', e); }
  try { initCine(); } catch (e) { console.warn('cine', e); }

  // 曝光外框默认位置
  $('#lNeedle').style.left = '0%';
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

/* 暴露少量调试接口 */
window.__JZ = { HW, G, S1, S2, S3, S4, SIM, enterStage, startGame };
})();
