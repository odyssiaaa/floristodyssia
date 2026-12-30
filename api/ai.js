"use strict";

/**
 * Florist Odyssia — Connected AI Floriography & Botanical Intelligence Endpoint (POST /api/ai)
 * Reads ONLY process.env.GEMINI_API_KEY (gemini-2.5-flash) or process.env.OPENAI_API_KEY.
 * Always falls back gracefully to a multilingual Smart Curated Literary Fallback Engine.
 */

const MAX_BODY_BYTES = 16384;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 24;
const AI_TIMEOUT_MS = 7500;

const VALID_FLOWERS = [
  "peony_higanbana", "velvet_rose", "spider_lily", "royal_iris",
  "sakura", "sacred_lotus", "stargazer_lily", "moonlight_orchid",
  "blue_dandelion", "hydrangea", "calla_lily", "camellia",
  "midnight_tulip", "golden_sunflower", "babys_breath", "lavender_sprigs",
  "hibiscus_crimson", "black_dahlia", "lily_of_the_valley", "butterfly_blossoms",
  "daisy_bouquet", "kokina_bouquet", "ribbon_heart", "silk_peonies",
];

const VALID_THEMES = [
  "blood_moon", "crimson_eclipse", "velvet_noir", "rose_gold_dawn",
  "midnight_starlight", "misty_pine", "violet_dusk", "sakura_night",
  "golden_hour", "cyber_neon", "aurora_night", "candlelight_cathedral",
  "rainy_window", "celestial_nebula",
];

const VALID_COLORS = [
  "default", "blood_maroon", "abyssal_black_red", "burgundy_wine",
  "midnight_violet", "pastel_lavender", "twilight_blue", "emerald_velvet",
  "forest_emerald", "blush_pink", "sunset_coral", "champagne_pearl",
  "frost_silver", "ivory_white", "obsidian_black", "royal_gold",
];

const VALID_WORLDS = ["sky", "land", "underwater"];
const VALID_LANGS = ["id", "en", "fr", "jp", "ar"];
const VALID_TONES = ["puitis", "hangat", "singkat", "maaf", "selflove"];

const LANG_LABEL = {
  id: "Bahasa Indonesia",
  en: "English",
  fr: "Français",
  jp: "Japanese (日本語)",
  ar: "Arabic (العربية)",
};

const TONE_DESC = {
  puitis: "poetic, lyrical, velvet-editorial, softly emotional without clichés",
  hangat: "warm, sincere, intimate, comforting like a close loved one",
  singkat: "brief, understated, elegant (1–2 crisp sentences)",
  maaf: "gentle, humble, remorseful, healing, zero defensiveness",
  selflove: "warm, deeply affirming, gentle self-love letter written to one's present or future self",
};

const SYSTEM_INSTRUCTION = [
  "You are the head botanist, floriographer, and letter-writer of Maison de Sang — Florist Odyssia, a luxury digital botanical atelier rooted in Paris and Jakarta.",
  "Write like a cultured, warm human correspondent: refined, grounded, poetic, and natural.",
  "Strictly avoid AI clichés, hashtags, emojis, markdown, asterisks, or robotic phrasing.",
  "Keep every prose field concise (1 to 3 short sentences).",
  "Always write strictly in the language requested (ID, EN, FR, JP, or AR).",
  "Respond with valid JSON ONLY matching the exact requested schema.",
].join(" ");

const ipHits = new Map();

