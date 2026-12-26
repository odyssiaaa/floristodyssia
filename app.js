/**
 * Florist Odyssia — Organic Smooth 3D Volumetric Botanical Studio & Recipient Atelier
 * Restores the luminous 21–22 Dec 2026 BotanicalLibrary 3D engine (flowers.js) with
 * TRUE continuous curved 3D gradient petals, continuous stamen curves, 3D Sky Constellation
 * Name, Aurora ribbons, real brand logo & embossed stamp assets, 3 Living World Themes
 * (Sky / Land / Underwater), full Mix & Match, and lightweight 5-language i18n (ID/EN/FR/JP/AR).
 * ZERO ASCII characters. ZERO pixel-grid snapping.
 */
(() => {
  "use strict";

  const CANONICAL_ORIGIN = "https://floristodyssia.vercel.app";
  const DESKTOP_BREAKPOINT = 900;
  const TAU = Math.PI * 2;
  const CAM_TARGET_Y = -0.25;
  const DEFAULT_CAM_DIST = 6.9;

  const COMP_CFG = {
    petite:    { camDistMul: 1.08, bloomMul: 0.90 },
    signature: { camDistMul: 0.96, bloomMul: 1.00 },
    grand:     { camDistMul: 0.86, bloomMul: 1.12 },
  };

  // Pure-JS 5-Language Dictionary (ID | EN | FR | JP | AR)
  const I18N = {
    id: {
      brandSub: "Maison Florale", sendBtn: "Kirim Buket", dockClose: "Tutup", dockOpen: "Kurasi",
      tabBouquet: "Rangkaian", tabAtmosphere: "Wadah & Dunia", tabCard: "Kartu Ucapan",
      secTemplates: "Koleksi Template", secPrimaryFlower: "Bunga Utama", secMixFlower: "Mix Bunga Pendamping",
      secStems: "Tangkai", secSize: "Komposisi", secColor: "Palet Kelopak", dualTone: "Gradasi Kustom",
      secWorld: "Tema Dunia", secVessel: "Wadah & Kemasan", secRibbon: "Warna Pita", secEffects: "Efek Atmosfer",
      fxSparkles: "Kilau Partikel", fxPetals: "Kelopak Jatuh", fxRotate: "Rotasi Otomatis",
      secMusic: "Alunan Musik", musicReady: "Ketuk untuk memutar", musicPlaying: "Sedang berputar", musicMuted: "Dibisukan",
      uploadMusic: "Unggah lagu sendiri", secCardPreview: "Pratinjau Kartu", cardTapHint: "Ketuk teks untuk edit",
      secPaper: "Warna Kertas", secTypo: "Tipografi",
      phRecipient: "Untuk nama penerima...", phMessage: "Tulis pesan singkat yang ingin selalu ia ingat...", phSender: "— Nama pengirim",
      unboxEyebrow: "Sebuah Rangkaian Khusus", unboxBtn: "Buka Rangkaian", openCardBtn: "Buka Kartu", makeOwnBtn: "Buat Buket Sendiri",
      savePhotoBtn: "Simpan Foto HD", closeBtn: "Tutup", audioOn: "Suara: Aktif", audioOff: "Suara: Hening",
      shareEyebrow: "Siap Dikirim", shareTitle: "Tautan Buket Digital",
      shareDesc: "Bagikan tautan ini kepada penerima. Panel editor tersembunyi dan buket tampil tajam Ultra-HD.",
      copyBtn: "Salin Tautan", previewBtn: "Pratinjau", copiedToast: "Tautan buket berhasil disalin",
      noMix: "Tanpa bunga pendamping", forPrefix: "Untuk", fromPrefix: "Dari",
      worlds: { sky: ["Langit", "Celestial Sky"], land: ["Darat", "Enchanted Garden"], underwater: ["Underwater", "Abyssal Biolume"] },
      meanings: {
        peony_higanbana: "Cinta mendalam yang berani dan kenangan abadi.",
        velvet_rose: "Kasih yang megah, setia, dan tak pernah pudar.",
        silk_peonies: "Keanggunan sutra yang lembut dan menenangkan.",
        sakura: "Keindahan singkat yang patut dikenang selamanya.",
        midnight_tulip: "Awal yang lembut dan harapan baru yang berkilau.",
        lily_of_the_valley: "Kemurnian, kedamaian, dan kembalinya kebahagiaan.",
        lavender_sprigs: "Ketenangan jiwa, kesetiaan, dan perlindungan.",
        stargazer_lily: "Kekaguman tinggi dan cahaya hangat dari kejauhan.",
        moonlight_orchid: "Keanggunan langka dan ketulusan hati yang tenang.",
        golden_sunflower: "Cahaya optimisme, kebanggaan, dan kesetiaan.",
        kokina_bouquet: "Keberuntungan dan kehangatan di musim dingin.",
        ribbon_heart: "Ikatan yang menyala terang di setiap detak rindu.",
      },
      messages: {
        midnight_rose: "Di antara sunyi malam ini, setiap kelopak menyimpan namamu — abadi dan tak tergantikan.",
        mothers_grace: "Terima kasih atas cinta tanpa syarat, doa yang tak putus, dan hangatnya pelukanmu.",
        golden_eid: "Selamat Hari Raya Idul Fitri. Mohon maaf lahir dan batin, semoga berkah selalu menyertai.",
        winter_noel: "Semoga damai, kehangatan, dan sukacita Natal selalu hadir di setiap langkahmu.",
        new_year_starlight: "Selamat Tahun Baru! Semoga babak baru ini penuh cahaya dan mimpi yang terwujud.",
        graduation_bloom: "Selamat atas kelulusanmu! Bangga melihat perjalanan hebatmu hingga hari ini.",
        birthday_wish: "Selamat ulang tahun! Semoga setiap harapan baikmu mekar indah tahun ini.",
        gentle_recovery: "Semoga hari-harimu segera tenang dan pulih kembali. Selalu ada doa baik untukmu.",
        sincere_apology: "Dengan tulus aku meminta maaf. Semoga hangatnya bunga ini menenangkan hatimu.",
        royal_maison: "Sebuah mahakarya bunga untuk seseorang yang tak ternilai harganya.",
        abyssal_orchid: "Sedalam lautan sunyi, semoga ketenangan dan cahaya lembut selalu menemanimu.",
        sakura_nocturne: "Bahkan ketika kelopak jatuh bersama angin malam, hangatnya kenangan tetap tinggal.",
      },
    },
    en: {
      brandSub: "Maison Florale", sendBtn: "Send Bouquet", dockClose: "Close", dockOpen: "Curate",
      tabBouquet: "Arrangement", tabAtmosphere: "Vessel & World", tabCard: "Greeting Card",
      secTemplates: "Curated Templates", secPrimaryFlower: "Primary Flower", secMixFlower: "Companion Mix",
      secStems: "Stems", secSize: "Composition", secColor: "Petal Palette", dualTone: "Custom Gradient",
      secWorld: "World Theme", secVessel: "Vessel & Wrap", secRibbon: "Ribbon Color", secEffects: "Atmosphere FX",
      fxSparkles: "Sparkles", fxPetals: "Falling Petals", fxRotate: "Auto Rotate",
      secMusic: "Soundtrack", musicReady: "Tap to play", musicPlaying: "Now playing", musicMuted: "Muted",
      uploadMusic: "Upload own track", secCardPreview: "Card Preview", cardTapHint: "Tap text to edit",
      secPaper: "Paper Tone", secTypo: "Typography",
      phRecipient: "Recipient's name...", phMessage: "Write a note they will always keep...", phSender: "— Your name",
      unboxEyebrow: "A Special Arrangement", unboxBtn: "Open Bouquet", openCardBtn: "Open Card", makeOwnBtn: "Create Your Own",
      savePhotoBtn: "Save HD Photo", closeBtn: "Close", audioOn: "Sound: On", audioOff: "Sound: Muted",
      shareEyebrow: "Ready to Send", shareTitle: "Digital Bouquet Link",
      shareDesc: "Share this link. All editor controls stay hidden and the bouquet renders in Ultra-HD.",
      copyBtn: "Copy Link", previewBtn: "Preview", copiedToast: "Bouquet link copied",
      noMix: "No companion flower", forPrefix: "For", fromPrefix: "From",
      worlds: { sky: ["Sky", "Celestial Sky"], land: ["Garden", "Enchanted Garden"], underwater: ["Underwater", "Abyssal Biolume"] },
      meanings: {
        peony_higanbana: "Deep fearless devotion and eternal memory.",
        velvet_rose: "Timeless love, grace, and quiet loyalty.",
        silk_peonies: "Soft luminous elegance and gentle warmth.",
        sakura: "Fleeting beauty meant to be treasured forever.",
        midnight_tulip: "New beginnings wrapped in twilight wonder.",
        lily_of_the_valley: "Purity, peace, and the return of happiness.",
        lavender_sprigs: "Serenity, devotion, and calm protection.",
        stargazer_lily: "Admiration and radiant light from afar.",
        moonlight_orchid: "Rare elegance and quiet sincerity.",
        golden_sunflower: "Warm optimism, pride, and steadfast faith.",
        kokina_bouquet: "Winter warmth and lasting good fortune.",
        ribbon_heart: "A glowing bond carried in every heartbeat.",
      },
      messages: {
        midnight_rose: "Beneath the quiet sky tonight, every blooming petal holds your name forever.",
        mothers_grace: "Thank you for unconditional love, endless prayers, and the warmth of your embrace.",
        golden_eid: "Eid Mubarak. May peace, forgiveness, and radiant blessings fill your home.",
        winter_noel: "May the warmth and wonder of Christmas stay gently with you all season long.",
        new_year_starlight: "Happy New Year! May this next chapter bloom with light and fulfilled dreams.",
        graduation_bloom: "Congratulations on graduating! So proud of how brightly you have grown.",
        birthday_wish: "Happy Birthday! May every quiet wish bloom beautifully this year.",
        gentle_recovery: "Wishing you gentle rest and a swift, peaceful recovery.",
        sincere_apology: "I am truly sorry. May this quiet bloom bring a little warmth back to your heart.",
        royal_maison: "A royal composition crafted for someone beyond measure.",
        abyssal_orchid: "As calm as deep ocean light, may serenity always stay close to you.",
        sakura_nocturne: "Even as petals drift into the night breeze, their warmth stays with you.",
      },
    },
    fr: {
      brandSub: "Maison Florale", sendBtn: "Offrir", dockClose: "Fermer", dockOpen: "Atelier",
      tabBouquet: "Bouquet", tabAtmosphere: "Vase & Monde", tabCard: "Carte",
      secTemplates: "Collections", secPrimaryFlower: "Fleur Principale", secMixFlower: "Fleur Associée",
      secStems: "Tiges", secSize: "Format", secColor: "Nuance", dualTone: "Dégradé Libre",
      secWorld: "Univers", secVessel: "Écrin & Vase", secRibbon: "Ruban", secEffects: "Atmosphère",
      fxSparkles: "Étincelles", fxPetals: "Pétales", fxRotate: "Rotation",
      secMusic: "Mélodie", musicReady: "Toucher pour jouer", musicPlaying: "En lecture", musicMuted: "Muet",
      uploadMusic: "Importer une musique", secCardPreview: "Aperçu de Carte", cardTapHint: "Touchez pour écrire",
      secPaper: "Papier", secTypo: "Typographie",
      phRecipient: "Pour le destinataire...", phMessage: "Écrivez un mot doux à conserver...", phSender: "— Votre nom",
      unboxEyebrow: "Une Création Spéciale", unboxBtn: "Ouvrir le Bouquet", openCardBtn: "Lire la Carte", makeOwnBtn: "Créer le Mien",
      savePhotoBtn: "Photo HD", closeBtn: "Fermer", audioOn: "Son : Actif", audioOff: "Son : Muet",
      shareEyebrow: "Prêt à Offrir", shareTitle: "Lien du Bouquet",
      shareDesc: "Partagez ce lien. Le bouquet s'ouvre en plein écran Ultra-HD sans interface d'édition.",
      copyBtn: "Copier le Lien", previewBtn: "Aperçu", copiedToast: "Lien copié",
      noMix: "Sans fleur associée", forPrefix: "Pour", fromPrefix: "De",
      worlds: { sky: ["Ciel", "Ciel Étoilé"], land: ["Jardin", "Jardin Enchanté"], underwater: ["Océan", "Abysses Biolume"] },
      meanings: {
        peony_higanbana: "Passion profonde et souvenir éternel.",
        velvet_rose: "Amour noble, fidèle et intemporel.",
        silk_peonies: "Douceur soyeuse et tendre élégance.",
        sakura: "Beauté éphémère à chérir toujours.",
        midnight_tulip: "Un nouveau départ sous les étoiles.",
        lily_of_the_valley: "Pureté et retour du bonheur.",
        lavender_sprigs: "Sérénité, fidélité et lumière douce.",
        stargazer_lily: "Admiration et éclat céleste.",
        moonlight_orchid: "Grâce rare et sincérité paisible.",
        golden_sunflower: "Rayonnement, fierté et loyauté.",
        kokina_bouquet: "Chance et chaleur hivernale.",
        ribbon_heart: "Un lien lumineux à chaque battement.",
      },
      messages: {
        midnight_rose: "Sous le ciel silencieux, chaque pétale garde votre nom pour l'éternité.",
        mothers_grace: "Merci pour votre amour infini et la douceur de votre présence.",
        golden_eid: "Aïd Moubarak. Que la paix et la lumière accompagnent votre foyer.",
        winter_noel: "Que la magie et la douceur de Noël illuminent vos journées.",
        new_year_starlight: "Bonne Année ! Que cette nouvelle page s'épanouisse de rêves réalisés.",
        graduation_bloom: "Félicitations pour votre réussite ! Votre parcours est inspirant.",
        birthday_wish: "Joyeux Anniversaire ! Que chacun de vos vœux fleurisse cette année.",
        gentle_recovery: "Je vous souhaite un prompt et paisible rétablissement.",
        sincere_apology: "Je vous prie d'accepter mes excuses les plus sincères.",
        royal_maison: "Une composition royale offerte à une personne inestimable.",
        abyssal_orchid: "Profond et paisible comme l'océan, que la sérénité vous accompagne.",
        sakura_nocturne: "Même lorsque les pétales s'envolent, leur chaleur demeure.",
      },
    },
    jp: {
      brandSub: "メゾン・フローラル", sendBtn: "贈る", dockClose: "閉じる", dockOpen: "編集",
      tabBouquet: "花束", tabAtmosphere: "花器と世界", tabCard: "メッセージ",
      secTemplates: "コレクション", secPrimaryFlower: "メインの花", secMixFlower: "添え花",
      secStems: "本数", secSize: "サイズ", secColor: "花色", dualTone: "グラデーション",
      secWorld: "世界観", secVessel: "花器・包み", secRibbon: "リボン", secEffects: "演出",
      fxSparkles: "きらめき", fxPetals: "花びら", fxRotate: "自動回転",
      secMusic: "音楽", musicReady: "タップして再生", musicPlaying: "再生中", musicMuted: "消音",
      uploadMusic: "音源をアップロード", secCardPreview: "カードプレビュー", cardTapHint: "タップして編集",
      secPaper: "紙の色", secTypo: "書体",
      phRecipient: "贈る方のお名前...", phMessage: "心に残る短いメッセージを...", phSender: "— 送り主",
      unboxEyebrow: "特別な花束", unboxBtn: "花束を開く", openCardBtn: "カードを読む", makeOwnBtn: "自分の花束を作る",
      savePhotoBtn: "HD保存", closeBtn: "閉じる", audioOn: "音声：オン", audioOff: "音声：オフ",
      shareEyebrow: "送信準備完了", shareTitle: "デジタル花束リンク",
      shareDesc: "リンクを共有すると、編集画面を隠した高精細HDで花束が開きます。",
      copyBtn: "リンクをコピー", previewBtn: "プレビュー", copiedToast: "リンクをコピーしました",
      noMix: "添え花なし", forPrefix: "宛先", fromPrefix: "差出人",
      worlds: { sky: ["夜空", "星降る空"], land: ["庭園", "幻想の庭"], underwater: ["深海", "光の海"] },
      meanings: {
        peony_higanbana: "深い愛情と永遠に消えない記憶。",
        velvet_rose: "気高く変わらぬ愛と誠実。",
        silk_peonies: "絹のように柔らかな優美さと温もり。",
        sakura: "心にいつまでも咲く儚い美しさ。",
        midnight_tulip: "星影に包まれた新しい始まり。",
        lily_of_the_valley: "再び訪れる幸せと清らかな平和。",
        lavender_sprigs: "安らぎと静かな献身。",
        stargazer_lily: "憧れと遠くまで届く温かな光。",
        moonlight_orchid: "稀有な気品と澄んだ誠意。",
        golden_sunflower: "希望の光と誇りある忠誠。",
        kokina_bouquet: "冬の温もりと幸運への願い。",
        ribbon_heart: "鼓動ごとに灯る永遠の絆。",
      },
      messages: {
        midnight_rose: "静かな夜空の下、咲く花びらのひとつひとつにあなたの名前を込めました。",
        mothers_grace: "いつも変わらない優しさと温かな祈りを、本当にありがとう。",
        golden_eid: "イード・ムバラク。穏やかな祝福と平和があなたに訪れますように。",
        winter_noel: "メリークリスマス。温かな光があなたの冬を包みますように。",
        new_year_starlight: "明けましておめでとう。新しい一年が希望に満ちて咲きますように。",
        graduation_bloom: "ご卒業おめでとうございます。輝く未来へ心からの祝福を。",
        birthday_wish: "お誕生日おめでとう。あなたの願いが美しく花開く一年になりますように。",
        gentle_recovery: "一日も早く心穏やかに回復されますように。",
        sincere_apology: "心からお詫び申し上げます。この花が少しでも心を和らげますように。",
        royal_maison: "かけがえのないあなたへ贈る、特別な一束。",
        abyssal_orchid: "静かな深海の光のように、安らぎがいつもそばにありますように。",
        sakura_nocturne: "花びらが夜風に舞っても、その温もりは消えません。",
      },
    },
    ar: {
      brandSub: "دار الزهور", sendBtn: "إرسال الباقة", dockClose: "إغلاق", dockOpen: "تنسيق",
      tabBouquet: "الباقة", tabAtmosphere: "الإناء والعالم", tabCard: "البطاقة",
      secTemplates: "مجموعات جاهزة", secPrimaryFlower: "الزهرة الأساسية", secMixFlower: "زهرة مضافة",
      secStems: "عدد السيقان", secSize: "الحجم", secColor: "لون البتلات", dualTone: "تدرج مخصص",
      secWorld: "عالم الخلفية", secVessel: "الإناء والتغليف", secRibbon: "لون الشريط", secEffects: "المؤثرات",
      fxSparkles: "بريق", fxPetals: "بتلات متساقطة", fxRotate: "دوران تلقائي",
      secMusic: "الموسيقى", musicReady: "اضغط للتشغيل", musicPlaying: "قيد التشغيل", musicMuted: "مكتوم",
      uploadMusic: "رفع مقطع صوتي", secCardPreview: "معاينة البطاقة", cardTapHint: "اضغط للكتابة",
      secPaper: "لون الورق", secTypo: "الخط",
      phRecipient: "إلى اسم المستلم...", phMessage: "اكتب رسالة دافئة تبقى في الذاكرة...", phSender: "— اسم المرسل",
      unboxEyebrow: "تنسيق خاص لك", unboxBtn: "افتح الباقة", openCardBtn: "افتح البطاقة", makeOwnBtn: "اصنع باقتك",
      savePhotoBtn: "حفظ صورة HD", closeBtn: "إغلاق", audioOn: "الصوت: مفعل", audioOff: "الصوت: مكتوم",
      shareEyebrow: "جاهز للإرسال", shareTitle: "رابط الباقة الرقمية",
      shareDesc: "شارك هذا الرابط لتفتح الباقة بدقة فائقة دون أي أزرار تحرير.",
      copyBtn: "نسخ الرابط", previewBtn: "معاينة", copiedToast: "تم نسخ رابط الباقة",
      noMix: "بدون زهرة إضافية", forPrefix: "إلى", fromPrefix: "من",
      worlds: { sky: ["السماء", "سماء النجوم"], land: ["الحديقة", "حديقة ساحرة"], underwater: ["الأعماق", "أعماق البحر"] },
      meanings: {
        peony_higanbana: "حب عميق وذكرى خالدة لا تنطفئ.",
        velvet_rose: "وفاء أصيل ومحبة دافئة تدوم.",
        silk_peonies: "رقة حريرية وأناقة هادئة.",
        sakura: "جمال عابر يستحق أن يُحفظ في القلب.",
        midnight_tulip: "بدايات جديدة تتلألأ تحت النجوم.",
        lily_of_the_valley: "نقاء وسلام وعودة السعادة.",
        lavender_sprigs: "سكينة ووفاء وطمأنينة للروح.",
        stargazer_lily: "إعجاب رفيع وضوء دافئ من بعيد.",
        moonlight_orchid: "أناقة نادرة وصدق هادئ.",
        golden_sunflower: "تفاؤل مشرق وفخر ووفاء ثابت.",
        kokina_bouquet: "دفء الشتاء وحظ سعيد يدوم.",
        ribbon_heart: "رابط مضيء في كل نبضة شوق.",
      },
      messages: {
        midnight_rose: "تحت هذه السماء الهادئة، تحمل كل بتلة اسمك إلى الأبد.",
        mothers_grace: "شكراً لحبك غير المشروط ودعائك الدائم ودفء احتوائك.",
        golden_eid: "عيد مبارك. تقبل الله طاعتكم وأدام عليكم السلام والبركات.",
        winter_noel: "أتمنى لك موسم أعياد دافئاً مليئاً بالسلام والبهجة.",
        new_year_starlight: "عام جديد سعيد! لتزهر أيامك القادمة بالضوء والأحلام المحققة.",
        graduation_bloom: "مبارك التخرج! فخور برحلتك المشرقة نحو المستقبل.",
        birthday_wish: "عيد ميلاد سعيد! لتتفتح كل أمنياتك الجميلة هذا العام.",
        gentle_recovery: "أتمنى لك الشفاء العاجل وراحة القلب والطمأنينة.",
        sincere_apology: "أعتذر بصدق، عسى أن تعيد هذه الباقة الدفء إلى قلبك.",
        royal_maison: "تنسيق ملكي صُمم لشخص لا يُقدر بثمن.",
        abyssal_orchid: "بعمق هدوء البحار، لتبقَ السكينة قريبة من قلبك دائماً.",
        sakura_nocturne: "حتى حين تتساقط البتلات، يبقى دفء الذكرى حيّاً.",
      },
    },
  };

  // Constellation stroke font (restored from 21–22 Dec version for Sky World)
  const CONST_FONT = {
    A: { p: [[0,6],[2,0],[4,6],[1,4],[3,4]], e: [[0,1],[1,2],[3,4]] },
    B: { p: [[0,0],[0,6],[3,0],[3.5,1.5],[3,3],[3.8,4.5],[3,6]], e: [[0,1],[0,2],[2,3],[3,4],[4,5],[5,6],[6,1],[0,4]] },
    C: { p: [[4,1],[2.5,0],[1,0.5],[0,3],[1,5.5],[2.5,6],[4,5]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
    D: { p: [[0,0],[0,6],[2.5,0.5],[4,3],[2.5,5.5]], e: [[0,1],[0,2],[2,3],[3,4],[4,1]] },
    E: { p: [[4,0],[0,0],[0,3],[3,3],[0,6],[4,6]], e: [[0,1],[1,2],[2,3],[2,4],[4,5]] },
    F: { p: [[4,0],[0,0],[0,3],[3,3],[0,6]], e: [[0,1],[1,2],[2,3],[2,4]] },
    G: { p: [[4,1],[2,0],[0,2],[0,4.5],[2,6],[4,4.5],[4,3],[2.2,3]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    H: { p: [[0,0],[0,6],[0,3],[4,3],[4,0],[4,6]], e: [[0,1],[2,3],[4,5]] },
    I: { p: [[0.5,0],[3.5,0],[2,0],[2,6],[0.5,6],[3.5,6]], e: [[0,1],[2,3],[4,5]] },
    J: { p: [[3.5,0],[3.5,4.5],[2.5,6],[1,6],[0,4.5]], e: [[0,1],[1,2],[2,3],[3,4]] },
    K: { p: [[0,0],[0,6],[0,3],[4,0],[4,6]], e: [[0,1],[2,3],[2,4]] },
    L: { p: [[0,0],[0,6],[4,6]], e: [[0,1],[1,2]] },
    M: { p: [[0,6],[0,0],[2,3.2],[4,0],[4,6]], e: [[0,1],[1,2],[2,3],[3,4]] },
    N: { p: [[0,6],[0,0],[4,6],[4,0]], e: [[0,1],[1,2],[2,3]] },
    O: { p: [[2,0],[4,2],[4,4],[2,6],[0,4],[0,2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
    P: { p: [[0,6],[0,0],[3.2,0],[4,1.5],[3.2,3],[0,3]], e: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
    Q: { p: [[2,0],[4,2],[4,4],[2,6],[0,4],[0,2],[2.6,4.2],[4.2,6.2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[6,7]] },
    R: { p: [[0,6],[0,0],[3.2,0],[4,1.5],[3.2,3],[0,3],[4,6]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[4,6]] },
    S: { p: [[4,1],[2.5,0],[0.5,0.6],[0.2,2.2],[3.8,3.8],[3.5,5.4],[1.5,6],[0,5]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    T: { p: [[0,0],[4,0],[2,0],[2,6]], e: [[0,1],[2,3]] },
    U: { p: [[0,0],[0,4.5],[1.2,6],[2.8,6],[4,4.5],[4,0]], e: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
    V: { p: [[0,0],[2,6],[4,0]], e: [[0,1],[1,2]] },
    W: { p: [[0,0],[0.8,6],[2,3.4],[3.2,6],[4,0]], e: [[0,1],[1,2],[2,3],[3,4]] },
    X: { p: [[0,0],[4,6],[4,0],[0,6]], e: [[0,1],[2,3]] },
    Y: { p: [[0,0],[2,3],[4,0],[2,6]], e: [[0,1],[2,1],[1,3]] },
    Z: { p: [[0,0],[4,0],[0,6],[4,6]], e: [[0,1],[1,2],[2,3]] },
  };

  const LEGACY_FLOWER_MAP = {
    rose: "velvet_rose", peony: "peony_higanbana", silk_peony: "silk_peonies",
    lily: "lily_of_the_valley", tulip: "midnight_tulip", lavender: "lavender_sprigs",
    sunflower: "golden_sunflower", kokina: "kokina_bouquet", glowing_lily: "stargazer_lily",
    butterfly: "butterfly_blossoms", daisy: "daisy_bouquet",
  };
  const LEGACY_VESSEL_MAP = {
    bouquet: "noir_velvet", gift_box: "noir_velvet", envelope_bouquet: "silk_wrap",
    lantern_dome: "vase", soft_pearl: "silk_wrap", warm_candlelight: "kraft_editorial",
    emerald_night: "ceramic_pot", abyssal_sapphire: "vase",
  };

  // -------------------------------------------------------------------------
  // Shared Utilities & v4 Gift Codec (backward-compatible with v3/v2/v1)
  // -------------------------------------------------------------------------
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clampText(val, maxLen) { return typeof val === "string" ? val.trim().slice(0, maxLen) : ""; }
  function formatRecipientTitle(raw, lang) {
    const clean = (raw || "").trim();
    if (!clean) return (I18N[lang] || I18N.id).forPrefix;
    if (/^(untuk|for|pour|إلى)/i.test(clean)) return clean;
    return `${(I18N[lang] || I18N.id).forPrefix} ${clean}`;
  }
  function getShareBaseUrl() {
    if (typeof window === "undefined" || window.location.protocol === "file:" || window.location.origin === "null") {
      return `${CANONICAL_ORIGIN}/`;
    }
    return `${window.location.origin}${window.location.pathname}`;
  }
  function encodeGiftPayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeGiftPayload(str) {
    try {
      if (!str || typeof str !== "string" || str.length > 48000) return null;
      const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      const safe = Object.create(null);
      for (const k of Object.keys(parsed)) {
        if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
        safe[k] = parsed[k];
      }
      return safe;
    } catch (_) {
      return null;
    }
  }
  function normalizeFlowerId(raw, validIds) {
    const clean = String(raw || "velvet_rose").trim().toLowerCase();
    const mapped = LEGACY_FLOWER_MAP[clean] || clean;
    return validIds && validIds.size > 0 && !validIds.has(mapped) ? "velvet_rose" : mapped;
  }
  function normalizeWorldId(raw) {
    const c = String(raw || "sky").trim().toLowerCase();
    return c === "land" || c === "underwater" ? c : "sky";
  }
  function normalizeVesselId(raw, validVessels) {
    const c = String(raw || "noir_velvet").trim().toLowerCase();
    const mapped = LEGACY_VESSEL_MAP[c] || c;
    return validVessels && validVessels.size > 0 && !validVessels.has(mapped) ? "noir_velvet" : mapped;
  }
  function normalizeIncomingPayload(raw, validFlowers, validVessels) {
    if (!raw || typeof raw !== "object") return null;
    const lg = ["id", "en", "fr", "jp", "ar"].includes(raw.lg) ? raw.lg : "id";
    const sc = [1, 3, 7, 12].includes(Number(raw.sc)) ? Number(raw.sc) : 3;
    let dualTone = false, coreColor = "#3d0514", tipColor = "#ff5c8a";
    if (typeof raw.dt2 === "string" && /^[0-9a-f]{6},[0-9a-f]{6}$/i.test(raw.dt2)) {
      const [c1, c2] = raw.dt2.split(",");
      dualTone = true; coreColor = `#${c1}`; tipColor = `#${c2}`;
    }
    return {
      flower: normalizeFlowerId(raw.f || raw.flower, validFlowers),
      secondaryFlower: raw.sf && raw.sf !== "none" ? normalizeFlowerId(raw.sf, validFlowers) : "none",
      stemCount: sc,
      color: typeof raw.cl === "string" ? raw.cl : (typeof raw.c === "string" ? raw.c : "blood_maroon"),
      dualTone, coreColor, tipColor,
      composition: ["petite", "signature", "grand"].includes(raw.cp || raw.composition) ? (raw.cp || raw.composition) : "signature",
      vessel: normalizeVesselId(raw.vs || raw.vessel || raw.at || raw.arrangement, validVessels),
      ribbon: ["gold", "crimson", "ivory", "midnight", "blush"].includes(raw.rc) ? raw.rc : "gold",
      world: normalizeWorldId(raw.wd || raw.world),
      fxSparkles: raw.fxS !== 0,
      fxPetals: raw.fxP !== 0,
      fxRotate: raw.fxR !== 0,
      audio: ["unethical", "music_box", "rain_piano", "dark_cello"].includes(raw.a || raw.audio) ? (raw.a || raw.audio) : "unethical",
      recipient: clampText(raw.r || raw.recipient || "", 44),
      sender: clampText(raw.fr || raw.sender || "", 36),
      message: clampText(raw.m || raw.message || "", 240),
      typo: ["serif", "italic", "clean"].includes(raw.ty) ? raw.ty : "serif",
      paper: ["ivory", "blush", "velvet", "gold"].includes(raw.pc) ? raw.pc : "ivory",
      lang: lg,
    };
  }
  function buildGiftHash(st) {
    const p = {
      v: 4, f: st.flower, sf: st.secondaryFlower, sc: st.stemCount,
      cl: st.color, cp: st.composition, vs: st.vessel, rc: st.ribbon,
      wd: normalizeWorldId(st.world),
      fxS: st.fxSparkles ? 1 : 0, fxP: st.fxPetals ? 1 : 0, fxR: st.fxRotate ? 1 : 0,
      a: st.audio === "custom" || st.audio === "url" ? "unethical" : st.audio,
      r: (st.recipient || "").trim(), fr: (st.sender || "").trim(), m: (st.message || "").trim(),
      ty: st.typo, pc: st.paper, lg: st.lang,
    };
    if (st.dualTone) p.dt2 = `${st.coreColor.replace("#", "")},${st.tipColor.replace("#", "")}`;
    return `${getShareBaseUrl()}#g=${encodeGiftPayload(p)}`;
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { I18N, encodeGiftPayload, decodeGiftPayload, normalizeIncomingPayload, buildGiftHash, normalizeWorldId };
  }
  if (typeof window === "undefined" || typeof document === "undefined") return;

  // -------------------------------------------------------------------------
  // Runtime Initialization & DOM Refs
  // -------------------------------------------------------------------------
  const BL = window.BotanicalLibrary;
  const AudioMod = window.AudioStudio;
  if (!BL || !AudioMod) { console.error("Missing flowers.js or audio.js"); return; }

  const { MAT_PETAL, MAT_PETAL_ALT, MAT_STEM, MAT_LEAF, MAT_VESSEL, MAT_GOLD, MAT_GLASS, buildPalettes, buildSceneGeometry } = BL;
  const validFlowers = new Set(BL.FLOWER_META.map((f) => f.id));
  const audio = new AudioMod.AudioStudio();

  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const topHeader = document.getElementById("topHeader");
  const btnBrandReset = document.getElementById("btnBrandReset");
  const langSwitcher = document.getElementById("langSwitcher");
  const btnSend = document.getElementById("btnSend");

  const curationDock = document.getElementById("curationDock");
  const dockHandle = document.getElementById("dockHandle");
  const dockSummary = document.getElementById("dockSummary");
  const btnDockToggle = document.getElementById("btnDockToggle");
  const dockTabs = Array.from(document.querySelectorAll(".dock-tab"));
  const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));

  const collectionTrack = document.getElementById("collectionTrack");
  const flowerTrack = document.getElementById("flowerTrack");
  const flowerNote = document.getElementById("flowerNote");
  const secondaryFlowerSelect = document.getElementById("secondaryFlowerSelect");
  const stemCountGroup = document.getElementById("stemCountGroup");
  const compositionGroup = document.getElementById("compositionGroup");
  const colorTrack = document.getElementById("colorTrack");
  const dualToneToggle = document.getElementById("dualToneToggle");
  const dualTonePickers = document.getElementById("dualTonePickers");
  const coreColorInput = document.getElementById("coreColorInput");
  const tipColorInput = document.getElementById("tipColorInput");

  const worldGrid = document.getElementById("worldGrid");
  const vesselGrid = document.getElementById("vesselGrid");
  const ribbonColorTrack = document.getElementById("ribbonColorTrack");
  const fxToggles = document.getElementById("fxToggles");
  const btnMusicToggle = document.getElementById("btnMusicToggle");
  const musicPlayIcon = document.getElementById("musicPlayIcon");
  const musicTrackName = document.getElementById("musicTrackName");
  const musicStatus = document.getElementById("musicStatus");
  const musicWave = document.getElementById("musicWave");
  const trackList = document.getElementById("trackList");
  const musicFileInput = document.getElementById("musicFileInput");

  const paperCardPreview = document.getElementById("paperCardPreview");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputMessage = document.getElementById("inputMessage");
  const inputSender = document.getElementById("inputSender");
  const paperColorGroup = document.getElementById("paperColorGroup");
  const typoGroup = document.getElementById("typoGroup");

  const unboxingVeil = document.getElementById("unboxingVeil");
  const unboxTitle = document.getElementById("unboxTitle");
  const unboxSub = document.getElementById("unboxSub");
  const btnOpenGift = document.getElementById("btnOpenGift");
  const recipientBar = document.getElementById("recipientBar");
  const btnOpenCard = document.getElementById("btnOpenCard");
  const btnMakeOwn = document.getElementById("btnMakeOwn");

  const recipientCardModal = document.getElementById("recipientCardModal");
  const cardModalBackdrop = document.getElementById("cardModalBackdrop");
  const recPaperCard = document.getElementById("recPaperCard");
  const recCardRecipient = document.getElementById("recCardRecipient");
  const recCardMessage = document.getElementById("recCardMessage");
  const recCardSender = document.getElementById("recCardSender");
  const recCardBotanical = document.getElementById("recCardBotanical");
  const btnRecipientAudio = document.getElementById("btnRecipientAudio");
  const btnRecipientPhoto = document.getElementById("btnRecipientPhoto");
  const btnCloseCard = document.getElementById("btnCloseCard");

  const shareSheet = document.getElementById("shareSheet");
  const shareBackdrop = document.getElementById("shareBackdrop");
  const shareUrlField = document.getElementById("shareUrlField");
  const btnCopyLink = document.getElementById("btnCopyLink");
  const btnPreviewRecipient = document.getElementById("btnPreviewRecipient");
  const btnCloseShare = document.getElementById("btnCloseShare");
  const toastEl = document.getElementById("toast");

  function setVisible(el, show) {
    if (!el) return;
    el.hidden = !show;
    el.classList.toggle("hidden", !show);
  }
  setVisible(unboxingVeil, false);
  setVisible(recipientBar, false);
  setVisible(recipientCardModal, false);
  setVisible(shareSheet, false);

  let catalog = {
    worlds: [
      { id: "sky", name: "Langit", subtitle: "Celestial Sky" },
      { id: "land", name: "Darat", subtitle: "Enchanted Garden" },
      { id: "underwater", name: "Underwater", subtitle: "Abyssal Biolume" },
    ],
    collections: [],
    vessels: [
      { id: "silk_wrap", name: "Silk Wrap", arrangement: "bouquet", wrapPaper: "frosted" },
      { id: "kraft_editorial", name: "Kraft Editorial", arrangement: "bouquet", wrapPaper: "vintage_kraft" },
      { id: "noir_velvet", name: "Noir Velvet", arrangement: "bouquet", wrapPaper: "velvet_maroon" },
      { id: "vase", name: "Vas Kristal", arrangement: "vase", wrapPaper: "frosted" },
      { id: "ceramic_pot", name: "Pot Keramik", arrangement: "ceramic_pot", wrapPaper: "ivory_silk" },
      { id: "rattan_basket", name: "Keranjang Rotan", arrangement: "rattan_basket", wrapPaper: "vintage_kraft" },
      { id: "single", name: "Single Stem", arrangement: "single", wrapPaper: "velvet_maroon" },
    ],
    colors: [
      { id: "default", name: "Asli", swatch: "linear-gradient(135deg,#b81d3a,#ff5c8a)" },
      { id: "blood_maroon", name: "Maroon", swatch: "linear-gradient(135deg,#3b040e,#c8102e)" },
      { id: "blush_pink", name: "Blush", swatch: "linear-gradient(135deg,#8d3957,#ffc2d4)" },
      { id: "ivory_white", name: "Ivory", swatch: "linear-gradient(135deg,#bfb3a4,#fff7f0)" },
      { id: "midnight_violet", name: "Violet", swatch: "linear-gradient(135deg,#2a104f,#b388ff)" },
      { id: "twilight_blue", name: "Sapphire", swatch: "linear-gradient(135deg,#0d2e4c,#6ce5f0)" },
      { id: "royal_gold", name: "Gold", swatch: "linear-gradient(135deg,#6e4e18,#f5d07a)" },
      { id: "emerald_velvet", name: "Emerald", swatch: "linear-gradient(135deg,#0a3828,#68d8ad)" },
    ],
    flowers: BL.FLOWER_META.slice(0, 12).map((f) => ({ id: f.id, name: f.name, short: f.short, latin: f.latin, swatch: "#e85d75" })),
    rawPresets: {},
  };

  const state = {
    collectionId: "midnight_rose",
    flower: "velvet_rose",
    secondaryFlower: "peony_higanbana",
    stemCount: 3,
    color: "blood_maroon",
    dualTone: false,
    coreColor: "#3d0514",
    tipColor: "#ff5c8a",
    composition: "signature",
    vessel: "noir_velvet",
    ribbon: "gold",
    world: "sky",
    fxSparkles: true,
    fxPetals: true,
    fxRotate: true,
    audio: "unethical",
    recipient: "",
    sender: "",
    message: "",
    customMessageEdited: false,
    typo: "serif",
    paper: "ivory",
    lang: "id",
    dockCollapsed: false,
    recipientMode: false,
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }
  function isDesktop() { return window.innerWidth >= DESKTOP_BREAKPOINT; }
  function tDict() { return I18N[state.lang] || I18N.id; }
  function getVesselCfg(id) { return catalog.vessels.find((v) => v.id === id) || catalog.vessels[2]; }

  // -------------------------------------------------------------------------
  // 3D Geometry, Color Parsing, & Pre-baked Soft Textures (ZERO ASCII!)
  // -------------------------------------------------------------------------
  let flowerGeo = null, palettes = null, palMax = null, rgbPalettes = null;
  function parseRgb(str) {
    const m = String(str).match(/\d+/g);
    return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : [200, 40, 70];
  }
  function rebuildFlower() {
    const vs = getVesselCfg(state.vessel);
    const themeForWorld = state.world === "underwater" ? "midnight_starlight" : state.world === "land" ? "golden_hour" : "velvet_noir";
    const opts = {
      stemCount: state.stemCount,
      secondaryFlower: state.secondaryFlower,
      wrapPaper: vs.wrapPaper || "velvet_maroon",
      ribbonColor: state.ribbon || "gold",
      ribbonStyle: "flowing_tails",
      filler: state.stemCount >= 7 ? "babys_breath" : "none",
      dualTone: state.dualTone ? { enabled: true, core: state.coreColor, tip: state.tipColor } : null,
    };
    palettes = buildPalettes(state.flower, state.color, themeForWorld, vs.arrangement, "ring", opts);
    palMax = palettes.map((p) => p.length - 1);
    rgbPalettes = palettes.map((arr) => arr.map(parseRgb));
    flowerGeo = buildSceneGeometry(state.flower, vs.arrangement, "ring", opts);
  }

  // Soft pre-baked textures (Moon, Glow Sprite)
  const glowSprite = document.createElement("canvas");
  glowSprite.width = 48; glowSprite.height = 48;
  {
    const g = glowSprite.getContext("2d");
    const rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    rg.addColorStop(0.0, "rgba(255, 248, 236, 0.92)");
    rg.addColorStop(0.32, "rgba(255, 198, 212, 0.42)");
    rg.addColorStop(0.72, "rgba(224, 120, 150, 0.10)");
    rg.addColorStop(1.0, "rgba(224, 120, 150, 0)");
    g.fillStyle = rg; g.fillRect(0, 0, 48, 48);
  }

  const moonSprite = document.createElement("canvas");
  moonSprite.width = 220; moonSprite.height = 220;
  {
    const g = moonSprite.getContext("2d");
    const halo = g.createRadialGradient(110, 110, 24, 110, 110, 108);
    halo.addColorStop(0.0, "rgba(255, 236, 214, 0.62)");
    halo.addColorStop(0.45, "rgba(224, 168, 182, 0.16)");
    halo.addColorStop(1.0, "rgba(180, 90, 120, 0)");
    g.fillStyle = halo; g.fillRect(0, 0, 220, 220);
    const orb = g.createRadialGradient(98, 96, 6, 110, 110, 42);
    orb.addColorStop(0.0, "rgba(255, 250, 244, 0.96)");
    orb.addColorStop(0.72, "rgba(244, 220, 212, 0.88)");
    orb.addColorStop(1.0, "rgba(218, 172, 178, 0.44)");
    g.fillStyle = orb; g.beginPath(); g.arc(110, 110, 40, 0, TAU); g.fill();
  }

  const bloomCanvas = document.createElement("canvas");
  const bloomCtx = bloomCanvas.getContext("2d");

  // World Particle Pools
  const rng = mulberry32(20261222);
  const skyStars = Array.from({ length: 150 }, () => {
    const th = rng() * TAU, u = rng() * 2 - 1, r = Math.sqrt(Math.max(0, 1 - u * u));
    return { dx: r * Math.cos(th), dy: Math.abs(u) * 0.86 + 0.04, dz: r * Math.sin(th), size: 0.7 + rng() * 1.9, speed: 1.0 + rng() * 2.2, phase: rng() * TAU, warm: rng() > 0.46 };
  });
  const stardust = Array.from({ length: 46 }, () => ({ x: rng(), y: rng(), vy: 0.008 + rng() * 0.015, drift: 0.01 + rng() * 0.02, size: 1.0 + rng() * 2.0, phase: rng() * TAU }));
  const fireflies = Array.from({ length: 34 }, () => ({ x: rng(), y: 0.30 + rng() * 0.64, vx: (rng() - 0.5) * 0.018, vy: (rng() - 0.5) * 0.012, size: 2.2 + rng() * 2.8, phase: rng() * TAU, speed: 1.4 + rng() * 1.8 }));
  const fallingPetals = Array.from({ length: 24 }, () => ({ x: rng(), y: rng(), vy: 0.022 + rng() * 0.032, drift: 0.02 + rng() * 0.026, rot: rng() * TAU, rotSpd: (rng() - 0.5) * 1.4, size: 3.2 + rng() * 4.8, phase: rng() * TAU }));
  const bubbles = Array.from({ length: 44 }, () => ({ x: rng(), y: rng(), vy: 0.026 + rng() * 0.046, drift: 0.008 + rng() * 0.014, r: 1.8 + rng() * 6.0, phase: rng() * TAU, alpha: 0.22 + rng() * 0.38 }));
  const plankton = Array.from({ length: 58 }, () => ({ x: rng(), y: rng(), vx: (rng() - 0.5) * 0.010, vy: (rng() - 0.5) * 0.012, size: 1.0 + rng() * 2.4, phase: rng() * TAU, hue: rng() > 0.45 ? "cyan" : "violet" }));
  let shootingStar = null, shootTimer = 3.8;

  // Constellation builder (restored from 21–22 Dec version)
  let constCache = { key: "", stars: [], edges: [] };
  function getConstellation(name) {
    const clean = String(name || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 10);
    if (!clean) return { stars: [], edges: [] };
    if (constCache.key === clean) return constCache;
    const stars = [], edges = [];
    const totalW = clean.length * 5.2 - 1.2;
    let cursorX = -totalW * 0.5;
    for (let i = 0; i < clean.length; i++) {
      const ch = CONST_FONT[clean[i]];
      if (!ch) { cursorX += 3.5; continue; }
      const base = stars.length;
      for (const [px, py] of ch.p) {
        const az = (cursorX + px) * 0.028 - 0.16;
        const el = 0.42 - py * 0.024;
        stars.push({
          dx: Math.cos(el) * Math.sin(az),
          dy: Math.sin(el),
          dz: Math.cos(el) * Math.cos(az),
          phase: (base + px) * 0.9,
        });
      }
      for (const [a, b] of ch.e) edges.push([base + a, base + b]);
      cursorX += 5.2;
    }
    constCache = { key: clean, stars, edges };
    return constCache;
  }

  function buildRotMatrix(p, y, r, out) {
    const cx = Math.cos(-p), sx = Math.sin(-p), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(r), sz = Math.sin(r);
    const r00 = cy, r02 = sy, r10 = sx * sy, r11 = cx, r12 = -sx * cy;
    out[0] = cz * r00 - sz * r10; out[1] = -sz * r11; out[2] = cz * r02 - sz * r12;
    out[3] = sz * r00 + cz * r10; out[4] = cz * r11; out[5] = sz * r02 + cz * r12;
    out[6] = -cx * sy; out[7] = sx; out[8] = cx * cy;
  }

  // -------------------------------------------------------------------------
  // 3 Living World Theme Renderers
  // -------------------------------------------------------------------------
  function drawWorldBackdrop(tCtx, w, h, world, t, beatPulse, skyRM, cx, cy, fov) {
    const breath = 0.5 + 0.5 * Math.sin(t * 1.15);
    if (world === "underwater") {
      const bg = tCtx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#053246"); bg.addColorStop(0.46, "#031b29"); bg.addColorStop(1.0, "#01090f");
      tCtx.fillStyle = bg; tCtx.fillRect(0, 0, w, h);
      tCtx.save(); tCtx.globalCompositeOperation = "screen";
      for (let i = 0; i < 6; i++) {
        const ph = t * (0.28 + i * 0.05) + i * 1.3;
        const xTop = w * (0.10 + i * 0.16) + Math.sin(ph) * w * 0.05;
        const rayW = w * (0.09 + 0.04 * Math.sin(ph * 1.3));
        const g = tCtx.createLinearGradient(xTop, 0, xTop + w * 0.08, h * 0.88);
        const a = 0.058 + 0.032 * Math.sin(ph * 1.7);
        g.addColorStop(0.0, `rgba(118,242,252,${a.toFixed(3)})`);
        g.addColorStop(0.58, `rgba(38,178,198,${(a * 0.36).toFixed(3)})`);
        g.addColorStop(1.0, "rgba(12,80,108,0)");
        tCtx.fillStyle = g; tCtx.beginPath();
        tCtx.moveTo(xTop - rayW * 0.5, 0); tCtx.lineTo(xTop + rayW * 0.5, 0);
        tCtx.lineTo(xTop + rayW * 1.45, h); tCtx.lineTo(xTop - rayW * 0.35, h);
        tCtx.closePath(); tCtx.fill();
      }
      tCtx.restore();
      const auraR = Math.min(w, h) * (0.44 + 0.04 * breath);
      const ag = tCtx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
      ag.addColorStop(0, `rgba(76,224,240,${(0.18 + beatPulse * 0.08).toFixed(3)})`);
      ag.addColorStop(1, "rgba(2,16,24,0)");
      tCtx.fillStyle = ag; tCtx.fillRect(0, 0, w, h);
      return;
    }
    if (world === "land") {
      const bg = tCtx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#120a14"); bg.addColorStop(0.46, "#211316"); bg.addColorStop(0.76, "#131d16"); bg.addColorStop(1.0, "#060a07");
      tCtx.fillStyle = bg; tCtx.fillRect(0, 0, w, h);
      const hz = tCtx.createRadialGradient(cx, h * 0.62, 10, cx, h * 0.62, Math.max(w, h) * 0.54);
      hz.addColorStop(0.0, `rgba(232,168,92,${(0.18 + 0.04 * breath + beatPulse * 0.07).toFixed(3)})`);
      hz.addColorStop(1.0, "rgba(12,16,12,0)");
      tCtx.fillStyle = hz; tCtx.fillRect(0, 0, w, h);
      tCtx.fillStyle = "rgba(10,17,12,0.72)";
      tCtx.beginPath(); tCtx.moveTo(0, h);
      tCtx.quadraticCurveTo(w * 0.25, h * 0.74, w * 0.54, h * 0.80);
      tCtx.quadraticCurveTo(w * 0.82, h * 0.86, w, h * 0.72);
      tCtx.lineTo(w, h); tCtx.closePath(); tCtx.fill();
      tCtx.fillStyle = "rgba(6,10,8,0.92)";
      tCtx.beginPath(); tCtx.moveTo(0, h);
      tCtx.quadraticCurveTo(w * 0.22, h * 0.88, w * 0.52, h * 0.84);
      tCtx.quadraticCurveTo(w * 0.80, h * 0.80, w, h * 0.88);
      tCtx.lineTo(w, h); tCtx.closePath(); tCtx.fill();
      return;
    }
    // Celestial Sky (Default): deep night sky + soft Aurora Borealis + Moon + Stars + 3D Constellation Name
    const bg = tCtx.createRadialGradient(w * 0.48, h * 0.34, w * 0.04, w * 0.5, h * 0.5, Math.max(w, h) * 0.88);
    bg.addColorStop(0.0, "#1d0c1b"); bg.addColorStop(0.48, "#0e0611"); bg.addColorStop(1.0, "#050206");
    tCtx.fillStyle = bg; tCtx.fillRect(0, 0, w, h);

    // Subtle Aurora Borealis ribbons
    tCtx.save(); tCtx.globalCompositeOperation = "screen";
    for (let b = 0; b < 2; b++) {
      const by = h * (0.18 + b * 0.08);
      const ag = tCtx.createLinearGradient(0, by - 40, w, by + 40);
      if (b === 0) {
        ag.addColorStop(0, "rgba(180,68,120,0)"); ag.addColorStop(0.38, "rgba(196,74,132,0.10)"); ag.addColorStop(0.72, "rgba(128,88,200,0.08)"); ag.addColorStop(1, "rgba(96,52,180,0)");
      } else {
        ag.addColorStop(0, "rgba(92,168,212,0)"); ag.addColorStop(0.5, "rgba(122,196,232,0.06)"); ag.addColorStop(1, "rgba(92,168,212,0)");
      }
      tCtx.strokeStyle = ag; tCtx.lineWidth = Math.max(24, h * 0.075); tCtx.lineCap = "round";
      tCtx.beginPath();
      for (let x = 0; x <= w; x += Math.max(24, w / 16)) {
        const y = by + Math.sin(x * 0.0045 + t * (0.35 + b * 0.12) + b * 1.8) * (20 + b * 8);
        if (x === 0) tCtx.moveTo(x, y); else tCtx.lineTo(x, y);
      }
      tCtx.stroke();
    }
    tCtx.restore();

    // 3D Orbiting Moon
    const mEl = 0.22, mAz = 0.42;
    const mwx = Math.cos(mEl) * Math.sin(mAz), mwy = Math.sin(mEl), mwz = Math.cos(mEl) * Math.cos(mAz);
    const mrx = skyRM[0] * mwx + skyRM[1] * mwy + skyRM[2] * mwz;
    const mry = skyRM[3] * mwx + skyRM[4] * mwy + skyRM[5] * mwz;
    const mrz = skyRM[6] * mwx + skyRM[7] * mwy + skyRM[8] * mwz;
    if (mrz > 0.14) {
      const mx = cx + (mrx / mrz) * fov, my = cy - (mry / mrz) * fov;
      const ms = clamp((fov / Math.max(0.5, mrz)) * 0.24, 96, 236) * (1 + beatPulse * 0.06);
      tCtx.save(); tCtx.globalAlpha = clamp((mrz - 0.14) / 0.30, 0, 1);
      tCtx.drawImage(moonSprite, mx - ms * 0.5, my - ms * 0.5, ms, ms);
      tCtx.restore();
    }

    // Smooth twinkling star discs
    tCtx.save();
    for (let i = 0; i < skyStars.length; i++) {
      const s = skyStars[i];
      const sz = skyRM[6] * s.dx + skyRM[7] * s.dy + skyRM[8] * s.dz;
      if (sz <= 0.12) continue;
      const sx = cx + ((skyRM[0] * s.dx + skyRM[1] * s.dy + skyRM[2] * s.dz) / sz) * fov;
      const sy = cy - ((skyRM[3] * s.dx + skyRM[4] * s.dy + skyRM[5] * s.dz) / sz) * fov;
      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
      const tw = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      tCtx.fillStyle = s.warm ? `rgba(255,238,212,${(0.84 * tw).toFixed(2)})` : `rgba(218,228,255,${(0.76 * tw).toFixed(2)})`;
      tCtx.beginPath(); tCtx.arc(sx, sy, s.size * (0.7 + 0.45 * tw), 0, TAU); tCtx.fill();
    }

    // 3D Sky Constellation Name
    const cst = getConstellation(state.recipient);
    if (cst.stars.length > 0) {
      const proj = cst.stars.map((s) => {
        const sz = skyRM[6] * s.dx + skyRM[7] * s.dy + skyRM[8] * s.dz;
        if (sz <= 0.12) return null;
        return [cx + ((skyRM[0] * s.dx + skyRM[1] * s.dy + skyRM[2] * s.dz) / sz) * fov, cy - ((skyRM[3] * s.dx + skyRM[4] * s.dy + skyRM[5] * s.dz) / sz) * fov, s.phase];
      });
      tCtx.strokeStyle = "rgba(255,220,182,0.34)"; tCtx.lineWidth = 1.0; tCtx.beginPath();
      for (const [a, b] of cst.edges) {
        if (proj[a] && proj[b]) { tCtx.moveTo(proj[a][0], proj[a][1]); tCtx.lineTo(proj[b][0], proj[b][1]); }
      }
      tCtx.stroke();
      for (const p of proj) {
        if (!p) continue;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.2 + p[2]);
        tCtx.fillStyle = `rgba(255,244,224,${tw.toFixed(2)})`;
        tCtx.beginPath(); tCtx.arc(p[0], p[1], 1.7 + tw, 0, TAU); tCtx.fill();
      }
    }

    if (shootingStar) {
      const ss = shootingStar;
      const g = tCtx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.18, ss.y - ss.vy * 0.18);
      g.addColorStop(0, `rgba(255,242,226,${ss.life.toFixed(2)})`); g.addColorStop(1, "rgba(255,190,200,0)");
      tCtx.strokeStyle = g; tCtx.lineWidth = 1.8; tCtx.beginPath();
      tCtx.moveTo(ss.x, ss.y); tCtx.lineTo(ss.x - ss.vx * 0.18, ss.y - ss.vy * 0.18); tCtx.stroke();
    }
    tCtx.restore();

    const auraR = Math.min(w, h) * (0.38 + 0.04 * breath);
    const ag = tCtx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
    ag.addColorStop(0, `rgba(210,56,92,${(0.16 + beatPulse * 0.08).toFixed(3)})`);
    ag.addColorStop(1, "rgba(0,0,0,0)");
    tCtx.fillStyle = ag; tCtx.fillRect(0, 0, w, h);
  }

  function drawWorldForeground(tCtx, w, h, world, t, dt, dragSpeed) {
    if (world === "underwater") {
      tCtx.save();
      if (state.fxSparkles) {
        for (const b of bubbles) {
          if (dt > 0) { b.y -= b.vy * dt; if (b.y < -0.04) { b.y = 1.04; b.x = rng(); } }
          const bx = (b.x + Math.sin(t * 0.9 + b.phase) * b.drift) * w, by = b.y * h;
          tCtx.strokeStyle = `rgba(176,246,255,${b.alpha.toFixed(2)})`; tCtx.lineWidth = Math.max(0.8, b.r * 0.18);
          tCtx.beginPath(); tCtx.arc(bx, by, b.r, 0, TAU); tCtx.stroke();
          tCtx.fillStyle = `rgba(236,255,255,${(b.alpha * 1.1).toFixed(2)})`;
          tCtx.beginPath(); tCtx.arc(bx - b.r * 0.32, by - b.r * 0.32, Math.max(0.6, b.r * 0.24), 0, TAU); tCtx.fill();
        }
        tCtx.globalCompositeOperation = "screen";
        const boost = clamp(dragSpeed * 0.015, 0, 0.06);
        for (const p of plankton) {
          if (dt > 0) {
            p.x = (p.x + (p.vx + Math.sin(t * 0.7 + p.phase) * 0.008) * dt + 1) % 1;
            p.y = (p.y + (p.vy - boost * 0.14) * dt + 1) % 1;
          }
          const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.phase));
          tCtx.fillStyle = p.hue === "cyan" ? `rgba(88,245,255,${(0.76 * tw).toFixed(2)})` : `rgba(168,138,255,${(0.68 * tw).toFixed(2)})`;
          tCtx.beginPath(); tCtx.arc(p.x * w, p.y * h, p.size * (0.8 + 0.4 * tw), 0, TAU); tCtx.fill();
        }
      }
      tCtx.restore();
      return;
    }

    tCtx.save();
    if (state.fxSparkles) {
      tCtx.globalCompositeOperation = "screen";
      if (world === "land") {
        for (const f of fireflies) {
          if (dt > 0) {
            f.x = (f.x + f.vx * dt + Math.sin(t * 0.8 + f.phase) * 0.006 * dt + 1) % 1;
            f.y = clamp(f.y + f.vy * dt + Math.cos(t * 0.7 + f.phase) * 0.005 * dt, 0.24, 0.96);
          }
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed + f.phase), 1.8);
          const s = f.size * (4.2 + 4.0 * tw);
          tCtx.globalAlpha = 0.28 + 0.64 * tw;
          tCtx.drawImage(glowSprite, f.x * w - s * 0.5, f.y * h - s * 0.5, s, s);
        }
      } else {
        for (let i = 0; i < stardust.length; i++) {
          const p = stardust[i];
          if (dt > 0) { p.y -= p.vy * dt; if (p.y < -0.04) { p.y = 1.04; p.x = rng(); } }
          const px = (p.x + Math.sin(t * 0.75 + p.phase) * p.drift) * w, py = p.y * h;
          const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.0 + p.phase));
          tCtx.fillStyle = i % 2 === 0 ? `rgba(255,224,186,${(0.58 * tw).toFixed(2)})` : `rgba(255,178,204,${(0.52 * tw).toFixed(2)})`;
          tCtx.beginPath(); tCtx.arc(px, py, p.size * (0.75 + 0.45 * tw), 0, TAU); tCtx.fill();
        }
      }
    }
    if (state.fxPetals) {
      tCtx.globalAlpha = 1; tCtx.globalCompositeOperation = "source-over";
      for (const p of fallingPetals) {
        if (dt > 0) { p.y += p.vy * dt; p.rot += p.rotSpd * dt; if (p.y > 1.06) { p.y = -0.06; p.x = rng(); } }
        const px = (p.x + Math.sin(t * 0.9 + p.phase) * p.drift) * w, py = p.y * h;
        tCtx.save(); tCtx.translate(px, py); tCtx.rotate(p.rot);
        tCtx.fillStyle = world === "land" ? "rgba(255,198,208,0.48)" : "rgba(232,128,158,0.40)";
        tCtx.beginPath(); tCtx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, TAU); tCtx.fill();
        tCtx.restore();
      }
    }
    tCtx.restore();
  }

  // -------------------------------------------------------------------------
  // True Smooth Continuous 3D Botanical Renderer (ZERO ASCII, ZERO Grid!)
  // -------------------------------------------------------------------------
  let viewW = window.innerWidth || 900, viewH = window.innerHeight || 640;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  let yaw = 0, pitch = 0.22, velYaw = 0, velPitch = 0, camZoom = 1.0;
  let targetCxFrac = 0.5, targetCyFrac = 0.48, curCxFrac = 0.5, curCyFrac = 0.48;
  let simTime = 0, fpsSmooth = 60, lowFpsSec = 0, bloomScale = 0.45, folStride = 1;
  const rotM = new Float32Array(9), skyRM = new Float32Array(9);

  function project(wx, wy, wz, camDist, fov, cx, cy) {
    const sy = wy - CAM_TARGET_Y;
    const rx = rotM[0] * wx + rotM[1] * sy + rotM[2] * wz;
    const ry = rotM[3] * wx + rotM[4] * sy + rotM[5] * wz;
    const rz = rotM[6] * wx + rotM[7] * sy + rotM[8] * wz;
    const zc = camDist + rz;
    if (zc <= 0.45) return null;
    const sc = fov / zc;
    return [cx + rx * sc, cy - ry * sc, zc, sc];
  }

  function renderScene(tCtx, w, h, opts) {
    if (!tCtx || !flowerGeo || !palettes || w <= 0 || h <= 0) return;
    const { t, dt = 0, localDpr = 1, cx = w * curCxFrac, cy = h * curCyFrac, beatPulse = 0, overlayCard = null } = opts;

    tCtx.save();
    if (tCtx.setTransform) tCtx.setTransform(localDpr, 0, 0, localDpr, 0, 0);
    tCtx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in tCtx) tCtx.imageSmoothingQuality = "high";

    const comp = COMP_CFG[state.composition] || COMP_CFG.signature;
    const camDist = (DEFAULT_CAM_DIST * comp.camDistMul) / clamp(camZoom, 0.62, 1.85);
    const fov = Math.min(w, h) * 1.12 * (flowerGeo.camScale || 1.0);
    const roll = Math.sin(t * 0.9) * 0.025;
    buildRotMatrix(pitch, yaw, roll, rotM);
    buildRotMatrix(pitch * 0.6, yaw * 0.35, 0, skyRM);

    drawWorldBackdrop(tCtx, w, h, state.world, t, beatPulse, skyRM, cx, cy, fov);

    const fState = flowerGeo.update(t);
    const ldx = state.world === "underwater" ? 0.12 : -0.34;
    const ldy = state.world === "underwater" ? 0.90 : 0.64;
    const ldz = -0.68;
    const lLen = Math.hypot(ldx, ldy, ldz) || 1;
    const lx = ldx / lLen, ly = ldy / lLen, lz = ldz / lLen;

    // 1. Continuous Depth-Sorted Stems, Leaves, Companion Blooms, & Vessels (exact float coords!)
    const fol = flowerGeo.foliage;
    const folDraw = [];
    if (fol && fol.count > 0) {
      const lim = Math.min(fol.count, Math.ceil(fol.count * clamp(fState.stemEase * 1.15, 0, 1)));
      const swX = fState.swayX || 0, swZ = fState.swayZ || 0;
      for (let i = 0; i < lim; i += folStride) {
        const k = i * 3, m = fol.mat[i];
        const isV = m === MAT_VESSEL || m === MAT_GOLD || m === MAT_GLASS || m === 9;
        const sMul = isV ? 0 : (fol.sway ? fol.sway[i] : 0.35);
        const pr = project(fol.pts[k] + swX * sMul, fol.pts[k + 1], fol.pts[k + 2] + swZ * sMul, camDist, fov, cx, cy);
        if (!pr) continue;
        const rnx = rotM[0] * fol.nrm[k] + rotM[1] * fol.nrm[k + 1] + rotM[2] * fol.nrm[k + 2];
        const rny = rotM[3] * fol.nrm[k] + rotM[4] * fol.nrm[k + 1] + rotM[5] * fol.nrm[k + 2];
        const rnz = rotM[6] * fol.nrm[k] + rotM[7] * fol.nrm[k + 1] + rotM[8] * fol.nrm[k + 2];
        const ndl = rnx * lx + rny * ly + rnz * lz;
        const fres = Math.pow(clamp(1 - Math.abs(rnz), 0, 1), 2.0);
        const lum = clamp(((0.24 + 0.56 * Math.max(0.14, ndl) + 0.24 * fres) * (fol.ao ? fol.ao[i] : 0.88)) + fol.rim[i] * 0.42, 0, 1);
        const rad = clamp(pr[3] * (m === MAT_STEM ? 0.048 : m === MAT_LEAF ? 0.068 : m === MAT_VESSEL ? 0.095 : 0.056), 1.8, 12.0);
        const alpha = m === MAT_GLASS ? 0.24 : 0.96;
        folDraw.push({ x: pr[0], y: pr[1], z: pr[2], r: rad, col: palettes[m][clamp(Math.round(lum * palMax[m]), 0, palMax[m])], a: alpha });
      }
      folDraw.sort((a, b) => b.z - a.z);
    }

    // Draw back half of foliage behind petals (z > camDist - 0.1)
    let split = 0;
    while (split < folDraw.length && folDraw[split].z > camDist + 0.05) split++;
    for (let i = 0; i < split; i++) {
      const d = folDraw[i];
      tCtx.globalAlpha = d.a; tCtx.fillStyle = d.col;
      tCtx.beginPath(); tCtx.arc(d.x, d.y, d.r, 0, TAU); tCtx.fill();
    }
    tCtx.globalAlpha = 1;

    // 2. TRUE Smooth Continuous 3D Curved Gradient Petals! (ZERO ASCII, ZERO Pixel Dots!)
    const pp = flowerGeo.petalPool;
    const bloomGlowPts = [];
    if (fState.hasPetals && pp && pp.petalCount && pp.U >= 2 && pp.V >= 2) {
      const U = pp.U, V = pp.V, perP = U * V;
      const midV = V >> 1;
      const petalList = [];
      for (let p = 0; p < pp.petalCount; p++) {
        const baseIdx = p * perP;
        const cIdx = (baseIdx + ((U >> 1) * V + midV)) * 3;
        const cPr = project(pp.pPts[cIdx], pp.pPts[cIdx + 1], pp.pPts[cIdx + 2], camDist, fov, cx, cy);
        if (!cPr) continue;
        const rnx = rotM[0] * pp.pNrm[cIdx] + rotM[1] * pp.pNrm[cIdx + 1] + rotM[2] * pp.pNrm[cIdx + 2];
        const rny = rotM[3] * pp.pNrm[cIdx] + rotM[4] * pp.pNrm[cIdx + 1] + rotM[5] * pp.pNrm[cIdx + 2];
        const rnz = rotM[6] * pp.pNrm[cIdx] + rotM[7] * pp.pNrm[cIdx + 1] + rotM[8] * pp.pNrm[cIdx + 2];
        const mat = pp.pMat[baseIdx];
        petalList.push({ p, baseIdx, z: cPr[2], rnx, rny, rnz, mat });
      }
      petalList.sort((a, b) => b.z - a.z);

      for (const item of petalList) {
        const { baseIdx, rnx, rny, rnz, mat } = item;
        const bI = baseIdx * 3;
        const tI = (baseIdx + (U - 1) * V + midV) * 3;
        const bPr = project(pp.pPts[bI + midV * 3], pp.pPts[bI + midV * 3 + 1], pp.pPts[bI + midV * 3 + 2], camDist, fov, cx, cy);
        const tPr = project(pp.pPts[tI], pp.pPts[tI + 1], pp.pPts[tI + 2], camDist, fov, cx, cy);
        if (!bPr || !tPr) continue;

        // Build smooth closed outer petal contour along left edge -> tip -> right edge
        const outline = [];
        for (let iu = 0; iu < U; iu += 2) {
          const k = (baseIdx + iu * V) * 3;
          const pt = project(pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], camDist, fov, cx, cy);
          if (pt) outline.push(pt);
        }
        for (let iv = 1; iv < V; iv += 2) {
          const k = (baseIdx + (U - 1) * V + iv) * 3;
          const pt = project(pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], camDist, fov, cx, cy);
          if (pt) outline.push(pt);
        }
        for (let iu = U - 1; iu >= 0; iu -= 2) {
          const k = (baseIdx + iu * V + (V - 1)) * 3;
          const pt = project(pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], camDist, fov, cx, cy);
          if (pt) outline.push(pt);
        }
        if (outline.length < 4) continue;

        const ndl = rnx * lx + rny * ly + rnz * lz;
        const diff = Math.max(Math.max(0, ndl), Math.max(0, -ndl) * 0.42);
        const fres = Math.pow(clamp(1 - Math.abs(rnz), 0, 1), 1.9);
        const rArr = rgbPalettes[mat] || rgbPalettes[MAT_PETAL];
        const pM = rArr.length - 1;
        const cBase = rArr[clamp(Math.round((0.10 + diff * 0.28) * pM), 0, pM)];
        const cMid = rArr[clamp(Math.round((0.36 + diff * 0.42) * pM), 0, pM)];
        const cTip = rArr[clamp(Math.round((0.68 + diff * 0.28 + fres * 0.22 + beatPulse * 0.14) * pM), 0, pM)];

        const grad = tCtx.createLinearGradient(bPr[0], bPr[1], tPr[0], tPr[1]);
        grad.addColorStop(0.0, `rgba(${cBase[0]},${cBase[1]},${cBase[2]},0.94)`);
        grad.addColorStop(0.55, `rgba(${cMid[0]},${cMid[1]},${cMid[2]},0.92)`);
        grad.addColorStop(1.0, `rgba(${cTip[0]},${cTip[1]},${cTip[2]},0.96)`);

        tCtx.beginPath();
        tCtx.moveTo(outline[0][0], outline[0][1]);
        for (let i = 1; i < outline.length; i++) {
          const prev = outline[i - 1], cur = outline[i];
          tCtx.quadraticCurveTo(prev[0], prev[1], (prev[0] + cur[0]) * 0.5, (prev[1] + cur[1]) * 0.5);
        }
        tCtx.closePath();
        tCtx.fillStyle = grad;
        tCtx.fill();

        // Luminous Fresnel rim stroke separating overlapping petals cleanly
        tCtx.strokeStyle = `rgba(${Math.min(255, cTip[0] + 32)},${Math.min(255, cTip[1] + 24)},${Math.min(255, cTip[2] + 30)},${(0.32 + 0.52 * fres + beatPulse * 0.14).toFixed(2)})`;
        tCtx.lineWidth = Math.max(0.85, 1.35 * (bPr[3] / 140));
        tCtx.stroke();

        // Delicate central botanical vein
        tCtx.strokeStyle = `rgba(${Math.min(255, cBase[0] + 40)},${Math.min(255, cBase[1] + 24)},${Math.min(255, cBase[2] + 32)},0.22)`;
        tCtx.lineWidth = 0.7;
        tCtx.beginPath();
        tCtx.moveTo(bPr[0], bPr[1]);
        const mI = (baseIdx + (U >> 1) * V + midV) * 3;
        const mPr = project(pp.pPts[mI], pp.pPts[mI + 1], pp.pPts[mI + 2], camDist, fov, cx, cy);
        if (mPr) tCtx.quadraticCurveTo(mPr[0], mPr[1], tPr[0], tPr[1]);
        else tCtx.lineTo(tPr[0], tPr[1]);
        tCtx.stroke();

        bloomGlowPts.push(tPr[0], tPr[1], 0.9 + fres * 0.5);
      }
    }

    // Draw front half of foliage (front vessel wall, ribbons, foreground leaves)
    for (let i = split; i < folDraw.length; i++) {
      const d = folDraw[i];
      tCtx.globalAlpha = d.a; tCtx.fillStyle = d.col;
      tCtx.beginPath(); tCtx.arc(d.x, d.y, d.r, 0, TAU); tCtx.fill();
    }
    tCtx.globalAlpha = 1;

    // 3. Smooth Continuous 3D Curved Stamens + Glowing Anther Tips
    if (fState.hasFil && flowerGeo.fCount > 0 && Array.isArray(flowerGeo.fLens)) {
      tCtx.save();
      tCtx.strokeStyle = "rgba(255, 148, 168, 0.78)";
      tCtx.lineWidth = 1.25;
      tCtx.lineCap = "round";
      let offset = 0;
      for (const len of flowerGeo.fLens) {
        tCtx.beginPath();
        let started = false;
        for (let i = 0; i < len; i++) {
          const k = (offset + i) * 3;
          const pt = project(flowerGeo.fDynPts[k], flowerGeo.fDynPts[k + 1], flowerGeo.fDynPts[k + 2], camDist, fov, cx, cy);
          if (!pt) continue;
          if (!started) { tCtx.moveTo(pt[0], pt[1]); started = true; }
          else tCtx.lineTo(pt[0], pt[1]);
        }
        tCtx.stroke();
        offset += len;
      }
      tCtx.restore();
    }

    if (fState.hasTip && flowerGeo.tCount > 0) {
      tCtx.save();
      tCtx.fillStyle = "#ffdca8";
      for (let i = 0; i < flowerGeo.tCount; i++) {
        const k = i * 3;
        const pt = project(flowerGeo.tDynPts[k], flowerGeo.tDynPts[k + 1], flowerGeo.tDynPts[k + 2], camDist, fov, cx, cy);
        if (!pt) continue;
        const r = clamp(pt[3] * 0.022, 1.5, 4.2);
        tCtx.beginPath(); tCtx.arc(pt[0], pt[1], r, 0, TAU); tCtx.fill();
        bloomGlowPts.push(pt[0], pt[1], 1.2);
      }
      tCtx.restore();
    }

    // 4. Soft Multi-Pass Bloom (screen + lighter)
    if (bloomGlowPts.length > 0 && bloomCtx) {
      const bw = Math.max(64, Math.round(w * bloomScale));
      const bh = Math.max(64, Math.round(h * bloomScale));
      if (bloomCanvas.width !== bw || bloomCanvas.height !== bh) {
        bloomCanvas.width = bw; bloomCanvas.height = bh;
      }
      bloomCtx.clearRect(0, 0, bw, bh);
      const sx = bw / w, sy = bh / h;
      const baseSz = Math.max(18, 42 * bloomScale);
      for (let i = 0; i < bloomGlowPts.length; i += 3) {
        const sz = baseSz * bloomGlowPts[i + 2];
        bloomCtx.drawImage(glowSprite, bloomGlowPts[i] * sx - sz * 0.5, bloomGlowPts[i + 1] * sy - sz * 0.5, sz, sz);
      }
      tCtx.save();
      tCtx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in tCtx) tCtx.imageSmoothingQuality = "high";
      tCtx.globalCompositeOperation = "screen";
      tCtx.globalAlpha = clamp(0.32 * comp.bloomMul + beatPulse * 0.08, 0.14, 0.56);
      tCtx.drawImage(bloomCanvas, 0, 0, w, h);
      tCtx.globalCompositeOperation = "lighter";
      tCtx.globalAlpha = clamp(0.22 * comp.bloomMul + beatPulse * 0.08, 0.10, 0.44);
      tCtx.drawImage(bloomCanvas, 0, 0, w, h);
      tCtx.restore();
    }

    drawWorldForeground(tCtx, w, h, state.world, t, dt, Math.abs(velYaw) * 10);
    if (overlayCard) drawExportCardOverlay(tCtx, w, h, overlayCard);
    tCtx.restore();
  }

  function drawExportCardOverlay(g, w, h, card) {
    const pad = Math.round(w * 0.07), cardH = Math.round(h * 0.18), cardY = Math.round(h * 0.72), cardW = w - pad * 2;
    g.save(); g.textAlign = "center";
    g.fillStyle = "rgba(245,236,238,0.92)";
    g.font = `italic 500 ${Math.round(w * 0.044)}px "Cormorant Garamond", Georgia, serif`;
    g.fillText("Florist Odyssia", w * 0.5, Math.round(h * 0.095));
    g.fillStyle = "rgba(18,14,16,0.78)"; g.strokeStyle = "rgba(212,175,119,0.48)"; g.lineWidth = 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(pad, cardY, cardW, cardH, Math.round(w * 0.028)); else g.rect(pad, cardY, cardW, cardH);
    g.fill(); g.stroke();
    g.fillStyle = "#f5ecee"; g.font = `500 ${Math.round(w * 0.046)}px "Cormorant Garamond", Georgia, serif`;
    g.fillText(formatRecipientTitle(card.recipient, state.lang), w * 0.5, cardY + cardH * 0.30);
    if (card.message) {
      g.fillStyle = "rgba(232,220,224,0.92)"; const fs = Math.round(w * 0.024);
      g.font = `400 ${fs}px "Plus Jakarta Sans", sans-serif`;
      const words = card.message.slice(0, 180).split(/\s+/); let line = ""; const lines = [];
      for (const wd of words) {
        const test = line ? `${line} ${wd}` : wd;
        if (g.measureText(test).width > cardW * 0.84 && line) { lines.push(line); line = wd; if (lines.length >= 2) break; }
        else line = test;
      }
      if (line && lines.length < 3) lines.push(line);
      lines.forEach((ln, idx) => g.fillText(ln, w * 0.5, cardY + cardH * 0.54 + idx * fs * 1.45));
    }
    if (card.sender) {
      g.fillStyle = "#e2c598"; g.font = `500 ${Math.round(w * 0.021)}px "Plus Jakarta Sans", sans-serif`;
      g.fillText(`— ${card.sender}`, w * 0.5, cardY + cardH * 0.86);
    }
    g.restore();
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    viewW = Math.max(1, Math.round((rect && rect.width) || window.innerWidth));
    viewH = Math.max(1, Math.round((rect && rect.height) || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const tw = Math.round(viewW * dpr), th = Math.round(viewH * dpr);
    if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
    updateCanvasCenter(true);
  }

  function updateCanvasCenter(immediate) {
    if (state.recipientMode) { targetCxFrac = 0.5; targetCyFrac = 0.46; }
    else if (isDesktop()) {
      targetCxFrac = state.dockCollapsed ? 0.5 : (Math.max(240, viewW - 384) * 0.5) / Math.max(1, viewW);
      targetCyFrac = 0.50;
    } else {
      targetCxFrac = 0.5;
      targetCyFrac = state.dockCollapsed ? 0.47 : 0.30;
    }
    if (immediate) { curCxFrac = targetCxFrac; curCyFrac = targetCyFrac; }
  }

  // -------------------------------------------------------------------------
  // Language Application & UI Rendering
  // -------------------------------------------------------------------------
  function applyLanguage(lang) {
    if (!I18N[lang]) lang = "id";
    state.lang = lang;
    const d = tDict();
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (d[k]) el.textContent = d[k];
    });
    if (btnDockToggle) btnDockToggle.textContent = state.dockCollapsed ? d.dockOpen : d.dockClose;
    if (inputRecipient) inputRecipient.placeholder = d.phRecipient;
    if (inputMessage) inputMessage.placeholder = d.phMessage;
    if (inputSender) inputSender.placeholder = d.phSender;
    if (langSwitcher) langSwitcher.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
    [paperCardPreview, recPaperCard].forEach((c) => { if (c) c.setAttribute("dir", lang === "ar" ? "rtl" : "ltr"); });
    if (secondaryFlowerSelect && secondaryFlowerSelect.options[0]) secondaryFlowerSelect.options[0].textContent = d.noMix;
    if (worldGrid) {
      worldGrid.querySelectorAll(".world-card").forEach((b) => {
        const wInfo = d.worlds[b.dataset.world];
        if (!wInfo) return;
        const n = b.querySelector(".world-name"), s = b.querySelector(".world-sub");
        if (n) n.textContent = wInfo[0]; if (s) s.textContent = wInfo[1];
      });
    }
    syncActiveControls();
  }

  function syncActiveControls() {
    const d = tDict();
    if (collectionTrack) collectionTrack.querySelectorAll(".collection-card").forEach((b) => b.classList.toggle("active", b.dataset.collection === state.collectionId));
    if (flowerTrack) flowerTrack.querySelectorAll(".flower-chip").forEach((b) => b.classList.toggle("active", b.dataset.flower === state.flower));
    if (flowerNote) {
      const fm = catalog.flowers.find((f) => f.id === state.flower) || BL.getFlowerMeta(state.flower);
      flowerNote.textContent = `${fm.latin ? fm.latin + " — " : ""}${(d.meanings && d.meanings[state.flower]) || fm.meaning || ""}`;
    }
    if (secondaryFlowerSelect) secondaryFlowerSelect.value = state.secondaryFlower || "none";
    if (stemCountGroup) stemCountGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.stems) === state.stemCount));
    if (compositionGroup) compositionGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.comp === state.composition));
    if (colorTrack) colorTrack.querySelectorAll(".color-chip").forEach((b) => b.classList.toggle("active", !state.dualTone && b.dataset.color === state.color));
    if (dualToneToggle) dualToneToggle.checked = Boolean(state.dualTone);
    setVisible(dualTonePickers, Boolean(state.dualTone));
    if (worldGrid) worldGrid.querySelectorAll(".world-card").forEach((b) => b.classList.toggle("active", b.dataset.world === state.world));
    if (vesselGrid) vesselGrid.querySelectorAll(".vessel-card").forEach((b) => b.classList.toggle("active", b.dataset.vessel === state.vessel));
    if (ribbonColorTrack) ribbonColorTrack.querySelectorAll(".color-chip").forEach((b) => b.classList.toggle("active", b.dataset.ribbon === state.ribbon));
    if (fxToggles) {
      fxToggles.querySelectorAll(".fx-chip").forEach((b) => {
        const k = b.dataset.fx;
        b.classList.toggle("active", k === "sparkles" ? state.fxSparkles : k === "petals" ? state.fxPetals : state.fxRotate);
      });
    }
    if (paperColorGroup) paperColorGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.paper === state.paper));
    if (typoGroup) typoGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.typo === state.typo));
    [paperCardPreview, recPaperCard].forEach((el) => {
      if (!el) return;
      el.classList.remove("paper-ivory", "paper-blush", "paper-velvet", "paper-gold", "typo-serif", "typo-italic", "typo-clean");
      el.classList.add(`paper-${state.paper}`, `typo-${state.typo}`);
    });
    if (dockSummary) {
      const col = catalog.collections.find((c) => c.id === state.collectionId);
      const fm = catalog.flowers.find((f) => f.id === state.flower);
      dockSummary.textContent = col ? col.name : (fm ? fm.short : state.flower);
    }
    syncMusicUi();
  }

  function syncMusicUi() {
    const d = tDict();
    const playing = audio.started && !audio.paused && !audio.muted;
    if (musicPlayIcon) musicPlayIcon.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
    if (musicTrackName) musicTrackName.textContent = audio.getTrackLabel();
    if (musicStatus) musicStatus.textContent = playing ? d.musicPlaying : (audio.muted ? d.musicMuted : d.musicReady);
    if (musicWave) musicWave.classList.toggle("is-playing", playing);
    if (btnRecipientAudio) btnRecipientAudio.textContent = audio.muted ? d.audioOff : d.audioOn;
    if (trackList) trackList.querySelectorAll(".track-chip").forEach((b) => b.classList.toggle("active", b.dataset.track === audio.currentId));
  }

  function applyCollection(col) {
    if (!col) return;
    state.collectionId = col.id;
    state.flower = normalizeFlowerId(col.flower, validFlowers);
    state.secondaryFlower = col.secondaryFlower || "none";
    state.world = normalizeWorldId(col.world || "sky");
    state.vessel = col.vessel || "noir_velvet";
    state.color = col.color || "blood_maroon";
    state.ribbon = col.ribbon || "gold";
    state.stemCount = [1, 3, 7, 12].includes(Number(col.stemCount)) ? Number(col.stemCount) : 3;
    state.composition = COMP_CFG[col.composition] ? col.composition : "signature";
    state.dualTone = false;
    if (col.audio && AudioMod.TRACKS.some((t) => t.id === col.audio)) {
      state.audio = col.audio;
      if (audio.started && !audio.paused) audio.selectTrack(col.audio, true);
      else audio.currentId = col.audio;
    }
    const defMsg = (tDict().messages && tDict().messages[col.id]) || "";
    if (!state.customMessageEdited && defMsg) {
      state.message = defMsg;
      if (inputMessage) { inputMessage.value = defMsg; autoResize(inputMessage); }
    }
    rebuildFlower();
    simTime = 0.8;
    syncActiveControls();
  }

  function renderCatalogUi() {
    if (collectionTrack) {
      collectionTrack.innerHTML = "";
      catalog.collections.forEach((col) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "collection-card"; b.dataset.collection = col.id;
        const sw = document.createElement("span"); sw.className = "col-swatch";
        sw.style.background = `linear-gradient(90deg, ${(col.swatch && col.swatch[0]) || "#5e0d24"}, ${(col.swatch && col.swatch[1]) || "#e85d75"})`;
        const oc = document.createElement("span"); oc.className = "col-occasion"; oc.textContent = col.occasion || "Atelier";
        const nm = document.createElement("span"); nm.className = "col-name"; nm.textContent = col.name;
        b.append(sw, oc, nm); b.addEventListener("click", () => applyCollection(col)); collectionTrack.appendChild(b);
      });
    }
    if (flowerTrack) {
      flowerTrack.innerHTML = "";
      catalog.flowers.forEach((fl) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "flower-chip"; b.dataset.flower = fl.id;
        const dt = document.createElement("span"); dt.className = "flower-dot"; dt.style.background = fl.swatch || "#e85d75";
        const lb = document.createElement("span"); lb.textContent = fl.short || fl.name;
        b.append(dt, lb);
        b.addEventListener("click", () => { state.collectionId = ""; state.flower = fl.id; rebuildFlower(); simTime = Math.max(simTime, 2.2); syncActiveControls(); });
        flowerTrack.appendChild(b);
      });
    }
    if (secondaryFlowerSelect) {
      secondaryFlowerSelect.innerHTML = "";
      const noneOpt = document.createElement("option"); noneOpt.value = "none"; noneOpt.textContent = tDict().noMix;
      secondaryFlowerSelect.appendChild(noneOpt);
      BL.FLOWER_META.forEach((fl) => {
        const op = document.createElement("option"); op.value = fl.id; op.textContent = fl.short || fl.name;
        secondaryFlowerSelect.appendChild(op);
      });
      secondaryFlowerSelect.addEventListener("change", () => {
        state.secondaryFlower = secondaryFlowerSelect.value || "none";
        if (state.secondaryFlower !== "none" && state.stemCount < 3) state.stemCount = 3;
        rebuildFlower(); syncActiveControls();
      });
    }
    if (colorTrack) {
      colorTrack.innerHTML = "";
      catalog.colors.forEach((cl) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "color-chip"; b.dataset.color = cl.id;
        const dt = document.createElement("span"); dt.className = "color-dot"; dt.style.background = cl.swatch;
        const lb = document.createElement("span"); lb.textContent = cl.name;
        b.append(dt, lb);
        b.addEventListener("click", () => { state.dualTone = false; state.color = cl.id; rebuildFlower(); syncActiveControls(); });
        colorTrack.appendChild(b);
      });
    }
    if (worldGrid) {
      worldGrid.innerHTML = "";
      catalog.worlds.forEach((wd) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "world-card"; b.dataset.world = wd.id;
        const orb = document.createElement("span"); orb.className = `world-orb world-orb-${wd.id}`;
        const nm = document.createElement("span"); nm.className = "world-name"; nm.textContent = wd.name;
        const sb = document.createElement("span"); sb.className = "world-sub"; sb.textContent = wd.subtitle;
        b.append(orb, nm, sb);
        b.addEventListener("click", () => { state.world = wd.id; rebuildFlower(); syncActiveControls(); });
        worldGrid.appendChild(b);
      });
    }
    if (vesselGrid) {
      vesselGrid.innerHTML = "";
      catalog.vessels.forEach((vs) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "vessel-card"; b.dataset.vessel = vs.id;
        b.textContent = vs.name;
        b.addEventListener("click", () => { state.vessel = vs.id; rebuildFlower(); syncActiveControls(); });
        vesselGrid.appendChild(b);
      });
    }
    if (ribbonColorTrack) {
      ribbonColorTrack.innerHTML = "";
      const ribbons = [
        { id: "gold", name: "Gold", swatch: "#dfc080" },
        { id: "crimson", name: "Crimson", swatch: "#c81d3e" },
        { id: "ivory", name: "Ivory", swatch: "#f5ece2" },
        { id: "blush", name: "Blush", swatch: "#f2bac8" },
        { id: "midnight", name: "Midnight", swatch: "#2c2238" },
      ];
      ribbons.forEach((rb) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "color-chip"; b.dataset.ribbon = rb.id;
        const dt = document.createElement("span"); dt.className = "color-dot"; dt.style.background = rb.swatch;
        const lb = document.createElement("span"); lb.textContent = rb.name;
        b.append(dt, lb);
        b.addEventListener("click", () => { state.ribbon = rb.id; rebuildFlower(); syncActiveControls(); });
        ribbonColorTrack.appendChild(b);
      });
    }
    if (trackList) {
      trackList.innerHTML = "";
      const labels = { unethical: "UNETHICAL", music_box: "Music Box", rain_piano: "Rain Piano", dark_cello: "Dark Cello" };
      AudioMod.TRACKS.forEach((tr) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "track-chip"; b.dataset.track = tr.id;
        b.textContent = labels[tr.id] || tr.name;
        b.addEventListener("click", () => { state.audio = tr.id; if (audio.muted) audio.toggleMute(); audio.selectTrack(tr.id, true); syncMusicUi(); });
        trackList.appendChild(b);
      });
    }
    applyLanguage(state.lang);
  }

  // Controls Wiring
  function autoResize(el) { if (!el) return; el.style.height = "auto"; el.style.height = `${Math.min(160, Math.max(66, el.scrollHeight))}px`; }
  function setDockCollapsed(col) {
    state.dockCollapsed = Boolean(col);
    if (curationDock) curationDock.classList.toggle("is-collapsed", state.dockCollapsed);
    if (btnDockToggle) { btnDockToggle.textContent = state.dockCollapsed ? tDict().dockOpen : tDict().dockClose; btnDockToggle.setAttribute("aria-expanded", String(!state.dockCollapsed)); }
    updateCanvasCenter(false);
  }
  if (btnDockToggle) btnDockToggle.addEventListener("click", (e) => { e.stopPropagation(); setDockCollapsed(!state.dockCollapsed); });
  if (dockHandle) dockHandle.addEventListener("click", () => { if (state.dockCollapsed) setDockCollapsed(false); else if (!isDesktop()) setDockCollapsed(true); });
  dockTabs.forEach((tab) => tab.addEventListener("click", () => {
    const tgt = tab.dataset.tab;
    dockTabs.forEach((t) => { const a = t === tab; t.classList.toggle("active", a); t.setAttribute("aria-selected", String(a)); });
    tabPanels.forEach((p) => p.classList.toggle("active", p.dataset.panel === tgt));
    if (state.dockCollapsed) setDockCollapsed(false);
  }));
  if (langSwitcher) langSwitcher.querySelectorAll(".lang-btn").forEach((b) => b.addEventListener("click", () => applyLanguage(b.dataset.lang)));
  if (stemCountGroup) stemCountGroup.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => { state.stemCount = Number(b.dataset.stems) || 3; rebuildFlower(); syncActiveControls(); }));
  if (compositionGroup) compositionGroup.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => { state.composition = b.dataset.comp || "signature"; syncActiveControls(); }));
  if (dualToneToggle) dualToneToggle.addEventListener("change", () => { state.dualTone = dualToneToggle.checked; rebuildFlower(); syncActiveControls(); });
  if (coreColorInput) coreColorInput.addEventListener("input", () => { state.coreColor = coreColorInput.value; if (state.dualTone) rebuildFlower(); });
  if (tipColorInput) tipColorInput.addEventListener("input", () => { state.tipColor = tipColorInput.value; if (state.dualTone) rebuildFlower(); });
  if (fxToggles) fxToggles.querySelectorAll(".fx-chip").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.fx;
    if (k === "sparkles") state.fxSparkles = !state.fxSparkles;
    else if (k === "petals") state.fxPetals = !state.fxPetals;
    else state.fxRotate = !state.fxRotate;
    syncActiveControls();
  }));
  if (paperColorGroup) paperColorGroup.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => { state.paper = b.dataset.paper || "ivory"; syncActiveControls(); }));
  if (typoGroup) typoGroup.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => { state.typo = b.dataset.typo || "serif"; syncActiveControls(); }));
  if (inputRecipient) inputRecipient.addEventListener("input", () => { state.recipient = inputRecipient.value.slice(0, 44); });
  if (inputMessage) inputMessage.addEventListener("input", () => { state.customMessageEdited = true; state.message = inputMessage.value.slice(0, 240); autoResize(inputMessage); });
  if (inputSender) inputSender.addEventListener("input", () => { state.sender = inputSender.value.slice(0, 36); });
  if (btnMusicToggle) btnMusicToggle.addEventListener("click", () => { if (!audio.started) audio.selectTrack(state.audio, true); else audio.setPaused(!audio.paused); syncMusicUi(); });
  if (musicFileInput) musicFileInput.addEventListener("change", () => {
    const f = musicFileInput.files && musicFileInput.files[0]; if (!f) return;
    audio.loadFile(f, () => showToast("Audio error")); state.audio = "custom"; syncMusicUi(); showToast(f.name); musicFileInput.value = "";
  });
  if (btnBrandReset) btnBrandReset.addEventListener("click", () => { yaw = 0; pitch = 0.22; camZoom = 1.0; simTime = 0.8; });

  // Pointer Orbit & Pinch-to-Zoom
  const ptrs = new Map(); let pinchDist = 0;
  if (canvas) {
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      canvas.classList.add("is-dragging");
      if (ptrs.size === 2) { const a = Array.from(ptrs.values()); pinchDist = Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y); }
    });
    canvas.addEventListener("pointermove", (e) => {
      const prev = ptrs.get(e.pointerId); if (!prev) return;
      const now = performance.now(), dx = e.clientX - prev.x, dy = e.clientY - prev.y, dt = Math.max(0.008, (now - prev.t) / 1000);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });
      if (ptrs.size === 2) {
        const a = Array.from(ptrs.values()), d = Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y);
        if (pinchDist > 0) camZoom = clamp(camZoom + (d - pinchDist) * 0.0045, 0.62, 1.85);
        pinchDist = d;
      } else {
        const dyaw = dx * 0.0075, dp = -dy * 0.0052;
        yaw += dyaw; pitch = clamp(pitch + dp, -1.1, 1.1);
        velYaw = clamp((dyaw / dt) * 0.25, -4.5, 4.5); velPitch = clamp((dp / dt) * 0.18, -2.5, 2.5);
      }
    });
    const rel = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinchDist = 0; if (ptrs.size === 0) canvas.classList.remove("is-dragging"); };
    canvas.addEventListener("pointerup", rel); canvas.addEventListener("pointercancel", rel);
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); camZoom = clamp(camZoom - Math.sign(e.deltaY) * 0.09, 0.62, 1.85); }, { passive: false });
  }

  // Send Flow & Modals
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(() => true).catch(() => false);
    try { const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); document.body.removeChild(ta); return Promise.resolve(ok); } catch (_) { return Promise.resolve(false); }
  }
  if (btnSend) btnSend.addEventListener("click", async () => {
    const url = buildGiftHash(state);
    if (!isDesktop() && navigator.share) {
      try { await navigator.share({ title: "Florist Odyssia", text: formatRecipientTitle(state.recipient, state.lang), url }); return; }
      catch (err) { if (err && err.name === "AbortError") return; }
    }
    const ok = await copyText(url);
    if (shareUrlField) shareUrlField.value = url;
    setVisible(recipientCardModal, false); setVisible(shareSheet, true);
    if (ok) showToast(tDict().copiedToast);
  });
  if (btnCopyLink) btnCopyLink.addEventListener("click", async () => { if (await copyText((shareUrlField && shareUrlField.value) || buildGiftHash(state))) showToast(tDict().copiedToast); });
  if (btnPreviewRecipient) btnPreviewRecipient.addEventListener("click", () => {
    setVisible(shareSheet, false);
    enterRecipientMode({ ...state });
  });
  if (btnCloseShare) btnCloseShare.addEventListener("click", () => setVisible(shareSheet, false));
  if (shareBackdrop) shareBackdrop.addEventListener("click", () => setVisible(shareSheet, false));

  function enterRecipientMode(cfg) {
    if (!cfg) return;
    Object.assign(state, cfg, { recipientMode: true });
    applyLanguage(state.lang || "id");
    rebuildFlower(); updateCanvasCenter(true);
    document.body.classList.add("recipient-mode");
    setVisible(topHeader, false); setVisible(curationDock, false);
    setVisible(shareSheet, false); setVisible(recipientCardModal, false); setVisible(recipientBar, false);
    if (unboxTitle) unboxTitle.textContent = formatRecipientTitle(state.recipient, state.lang);
    if (unboxSub) unboxSub.textContent = state.sender ? `${tDict().fromPrefix} ${state.sender}` : "Florist Odyssia";
    if (unboxingVeil) unboxingVeil.classList.remove("is-opening");
    setVisible(unboxingVeil, true);

    const fm = catalog.flowers.find((f) => f.id === state.flower) || BL.getFlowerMeta(state.flower);
    if (recCardRecipient) recCardRecipient.textContent = formatRecipientTitle(state.recipient, state.lang);
    if (recCardMessage) recCardMessage.textContent = state.message || (tDict().messages && tDict().messages.midnight_rose) || "";
    if (recCardSender) recCardSender.textContent = state.sender ? `— ${state.sender}` : "— Florist Odyssia";
    if (recCardBotanical) recCardBotanical.textContent = `${fm.name}${fm.latin ? " · " + fm.latin : ""}`;
    audio.currentId = state.audio; syncMusicUi();
  }

  function exitRecipientMode() {
    state.recipientMode = false;
    document.body.classList.remove("recipient-mode");
    setVisible(unboxingVeil, false); setVisible(recipientBar, false); setVisible(recipientCardModal, false); setVisible(shareSheet, false);
    setVisible(topHeader, true); setVisible(curationDock, true);
    updateCanvasCenter(true);
    try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {}
    syncActiveControls();
  }

  if (btnOpenGift) btnOpenGift.addEventListener("click", () => {
    if (unboxingVeil) { unboxingVeil.classList.add("is-opening"); setTimeout(() => setVisible(unboxingVeil, false), 640); }
    setVisible(recipientBar, true);
    simTime = 0.8;
    if (audio.muted) audio.toggleMute();
    audio.selectTrack(state.audio, true); syncMusicUi();
  });
  if (btnOpenCard) btnOpenCard.addEventListener("click", () => setVisible(recipientCardModal, true));
  if (btnCloseCard) btnCloseCard.addEventListener("click", () => setVisible(recipientCardModal, false));
  if (cardModalBackdrop) cardModalBackdrop.addEventListener("click", () => setVisible(recipientCardModal, false));
  if (btnMakeOwn) btnMakeOwn.addEventListener("click", exitRecipientMode);
  if (btnRecipientAudio) btnRecipientAudio.addEventListener("click", () => { if (!audio.started) audio.selectTrack(state.audio, true); else audio.toggleMute(); syncMusicUi(); });
  if (btnRecipientPhoto) btnRecipientPhoto.addEventListener("click", () => {
    const off = document.createElement("canvas"); off.width = 1080; off.height = 1920;
    renderScene(off.getContext("2d", { alpha: false }), 1080, 1920, {
      t: Math.max(simTime, 5.2), dt: 0, localDpr: 1, cx: 540, cy: 840, beatPulse: 0.14,
      overlayCard: { recipient: state.recipient, sender: state.sender, message: state.message },
    });
    try {
      const a = document.createElement("a"); a.href = off.toDataURL("image/png"); a.download = `Florist-Odyssia-${state.flower}.png`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); showToast("HD PNG");
    } catch (_) { showToast("Export error"); }
  });

  window.addEventListener("keydown", (e) => { if (e.key === "Escape") { setVisible(shareSheet, false); setVisible(recipientCardModal, false); } });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("error", (ev) => console.error("Runtime error:", ev.message || ev.error));

  // Animation Loop (Adaptive 60/90/120+ Hz)
  let lastNow = performance.now();
  function frame(now) {
    const rawDt = (now - lastNow) / 1000; lastNow = now;
    const dt = clamp(rawDt, 0, 0.05);
    if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;
    simTime += dt;
    if (simTime > 2.0 && fpsSmooth < 30) {
      lowFpsSec += dt;
      if (lowFpsSec >= 1.5) { folStride = Math.min(3, folStride + 1); bloomScale = Math.max(0.28, bloomScale - 0.08); lowFpsSec = 0; }
    } else lowFpsSec = Math.max(0, lowFpsSec - dt * 0.5);

    const cl = 1 - Math.exp(-8.5 * dt);
    curCxFrac += (targetCxFrac - curCxFrac) * cl;
    curCyFrac += (targetCyFrac - curCyFrac) * cl;
    if (ptrs.size === 0) {
      if (state.fxRotate) yaw += 0.34 * dt;
      if (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002) {
        yaw += velYaw * dt; pitch = clamp(pitch + velPitch * dt, -1.1, 1.1);
        const damp = Math.exp(-5.0 * dt); velYaw *= damp; velPitch *= damp;
      }
    }
    if (state.world === "sky") {
      shootTimer -= dt;
      if (shootTimer <= 0 && !shootingStar) { shootingStar = { x: viewW * (0.2 + rng() * 0.6), y: viewH * (0.06 + rng() * 0.22), vx: 380 + rng() * 200, vy: 140 + rng() * 120, life: 1.0 }; shootTimer = 4.8 + rng() * 5.0; }
      if (shootingStar) { shootingStar.x += shootingStar.vx * dt; shootingStar.y += shootingStar.vy * dt; shootingStar.life -= dt * 1.1; if (shootingStar.life <= 0) shootingStar = null; }
    } else shootingStar = null;

    audio.update(dt);
    renderScene(ctx, viewW, viewH, { t: simTime, dt, localDpr: dpr, beatPulse: audio.beatPulse });
    requestAnimationFrame(frame);
  }

  async function boot() {
    try {
      const res = await fetch("./presets.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object") {
          if (Array.isArray(data.worlds)) catalog.worlds = data.worlds;
          if (Array.isArray(data.collections)) catalog.collections = data.collections;
          if (Array.isArray(data.vessels)) catalog.vessels = data.vessels;
          if (Array.isArray(data.colors)) catalog.colors = data.colors;
          if (Array.isArray(data.flowers)) catalog.flowers = data.flowers;
          catalog.rawPresets = data;
        }
      }
    } catch (_) {}

    resize();
    renderCatalogUi();
    const vSet = new Set(catalog.vessels.map((v) => v.id));
    const params = new URLSearchParams(window.location.search);
    const toSlug = (params.get("to") || "").trim();
    const hash = window.location.hash || "";

    if (toSlug && /^[a-z0-9-]{1,48}$/i.test(toSlug) && Object.prototype.hasOwnProperty.call(catalog.rawPresets, toSlug)) {
      enterRecipientMode(normalizeIncomingPayload(catalog.rawPresets[toSlug], validFlowers, vSet));
      lastNow = performance.now(); requestAnimationFrame(frame); return;
    }
    if (hash.startsWith("#g=")) {
      const dec = decodeGiftPayload(hash.slice(3));
      if (dec) { enterRecipientMode(normalizeIncomingPayload(dec, validFlowers, vSet)); lastNow = performance.now(); requestAnimationFrame(frame); return; }
    }

    if (catalog.collections[0]) applyCollection(catalog.collections[0]);
    else rebuildFlower();
    updateCanvasCenter(true);
    lastNow = performance.now(); requestAnimationFrame(frame);
  }

  boot();
})();
