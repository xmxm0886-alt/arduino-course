import { useEffect, useRef, useState } from 'react';
import { useWorkbenchStore } from '../../state/workbenchStore';
import { RunButton } from './CodeCard';
import './soundLight.css';

const PULSE_MS = 160;
const TRIGGER_INTERVAL_MS = 550;
const SILENCE_MS = 120;

function isReady() {
  const { running, uploading, booting } = useWorkbenchStore.getState();
  return running && !uploading && !booting;
}

export function SoundLightControls({ setSignal }: { setSignal(high: boolean): void }) {
  const ready = useWorkbenchStore((s) => s.running && !s.uploading && !s.booting);
  const pulse = useRef<number | undefined>(undefined);
  const nextTrigger = useRef(0);
  const microphone = useRef<AbortController | null>(null);
  const [micState, setMicState] = useState<'off' | 'pending' | 'on'>('off');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!ready) { setMicState('off'); setMessage(''); }
    return () => {
      microphone.current?.abort();
      microphone.current = null;
      if (pulse.current !== undefined) {
        window.clearTimeout(pulse.current);
        pulse.current = undefined;
        setSignal(false);
      }
      nextTrigger.current = 0;
    };
  }, [ready, setSignal]);

  const trigger = () => {
    const now = performance.now();
    if (!isReady() || now < nextTrigger.current) return;
    nextTrigger.current = now + TRIGGER_INTERVAL_MS;
    setSignal(true);
    pulse.current = window.setTimeout(() => {
      pulse.current = undefined;
      setSignal(false);
    }, PULSE_MS);
  };

  const toggleMicrophone = async () => {
    if (microphone.current) {
      microphone.current.abort();
      microphone.current = null;
      setMicState('off');
      setMessage('');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') {
      setMessage('此浏览器无法访问麦克风，可使用「模拟拍手」。');
      return;
    }

    const session = new AbortController();
    microphone.current = session;
    setMicState('pending');
    setMessage('');
    let audio: AudioContext | undefined;
    let stream: MediaStream | undefined;
    let frame = 0;
    let source: MediaStreamAudioSourceNode | undefined;
    session.signal.addEventListener('abort', () => {
      window.cancelAnimationFrame(frame);
      source?.disconnect();
      stream?.getTracks().forEach((track) => track.stop());
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
    }, { once: true });

    try {
      audio = new AudioContext();
      const resume = audio.resume();
      // Request access only from this button. The waveform stays in the browser.
      await Promise.all([
        navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false } }).then((input) => {
          if (session.signal.aborted) input.getTracks().forEach((track) => track.stop());
          else stream = input;
        }),
        resume,
      ]);
      if (session.signal.aborted || !stream) return;

      const analyser = audio.createAnalyser();
      analyser.fftSize = 2048;
      const samples = new Float32Array(analyser.fftSize);
      source = audio.createMediaStreamSource(stream);
      source.connect(analyser);

      let quietSince = Infinity;
      const listen = (time: number) => {
        analyser.getFloatTimeDomainData(samples);
        let peak = 0;
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
        if (peak < 0.08 && quietSince === Infinity) quietSince = time;
        if (peak >= 0.18 && time - quietSince >= SILENCE_MS) {
          trigger();
          quietSince = Infinity;
        }
        frame = window.requestAnimationFrame(listen);
      };
      frame = window.requestAnimationFrame(listen);
      setMicState('on');
    } catch {
      if (session.signal.aborted) return;
      session.abort();
      microphone.current = null;
      setMicState('off');
      setMessage('未能开启麦克风，可使用「模拟拍手」。');
    }
  };

  return (
    <div className="sound-light-controls" role="group" aria-label="声控灯实验操作">
      <RunButton />
      <button className="sound-light-controls__input" type="button" disabled={!ready} onClick={trigger}>模拟拍手</button>
      <button className="sound-light-controls__input" type="button" disabled={!ready || micState === 'pending'} onClick={() => void toggleMicrophone()}>
        {micState === 'on' ? '关闭麦克风' : micState === 'pending' ? '等待授权…' : '开启麦克风'}
      </button>
      <span className="sound-light-controls__message" role="status">
        {message || (micState === 'on' ? '请拍手触发灯光，声音仅在本机检测。' : '')}
      </span>
    </div>
  );
}