function checkRateLimit(req) {
  const fwd = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "").split(",")[0].trim();
  const key = fwd || "anon";
  const now = Date.now();
  const list = (ipHits.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    ipHits.set(key, list);
    return false;
  }
  list.push(now);
  ipHits.set(key, list);
  if (ipHits.size > 400) {
    for (const [k, v] of ipHits.entries()) {
      if (!v.length || now - v[v.length - 1] >= RATE_WINDOW_MS) ipHits.delete(k);
    }
  }
  return true;
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function cleanText(v, maxLen) {
  return String(v || "")
    .replace(/[*_`#<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function cleanWord(v, fallback) {
  const w = String(v || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 14);
  return w.length >= 3 ? w : fallback;
}

function pickEnum(val, list, fallback) {
  const s = String(val || "").trim();
  return list.includes(s) ? s : fallback;
}

function safeParseJson(raw) {
  if (!raw) return null;
  let txt = String(raw).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    const obj = JSON.parse(txt);
    return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : null;
  } catch (_) {
    const match = txt.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const obj = JSON.parse(match[0]);
      return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : null;
    } catch (__) {
      return null;
    }
  }
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Body too large"), { code: 413 }));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (_) { reject(Object.assign(new Error("Invalid JSON"), { code: 400 })); }
    });
    req.on("error", reject);
  });
}

function describeColorPsychology(colorName, dualTone, coreColor, tipColor, lang) {
  const key = `${String(colorName || "")} ${dualTone ? `${coreColor} ${tipColor}` : ""}`.toLowerCase();
  const pick = (id, en, fr, jp, ar) => (
    lang === "en" ? en : lang === "fr" ? fr : lang === "jp" ? jp : lang === "ar" ? ar : id
  );
  if (/gold|emas|champagne|amber|#e6|#f3|#d4|#c9/i.test(key)) {
    return pick("nuansa emas hangat yang menandakan kekaguman dan harapan baik", "warm gold tones signifying admiration and lasting light", "des nuances dorées évoquant l'admiration et la lumière", "敬意と希望を映す温かな金色の輝き", "تدرجات ذهبية دافئة ترمز للتقدير والنور الدائم");
  }
  if (/blue|biru|twilight|midnight|#3b|#5c|#4a|#2a/i.test(key)) {
    return pick("sentuhan biru tenang yang melambangkan kesetiaan dan kejernihan", "calm blue hues evoking loyalty and quiet clarity", "des teintes bleues paisibles symbolisant la fidélité", "誠実さと静けさを宿す深い青の陰影", "ظلال زرقاء هادئة تعبر عن الوفاء والصفاء");
  }
  if (/ivory|white|putih|silver|pearl|#f8|#ff|#ee/i.test(key)) {
    return pick("kilau putih gading yang memancarkan ketulusan dan lembaran baru", "ivory radiance conveying sincerity and a fresh beginning", "un éclat ivoire porteur de sincérité et de renouveau", "誠実さと新しい始まりを映す象牙色の光", "إشراقة عاجية تعكس الصدق وبداية جديدة");
  }
  if (/emerald|green|hijau|#2|#4f|#69/i.test(key)) {
    return pick("gradasi zamrud yang menyimbolkan keteguhan dan pemulihan", "emerald shading reflecting resilience and quiet renewal", "des reflets émeraude symbolisant la renaissance", "再生と強さを宿す深緑のグラデーション", "تدرجات الزمرد التي ترمز للثبات والتجدد");
  }
  if (/violet|lavender|ungu|purple|#9e|#8b|#7c/i.test(key)) {
    return pick("semu ungu lembut yang menyiratkan kelembutan dan kenangan dalam", "soft violet tones whispering tenderness and deep memory", "des nuances violettes évoquant la tendresse et le souvenir", "優しさと深い記憶を紡ぐ紫の余韻", "ظلال بنفسجية ناعمة تهمس بالرقة والذكرى");
  }
  if (/pink|rose|blush|coral|#e2|#f4|#ff9/i.test(key)) {
    return pick("rona merah muda hangat yang membawa rasa syukur dan kasih lembut", "blush rose warmth carrying gratitude and gentle affection", "un rose poudré porteur de gratitude et d'affection", "感謝と穏やかな愛情を包む淡い桃色", "دفء وردي رقيق يحمل الامتنان والمودة");
  }
  if (/obsidian|black|hitam/i.test(key)) {
    return pick("kedalaman obsidian yang menegaskan keteguhan rasa yang tak tergoyahkan", "obsidian depth signifying quiet devotion and strength", "une profondeur obsidienne affirmant un attachement rare", "揺るぎない想いを宿す黒曜石の深み", "عمق داكن يؤكد ثبات الشعور وأصالته");
  }
  return pick("rona merah beludru yang menyimpan ketulusan dan kehangatan mendalam", "velvet crimson warmth holding deep sincerity and devotion", "un velours cramoisi empreint de sincérité profonde", "深い誠実さと情熱を秘めた深紅の色調", "دفء قرمزي مخملي يحمل صدق الشعور وعمقه");
}

async function callGemini(systemText, userPrompt) {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS) : null;
  try {
    const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemText }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.85,
          maxOutputTokens: 420,
          responseMimeType: "application/json",
        },
      }),
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const text = Array.isArray(parts) ? parts.map((p) => (p && p.text) || "").join("") : "";
    return safeParseJson(text);
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callOpenAI(systemText, userPrompt) {
  const apiKey = String(process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) return null;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS) : null;
  try {
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.85,
        max_tokens: 380,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemText },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return safeParseJson(text);
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function buildLocalFallback(mode, input) {
  const lang = pickEnum(input.lang, VALID_LANGS, "id");
  const rec = cleanText(input.recipient, 40);

  if (mode === "floriography") {
    const mainName = cleanText(input.flowerName || input.flower, 48) || "Crimson Peony";
    const secName = cleanText(input.secondaryFlowerName || input.secondaryFlower, 48);
    const hasSec = secName && secName.toLowerCase() !== "none";
    const word = cleanWord(input.word, "DEVOTION");
    const colorPsych = describeColorPsychology(input.colorName || input.color, Boolean(input.dualTone), input.coreColor, input.tipColor, lang);
    const question = cleanText(input.question, 140);

    if (lang === "en") {
      return {
        poetic_title: hasSec ? `${mainName} & ${secName}` : `${mainName} in Quiet Light`,
        deep_meaning: `Pairing ${mainName}${hasSec ? ` with ${secName}` : ""} beneath ${colorPsych} speaks of affection kept calm and sincere. It honors feelings meant to linger long after the moment passes.`,
        letter_opening: `Like ${mainName}, I wanted to leave something quiet and lasting for you today.`,
        botanical_note: `${mainName}${hasSec ? ` × ${secName}` : ""} — ${colorPsych}.`,
        answer: question
          ? `For your question, ${mainName} framed in ${colorPsych} suits sincere moments where calm warmth matters more than grand gestures.`
          : "",
      };
    }
    if (lang === "fr") {
      return {
        poetic_title: hasSec ? `Duo ${mainName} & ${secName}` : `${mainName} sous la Lumière`,
        deep_meaning: `L'accord de ${mainName}${hasSec ? ` et ${secName}` : ""} porté par ${colorPsych} exprime un attachement sincère et apaisé.`,
        letter_opening: `Comme ${mainName}, ce bouquet garde doucement ce que les mots peinent à dire.`,
        botanical_note: `${mainName}${hasSec ? ` × ${secName}` : ""} — ${colorPsych}.`,
        answer: question
          ? `Pour votre question, ${mainName} et ${colorPsych} accompagnent à merveille les messages sincères et délicats.`
          : "",
      };
    }
    if (lang === "jp") {
      return {
        poetic_title: hasSec ? `${mainName}と${secName}の調和` : `静光の${mainName}`,
        deep_meaning: `${mainName}${hasSec ? `と${secName}` : ""}に${colorPsych}が重なり、急がない誠実な想いをそっと映し出しています。`,
        letter_opening: `${mainName}のように、静かで消えない想いを今日あなたへ届けます。`,
        botanical_note: `${mainName}${hasSec ? ` × ${secName}` : ""} — ${colorPsych}。`,
        answer: question
          ? `ご質問については、${mainName}と${colorPsych}の組み合わせは穏やかで真心のこもった贈り物によく合います。`
          : "",
      };
    }
    if (lang === "ar") {
      return {
        poetic_title: hasSec ? `تناغم ${mainName} و${secName}` : `${mainName} في ضوء هادئ`,
        deep_meaning: `يمزج ${mainName}${hasSec ? ` مع ${secName}` : ""} بين ${colorPsych} ليعبر عن مشاعر صادقة وهادئة تدوم طويلًا.`,
        letter_opening: `مثل ${mainName}، أردت أن أترك لك اليوم شيئًا هادئًا يدوم.`,
        botanical_note: `${mainName}${hasSec ? ` × ${secName}` : ""} — ${colorPsych}.`,
        answer: question
          ? `بخصوص سؤالك، يمنحك ${mainName} مع ${colorPsych} طابعًا راقيًا يليق بالمشاعر الصادقة.`
          : "",
      };
    }
    return {
      poetic_title: hasSec ? `Harmoni ${mainName} & ${secName}` : `${mainName} di Bawah Cahaya Tenang`,
      deep_meaning: `Perpaduan ${mainName}${hasSec ? ` bersama ${secName}` : ""} dengan ${colorPsych} menyimpan pesan yang tulus dan tak tergesa. Rangkaian ini merayakan perasaan yang ingin dijaga lama tanpa perlu banyak suara.`,
      letter_opening: `Seperti ${mainName} yang mekar pelan, ada rasa hangat yang diam-diam kujaga untukmu hari ini.`,
      botanical_note: `${mainName}${hasSec ? ` × ${secName}` : ""} · ${word} — ${colorPsych}.`,
      answer: question
        ? `Menjawab pertanyaanmu: kombinasi ${mainName} dengan ${colorPsych} sangat pas untuk momen tulus ketika kehangatan yang tenang lebih berarti daripada kata yang berlebihan.`
        : "",
    };
  }

  if (mode === "group_synthesis") {
    const recipient = cleanText(input.recipient, 48) || "Sahabat";
    const contribs = Array.isArray(input.contributions) ? input.contributions : [];
    const count = contribs.length;
    const names = [...new Set(contribs.map((c) => cleanText(c && (c.flowerName || c.flower), 36)).filter(Boolean))].slice(0, 4);
    const flowerList = names.length ? names.join(", ") : "mawar & sakura";
    if (lang === "en") {
      return {
        poetic_title: `A Chorus of ${count || 1} Blooms for ${recipient}`,
        synthesis: `Each friend chose a stem of their own — weaving ${flowerList} into one shared promise of warmth and pride for ${recipient}. Together, these voices form a bouquet that stays bright through every season ahead.`,
        botanical_note: `Gathered from ${count || 1} kindred hearts · ${flowerList}.`,
      };
    }
    if (lang === "fr") {
      return {
        poetic_title: `Chœur de ${count || 1} Fleurs pour ${recipient}`,
        synthesis: `Chaque ami a offert une fleur différente — unissant ${flowerList} en un seul vœu de tendresse et de fierté pour ${recipient}.`,
        botanical_note: `Réuni par ${count || 1} cœurs amis · ${flowerList}.`,
      };
    }
    if (lang === "jp") {
      return {
        poetic_title: `${recipient}へ贈る${count || 1}輪の記憶`,
        synthesis: `一人ひとりが選んだ${flowerList}が重なり、${recipient}を想う温かな祈りと誇りが一つの花束になりました。`,
        botanical_note: `${count || 1}人の想いが紡ぐ花束 · ${flowerList}。`,
      };
    }
    if (lang === "ar") {
      return {
        poetic_title: `باقة ${count || 1} زهرة لـ ${recipient}`,
        synthesis: `اختار كل صديق زهرة تعبر عنه، لتجتمع ${flowerList} في رسالة واحدة من المحبة والفخر لـ ${recipient}.`,
        botanical_note: `جُمعت من ${count || 1} قلوب محبة · ${flowerList}.`,
      };
    }
    return {
      poetic_title: `Simfoni ${count || 1} Kuntum untuk ${recipient}`,
      synthesis: `Setiap sahabat menitipkan bunganya sendiri — merangkai ${flowerList} menjadi satu cerita hangat tentang kebersamaan, bangga, dan doa baik untuk ${recipient}. Berbeda warna dan aroma, semuanya berpadu menjaga momen berharga ini tetap hidup.`,
      botanical_note: `Dirangkai bersama ${count || 1} sahabat · ${flowerList}.`,
    };
  }

  if (mode === "letter") {
    const tone = pickEnum(input.tone, VALID_TONES, "puitis");
    const idea = cleanText(input.idea, 140).toLowerCase();
    const isMom = /\b(ibu|mama|bunda|mom|mother|maman|ayah|keluarga)\b/i.test(idea);
    const isSorry = tone === "maaf" || /\b(maaf|sorry|salah|menyesal|forgive|pardon)\b/i.test(idea);
    const isGrad = /\b(wisuda|lulus|grad|sukses|sidang|karir)\b/i.test(idea);
    const isBday = /\b(ultah|ulang tahun|birthday|anniv|hari jadi)\b/i.test(idea);
    const isFriend = /\b(sahabat|teman|bestie|friend|ami)\b/i.test(idea);
    const fmTitle = input.floriographyMeaning && cleanText(input.floriographyMeaning.poetic_title, 48);

    if (lang === "en") {
      if (tone === "selflove") return { message: "Thank you for staying gentle with yourself through every quiet season. You are already worthy of rest, kindness, and the softest bloom ahead.", word: "WORTHY" };
      if (isSorry) return { message: "I am quietly sorry for the words I left too sharp. Whenever you are ready, I would be grateful to mend this gently.", word: "GRACE" };
      if (isMom) return { message: "Every calm step I take carries a piece of your quiet prayers. Thank you for always being the warmest light in my life.", word: "GRATEFUL" };
      if (isGrad) return { message: "You turned long nights and quiet perseverance into something radiant. May every door ahead open softly for you.", word: "RADIANCE" };
      if (isBday) return { message: "Another year of your gentle presence makes the world easier to love. May this new chapter unfold in quiet joy.", word: "BLOOM" };
      if (tone === "singkat") return { message: "Some feelings stay gentle long after the night fades. This bloom is for you.", word: "ALWAYS" };
      return { message: `In a hurried world, thinking of you still feels like resting beneath quiet starlight.${fmTitle ? ` ${fmTitle} carries what I keep for you.` : ""}`.slice(0, 205), word: "DEVOTION" };
    }
    if (lang === "fr") {
      if (isSorry) return { message: "Je te demande pardon avec douceur pour mes mots maladroits. Quand ton cœur sera prêt, j’aimerais tout apaiser.", word: "GRACE" };
      if (isMom) return { message: "Chaque pas paisible que je fais porte la chaleur de tes prières. Merci d’être ma lumière silencieuse.", word: "TENDRESSE" };
      return { message: "Parmi les jours pressés, penser à toi reste un refuge lumineux. Ce bouquet garde ce que les mots peinent à dire.", word: "ETERNEL" };
    }
    if (lang === "jp") {
      if (isSorry) return { message: "言葉が足りず傷つけてしまって、本当にごめんなさい。あなたの気持ちが落ち着いたとき、また穏やかに話せたら嬉しいです。", word: "PEACE" };
      return { message: "忙しい日々の中でも、あなたを想うと心がふっと静かになります。いつも優しい光をありがとう。", word: "SERENITY" };
    }
    if (lang === "ar") {
      if (isSorry) return { message: "أعتذر بلطف عن أي كلمة أثقلت قلبك. متى شعرت بالراحة، سأكون ممتنًا لنبدأ صفحة هادئة من جديد.", word: "PEACE" };
      return { message: "في زحام الأيام، يبقى ذكرك مساحة دافئة للطمأنينة. أهديك هذه الزهرة تعبيرًا صامتًا عن امتناني.", word: "WARMTH" };
    }

    if (tone === "selflove") return { message: "Terima kasih sudah bertahan sejauh ini, bahkan di hari-hari yang terasa sepi. Kamu layak mendapat istirahat yang tenang, pelukan yang jujur, dan musim mekar terbaikmu sendiri.", word: "WORTHY" };
    if (isSorry) return { message: "Maaf bila kata dan sikapku sempat membuat langkahmu terasa berat. Tak ada yang lebih kuharapkan selain memperbaiki semuanya dengan lembut saat kamu siap.", word: "PEACE" };
    if (isMom) return { message: "Di balik setiap langkahku yang tenang, selalu ada doamu yang diam-diam menjagaku. Terima kasih sudah menjadi rumah paling hangat yang tak pernah meminta balas.", word: "GRATEFUL" };
    if (isGrad) return { message: "Malam-malam panjang yang kamu lalui dengan sabar akhirnya mekar menjadi hari ini. Semoga langkah barumu selalu dipeluk kabar baik dan keberanian.", word: "RADIANCE" };
    if (isBday) return { message: "Di hari bertambahnya usiamu, semoga hal-hal baik datang tanpa tergesa dan menetap lama. Terima kasih sudah membuat tahun-tahun ini terasa lebih hangat.", word: "BLOOM" };
    if (isFriend) return { message: "Terima kasih sudah hadir di antara tawa singkat maupun hari yang sunyi. Semoga persahabatan kita selalu punya ruang untuk pulang kapan saja.", word: "LOYALTY" };
    if (tone === "singkat") return { message: `${rec ? `${rec}, ` : ""}tidak semua rasa butuh banyak suara. Bunga ini menjaga hal-hal hangat yang diam-diam kusimpan untukmu.`, word: "ALWAYS" };
    if (tone === "hangat") return { message: "Semoga harimu hari ini terasa sedikit lebih ringan dari kemarin. Terima kasih sudah tetap hadir dengan caramu yang tulus dan menenangkan.", word: "WARMTH" };
    return {
      message: `Di tengah hari yang bergerak cepat, mengingatmu selalu terasa seperti teduh di bawah senja.${fmTitle ? ` Melalui ${fmTitle}, kusimpan rasa yang takkan layu.` : " Kusimpan sedikit rasa syukur dalam kelopak ini."}`.slice(0, 210),
      word: "FOREVER",
    };
  }

  if (mode === "sommelier") {
    const story = cleanText(input.story, 200).toLowerCase();
    if (/\b(ibu|mama|bunda|mom|mother|ayah|orang tua|keluarga)\b/i.test(story)) {
      return {
        flower: "silk_peonies", secondaryFlower: "babys_breath", world: "land", theme: "rose_gold_dawn", color: "blush_pink", word: "GRATEFUL",
        poetic_title: "Doa di Balik Peony Sutra",
        reason: "Peony sutra dan baby’s breath melambangkan rasa hormat, doa yang lembut, serta kehangatan rumah yang tak tergantikan.",
        botanical_note: "Peony Sutra × Baby’s Breath — lambang kasih tulus dan keteduhan keluarga.",
        draftMessage: "Terima kasih atas doa dan kesabaran yang diam-diam menjagaku setiap hari. Semoga kesehatan dan ketenangan selalu menemani langkahmu.",
      };
    }
    if (/\b(maaf|sorry|bertengkar|salah|menyesal|baikan|jauh)\b/i.test(story)) {
      return {
        flower: "sacred_lotus", secondaryFlower: "lavender_sprigs", world: "underwater", theme: "rainy_window", color: "ivory_white", word: "PEACE",
        poetic_title: "Jeda Tenang di Atas Teratai",
        reason: "Teratai suci berpadu lavender menghadirkan nuansa jujur, tenang, dan niat tulus untuk membuka lembaran yang lebih damai.",
        botanical_note: "Teratai Suci × Lavender — niat baik untuk berdamai dengan lembut.",
        draftMessage: "Aku minta maaf atas perkataan dan sikapku yang melukai. Bila kamu sudah siap, aku ingin mendengarkanmu dengan lebih tenang.",
      };
    }
    if (/\b(wisuda|lulus|grad|sukses|sidang|pencapaian|promosi|kerja)\b/i.test(story)) {
      return {
        flower: "stargazer_lily", secondaryFlower: "golden_sunflower", world: "sky", theme: "golden_hour", color: "royal_gold", word: "RADIANCE",
        poetic_title: "Puncak Cahaya Stargazer",
        reason: "Stargazer Lily dan bunga matahari keemasan merayakan kerja keras panjang serta langkah cerah menuju babak baru.",
        botanical_note: "Stargazer Lily × Sunflower — perayaan atas ketekunan dan harapan baru.",
        draftMessage: "Setiap usaha yang kamu rawat diam-diam kini tiba pada musim terbaiknya. Selamat atas langkah besarmu hari ini.",
      };
    }
    if (/\b(sahabat|teman|bestie|kawan|perpisahan|pindah)\b/i.test(story)) {
      return {
        flower: "sakura", secondaryFlower: "hydrangea", world: "land", theme: "sakura_night", color: "blush_pink", word: "CHERISH",
        poetic_title: "Musim Hangat Sakura & Hortensia",
        reason: "Sakura dan hortensia memaknai keindahan pertemuan serta rasa terima kasih atas tawa yang pernah dibagi bersama.",
        botanical_note: "Sakura × Hydrangea — merayakan pertemuan dan kenangan sahabat.",
        draftMessage: "Sejauh apa pun jarak membawa langkah kita, kenangan sederhana bersamamu akan selalu terasa dekat di hati.",
      };
    }
    if (/\b(lelah|sedih|tenang|semangat|capek|rindu rumah|pulih|sembuh)\b/i.test(story)) {
      return {
        flower: "lavender_sprigs", secondaryFlower: "lily_of_the_valley", world: "sky", theme: "midnight_starlight", color: "pastel_lavender", word: "SERENITY",
        poetic_title: "Ketenangan Lavender Malam",
        reason: "Lavender dan lily of the valley dipilih khusus untuk menghadirkan hening yang menenangkan dan harapan yang pulih perlahan.",
        botanical_note: "Lavender × Lily of the Valley — ruang istirahat bagi hati yang lelah.",
        draftMessage: "Tidak apa-apa untuk melangkah pelan hari ini. Kamu sudah berusaha sangat baik, dan malam ini waktunya beristirahat dengan tenang.",
      };
    }
    return {
      flower: "velvet_rose", secondaryFlower: "peony_higanbana", world: "sky", theme: "blood_moon", color: "default", word: "FOREVER",
      poetic_title: "Sumpah Halus Mawar Beludru",
      reason: "Mawar beludru berpadu peony crimson melukiskan perasaan yang dalam, hangat, dan disimpan dengan penuh kesungguhan.",
      botanical_note: "Velvet Rose × Crimson Peony — ketulusan yang dijaga abadi.",
      draftMessage: "Tidak semua perasaan mudah diringkas dengan kata, maka kusiapkan buket cahaya ini agar rasa hangatku selalu bisa kamu buka kembali.",
    };
  }

  if (mode === "garden_whisper") {
    const streak = Math.max(1, Number(input.streak) || 1);
    const partnerA = cleanText(input.partnerA, 32) || "Kalian";
    const partnerB = cleanText(input.partnerB, 32) || "pasanganmu";
    const flowerName = cleanText(input.flowerName, 40) || "bunga";
    const both = Boolean(input.bothWatered);
    const isPulse = Boolean(input.isPulse);
    if (lang === "en") {
      return {
        whisper: isPulse
          ? `A quiet pulse of longing crossed your ${flowerName} garden from ${partnerA} and ${partnerB}, keeping day ${streak} softly lit.`
          : both
            ? `Day ${streak} glows fuller now — ${partnerA} and ${partnerB} tended ${flowerName} together today.`
            : `A gentle light from day ${streak} stays warm on your ${flowerName}, waiting softly for the next visit.`,
      };
    }
    if (lang === "fr") {
      return { whisper: `Au jour ${streak}, votre ${flowerName} garde précieusement la chaleur partagée par ${partnerA} et ${partnerB}.` };
    }
    if (lang === "jp") {
      return { whisper: `${streak}日目の${flowerName}は、${partnerA}と${partnerB}の優しい光に包まれて穏やかに咲いています。` };
    }
    if (lang === "ar") {
      return { whisper: `في اليوم ${streak}، تحفظ زهرة ${flowerName} دفء ${partnerA} و${partnerB} بهدوء وطمأنينة.` };
    }
    if (isPulse) {
      return { whisper: `Denyut rindu di hari ke-${streak} telah menyentuh kelopak ${flowerName} milik ${partnerA} dan ${partnerB} dengan hangat.` };
    }
    if (both) {
      return { whisper: `Hari ke-${streak} terasa utuh — cahaya dari ${partnerA} dan ${partnerB} sudah menyatu merawat ${flowerName} ini.` };
    }
    if (streak % 7 === 0) {
      return { whisper: `Genap ${streak} hari ${flowerName} dirawat dengan sabar. Perhatian kecil yang konsisten selalu menjadi kenangan paling awet.` };
    }
    return { whisper: `Satu percik cahaya di hari ke-${streak} tersimpan hangat pada ${flowerName} milik ${partnerA} dan ${partnerB}.` };
  }

  // oracle
  const flowerName = cleanText(input.flowerName, 48) || "bunga takdir";
  if (lang === "en") return { reflection: `Today asks for quiet patience, much like ${flowerName} unfolding at its own pace. Protect one small moment of calm before the evening arrives.` };
  if (lang === "fr") return { reflection: `Comme ${flowerName} qui éclot sans hâte, accorde-toi aujourd’hui une pause douce et sincère.` };
  if (lang === "jp") return { reflection: `急がず咲く${flowerName}のように、今日は小さな一歩を丁寧に大切にしてみてください。` };
  if (lang === "ar") return { reflection: `مثل ${flowerName} التي تتفتح بهدوء، يدعوك اليوم إلى لحظة سكينة صادقة لنفسك.` };
  return { reflection: `Seperti ${flowerName} yang mekar tanpa tergesa, hari ini mengajakmu menghargai langkah kecil yang paling jujur. Sisakan satu jeda tenang untuk dirimu sendiri.` };
}

