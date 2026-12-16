// 移植旧版 sound.js：木鱼合成音（Web Audio API），不依赖 React。
// muted / volume 用模块级变量（副作用偏好，不触发重渲染），由 App 用 setSoundPrefs 同步。
let muted = false;
let volume = 50;
let audioCtx: AudioContext | null = null;

export function setSoundPrefs(m: boolean, v: number): void {
  muted = m;
  volume = v;
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const w = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    audioCtx = new (w.AudioContext || w.webkitAudioContext!)();
  }
  return audioCtx;
}

function playMokugyo(intensity = 0.7): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    const t = ctx.currentTime;
    const masterVol = 1.2 * Math.pow(volume / 100, 1.5);

    const bufferSize = Math.floor(ctx.sampleRate * 0.02);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;

    const bpFilter = ctx.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.value = 2400;
    bpFilter.Q.value = 4;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(masterVol * 0.8 * intensity, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03 * intensity);

    noiseSrc.connect(bpFilter);
    bpFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(t);
    noiseSrc.stop(t + 0.04 * intensity);

    const bufferSize2 = Math.floor(ctx.sampleRate * 0.4);
    const noiseBuffer2 = ctx.createBuffer(1, bufferSize2, ctx.sampleRate);
    const data2 = noiseBuffer2.getChannelData(0);
    for (let j = 0; j < bufferSize2; j++) data2[j] = Math.random() * 2 - 1;
    const noiseSrc2 = ctx.createBufferSource();
    noiseSrc2.buffer = noiseBuffer2;

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.value = 880;
    bodyFilter.Q.value = 5;

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(masterVol * 0.45 * intensity, t + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35 * intensity);

    noiseSrc2.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    noiseSrc2.start(t);
    noiseSrc2.stop(t + 0.4 * intensity);

    const res1 = ctx.createOscillator();
    res1.type = 'sine';
    res1.frequency.setValueAtTime(760, t);
    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(masterVol * 0.32 * intensity, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.28 * intensity);
    res1.connect(gain1);
    gain1.connect(ctx.destination);
    res1.start(t);
    res1.stop(t + 0.3 * intensity);

    const res2 = ctx.createOscillator();
    res2.type = 'sine';
    res2.frequency.setValueAtTime(1520, t);
    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(masterVol * 0.1 * intensity, t);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.12 * intensity);
    res2.connect(gain2);
    gain2.connect(ctx.destination);
    res2.start(t);
    res2.stop(t + 0.14 * intensity);

    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.3;
    reverbGain.connect(ctx.destination);

    const reverbLen = ctx.sampleRate * 1.8;
    const reverbBuf = ctx.createBuffer(1, reverbLen, ctx.sampleRate);
    const reverbData = reverbBuf.getChannelData(0);
    for (let k = 0; k < reverbLen; k++) {
      reverbData[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / reverbLen, 2.5);
    }
    const conv = ctx.createConvolver();
    conv.buffer = reverbBuf;
    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.75;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.25;
    conv.connect(wetGain);
    wetGain.connect(reverbGain);
    dryGain.connect(reverbGain);

    const ethereal = ctx.createOscillator();
    ethereal.type = 'sine';
    ethereal.frequency.setValueAtTime(1520, t);
    const ethGain = ctx.createGain();
    ethGain.gain.setValueAtTime(masterVol * 0.06 * intensity, t);
    ethGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8 * intensity);
    ethereal.connect(ethGain);
    ethGain.connect(conv);
    ethGain.connect(dryGain);
    ethereal.start(t);
    ethereal.stop(t + 0.85 * intensity);

    const subEthereal = ctx.createOscillator();
    subEthereal.type = 'sine';
    subEthereal.frequency.setValueAtTime(380, t);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(masterVol * 0.04 * intensity, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2 * intensity);
    subEthereal.connect(subGain);
    subGain.connect(conv);
    subGain.connect(dryGain);
    subEthereal.start(t);
    subEthereal.stop(t + 1.25 * intensity);
  } catch (e) {
    /* 音频初始化失败时静默忽略 */
  }
}

export const Sounds = {
  phaseStart(): void {
    playMokugyo(0.5);
    setTimeout(() => playMokugyo(0.6), 250);
  },
  phaseComplete(): void {
    playMokugyo(1.0);
  },
  focusCheck(): void {
    playMokugyo(0.7);
    setTimeout(() => playMokugyo(0.8), 120);
    setTimeout(() => playMokugyo(0.9), 240);
  },
  sessionComplete(): void {
    for (let i = 0; i < 5; i++) {
      ((idx) => {
        setTimeout(() => playMokugyo(0.5 + idx * 0.1), idx * 180);
      })(i);
    }
  },
  countdownTick(): void {
    playMokugyo(0.3);
  },
};
