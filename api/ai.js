"use strict";

/**
 * Florist Odyssia — Secure Editorial AI Atelier Endpoint (POST /api/ai)
 * Reads ONLY process.env.GEMINI_API_KEY (gemini-2.5-flash) or process.env.OPENAI_API_KEY.
 * Always falls back gracefully to a literary Smart Local Fallback Engine without surfacing technical errors.
 */

const MAX_BODY_BYTES = 16384;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 20;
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
const VALID_TONES = ["puitis", "hangat", "singkat", "maaf"];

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
};

const SYSTEM_INSTRUCTION = [
  "You are the head letter-writer and floral sommelier of Maison de Sang — Florist Odyssia, a luxury digital botanical atelier rooted in Paris and Jakarta.",
  "Write like a thoughtful human correspondent: warm, refined, quietly poetic, and natural.",
  "Strictly avoid AI clichés, robotic phrasing, hashtags, emojis, markdown, asterisks, or exaggerated melodrama.",
  "Keep letters concise (maximum 2 to 3 short sentences, under 205 characters).",
  "Always write strictly in the language requested by the user (ID, EN, FR, JP, or AR).",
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
  let txt = String(raw).trim();
  txt = txt.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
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
          maxOutputTokens: 360,
          responseMimeType: "application/json",
        },
      }),
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const text = Array.isArray(parts) ? parts.map((p) => p && p.text || "").join("") : "";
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
        max_tokens: 340,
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

  if (mode === "letter") {
    const tone = pickEnum(input.tone, VALID_TONES, "puitis");
    const idea = cleanText(input.idea, 140).toLowerCase();
    const isMom = /\b(ibu|mama|bunda|mom|mother|maman|ayah|keluarga)\b/i.test(idea);
    const isSorry = tone === "maaf" || /\b(maaf|sorry|salah|menyesal|forgive|pardon)\b/i.test(idea);
    const isGrad = /\b(wisuda|lulus|grad|sukses|sidang|karir)\b/i.test(idea);
    const isBday = /\b(ultah|ulang tahun|birthday|anniv|hari jadi)\b/i.test(idea);
    const isFriend = /\b(sahabat|teman|bestie|friend|ami)\b/i.test(idea);

    if (lang === "en") {
      if (isSorry) return { message: "I am quietly sorry for the words I left too sharp. Whenever you are ready, I would be grateful to mend this gently.", word: "GRACE" };
      if (isMom) return { message: "Every calm step I take carries a piece of your quiet prayers. Thank you for always being the warmest light in my life.", word: "GRATEFUL" };
      if (isGrad) return { message: "You turned long nights and quiet perseverance into something radiant. May every door ahead open softly for you.", word: "RADIANCE" };
      if (isBday) return { message: "Another year of your gentle presence makes the world easier to love. May this new chapter unfold in quiet joy.", word: "BLOOM" };
      if (tone === "singkat") return { message: "Some feelings stay gentle long after the night fades. This bloom is for you.", word: "ALWAYS" };
      return { message: "In a hurried world, thinking of you still feels like resting beneath quiet starlight. Thank you for staying so wonderfully yourself.", word: "DEVOTION" };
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

    // Default Indonesian editorial voice
    if (isSorry) {
      return {
        message: "Maaf bila kata dan sikapku sempat membuat langkahmu terasa berat. Tak ada yang lebih kuharapkan selain memperbaiki semuanya dengan lembut saat kamu siap.",
        word: "PEACE",
      };
    }
    if (isMom) {
      return {
        message: "Di balik setiap langkahku yang tenang, selalu ada doamu yang diam-diam menjagaku. Terima kasih sudah menjadi rumah paling hangat yang tak pernah meminta balas.",
        word: "GRATEFUL",
      };
    }
    if (isGrad) {
      return {
        message: "Malam-malam panjang yang kamu lalui dengan sabar akhirnya mekar menjadi hari ini. Semoga langkah barumu selalu dipeluk kabar baik dan keberanian.",
        word: "RADIANCE",
      };
    }
    if (isBday) {
      return {
        message: "Di hari bertambahnya usiamu, semoga hal-hal baik datang tanpa tergesa dan menetap lama. Terima kasih sudah membuat tahun-tahun ini terasa lebih hangat.",
        word: "BLOOM",
      };
    }
    if (isFriend) {
      return {
        message: "Terima kasih sudah hadir di antara tawa singkat maupun hari yang sunyi. Semoga persahabatan kita selalu punya ruang untuk pulang kapan saja.",
        word: "LOYALTY",
      };
    }
    if (tone === "singkat") {
      return {
        message: `${rec ? `${rec}, ` : ""}tidak semua rasa butuh banyak suara. Bunga ini menjaga hal-hal hangat yang diam-diam kusimpan untukmu.`,
        word: "ALWAYS",
      };
    }
    if (tone === "hangat") {
      return {
        message: "Semoga harimu hari ini terasa sedikit lebih ringan dari kemarin. Terima kasih sudah tetap hadir dengan caramu yang tulus dan menenangkan.",
        word: "WARMTH",
      };
    }
    return {
      message: "Di tengah hari yang bergerak cepat, mengingatmu selalu terasa seperti teduh di bawah cahaya senja. Kusimpan sedikit rasa syukur dalam kelopak yang takkan layu ini.",
      word: "FOREVER",
    };
  }

  if (mode === "sommelier") {
    const story = cleanText(input.story, 200).toLowerCase();
    if (/\b(ibu|mama|bunda|mom|mother|ayah|orang tua|keluarga)\b/i.test(story)) {
      return {
        flower: "silk_peonies", secondaryFlower: "babys_breath", world: "land", theme: "rose_gold_dawn", color: "blush_pink", word: "GRATEFUL",
        reason: "Peony sutra dan baby’s breath melambangkan rasa hormat, doa yang lembut, serta kehangatan rumah yang tak tergantikan.",
        draftMessage: "Terima kasih atas doa dan kesabaran yang diam-diam menjagaku setiap hari. Semoga kesehatan dan ketenangan selalu menemani langkahmu.",
      };
    }
    if (/\b(maaf|sorry|bertengkar|salah|menyesal|baikan|jauh)\b/i.test(story)) {
      return {
        flower: "sacred_lotus", secondaryFlower: "lavender_sprigs", world: "underwater", theme: "rainy_window", color: "ivory_white", word: "PEACE",
        reason: "Teratai suci berpadu lavender menghadirkan nuansa jujur, tenang, dan niat tulus untuk membuka lembaran yang lebih damai.",
        draftMessage: "Aku minta maaf atas perkataan dan sikapku yang melukai. Bila kamu sudah siap, aku ingin mendengarkanmu dengan lebih tenang.",
      };
    }
    if (/\b(wisuda|lulus|grad|sukses|sidang|pencapaian|promosi|kerja)\b/i.test(story)) {
      return {
        flower: "stargazer_lily", secondaryFlower: "golden_sunflower", world: "sky", theme: "golden_hour", color: "royal_gold", word: "RADIANCE",
        reason: "Stargazer Lily dan bunga matahari keemasan merayakan kerja keras panjang serta langkah cerah menuju babak baru.",
        draftMessage: "Setiap usaha yang kamu rawat diam-diam kini tiba pada musim terbaiknya. Selamat atas langkah besarmu hari ini.",
      };
    }
    if (/\b(sahabat|teman|bestie|kawan|perpisahan|pindah)\b/i.test(story)) {
      return {
        flower: "sakura", secondaryFlower: "hydrangea", world: "land", theme: "sakura_night", color: "blush_pink", word: "CHERISH",
        reason: "Sakura dan hortensia memaknai keindahan pertemuan serta rasa terima kasih atas tawa yang pernah dibagi bersama.",
        draftMessage: "Sejauh apa pun jarak membawa langkah kita, kenangan sederhana bersamamu akan selalu terasa dekat di hati.",
      };
    }
    if (/\b(lelah|sedih|tenang|semangat|capek|rindu rumah|pulih|sembuh)\b/i.test(story)) {
      return {
        flower: "lavender_sprigs", secondaryFlower: "lily_of_the_valley", world: "sky", theme: "midnight_starlight", color: "pastel_lavender", word: "SERENITY",
        reason: "Lavender dan lily of the valley dipilih khusus untuk menghadirkan hening yang menenangkan dan harapan yang pulih perlahan.",
        draftMessage: "Tidak apa-apa untuk melangkah pelan hari ini. Kamu sudah berusaha sangat baik, dan malam ini waktunya beristirahat dengan tenang.",
      };
    }
    return {
      flower: "velvet_rose", secondaryFlower: "peony_higanbana", world: "sky", theme: "blood_moon", color: "default", word: "FOREVER",
      reason: "Mawar beludru berpadu peony crimson melukiskan perasaan yang dalam, hangat, dan disimpan dengan penuh kesungguhan.",
      draftMessage: "Tidak semua perasaan mudah diringkas dengan kata, maka kusiapkan buket cahaya ini agar rasa hangatku selalu bisa kamu buka kembali.",
    };
  }

  if (mode === "garden_whisper") {
    const streak = Math.max(1, Number(input.streak) || 1);
    const partnerA = cleanText(input.partnerA, 32) || "Kalian";
    const partnerB = cleanText(input.partnerB, 32) || "pasanganmu";
    const both = Boolean(input.bothWatered);
    const isPulse = Boolean(input.isPulse);
    if (lang === "en") {
      if (isPulse) {
        return { whisper: `A quiet pulse of longing crossed the garden from ${partnerA} and ${partnerB}, keeping day ${streak} softly lit.` };
      }
      return {
        whisper: both
          ? `Day ${streak} glows fuller now — both ${partnerA} and ${partnerB} tended this quiet bloom together today.`
          : `A gentle light from day ${streak} stays warm here, waiting patiently for the next visit to keep it blooming.`,
      };
    }
    if (isPulse) {
      return {
        whisper: `Denyut rindu di hari ke-${streak} telah tiba pelan-pelan di taman milik ${partnerA} dan ${partnerB}, menghangatkan setiap kelopaknya.`,
      };
    }
    if (both) {
      return {
        whisper: `Hari ke-${streak} terasa utuh — cahaya dari ${partnerA} dan ${partnerB} sudah menyatu menjaga kelopak ini tetap mekar.`,
      };
    }
    if (streak % 7 === 0) {
      return {
        whisper: `Genap ${streak} hari dirawat dengan sabar. Perhatian kecil yang dijaga konsisten selalu tumbuh menjadi kenangan paling awet.`,
      };
    }
    return {
      whisper: `Satu percik cahaya di hari ke-${streak} telah tersimpan. Semoga taman kecil milik ${partnerA} dan ${partnerB} selalu jadi tempat pulang yang tenang.`,
    };
  }

  // oracle
  const flowerName = cleanText(input.flowerName, 48) || "bunga takdir";
  if (lang === "en") {
    return {
      reflection: `Today asks for quiet patience, much like ${flowerName} unfolding at its own pace. Protect one small moment of calm before the evening arrives.`,
    };
  }
  return {
    reflection: `Seperti ${flowerName} yang mekar tanpa tergesa, hari ini mengajakmu menghargai langkah kecil yang paling jujur. Sisakan satu jeda tenang untuk dirimu sendiri.`,
  };
}

