// prompts.js — Arabic → English prompt engine + style presets
// الطريق الأساسي: تحسين بالـ AI عبر نموذج نصي مجاني. لو الشبكة رفضت، قاموس محلي عربي→إنجليزي.

export const STYLES = [
  { id: 'real',    ar: 'واقعي',   en: 'candid photograph, available light, real skin and material texture, natural imperfections, unretouched, slight motion blur, no beauty filter, 35mm lens' },
  { id: 'cine',    ar: 'سينمائي', en: 'cinematic film still, anamorphic lens, dramatic rim light, teal and amber grade, shallow depth of field, 35mm film grain' },
  { id: 'portrait',ar: 'بورتريه', en: 'candid portrait photograph, window light, visible skin texture and pores, unretouched, 85mm f/2, no beauty filter' },
  { id: 'product', ar: 'منتج',    en: 'product photograph, seamless backdrop, softbox light, real material texture, macro detail, commercial catalogue' },
  { id: 'night',   ar: 'ليلي',    en: 'night photograph, city lights bokeh, neon reflections on wet asphalt, high ISO grain, handheld camera' },
  { id: 'golden',  ar: 'غروب',    en: 'golden hour photograph, warm sun flare, long shadows, backlit haze, real dust in the air' },
  { id: 'doc',     ar: 'وثائقي',  en: 'documentary photograph, available light, candid moment, 35mm, natural color, no retouching' },
  { id: 'vintage', ar: 'قديم',    en: 'vintage film photograph, kodak portra tones, halation, visible grain, 1970s color palette' },
];

export const RATIOS = {
  image: [
    { id: '16:9', label: '16:9', r: 16/9 },
    { id: '9:16', label: '9:16', r: 9/16 },
    { id: '1:1',  label: '1:1',  r: 1 },
    { id: '4:5',  label: '4:5',  r: 4/5 },
    { id: '3:2',  label: '3:2',  r: 3/2 },
  ],
  video: [
    { id: '16:9', label: '16:9', r: 16/9 },
    { id: '9:16', label: '9:16', r: 9/16 },
    { id: '1:1',  label: '1:1',  r: 1 },
  ],
};

