let audioContext = null;
let masterGain = null;
let thrustOsc = null;
let thrustGain = null;
let isThrusting = false;

function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
    masterGain.gain.value = 0.3;
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

export function initAudio() {
  getAudioContext();
}

function playTone(frequency, duration, type = 'sine', volume = 0.1, startTime = 0) {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = volume;
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  const now = ctx.currentTime + startTime;
  osc.start(now);
  osc.stop(now + duration);
  
  return osc;
}

function playNoise(duration, volume = 0.05, filterFreq = 2000, filterType = 'lowpass') {
  const ctx = getAudioContext();
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
  }
  
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  
  const gain = ctx.createGain();
  gain.gain.value = volume;
  
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  
  source.start(ctx.currentTime);
  source.stop(ctx.currentTime + duration);
}

export function startThrust() {
  if (isThrusting) return;
  isThrusting = true;
  const ctx = getAudioContext();
  
  thrustOsc = ctx.createOscillator();
  thrustGain = ctx.createGain();
  
  thrustOsc.type = 'sawtooth';
  thrustOsc.frequency.value = 80;
  
  thrustGain.gain.value = 0.08;
  
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400;
  
  thrustOsc.connect(filter);
  filter.connect(thrustGain);
  thrustGain.connect(masterGain);
  
  thrustOsc.start(ctx.currentTime);
}

export function stopThrust() {
  if (!isThrusting || !thrustOsc) return;
  isThrusting = false;
  const ctx = getAudioContext();
  thrustOsc.stop(ctx.currentTime);
  thrustOsc = null;
  thrustGain = null;
}

export function playScan() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(400, now);
  osc.frequency.exponentialRampToValueAtTime(1200, now + 0.15);
  osc.frequency.exponentialRampToValueAtTime(600, now + 0.3);
  
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  osc.start(now);
  osc.stop(now + 0.35);
  
  playNoise(0.2, 0.03, 3000, 'bandpass');
}

export function playDiscovery() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  const notes = [523.25, 659.25, 783.99, 1046.50];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.value = freq;
    
    const noteTime = now + i * 0.08;
    gain.gain.setValueAtTime(0, noteTime);
    gain.gain.linearRampToValueAtTime(0.12, noteTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, noteTime + 0.4);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(noteTime);
    osc.stop(noteTime + 0.5);
  });
  
  playNoise(0.3, 0.02, 4000, 'highpass');
}

export function playWin() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  const melody = [
    { freq: 523.25, dur: 0.2 },
    { freq: 659.25, dur: 0.2 },
    { freq: 783.99, dur: 0.2 },
    { freq: 1046.50, dur: 0.4 },
    { freq: 783.99, dur: 0.2 },
    { freq: 1046.50, dur: 0.6 },
  ];
  
  let t = now;
  melody.forEach(note => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = note.freq;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, t + note.dur);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + note.dur);
    t += note.dur;
  });
}

export function playLose() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  const notes = [329.63, 293.66, 261.63, 196.00];
  notes.forEach((freq, i) => {
    const t = now + i * 0.25;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + 0.6);
  });
  
  playNoise(1.5, 0.04, 200, 'lowpass');
}

export function playClick() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'square';
  osc.frequency.value = 800;
  
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  osc.start(now);
  osc.stop(now + 0.06);
}

export function playLowFuelWarning() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  for (let i = 0; i < 3; i++) {
    const t = now + i * 0.15;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = 300;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.1, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + 0.12);
  }
}
