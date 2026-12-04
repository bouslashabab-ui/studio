// img.js — محرّك الصور: Pollinations (FLUX) مجاني بدون مفتاح + طابور يحترم حد المعدّل
import { put, cacheKey, findCached } from './store.js';

const ENDPOINT = 'https://image.pollinations.ai/prompt/';
const MAX_AREA = 589824;       // أقصى مساحة يقبلها المجاني (768×768)
const MIN_GAP = 46000;         // صورة كل 45 ثانية لكل IP

export function fitSize(ratio){
  let h = Math.sqrt(MAX_AREA / ratio);
  let w = h * ratio;
  w = Math.round(w / 8) * 8;
  h = Math.round(h / 8) * 8;
  while (w * h > MAX_AREA){ if (w >= h) w -= 8; else h -= 8; }
  if (w > 1152){ const k = 1152 / w; w = 1152; h = Math.round(h * k / 8) * 8; }
  return { w, h };
}

// ---------- الطابور ----------
let lastAt = 0;
let chain = Promise.resolve();
let pending = 0;
const listeners = new Set();
export const onQueue = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => { const s = state(); listeners.forEach(f => { try { f(s); } catch(e){} }); };

export function state(){
  const wait = Math.max(0, MIN_GAP - (Date.now() - lastAt));
  return { pending, wait };
}

function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

function enqueue(task){
  pending++; emit();
  const run = chain.then(async () => {
    const wait = MIN_GAP - (Date.now() - lastAt);
    if (wait > 0) await sleep(wait);
    try { return await task(); }
    finally { lastAt = Date.now(); pending--; emit(); }
  });
  chain = run.catch(() => {});
  return run;
}

function parseRetry(msg){
  const m = /retry after (\d+)/i.exec(msg || '');
  return m ? parseInt(m[1], 10) * 1000 : 0;
}

// ---------- التوليد ----------
export async function generate(prompt, { w, h, seed, onProgress } = {}){
  const key = cacheKey(prompt, w, h, seed);
  const cached = await findCached(key);
  if (cached && cached.blob){
    onProgress?.('cached');
    return { blob: cached.blob, seed, cached: true, id: cached.id };
  }

  return enqueue(async () => {
    let attempt = 0;
    while (attempt < 4){
      attempt++;
      onProgress?.('request');
      const url = `${ENDPOINT}${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${seed}&model=flux&nologo=true&safe=false&referrer=studio`;
      let res;
      try { res = await fetch(url, { mode: 'cors' }); }
      catch (e){ if (attempt >= 4) throw new Error('الشبكة مش راضية توصل للمحرّك'); await sleep(2500); continue; }

      if (res.status === 200){
        const raw = await res.blob();
        if (!raw.type.startsWith('image/')) throw new Error('رد غير متوقع من المحرّك');
        const blob = await finishImage(raw, w, h);
        const id = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
        await put({ id, kind: 'image', key, ts: Date.now(), prompt, w, h, seed, blob, mime: 'image/jpeg' });
        return { blob, seed, cached: false, id };
      }

      if (res.status === 402 || res.status === 429){
        let waitMs = parseInt(res.headers.get('retry-after') || '0', 10) * 1000;
        try { const j = await res.json(); waitMs = parseRetry(j?.error?.message) || waitMs; } catch(e){}
        if (!waitMs) waitMs = 45000;
        lastAt = Date.now() - MIN_GAP + waitMs;
        onProgress?.('wait', Math.ceil(waitMs / 1000));
        await sleep(waitMs + 800);
        attempt--;
        continue;
      }
      throw new Error('المحرّك رفض الطلب (' + res.status + ')');
    }
    throw new Error('المحرّك مشغول، جرّب تاني بعد شوية');
  });
}

// قص الشريط السفلي اللي فيه شعار الموقع + تثبيت المقاس
async function finishImage(blob, w, h){
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  // نشيل آخر 5.5% من الصورة (مكان الشعار) ونكبّر الباقي شوية عشان المقاس يفضل زي ما هو
  const srcH = bmp.height * 0.945;
  let srcW = srcH * (w / h);
  let sx = 0;
  if (srcW > bmp.width){ srcW = bmp.width; }
  sx = Math.max(0, (bmp.width - srcW) / 2);
  const sy = 0;
  ctx.drawImage(bmp, sx, sy, srcW, srcH, 0, 0, w, h);
  bmp.close?.();
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.94));
}

// تكبير ×2 للتحميل بجودة أعلى
export async function upscale2x(blob, w, h){
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  sharpen(ctx, c.width, c.height, 0.35);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.96));
}

// unsharp بسيط
function sharpen(ctx, w, h, amount){
  try {
    const src = ctx.getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const s = src.data, o = out.data;
    const k = amount;
    for (let y = 0; y < h; y++){
      for (let x = 0; x < w; x++){
        const i = (y * w + x) * 4;
        for (let ch = 0; ch < 3; ch++){
          const idx = i + ch;
          const up = y > 0 ? s[idx - w * 4] : s[idx];
          const dn = y < h - 1 ? s[idx + w * 4] : s[idx];
          const lf = x > 0 ? s[idx - 4] : s[idx];
          const rt = x < w - 1 ? s[idx + 4] : s[idx];
          const blur = (up + dn + lf + rt) * 0.25;
          o[idx] = Math.max(0, Math.min(255, s[idx] + (s[idx] - blur) * k * 4));
        }
        o[i + 3] = s[i + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  } catch(e){ /* لو الصورة كبيرة أو الـ canvas متلوّث، نسيبها زي ما هي */ }
}

export const randSeed = () => Math.floor(Math.random() * 999999);