const RAW_DICT = {
  'راجل':'a man','رجل':'a man','ولد':'a boy','شاب':'a young man','عجوز':'an old man','طفل':'a child',
  'ست':'a woman','امرأة':'a woman','بنت':'a girl','فتاة':'a young woman','عروسة':'a bride','جد':'a grandfather',
  'ناس':'people','شخص':'a person','عيلة':'a family','أصدقاء':'friends','جيش':'soldiers','شرطي':'a policeman',
  'أسد':'a lion','اسد':'a lion','نمر':'a tiger','فهد':'a cheetah','قط':'a cat','قطة':'a cat','كلب':'a dog',
  'حصان':'a horse','جمل':'a camel','فيل':'an elephant','عصفور':'a small bird','صقر':'a falcon','نسر':'an eagle',
  'سمكة':'a fish','دولفين':'a dolphin','ثعلب':'a fox','ذئب':'a wolf','غزال':'a gazelle','بقرة':'a cow',
  'صحراء':'desert','صحرا':'desert','بحر':'sea','نهر':'river','جبل':'mountains','غابة':'forest','مدينة':'city','قرية':'village',
  'شارع':'street','بيت':'a house','مسجد':'a mosque','كنيسة':'a church','برج':'a tower','مبنى':'a building',
  'سوق':'a market','مقهى':'an old cafe','مطعم':'a restaurant','محل':'a shop','مصنع':'a factory','مدرسة':'a school',
  'ملعب':'a stadium','كوبري':'a bridge','طريق':'a road','نافورة':'a fountain','حديقة':'a garden','شاطئ':'a beach',
  'سماء':'sky','نجوم':'stars','قمر':'the moon','شمس':'the sun','سحاب':'clouds','مطر':'rain','تلج':'snow',
  'ضباب':'fog','برق':'lightning','رمل':'sand','تراب':'dust','مياه':'water','موج':'waves','نار':'fire',
  'عربية':'a car','موتوسيكل':'a motorcycle','طيارة':'an airplane','مركب':'a boat','قطر':'a train',
  'عجلة':'a bicycle','توك توك':'a tuk-tuk','اتوبيس':'a bus','كاميرا':'a camera',
  'موبايل':'a smartphone','لابتوب':'a laptop','ساعة':'a watch','عطر':'a perfume bottle','جزمة':'shoes',
  'هدوم':'clothes','فستان':'a dress','بدلة':'a suit','شنطة':'a bag','نضارة':'glasses','خاتم':'a ring',
  'أكل':'food','اكل':'food','قهوة':'coffee','شاي':'tea','عصير':'juice','فاكهة':'fruit','خضار':'vegetables',
  'عيش':'bread','حلويات':'sweets','كيك':'a cake','لحمة':'meat','فراخ':'chicken','مكرونة':'pasta','بيتزا':'pizza',
  'واقعي':'photorealistic','حقيقي':'realistic','جميل':'beautiful','فخم':'luxurious','قديم':'old','جديد':'new',
  'حديث':'modern','كبير':'large','صغير':'small','ضخم':'huge','نضيف':'clean','وسخ':'gritty','مظلم':'dark',
  'مشرق':'bright','دافي':'warm','بارد':'cold','هادي':'calm','سريع':'fast','قوي':'powerful','حزين':'melancholic',
  'مبسوط':'happy','غامض':'mysterious','مرعب':'creepy','رومانسي':'romantic','غني':'richly detailed',
  'قديمة':'old','ممطر':'rainy','مغبر':'dusty','مبلل':'wet','مضيء':'glowing','ملون':'colorful',
  'قريب':'close-up','بعيد':'wide shot','واسع':'wide angle','بورتريه':'portrait','ماكرو':'macro',
  'من فوق':'from above, aerial view','من تحت':'from below, low angle','جانبي':'side view','من ورا':'from behind',
  'صباح':'morning','ليل':'night','نهار':'daytime','فجر':'dawn','غروب':'golden hour sunset','عصر':'afternoon',
  'بيشرب':'drinking','يشرب':'drinking','بيأكل':'eating','ياكل':'eating','واقف':'standing','قاعد':'sitting',
  'ماشي':'walking','بيجري':'running','بيضحك':'laughing','بيبص':'looking at the camera','حامل':'holding',
  'لابس':'wearing','بينام':'sleeping','بيقرا':'reading','بيشتغل':'working','بيصلي':'praying',
  'دقن':'beard','قهوه':'coffee','مقهي':'an old cafe','شارع قديم':'an old street','بنت':'a young woman','شعر':'hair','عيون':'eyes','ايد':'hand','وش':'face',
  'مصر':'Egypt','القاهرة':'Cairo','الجيزة':'Giza','الاسكندرية':'Alexandria','الإسكندرية':'Alexandria',
  'الأهرام':'the pyramids','الاهرام':'the pyramids','النيل':'the Nile','الصعيد':'Upper Egypt','سيناء':'Sinai',
  'الفيوم':'Fayoum','غبار':'dust','هوا':'air','ريح':'wind','أسوان':'Aswan','الغردقة':'Hurghada','شرم الشيخ':'Sharm El-Sheikh',
};

const STOP = new Set(['في','على','من','الى','عن','مع','و','او','اللي','الذي','التي','بي','ب','ل','ك','ده','دي','هو','هي','انا','فيه','فيها','عند','عندي','بعد','قبل','لحد','زي','كده','كدا','بقى','جدا','اوي','شكل','حاجة','عامل','عاملة','عايز','عاوز','ممكن','يكون']);

