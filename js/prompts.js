// prompts.js — Arabic → English prompt engine + style presets
// كل حاجة محلية: من غير أي طلبات شبكة، فبتشتغل على طول.

export const STYLES = [
  { id: 'real',   ar: 'واقعي',     en: 'photorealistic, natural light, true-to-life detail, 50mm lens, sharp focus, documentary photography' },
  { id: 'cine',   ar: 'سينمائي',   en: 'cinematic still, anamorphic lens, dramatic rim light, teal and amber grade, shallow depth of field, film grain' },
  { id: 'portrait', ar: 'بورتريه', en: 'studio portrait, 85mm, soft key light, catchlights in the eyes, skin texture detail, bokeh background' },
  { id: 'product', ar: 'منتج',     en: 'product photography, seamless backdrop, softbox lighting, glossy reflections, macro detail, commercial quality' },
  { id: 'night',  ar: 'ليلي',      en: 'night scene, city lights bokeh, neon reflections on wet ground, long exposure, moody low key lighting' },
  { id: 'golden', ar: 'غروب',      en: 'golden hour, warm sun flare, long shadows, atmospheric haze, backlit silhouette' },
  { id: 'doc',    ar: 'وثائقي',    en: 'editorial documentary photograph, available light, candid moment, 35mm, natural colors' },
  { id: 'vintage',ar: 'قديم',      en: 'vintage film photograph, kodak portra tones, halation, slight grain, 1970s color palette' },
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

// كلمات عربي → إنجليزي. مش قاموس كامل، ده اللي بيتكرر في أوصاف الناس.
const DICT = {
  'راجل':'a man','رجل':'a man','ولد':'a boy','شاب':'a young man','عجوز':'an old man','طفل':'a child',
  'ست':'a woman','امرأة':'a woman','بنت':'a girl','فتاة':'a young woman','عروسة':'a bride','جد':'a grandfather',
  'ناس':'people','شخص':'a person','عيلة':'a family','أصدقاء':'friends','جيش':'soldiers','شرطي':'a policeman',
  'أسد':'a lion','اسد':'a lion','نمر':'a tiger','فهد':'a cheetah','قط':'a cat','قطة':'a cat','كلب':'a dog',
  'حصان':'a horse','جمل':'a camel','فيل':'an elephant','عصفور':'a small bird','صقر':'a falcon','نسر':'an eagle',
  'سمكة':'a fish','دولفين':'a dolphin','ثعلب':'a fox','ذئب':'a wolf','غزال':'a gazelle','بقرة':'a cow',
  'صحراء':'desert','بحر':'sea','نهر':'river','جبل':'mountains','غابة':'forest','مدينة':'city','قرية':'village',
  'شارع':'street','بيت':'a house','مسجد':'a mosque','كنيسة':'a church','برج':'a tower','مبنى':'a building',
  'سوق':'a market','مقهى':'a cafe','مطعم':'a restaurant','محل':'a shop','مصنع':'a factory','مدرسة':'a school',
  'ملعب':'a stadium','كوبري':'a bridge','طريق':'a road','نافورة':'a fountain','حديقة':'a garden','شاطئ':'a beach',
  'سماء':'sky','نجوم':'stars','قمر':'the moon','شمس':'the sun','سحاب':'clouds','مطر':'rain','تلج':'snow',
  'ضباب':'fog','برق':'lightning','رمل':'sand','تراب':'dust','مياه':'water','موج':'waves','نار':'fire',
  'عربية':'a car','عربية قديمة':'a classic car','موتوسيكل':'a motorcycle','طيارة':'an airplane','مركب':'a boat',
  'قطر':'a train','عجلة':'a bicycle','توك توك':'a tuk-tuk','اتوبيس':'a bus','كاميرا':'a camera',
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
  'مصر':'Egypt','القاهرة':'Cairo','الجيزة':'Giza','الاسكندرية':'Alexandria','الإسكندرية':'Alexandria',
  'الأهرام':'the pyramids','الاهرام':'the pyramids','النيل':'the Nile','الصعيد':'Upper Egypt','سيناء':'Sinai',
  'الفيوم':'Fayoum','أسوان':'Aswan','الغردقة':'Hurghada','شرم الشيخ':'Sharm El-Sheikh',
};

const STOP = new Set(['في','على','من','الى','إلى','عن','مع','و','او','أو','اللي','الذي','التي','بي','ب','ل','ك','ده','دي','هو','هي','انا','أنا','فيه','فيها','عند','عندي','بعد','قبل','لحد','زي','كده','كدا','بقى','جدا','جداً','اوي','أوي','شكل','حاجة','حاجه','عامل','عاملة']);

function normalize(s){
  return s.replace(/[\u064B-\u0652\u0670\u0640]/g,'')
          .replace(/[إأآا]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه');
}

function tokens(s){
  return s.replace(/[.,،؛!?؟:()"'«»\-]/g,' ').split(/\s+/).filter(Boolean);
}

// يحوّل نص عربي لإنجليزي بأطول تطابق ممكن (كلمتين ثم كلمة)
export function translateAr(input){
  const t = tokens(input);
  const out = [];
  for (let i = 0; i < t.length; i++){
    const two = normalize(t[i] + ' ' + (t[i+1] || '')).trim();
    if (t[i+1] && DICT[two]) { out.push(DICT[two]); i++; continue; }
    const one = normalize(t[i]);
    if (DICT[one]) { out.push(DICT[one]); continue; }
    const bare = one.replace(/^(ال)/,'');
    if (DICT[bare]) { out.push(DICT[bare]); continue; }
    if (STOP.has(bare) || STOP.has(one)) continue;
    if (/^[a-zA-Z0-9]/.test(t[i])) out.push(t[i]);
  }
  return out.join(' ').replace(/\s+/g,' ').trim();
}

const isArabic = s => /[\u0600-\u06FF]/.test(s);

// بناء البرومبت النهائي
export function buildPrompt(raw, styleId, extra){
  const style = STYLES.find(s => s.id === styleId) || STYLES[0];
  let core = raw.trim();
  let translated = false;
  if (isArabic(core)){
    const en = translateAr(core);
    if (en.split(' ').length >= 2){ core = en; translated = true; }
  }
  const parts = [core];
  if (styleId !== 'real') parts.push(style.en);
  else parts.push(style.en);
  if (extra) parts.push(extra);
  return { prompt: parts.filter(Boolean).join(', '), translated, core };
}

// تحسين اختياري عبر نموذج نصي مجاني (بيتفشل بهدوء لو الشبكة رفضت)
export async function aiEnhance(raw, signal){
  const sys = 'You are an expert prompt engineer for a photorealistic image model. Rewrite the user description as ONE vivid English image prompt, max 55 words. Keep every concrete detail. Add camera/lens/lighting only if it helps realism. Reply with the prompt only, no quotes, no explanation.';
  const url = 'https://text.pollinations.ai/openai';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [{ role: 'system', content: sys }, { role: 'user', content: raw }],
      max_tokens: 220
    }),
    signal
  });
  if (!res.ok) throw new Error('enhance ' + res.status);
  const j = await res.json();
  const txt = (j?.choices?.[0]?.message?.content || '').trim().replace(/^["'«]|["'»]$/g,'');
  if (!txt || txt.length < 8) throw new Error('empty');
  return txt;
}

// لقطات الفيديو: كل لقطة زاوية مختلفة عشان يبان فيه مونتاج
export const SHOT_PLAN = [
  'wide establishing shot, full environment visible, epic scale',
  'medium shot, subject centered, shallow depth of field',
  'close-up detail shot, texture and expression, intimate framing',
  'low angle hero shot, dramatic sky, strong silhouette',
  'high angle aerial view, sweeping landscape',
];
