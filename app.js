// app.js — واجهة الاستوديو
import { STYLES, RATIOS, resolvePrompt, aiEnhance, SHOT_PLAN } from './js/prompts.js';
import { fitSize, generate, upscale2x, onQueue, state, randSeed } from './js/img.js';
import { renderVideo, VIDEO_SIZES } from './js/video.js';
import * as store from './js/store.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ================= الساعة ================= */
const AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function tickClock(){
  const d = new Date();
  const hh = String(d.getHours()).padStart(2,'0');
  const mm = String(d.getMinutes()).padStart(2,'0');
  const ss = String(d.getSeconds()).padStart(2,'0');
  $('#cTime').textContent = `${hh}:${mm}:${ss}`;
  $('#cDate').textContent = `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
setInterval(tickClock, 1000); tickClock();

/* ================= التابات ================= */
$$('.tab').forEach(t => t.addEventListener('click', () => {
  $$('.tab').forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  $$('.panel-view').forEach(v => v.classList.remove('active'));
  $('#view-' + t.dataset.tab).classList.add('active');
  if (t.dataset.tab === 'library') renderLibrary();
}));

/* ================= توست ================= */
let toastTimer;
function toast(msg, err){
  let el = $('.toast');
  if (!el){ el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.toggle('err', !!err);
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.display = 'none', 4200);
}

/* ================= اختيارات ================= */
let curStyle = 'real';
let curRatioImg = '16:9';
let curRatioVid = '16:9';
let imgCount = 1;
let shotCount = 3;
let shotDur = 4;
let curMusic = 'epic';

const chipsEl = $('#styleChips');
STYLES.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'chip' + (i === 0 ? ' on' : '');
  b.textContent = s.ar;
  b.onclick = () => { $$('.chip').forEach(c => c.classList.remove('on')); b.classList.add('on'); curStyle = s.id; };
  chipsEl.appendChild(b);
});

function buildRatio(el, list, def, onPick){
  el.innerHTML = '';
  list.forEach(r => {
    const b = document.createElement('button');
    b.textContent = r.label;
    if (r.id === def) b.classList.add('on');
    b.onclick = () => { [...el.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); onPick(r.id); };
    el.appendChild(b);
  });
}
buildRatio($('#ratioSeg'), RATIOS.image, curRatioImg, id => curRatioImg = id);
buildRatio($('#ratioSegVideo'), RATIOS.video, curRatioVid, id => curRatioVid = id);

function bindSeg(sel, attr, set){
  const el = $(sel);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    [...el.children].forEach(c => c.classList.remove('on'));
    b.classList.add('on');
    set(b.dataset[attr]);
  });
}
bindSeg('#countSeg', 'count', v => imgCount = +v);
bindSeg('#shotSeg', 'shots', v => shotCount = +v);
bindSeg('#durSeg', 'dur', v => shotDur = +v);
bindSeg('#musicSeg', 'music', v => curMusic = v);

/* ================= الطابور ================= */
onQueue(s => {
  const bar = $('#queueBar');
  if (s.pending <= 0){ bar.hidden = true; return; }
  bar.hidden = false;
  const secs = Math.ceil(s.wait / 1000);
  $('#queueText').textContent = secs > 0
    ? `بجهّز ${s.pending} — الصورة اللي بعدها بعد ${secs} ث`
    : `بجهّز ${s.pending} صورة…`;
});
setInterval(() => { const s = state(); if (s.pending > 0) {
  const secs = Math.ceil(s.wait / 1000);
  $('#queueText').textContent = secs > 0
    ? `بجهّز ${s.pending} — الصورة اللي بعدها بعد ${secs} ث`
    : `بجهّز ${s.pending} صورة…`;
} }, 1000);

/* ================= أيقونات ================= */
const I = {
  dl: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3M12 3v12m0-12 4 4m-4-4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="2.8" stroke="currentColor" stroke-width="1.7"/></svg>',
  del:'<svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  copy:'<svg viewBox="0 0 24 24" fill="none"><rect x="8" y="8" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" stroke="currentColor" stroke-width="1.7"/></svg>',
  cut:'<svg viewBox="0 0 24 24" fill="none"><circle cx="6" cy="7" r="2.6" stroke="currentColor" stroke-width="1.7"/><circle cx="6" cy="17" r="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M8.2 8.8 20 17M8.2 15.2 20 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
};

/* ================= تحميل ================= */
function download(blob, name){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}

/* ================= الصور ================= */
let imgBusy = false;

$('#btnEnhance').addEventListener('click', async () => {
  const raw = $('#imgPrompt').value.trim();
  if (!raw) return toast('اكتب الوصف الأول', true);
  const b = $('#btnEnhance');
  b.classList.add('busy'); b.textContent = '✦ بيحسّن…';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const out = await aiEnhance(raw, ctrl.signal);
    clearTimeout(t);
    $('#imgPrompt').value = out;
    toast('جاهز — عدّل لو عايز واضغط ولّد');
  } catch(e){
    toast('التحسين التلقائي مش متاح دلوقتي، الوصف العربي شغال عادي', true);
  } finally {
    b.classList.remove('busy'); b.textContent = '✦ تحسين بالذكاء الاصطناعي';
  }
});

function cardFor(item){
  const card = document.createElement('div');
  card.className = 'card';
  const img = document.createElement('img');
  img.src = URL.createObjectURL(item.blob);
  img.alt = item.prompt || '';
  img.loading = 'lazy';
  card.appendChild(img);

  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = `${item.w}×${item.h}`;
  tag.dir = 'ltr';
  card.appendChild(tag);

  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.innerHTML = '<span class="sp"></span>';
  const b1 = document.createElement('button');
  b1.className = 'iconbtn'; b1.title = 'تحميل'; b1.innerHTML = I.dl;
  b1.onclick = () => download(item.blob, `studio-${item.id}.jpg`);
  const b2 = document.createElement('button');
  b2.className = 'iconbtn'; b2.title = 'تكبير ×2'; b2.innerHTML = I.up;
  b2.onclick = async () => {
    b2.disabled = true;
    try {
      const big = await upscale2x(item.blob, item.w, item.h);
      download(big, `studio-${item.id}-2x.jpg`);
      toast('نزّلت نسخة مضاعفة الدقة');
    } catch(e){ toast('التكبير فشل', true); }
    b2.disabled = false;
  };
  const b3 = document.createElement('button');
  b3.className = 'iconbtn'; b3.title = 'عرض'; b3.innerHTML = I.eye;
  b3.onclick = () => openLightbox(img.src, 'image');
  meta.append(b1, b2, b3);
  card.appendChild(meta);
  card.addEventListener('dblclick', () => openLightbox(img.src, 'image'));
  return card;
}

$('#btnImage').addEventListener('click', async () => {
  if (imgBusy) return;
  const raw = $('#imgPrompt').value.trim();
  if (!raw) return toast('اكتب وصف الصورة الأول', true);
  const btn = $('#btnImage');
  imgBusy = true; btn.disabled = true;
  const { w, h } = fitSize(RATIOS.image.find(r => r.id === curRatioImg).r);
  $('#imageEmpty').hidden = true;
  btn.innerHTML = '✦ بجهّز الوصف…';
  let prompt;
  try { prompt = (await resolvePrompt(raw, curStyle)).prompt; }
  catch(e){ prompt = raw; }
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h1.2l.9-1.5A2 2 0 0 1 9.8 2.6h4.4a2 2 0 0 1 1.7 1l.9 1.4H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3.6" stroke="currentColor" stroke-width="1.6"/></svg> ولّد الصور';

  for (let i = 0; i < imgCount; i++){
    const seed = randSeed();
    const holder = document.createElement('div');
    holder.className = 'card';
    holder.innerHTML = '<div class="shimmer" style="padding-top:' + (h / w * 100) + '%"></div>';
    $('#imageResults').prepend(holder);
    try {
      const out = await generate(prompt, { w, h, seed });
      const item = { id: out.id, kind: 'image', blob: out.blob, prompt, w, h, seed, ts: Date.now() };
      holder.replaceWith(cardFor(item));
    } catch(e){
      holder.remove();
      toast(e.message || 'التوليد فشل', true);
    }
  }
  imgBusy = false; btn.disabled = false;
});

/* ================= الفيديو ================= */
let vidBusy = false;

function videoCard(item){
  const card = document.createElement('div');
  card.className = 'card';
  const v = document.createElement('video');
  v.src = URL.createObjectURL(item.blob);
  v.controls = true;
  v.playsInline = true;
  v.preload = 'metadata';
  v.poster = item.poster || '';
  card.appendChild(v);
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = `${item.w}×${item.h} · ${Math.round(item.duration)}s`;
  tag.dir = 'ltr';
  card.appendChild(tag);
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.innerHTML = '<span class="sp"></span>';
  const b1 = document.createElement('button');
  b1.className = 'iconbtn'; b1.title = 'تحميل'; b1.innerHTML = I.dl;
  b1.onclick = () => download(item.blob, `studio-${item.id}.${item.ext}`);
  const b2 = document.createElement('button');
  b2.className = 'iconbtn'; b2.title = 'عرض'; b2.innerHTML = I.eye;
  b2.onclick = () => openLightbox(v.src, 'video');
  const b3 = document.createElement('button');
  b3.className = 'iconbtn'; b3.title = 'قص'; b3.innerHTML = I.cut;
  meta.append(b1, b2, b3);
  card.appendChild(meta);

  const trim = document.createElement('div');
  trim.className = 'trim'; trim.hidden = true;
  trim.innerHTML = '<div class="trim-row"><label>من</label><input type="range" min="0" max="' + (item.duration - 1) + '" step="0.5" value="0"><b class="t-from">0</b></div>'
                 + '<div class="trim-row"><label>لـ</label><input type="range" min="1" max="' + item.duration + '" step="0.5" value="' + item.duration + '"><b class="t-to">' + item.duration + '</b></div>'
                 + '<button class="ghost mini apply">قص واعمل نسخة</button>';
  card.appendChild(trim);
  b3.onclick = () => { trim.hidden = !trim.hidden; };
  const ranges = trim.querySelectorAll('input');
  const fromEl = trim.querySelector('.t-from'), toEl = trim.querySelector('.t-to');
  ranges[0].oninput = () => { fromEl.textContent = ranges[0].value; if (+ranges[0].value >= +ranges[1].value) ranges[1].value = +ranges[0].value + 1; toEl.textContent = ranges[1].value; };
  ranges[1].oninput = () => { toEl.textContent = ranges[1].value; if (+ranges[1].value <= +ranges[0].value) ranges[0].value = +ranges[1].value - 1; fromEl.textContent = ranges[0].value; };
  trim.querySelector('.apply').onclick = async e => {
    if (!item.shots || !item.params) return toast('الفيديو ده مش متخزّن كفاية للقص', true);
    const btn = e.target; btn.disabled = true; btn.textContent = 'بيقص…';
    try {
      const bms = await Promise.all(item.shots.map(b => createImageBitmap(b)));
      const res = await renderVideo({
        shots: bms, w: item.params.w, h: item.params.h, fps: item.params.fps,
        perShot: item.params.perShot, music: item.params.music,
        from: +ranges[0].value, to: +ranges[1].value, onProgress: () => {}
      });
      bms.forEach(b => b.close?.());
      const id = 'vid-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
      const clone = { ...item, id, blob: res.blob, ext: res.ext, mime: res.mime, duration: res.duration, ts: Date.now() };
      await store.put(clone);
      $('#videoResults').prepend(videoCard(clone));
      toast('النسخة المقصوصة جاهزة');
    } catch(err){ toast(err.message || 'القص فشل', true); }
    btn.disabled = false; btn.textContent = 'قص واعمل نسخة';
  };
  return card;
}

function setProgress(pct, label){
  $('#vidProgress').hidden = false;
  $('#pbarFill').style.width = Math.round(pct * 100) + '%';
  $('#pPct').textContent = Math.round(pct * 100) + '%';
  if (label) $('#pLabel').textContent = label;
}

$('#btnVideo').addEventListener('click', async () => {
  if (vidBusy) return;
  const raw = $('#vidPrompt').value.trim();
  if (!raw) return toast('اكتب وصف الفيديو الأول', true);
  const btn = $('#btnVideo');
  vidBusy = true; btn.disabled = true;
  $('#videoEmpty').hidden = true;

  const { w, h } = fitSize(RATIOS.video.find(r => r.id === curRatioVid).r);
  setProgress(0.02, 'بجهّز الوصف…');
  let base;
  try { base = (await resolvePrompt(raw, curStyle)).prompt; }
  catch(e){ base = raw; }
  const plan = SHOT_PLAN.slice(0, shotCount);
  const bitmaps = [];
  const posters = [];
  const shotBlobs = [];

  try {
    for (let i = 0; i < shotCount; i++){
      setProgress((i / shotCount) * 0.55, `بلقط اللقطة ${i + 1} من ${shotCount}…`);
      const prompt = `${base}, ${plan[i]}`;
      const out = await generate(prompt, { w, h, seed: randSeed() });
      const bmp = await createImageBitmap(out.blob);
      bitmaps.push(bmp);
      shotBlobs.push(out.blob);
      const c = document.createElement('canvas');
      c.width = 320; c.height = Math.round(320 * h / w);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      posters.push(c.toDataURL('image/jpeg', 0.7));
    }

    setProgress(0.56, 'بmontاج الفيديو…');
    const size = VIDEO_SIZES[curRatioVid] || VIDEO_SIZES['16:9'];
    const res = await renderVideo({
      shots: bitmaps, w: size.w, h: size.h, fps: 30,
      perShot: shotDur, music: curMusic,
      onProgress: p => setProgress(p, 'بmontاج الفيديو…')
    });

    const id = 'vid-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    const item = {
      id, kind: 'video', blob: res.blob, ext: res.ext, mime: res.mime,
      w: res.w, h: res.h, duration: res.duration, ts: Date.now(),
      prompt: raw, poster: posters[0],
      shots: shotBlobs,
      params: { w: size.w, h: size.h, fps: 30, perShot: shotDur, music: curMusic, full: shotDur * shotCount }
    };
    await store.put(item);
    $('#videoResults').prepend(videoCard(item));
    setProgress(1, `خلص — ${res.ext.toUpperCase()} جاهز`);
    toast('الفيديو جاهز، اضغط تحميل');
    setTimeout(() => { $('#vidProgress').hidden = true; }, 4000);
  } catch(e){
    console.error(e);
    toast(e.message || 'الفيديو فشل', true);
    $('#vidProgress').hidden = true;
  } finally {
    bitmaps.forEach(b => b.close?.());
    vidBusy = false; btn.disabled = false;
  }
});

/* ================= المكتبة ================= */
let libFilter = 'all';

$('#libFilter').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  [...$('#libFilter').children].forEach(c => c.classList.remove('on'));
  b.classList.add('on'); libFilter = b.dataset.f;
  renderLibrary();
});

$('#btnClearLib').addEventListener('click', async () => {
  if (!confirm('تمسح كل حاجة في المكتبة؟')) return;
  await store.clearAll();
  renderLibrary();
  toast('المكتبة اتمسحت');
});

async function renderLibrary(){
  const items = await store.all();
  const grid = $('#libGrid');
  grid.innerHTML = '';
  const list = items.filter(i => libFilter === 'all' || i.kind === libFilter);
  $('#libEmpty').hidden = list.length > 0;
  list.forEach(it => {
    const d = document.createElement('div');
    d.className = 'lib-item';
    if (it.kind === 'image'){
      const im = document.createElement('img');
      im.src = URL.createObjectURL(it.blob);
      d.appendChild(im);
      d.onclick = () => openLightbox(im.src, 'image');
    } else {
      const v = document.createElement('video');
      v.src = URL.createObjectURL(it.blob);
      v.muted = true; v.playsInline = true; v.preload = 'metadata';
      d.appendChild(v);
      d.onmouseenter = () => v.play().catch(()=>{});
      d.onmouseleave = () => { v.pause(); v.currentTime = 0; };
      d.onclick = () => openLightbox(v.src, 'video');
    }
    const bar = document.createElement('div');
    bar.className = 'li-bar';
    const dl = document.createElement('button');
    dl.className = 'iconbtn'; dl.innerHTML = I.dl; dl.title = 'تحميل';
    dl.onclick = ev => {
      ev.stopPropagation();
      download(it.blob, `studio-${it.id}.${it.kind === 'image' ? 'jpg' : it.ext}`);
    };
    const rm = document.createElement('button');
    rm.className = 'iconbtn'; rm.innerHTML = I.del; rm.title = 'مسح';
    rm.onclick = async ev => {
      ev.stopPropagation();
      await store.del(it.id);
      renderLibrary();
    };
    bar.append(dl, rm);
    d.appendChild(bar);
    grid.appendChild(d);
  });
}

/* ================= لايت بوكس ================= */
function openLightbox(src, type){
  const inner = $('#lbInner');
  inner.innerHTML = '';
  if (type === 'image'){
    const im = document.createElement('img'); im.src = src; inner.appendChild(im);
  } else {
    const v = document.createElement('video'); v.src = src; v.controls = true; v.autoplay = true; v.playsInline = true;
    inner.appendChild(v);
  }
  $('#lightbox').hidden = false;
}
$('#lbClose').onclick = () => { $('#lightbox').hidden = true; $('#lbInner').innerHTML = ''; };
$('#lightbox').addEventListener('click', e => {
  if (e.target.id === 'lightbox'){ $('#lightbox').hidden = true; $('#lbInner').innerHTML = ''; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape'){ $('#lightbox').hidden = true; $('#lbInner').innerHTML = ''; } });

/* ================= سيلف-تيست (للتشخيص) ================= */
if (new URLSearchParams(location.search).has('selftest')){
  window.__selftest = async () => {
    const log = [];
    log.push('WebCodecs VideoEncoder: ' + ('VideoEncoder' in window));
    log.push('WebCodecs AudioEncoder: ' + ('AudioEncoder' in window));
    log.push('MediaRecorder: ' + ('MediaRecorder' in window));
    const { w, h } = fitSize(16/9);
    log.push('size 16:9: ' + w + 'x' + h);
    const t0 = performance.now();
    const out = await generate('a photorealistic portrait of a young egyptian man in a cairo street at golden hour, shallow depth of field', { w, h, seed: 424242 });
    log.push('image: ' + Math.round(out.blob.size / 1024) + 'KB in ' + Math.round(performance.now() - t0) + 'ms');
    const bmp = await createImageBitmap(out.blob);
    const v0 = performance.now();
    const res = await renderVideo({ shots: [bmp, bmp], w: 1280, h: 720, fps: 30, perShot: 2, music: 'epic', onProgress: () => {} });
    log.push('video: ' + res.ext + ' ' + Math.round(res.blob.size / 1024) + 'KB in ' + Math.round(performance.now() - v0) + 'ms');
    return log;
  };
}