function sanitizeOutput(mode, raw, input) {
  const fb = buildLocalFallback(mode, input);
  if (!raw || typeof raw !== "object") return fb;

  if (mode === "floriography") {
    return {
      poetic_title: cleanText(raw.poetic_title, 72) || fb.poetic_title,
      deep_meaning: cleanText(raw.deep_meaning, 280) || fb.deep_meaning,
      letter_opening: cleanText(raw.letter_opening, 180) || fb.letter_opening,
      botanical_note: cleanText(raw.botanical_note, 160) || fb.botanical_note,
      answer: cleanText(raw.answer, 240) || fb.answer,
    };
  }
  if (mode === "group_synthesis") {
    return {
      poetic_title: cleanText(raw.poetic_title, 72) || fb.poetic_title,
      synthesis: cleanText(raw.synthesis, 300) || fb.synthesis,
      botanical_note: cleanText(raw.botanical_note, 160) || fb.botanical_note,
    };
  }
  if (mode === "letter") {
    const msg = cleanText(raw.message, 210);
    return {
      message: msg.length >= 12 ? msg : fb.message,
      word: cleanWord(raw.word, fb.word),
    };
  }
  if (mode === "sommelier") {
    const flower = pickEnum(raw.flower, VALID_FLOWERS, fb.flower);
    let sec = raw.secondaryFlower === "none" ? "none" : pickEnum(raw.secondaryFlower, VALID_FLOWERS, fb.secondaryFlower);
    if (sec === flower) sec = "none";
    return {
      flower,
      secondaryFlower: sec,
      world: pickEnum(raw.world, VALID_WORLDS, fb.world),
      theme: pickEnum(raw.theme, VALID_THEMES, fb.theme),
      color: pickEnum(raw.color, VALID_COLORS, fb.color),
      word: cleanWord(raw.word, fb.word),
      poetic_title: cleanText(raw.poetic_title, 72) || fb.poetic_title,
      reason: cleanText(raw.reason, 220) || fb.reason,
      botanical_note: cleanText(raw.botanical_note, 160) || fb.botanical_note,
      draftMessage: cleanText(raw.draftMessage, 210) || fb.draftMessage,
    };
  }
  if (mode === "garden_whisper") {
    const w = cleanText(raw.whisper, 175);
    return { whisper: w.length >= 10 ? w : fb.whisper };
  }
  const r = cleanText(raw.reflection, 195);
  return { reflection: r.length >= 12 ? r : fb.reflection };
}