function sanitizeOutput(mode, raw, input) {
  const fb = buildLocalFallback(mode, input);
  if (!raw || typeof raw !== "object") return fb;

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
      reason: cleanText(raw.reason, 200) || fb.reason,
      draftMessage: cleanText(raw.draftMessage, 210) || fb.draftMessage,
    };
  }
  if (mode === "garden_whisper") {
    const w = cleanText(raw.whisper, 165);
    return { whisper: w.length >= 10 ? w : fb.whisper };
  }
  const r = cleanText(raw.reflection, 185);
  return { reflection: r.length >= 12 ? r : fb.reflection };
}

function buildUserPrompt(mode, input) {
  const lang = pickEnum(input.lang, VALID_LANGS, "id");
  const langName = LANG_LABEL[lang] || "Bahasa Indonesia";

  if (mode === "letter") {
    const tone = pickEnum(input.tone, VALID_TONES, "puitis");
    return [
      `Task: Compose a luxury digital flower gift card letter in ${langName}.`,
      `Tone: ${tone} (${TONE_DESC[tone]}).`,
      `Recipient: ${cleanText(input.recipient, 40) || "someone dear"}.`,
      `Sender: ${cleanText(input.sender, 40) || "anonymous"}.`,
      `Flower: ${cleanText(input.flower, 48) || "Crimson Peony"}.`,
      `User idea: ${cleanText(input.idea, 160) || "a warm note of quiet affection"}.`,
      `Return JSON: {"message": "2-3 natural sentences max 200 chars", "word": "SINGLE_UPPERCASE_ENGLISH_OR_LATIN_WORD_4_TO_10_LETTERS"}`,
    ].join("\n");
  }
  if (mode === "sommelier") {
    return [
      `Task: Act as a floral sommelier. Recommend a 3D flower arrangement for this story, writing "reason" and "draftMessage" in ${langName}.`,
      `Story: ${cleanText(input.story, 200) || "a meaningful quiet gift for someone loved"}.`,
      `Allowed flower IDs: ${VALID_FLOWERS.join(", ")}.`,
      `Allowed world IDs: ${VALID_WORLDS.join(", ")}.`,
      `Allowed theme IDs: ${VALID_THEMES.join(", ")}.`,
      `Allowed color IDs: ${VALID_COLORS.join(", ")}.`,
      `Return JSON: {"flower":"id","secondaryFlower":"id_or_none","world":"id","theme":"id","color":"id","word":"SINGLE_UPPERCASE_WORD","reason":"1-2 warm sentences","draftMessage":"2 natural sentences max 190 chars"}`,
    ].join("\n");
  }
  if (mode === "garden_whisper") {
    return [
      `Task: Write ONE gentle, intimate whisper sentence in ${langName} for a couple tending their daily digital flower garden.`,
      `Partners: ${cleanText(input.partnerA, 32) || "Partner A"} & ${cleanText(input.partnerB, 32) || "Partner B"}.`,
      `Actor watering now: ${cleanText(input.actorName, 32) || "Partner"}.`,
      `Streak day: ${Math.max(1, Number(input.streak) || 1)} (${cleanText(input.stageName, 32) || "Seed of Promise"}).`,
      `Both watered today: ${Boolean(input.bothWatered)}.`,
      `Triggered by Love Pulse (rindu): ${Boolean(input.isPulse)}.`,
      `Note left today: ${cleanText(input.note, 140) || "(no note)"}.`,
      `Return JSON: {"whisper": "1 concise warm sentence max 155 chars"}`,
    ].join("\n");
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
  const mode = rawMode === "whisper" ? "garden_whisper" : rawMode;
  if (!["letter", "sommelier", "garden_whisper", "oracle"].includes(mode)) {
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