function normalize(s){
  return s.replace(/[\u064B-\u0652\u0670\u0640]/g,'')
          .replace(/[إأآا]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه');
}

// المفاتيح لازم تتطبّع بنفس الطريقة عشان تطابق
const DICT = {};
for (const k in RAW_DICT){
  DICT[normalize(k)] = RAW_DICT[k];
  DICT[normalize(k).replace(/^ال/,'')] = RAW_DICT[k];
}

function tokens(s){
  return s.replace(/[.,،؛!?؟:()"'«»\-]/g,' ').split(/\s+/).filter(Boolean);
}

export function translateAr(input){
  const t = tokens(input);
  const out = [];
  for (let i = 0; i < t.length; i++){
    const two = normalize(t[i] + ' ' + (t[i+1] || '')).trim();
    if (t[i+1] && DICT[two]) { out.push(DICT[two]); i++; continue; }
    const one = normalize(t[i]);
    if (DICT[one]) { out.push(DICT[one]); continue; }
    if (STOP.has(one) || STOP.has(one.replace(/^ال/,''))) continue;
    if (/^[a-zA-Z0-9]/.test(t[i])) out.push(t[i]);
  }
  return out.join(' ').replace(/\s+/g,' ').trim();
}

const isArabic = s => /[\u0600-\u06FF]/.test(s);

/* ---------- تحسين بالـ AI (نموذج نصي مجاني، بدون مفتاح) ---------- */
const MEM = new Map();
function loadCache(){
  try { const raw = localStorage.getItem('studio_enh'); return raw ? JSON.parse(raw) : {}; } catch(e){ return {}; }
}
function saveCache(o){ try { localStorage.setItem('studio_enh', JSON.stringify(o)); } catch(e){} }
let DISK = loadCache();

export async function aiEnhance(raw, signal){
  const url = 'https://text.pollinations.ai/openai';
  const sys = 'You write prompts for a photorealistic image model. Rewrite the user description as ONE English prompt of a real photograph, max 50 words. Hard rules: describe a camera photograph, never an illustration or a render; name the light, the lens and the real texture of skin, cloth and stone; keep every concrete detail the user gave (subject, action, place, time); do NOT use the words beautiful, perfect, stunning, highly detailed, 8k, masterpiece, CGI, render, digital art, or any beauty-filter language. Reply with the prompt only, no quotes, no explanation.';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [{ role: 'system', content: sys }, { role: 'user', content: raw }],
      max_tokens: 260
    }),
    signal
  });
  if (!res.ok) throw new Error('enhance ' + res.status);
  const j = await res.json();
  let txt = (j?.choices?.[0]?.message?.content || '').trim();
  txt = txt.replace(/^```[a-z]*\s*/i,'').replace(/```$/,'').replace(/^["'«]|["'»]$/g,'').trim();
  if (!txt || txt.length < 8) throw new Error('empty');
  return txt;
}

/* ---------- البرومبت النهائي ---------- */
export async function resolvePrompt(raw, styleId, { enhance = true } = {}){
  const style = STYLES.find(s => s.id === styleId) || STYLES[0];
  const text = raw.trim();
  const key = styleId + '|' + text;
  let core = text, how = 'as-is';

  if (isArabic(text)){
    if (MEM.has(key)){ core = MEM.get(key); how = 'ai'; }
    else if (DISK[key]){ core = DISK[key]; MEM.set(key, core); how = 'ai'; }
    else if (enhance){
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 25000);
        core = await aiEnhance(text, ctrl.signal);
        clearTimeout(t);
        MEM.set(key, core); DISK[key] = core; saveCache(DISK); how = 'ai';
      } catch(e){
        core = translateAr(text) || text; how = 'dict';
      }
    } else {
      core = translateAr(text) || text; how = 'dict';
    }
  }
  const prompt = [core, style.en].filter(Boolean).join(', ');
  return { prompt, core, how };
}

// متوافق مع الكود القديم
export function buildPrompt(raw, styleId){
  const style = STYLES.find(s => s.id === styleId) || STYLES[0];
  return { prompt: [raw.trim(), style.en].join(', '), translated: false, core: raw.trim() };
}

// لقطات الفيديو: كل لقطة زاوية مختلفة عشان يبان فيه مونتاج
export const SHOT_PLAN = [
  'wide establishing shot, full environment visible, epic scale',
  'medium shot, subject centered, shallow depth of field',
  'close-up detail shot, texture and expression, intimate framing',
  'low angle hero shot, dramatic sky, strong silhouette',
  'high angle aerial view, sweeping landscape',
];