function buildUserPrompt(mode, input) {
  const lang = pickEnum(input.lang, VALID_LANGS, "id");
  const langName = LANG_LABEL[lang] || "Bahasa Indonesia";

  if (mode === "floriography") {
    const colorDetail = input.dualTone
      ? `dual-tone gradient ${cleanText(input.coreColor, 16)} -> ${cleanText(input.tipColor, 16)}`
      : cleanText(input.colorName || input.color, 40) || "velvet crimson";
    return [
      `Task: Interpret the combined floriography meaning of this 3D flower arrangement in ${langName}.`,
      `Primary flower: ${cleanText(input.flowerName || input.flower, 48)}.`,
      `Companion flower: ${cleanText(input.secondaryFlowerName || input.secondaryFlower, 48) || "none"}.`,
      `Filler: ${cleanText(input.filler, 32) || "none"}.`,
      `Petal color psychology: ${colorDetail}.`,
      `Petal word: ${cleanText(input.word, 20) || "CRIMSON"}.`,
      `Theme/atmosphere: ${cleanText(input.themeName, 40) || "Blood Moon"}.`,
      input.question ? `User question (Ask the Botanist): ${cleanText(input.question, 160)}` : "User question: (none)",
      `Return JSON: {"poetic_title":"short evocative title","deep_meaning":"2-3 grounded poetic sentences blending main flower, companion, and color","letter_opening":"1 warm opening sentence for a gift card","botanical_note":"1 concise elegant certificate line","answer":"concise answer if user asked a question, else empty string"}`,
    ].join("\n");
  }
  if (mode === "group_synthesis") {
    const contribs = Array.isArray(input.contributions) ? input.contributions.slice(0, 16) : [];
    const summary = contribs.map((c) => `${cleanText(c && c.name, 28)} (${cleanText(c && (c.flowerName || c.flower), 32)}): "${cleanText(c && c.message, 80)}"`).join("; ");
    return [
      `Task: Synthesize multiple friends' flowers in a group bouquet into ONE cohesive poetic narrative in ${langName}.`,
      `Bouquet title: ${cleanText(input.title, 70)}. Recipient: ${cleanText(input.recipient, 48)}. Occasion: ${cleanText(input.occasion, 28)}.`,
      `Contributions: ${summary || "friends sharing warm wishes"}.`,
      `Return JSON: {"poetic_title":"short title","synthesis":"2-3 heartfelt sentences uniting every contributor's bloom","botanical_note":"1 concise certificate summary line"}`,
    ].join("\n");
  }
  if (mode === "letter") {
    const tone = pickEnum(input.tone, VALID_TONES, "puitis");
    const fmInfo = input.floriographyMeaning && typeof input.floriographyMeaning === "object"
      ? `${cleanText(input.floriographyMeaning.poetic_title, 60)} — ${cleanText(input.floriographyMeaning.deep_meaning, 160)}`
      : "";
    return [
      `Task: Compose a luxury digital flower gift card letter in ${langName}.`,
      `Tone: ${tone} (${TONE_DESC[tone]}).`,
      `Recipient: ${cleanText(input.recipient, 40) || "someone dear"}.`,
      `Sender: ${cleanText(input.sender, 40) || "anonymous"}.`,
      `Flower: ${cleanText(input.flower, 48) || "Crimson Peony"}.`,
      fmInfo ? `Flower meaning essence (weave subtly): ${fmInfo}` : "",
      `User idea: ${cleanText(input.idea, 160) || "a warm note of quiet affection"}.`,
      `Return JSON: {"message": "2-3 natural sentences max 200 chars", "word": "SINGLE_UPPERCASE_ENGLISH_OR_LATIN_WORD_4_TO_10_LETTERS"}`,
    ].filter(Boolean).join("\n");
  }
  if (mode === "sommelier") {
    return [
      `Task: Act as a floral sommelier. Recommend a 3D flower arrangement for this story, writing prose fields in ${langName}.`,
      `Story: ${cleanText(input.story, 200) || "a meaningful quiet gift for someone loved"}.`,
      `Allowed flower IDs: ${VALID_FLOWERS.join(", ")}.`,
      `Allowed world IDs: ${VALID_WORLDS.join(", ")}.`,
      `Allowed theme IDs: ${VALID_THEMES.join(", ")}.`,
      `Allowed color IDs: ${VALID_COLORS.join(", ")}.`,
      `Return JSON: {"flower":"id","secondaryFlower":"id_or_none","world":"id","theme":"id","color":"id","word":"SINGLE_UPPERCASE_WORD","poetic_title":"short title","reason":"1-2 warm sentences","botanical_note":"1 concise certificate line","draftMessage":"2 natural sentences max 190 chars"}`,
    ].join("\n");
  }
  if (mode === "garden_whisper") {
    return [
      `Task: Write ONE gentle, intimate sanctuary whisper sentence in ${langName} for a couple tending their daily digital flower garden.`,
      `Partners: ${cleanText(input.partnerA, 32) || "Partner A"} & ${cleanText(input.partnerB, 32) || "Partner B"}.`,
      `Actor now: ${cleanText(input.actorName, 32) || "Partner"}.`,
      `Flower species: ${cleanText(input.flowerName, 48) || "Crimson Peony"}.`,
      input.gardenPhilosophy ? `Garden love philosophy: ${cleanText(input.gardenPhilosophy, 180)}` : "",
      `Streak day: ${Math.max(1, Number(input.streak) || 1)} (${cleanText(input.stageName, 32) || "Seed of Promise"}).`,
      `Both watered today: ${Boolean(input.bothWatered)}. Triggered by Love Pulse (rindu): ${Boolean(input.isPulse)}.`,
      `Note left today: ${cleanText(input.note, 140) || "(no note)"}.`,
      `Return JSON: {"whisper": "1 concise warm sentence max 165 chars"}`,
    ].filter(Boolean).join("\n");
  }
  return [
    `Task: Write a fresh, poetic daily floral oracle reflection (1-2 sentences, max 175 chars) in ${langName}.`,
    `Date: ${cleanText(input.date, 20)}.`,
    `Flower: ${cleanText(input.flowerName, 48)} (${cleanText(input.latin, 48)}).`,
    `Philosophy: ${cleanText(input.philosophy, 160)}.`,
    `Lucky color: ${cleanText(input.luckyColorName, 40)}. Energy word: ${cleanText(input.energyWord, 20)}.`,
    `Return JSON: {"reflection": "1-2 grounded poetic sentences max 175 chars"}`,
  ].join("\n");
}

