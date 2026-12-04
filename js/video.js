// video.js — يبني فيديو حقيقي (MP4) من اللقطات: حركة كاميرا، انتقالات، موسيقى، إنكودينج

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* =================== موسيقى =================== */
// بنولّد الصوت رياضياً (مفيش ملفات صوت خارجية ولا حقوق)
export function makeMusic(mood, duration, sr = 44100){
  const n = Math.ceil(duration * sr);
  const L = new Float32Array(n), R = new Float32Array(n);
  if (mood === 'none') return { L, R, sr };

  const chord = mood === 'epic'    ? [55, 82.41, 110, 164.81]
              : mood === 'calm'    ? [65.41, 98, 130.81, 196]
              : mood === 'mystery' ? [58.27, 87.31, 116.54, 174.61]
              : [55, 110, 165];

  // باد طويل
  chord.forEach((f, i) => {
    const amp = (mood === 'epic' ? 0.22 : 0.16) / (i + 1);
    const detune = 1 + (i % 2 ? 0.0016 : -0.0016);
    for (let s = 0; s < n; s++){
      const t = s / sr;
      const env = Math.min(1, t / (1.6 + i * 0.4)) * Math.min(1, (duration - t) / 2.2);
      const lfo = 0.72 + 0.28 * Math.sin(2 * Math.PI * (0.07 + i * 0.013) * t);
      const v = Math.sin(2 * Math.PI * f * detune * t) * 0.6
              + Math.sin(2 * Math.PI * f * 2 * detune * t) * 0.22
              + Math.sin(2 * Math.PI * f * 3.01 * t) * 0.09;
      const smp = v * amp * env * lfo;
      L[s] += smp * (i % 2 ? 0.75 : 1);
      R[s] += smp * (i % 2 ? 1 : 0.75);
    }
  });

  // نبضة إيقاع خفيفة
  if (mood === 'epic' || mood === 'mystery'){
    const bpm = mood === 'epic' ? 72 : 58;
    const beat = 60 / bpm;
    for (let b = 0; b * beat < duration; b++){
      const start = Math.floor(b * beat * sr);
      const len = Math.floor(sr * 0.5);
      for (let s = 0; s < len && start + s < n; s++){
        const t = s / sr;
        const env = Math.exp(-t * 9) * 0.5;
        const v = Math.sin(2 * Math.PI * 46 * t * Math.exp(-t * 2)) * env;
        L[start + s] += v; R[start + s] += v;
      }
    }
  }

  // هواء / رياح
  let lp = 0;
  for (let s = 0; s < n; s++){
    const t = s / sr;
    const w = Math.random() * 2 - 1;
    lp += (w - lp) * 0.02;
    const env = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.05 * t);
    const v = lp * 0.05 * env;
    L[s] += v; R[s] += v * 0.9;
  }

  // تطبيع
  let peak = 0;
  for (let s = 0; s < n; s++) peak = Math.max(peak, Math.abs(L[s]), Math.abs(R[s]));
  const g = peak > 0 ? 0.62 / peak : 1;
  for (let s = 0; s < n; s++){ L[s] *= g; R[s] *= g; }
  return { L, R, sr };
}

/* =================== الرسم =================== */
const MOTIONS = ['push', 'pull', 'pan', 'rise'];

function coverRect(img, w, h){
  const ir = img.width / img.height, cr = w / h;
  let dw, dh;
  if (ir > cr){ dh = h; dw = h * ir; } else { dw = w; dh = w / ir; }
  return { dw, dh };
}