module.exports = async function handler(req, res) {
  res.setHeader("Allow", "POST, OPTIONS");
  const method = String(req.method || "POST").toUpperCase();

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }
  if (method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.code || 400, { ok: false, error: err.message || "Bad request" });
  }

  const rawMode = String((body && body.mode) || "letter").trim().toLowerCase();
  let mode = rawMode;
  if (rawMode === "whisper") mode = "garden_whisper";
  else if (rawMode === "oracle_and_whisper") {
    mode = String((body && body.subMode) || "").trim().toLowerCase() === "whisper" ? "garden_whisper" : "oracle";
  }

  if (!["floriography", "letter", "sommelier", "group_synthesis", "garden_whisper", "oracle"].includes(mode)) {
    return sendJson(res, 400, { ok: false, error: "Unsupported mode" });
  }

  const hasProviderKey = Boolean(String(process.env.GEMINI_API_KEY || "").trim() || String(process.env.OPENAI_API_KEY || "").trim());
  if (!hasProviderKey || !checkRateLimit(req)) {
    const fallback = buildLocalFallback(mode, body || {});
    return sendJson(res, 200, Object.assign({ ok: true, source: "atelier-fallback" }, fallback));
  }

  const userPrompt = buildUserPrompt(mode, body || {});
  let source = "atelier-fallback";
  let parsed = await callGemini(SYSTEM_INSTRUCTION, userPrompt);
  if (parsed) {
    source = "gemini";
  } else {
    parsed = await callOpenAI(SYSTEM_INSTRUCTION, userPrompt);
    if (parsed) source = "openai";
  }

  const result = sanitizeOutput(mode, parsed, body || {});
  return sendJson(res, 200, Object.assign({ ok: true, source }, result));
};