function drawShot(ctx, img, w, h, p, motion){
  const { dw, dh } = coverRect(img, w, h);
  let scale = 1.0, dx = 0, dy = 0;
  if (motion === 'push'){ scale = 1.03 + 0.13 * p; }
  else if (motion === 'pull'){ scale = 1.16 - 0.13 * p; }
  else if (motion === 'pan'){ scale = 1.15; dx = (0.5 - p) * 0.11 * w; }
  else { scale = 1.12; dy = (p - 0.5) * 0.10 * h; }
  // تنفّس خفيف يخلي الصورة حيّة
  dx += Math.sin(p * Math.PI * 2 * 0.7) * w * 0.004;
  dy += Math.cos(p * Math.PI * 2 * 0.5) * h * 0.004;
  const iw = dw * scale, ih = dh * scale;
  ctx.drawImage(img, (w - iw) / 2 + dx, (h - ih) / 2 + dy, iw, ih);
}

function makeVignette(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(w/2, h/2, Math.min(w,h)*0.28, w/2, h/2, Math.max(w,h)*0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}

function makeGrain(size = 160){
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const d = x.createImageData(size, size);
  for (let i = 0; i < d.data.length; i += 4){
    const v = 110 + Math.random() * 90;
    d.data[i] = d.data[i+1] = d.data[i+2] = v;
    d.data[i+3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

/* =================== الإنكودينج =================== */
async function pickVideoCodec(w, h, fps){
  const cands = [
    { codec: 'avc1.42002A', name: 'H.264 High' },
    { codec: 'avc1.4D402A', name: 'H.264 Main' },
    { codec: 'avc1.42001F', name: 'H.264 Baseline' },
  ];
  if (!('VideoEncoder' in window)) return null;
  for (const c of cands){
    try {
      const s = await VideoEncoder.isConfigSupported({
        codec: c.codec, width: w, height: h, bitrate: 8_000_000, framerate: fps
      });
      if (s.supported) return c.codec;
    } catch(e){}
  }
  return null;
}

export async function renderVideo({ shots, w, h, fps = 30, perShot = 4, music = 'epic', onProgress, from = 0, to = null }){
  const n = shots.length;
  const full = n * perShot;
  const startAt = clamp(from, 0, full - 0.5);
  const total = clamp((to == null ? full : to) - startAt, 0.6, full);
  const frames = Math.round(total * fps);
  const trans = Math.min(0.7, perShot * 0.22);

  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);

  const vig = makeVignette(w, h);
  const grain = makeGrain();
  const motionOf = i => MOTIONS[i % MOTIONS.length];

  const drawFrame = (t) => {
    const idx = clamp(Math.floor(t / perShot), 0, n - 1);
    const within = t - idx * perShot;
    const p = clamp(within / perShot, 0, 1);
    ctx.globalAlpha = 1;
    drawShot(ctx, shots[idx], w, h, p, motionOf(idx));

    // انتقال ناعم للقطة اللي بعدها
    if (idx < n - 1 && within > perShot - trans){
      const k = (within - (perShot - trans)) / trans;
      ctx.globalAlpha = clamp(k, 0, 1);
      drawShot(ctx, shots[idx + 1], w, h, 0, motionOf(idx + 1));
      ctx.globalAlpha = 1;
    }

    // تدرّج سينمائي
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.55;
    ctx.drawImage(vig, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // حبيبات فيلم
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.045;
    const ox = Math.random() * grain.width, oy = Math.random() * grain.height;
    for (let x = -ox; x < w; x += grain.width)
      for (let y = -oy; y < h; y += grain.height)
        ctx.drawImage(grain, x, y);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // فتح/غلق تدريجي
    const fade = 0.5;
    if (t < fade || t > total - fade){
      const a = t < fade ? 1 - t / fade : (t - (total - fade)) / fade;
      ctx.fillStyle = `rgba(0,0,0,${clamp(a, 0, 1)})`;
      ctx.fillRect(0, 0, w, h);
    }
  };

  // ---------- المسار السريع: WebCodecs + MP4 ----------
  const codec = await pickVideoCodec(w, h, fps);
  if (codec){
    try {
      const { Muxer, ArrayBufferTarget } = await import('../lib/mp4-muxer.mjs');
      const audio = music !== 'none' ? makeMusic(music, total) : null;
      const useAudio = audio && ('AudioEncoder' in window);

      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: { codec: 'avc', width: w, height: h, frameRate: fps },
        audio: useAudio ? { codec: 'aac', sampleRate: audio.sr, numberOfChannels: 2 } : undefined,
        fastStart: 'in-memory'
      });

      const venc = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: e => { throw e; }
      });
      venc.configure({ codec, width: w, height: h, bitrate: 8_000_000, framerate: fps, latencyMode: 'quality' });

      for (let f = 0; f < frames; f++){
        const t = startAt + f / fps;
        drawFrame(t);
        const vf = new VideoFrame(canvas, { timestamp: Math.round((f / fps) * 1e6), duration: Math.round(1e6 / fps) });
        venc.encode(vf, { keyFrame: f % (fps * 2) === 0 });
        vf.close();
        if (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
        if (f % 10 === 0) onProgress?.(0.55 + 0.4 * (f / frames));
      }
      await venc.flush();
      venc.close();

      if (useAudio){
        try {
          const aenc = new AudioEncoder({
            output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
            error: () => {}
          });
          aenc.configure({ codec: 'mp4a.40.2', sampleRate: audio.sr, numberOfChannels: 2, bitrate: 128000 });
          const CH = 1024;
          for (let i = 0; i < audio.L.length; i += CH){
            const cnt = Math.min(CH, audio.L.length - i);
            const data = new Float32Array(cnt * 2);
            data.set(audio.L.subarray(i, i + cnt), 0);
            data.set(audio.R.subarray(i, i + cnt), cnt);
            const ad = new AudioData({
              format: 'f32-planar', sampleRate: audio.sr, numberOfFrames: cnt,
              numberOfChannels: 2, timestamp: Math.round(i / audio.sr * 1e6), data
            });
            aenc.encode(ad); ad.close();
            if (aenc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 2));
          }
          await aenc.flush(); aenc.close();
        } catch(e){ /* الفيديو يطلع بدون صوت بدل ما يفشل */ }
      }

      muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      onProgress?.(1);
      return { blob, ext: 'mp4', mime: 'video/mp4', w, h, fps, duration: total };
    } catch (e){
      console.warn('MP4 path failed, falling back to WebM', e);
    }
  }

  // ---------- المسار البديل: MediaRecorder + WebM ----------
  const stream = canvas.captureStream(fps);
  let audioCtx = null;
  if (music !== 'none'){
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      const mus = makeMusic(music, total, audioCtx.sampleRate);
      const buf = audioCtx.createBuffer(2, mus.L.length, mus.sr);
      buf.copyToChannel(mus.L, 0); buf.copyToChannel(mus.R, 1);
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const dst = audioCtx.createMediaStreamDestination();
      src.connect(dst); src.start(audioCtx.currentTime + 0.05);
      if (audioCtx.state === 'running') dst.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch(e){}
  }

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : 'video/webm');
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; });
  rec.start(200);

  const t0 = performance.now();
  await new Promise(resolve => {
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= total){ resolve(); return; }
      drawFrame(Math.min(startAt + t, full - 0.001));
      onProgress?.(0.55 + 0.4 * (t / total));
      requestAnimationFrame(step);
    };
    step();
  });
  await new Promise(r => setTimeout(r, 260));
  rec.stop();
  await done;
  stream.getTracks().forEach(t => t.stop());
  try { await audioCtx?.close(); } catch(e){}

  const blob = new Blob(chunks, { type: 'video/webm' });
  if (!blob.size) throw new Error('إنكود الفيديو فشل على المتصفح ده');
  onProgress?.(1);
  return { blob, ext: 'webm', mime: 'video/webm', w, h, fps, duration: total };
}

export const VIDEO_SIZES = {
  '16:9': { w: 1280, h: 720 },
  '9:16': { w: 720, h: 1280 },
  '1:1':  { w: 900,  h: 900 },
};
