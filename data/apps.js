/* Single source of truth for 𝔉𝔒𝔎𝔖ℌ site configuration & apps catalog.
 * All 20 current projects are placed under platform: "access" as requested.
 * Replace downloadUrl values after publishing the GitHub Release.
 */
window.FOKSH_CONFIG = {
  brandName: "Foksh",
  brandMark: "𝔉𝔒𝔎𝔖ℌ",
  whatsapp: "962787818180",
  whatsappDisplay: "+962 78 781 8180",
  defaultLang: "ar",
  year: "2026"
};

window.FOKSH_APPS = [
  {
    id: "periodic-table",
    span: "span-7",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "الجدول الدوري التفاعلي (Periodic Table)",
    summary: "موسوعة كيمياء تفاعلية كاملة داخل آكسيس مع تفاصيل العناصر، مسابقة المختبر، اختبار اللهب، ومختبر التفاعلات.",
    cover: "assets/apps/periodic-table.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Periodic Table - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access أو Access Runtime",
      fileType: ".zip",
      size: "1.36 MB",
      updated: "2026"
    },
    features: [
      "عرض تفاعلي لجميع العناصر مع التوزيع الإلكتروني والسالبية الكهربائية",
      "بطاقة تفاصيل شاملة للخصائص الفيزيائية والكيميائية ومواقع التواجد",
      "مسابقة المختبر الكيميائي واختبار اللهب التفاعلي",
      "مختبر تفاعلات يوضح نواتج دمج العناصر"
    ],
    walkthrough: [
      {
        num: "01",
        title: "واجهة مظلمة منظمة بالألوان العلمية",
        desc: "تصنيف واضح لمجموعات العناصر مع تبديل فوري للخصائص المعروضة على الجدول.",
        points: ["تصفية حسب الفئة الكيميائية", "عرض فوري للعدد الذري والوزن وحالات التأكسد"]
      },
      {
        num: "02",
        title: "أدوات تعليمية ومخبرية مدمجة",
        desc: "تجربة تعليمية متكاملة تتجاوز مجرد جدول عرض تقليدي.",
        points: ["مسابقات تفاعلية واختبار اللهب", "قسم «أين نجد هذا العنصر؟» ومختبر التفاعلات"]
      }
    ],
    gallery: [{ src: "assets/apps/periodic-table.png", caption: "واجهة الجدول الدوري التفاعلي" }],
    whatsappMessage: "السلام عليكم، أستفسر عن تطبيق الجدول الدوري التفاعلي من موقع Foksh."
  },
  {
    id: "foksh-tts",
    span: "span-5",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "القارئ العربي الذكي (FokshTTS)",
    summary: "منظومة نطق عربي ذكية داخل آكسيس مع أصوات طبيعية، تشكيل النص، تفريغ صوتي، وحفظ بصيغة MP3.",
    cover: "assets/apps/foksh-tts.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: FokshTTS - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access أو Access Runtime",
      fileType: ".zip",
      size: "16.14 MB",
      updated: "2026"
    },
    features: [
      "قراءة النصوص العربية بأصوات Edge Neural الطبيعية (32 صوتاً)",
      "دعم تشكيل النص واستيراد الملفات والتحكم بحجم الخط",
      "ميزة التفريغ الصوتي وتصدير الصوت مباشرة بصيغة MP3",
      "واجهة ثنائية اللغة عربية وإنجليزية مع تبديل الثيمات"
    ],
    walkthrough: [
      {
        num: "01",
        title: "استوديو قراءة وتصدير متكامل",
        desc: "كتابة أو استيراد النص واختيار الصوت والمسار مع مؤشر موجات صوتية مباشر.",
        points: ["تشغيل وإيقاف فوري", "توليد وحفظ ملف MP3 في الخلفية"]
      }
    ],
    gallery: [{ src: "assets/apps/foksh-tts.png", caption: "واجهة القارئ العربي الذكي FokshTTS" }],
    whatsappMessage: "السلام عليكم، أستفسر عن تطبيق القارئ العربي الذكي FokshTTS من موقع Foksh."
  },
  {
    id: "ribbon-builder",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "منشئ شريط الريبون (Ribbon Builder Pro)",
    summary: "أداة احترافية لإنشاء وتعديل أشرطة الريبون المخصصة داخل آكسيس مع إدارة المشاريع المحفوظة.",
    cover: "assets/apps/ribbon-builder.png",
    downloadUrl: "",
    demoNote: "نسختان متوفرتان: 32-bit (1.07 MB) و 64-bit (1.14 MB) — جاهزتان لـ GitHub Releases.",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access (32-bit / 64-bit)",
      fileType: ".zip",
      size: "1.07 – 1.14 MB",
      updated: "2026"
    },
    features: [
      "إنشاء مشروع ريبون جديد أو فتح وتعديل المشاريع السابقة",
      "دعم كامل لنسختي آكسيس 32-bit و 64-bit",
      "تثبيت وإزالة الإضافة (Add-in) بسهولة",
      "واجهة داكنة عصرية ثنائية اللغة (عربي / EN)"
    ],
    walkthrough: [
      {
        num: "01",
        title: "إدارة سريعة لمشاريع الريبون",
        desc: "قائمة منظمة للمشاريع المحفوظة مع الاسم والمسار وتاريخ الإنشاء.",
        points: ["وصول مباشر لإنشاء أو تعديل الشريط", "عمل سريع بدون تحرير يدوي معقّد"]
      }
    ],
    gallery: [{ src: "assets/apps/ribbon-builder.png", caption: "واجهة Ribbon Builder Pro" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Ribbon Builder Pro من موقع Foksh."
  },
  {
    id: "menu-builder",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "V.3 (2026)",
    license: "تطبيق آكسيس",
    title: "منشئ القوائم المختصرة (Menu Builder V.3)",
    summary: "أداة لبناء قوائم النقر بالزر الأيمن داخل آكسيس مع 40 أمراً جاهزاً، قوائم فرعية، وتصدير VBA.",
    cover: "assets/apps/menu-builder.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Menu Builder V.3 - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "0.78 MB",
      updated: "2026"
    },
    features: [
      "40 أمراً جاهزاً من أوامر آكسيس مع بحث سريع بالعربية والإنجليزية",
      "إنشاء قوائم فرعية وفواصل وإعادة ترتيب العناصر بسهولة",
      "استيراد وتصدير القوائم وتوليد كود VBA جاهز",
      "دعم إضافتها كـ Add-in داخل آكسيس وإزالتها بنقرة"
    ],
    walkthrough: [
      {
        num: "01",
        title: "مصمم مرئي لقوائم الاختصار",
        desc: "اختر الأوامر وأعد تسميتها وأيقوناتها وانقلها مباشرة إلى قائمتك الجديدة.",
        points: ["إضافة أوامر مخصصة وقوائم فرعية", "تصدير فوري لكود VBA"]
      }
    ],
    gallery: [{ src: "assets/apps/menu-builder.png", caption: "واجهة Menu Builder V.3" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Menu Builder V.3 من موقع Foksh."
  },
  {
    id: "trust-center-update",
    span: "span-7",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "مدير التوثيق والأمان (Trust Center Manager)",
    summary: "أداة لضبط إعدادات الموثوقية والمواقع الموثوقة ورسائل التأكيد داخل آكسيس، مع إنشاء مشغّل تلقائي للعميل.",
    cover: "assets/apps/trust-center-update.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Trust Center Update - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access 2016 / 2019 / 2021 / 365",
      fileType: ".zip",
      size: "0.39 MB",
      updated: "2026"
    },
    features: [
      "توثيق المشروع الحالي فقط أو ضبط شامل على بيئة آكسيس",
      "إدارة المواقع الموثوقة ورسائل التأكيد ومسارات الشبكة",
      "إخفاء شريط الحالة والجداول المخفية وخيارات الدخول المباشر",
      "إنشاء ملف مشغّل للعميل تلقائياً واستعادة الإعدادات الافتراضية"
    ],
    walkthrough: [
      {
        num: "01",
        title: "تحكم مركزي بإعدادات بيئة التشغيل",
        desc: "قراءة الحالة الحالية مباشرة وتطبيق التعديلات أو التراجع عنها بأمان.",
        points: ["دعم التوثيق على مستوى المشروع", "إنشاء مشغّل عميل جاهز بنقرة"]
      }
    ],
    gallery: [{ src: "assets/apps/trust-center-update.png", caption: "واجهة Access Security & Trust Center Manager" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Trust Center Manager من موقع Foksh."
  },
  {
    id: "popup-msg",
    span: "span-5",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "ملف .accdb",
    title: "نظام الإشعارات العائمة (PopUp MSG)",
    summary: "نموذج بناء واستدعاء إشعارات عائمة أنيقة (Toast) داخل آكسيس بدون سحب التركيز مع توليد كود VBA.",
    cover: "assets/apps/popup-msg.png",
    downloadUrl: "",
    demoNote: "ملف .accdb مفتوح المصدر: PopUp MSG - 2026.accdb",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".accdb",
      size: "1.02 MB",
      updated: "2026"
    },
    features: [
      "5 أنماط جاهزة: معلومات، نجاح، تحذير، خطأ، ومخصص",
      "معاينة حية وتكديس عدة إشعارات دون سحب التركيز",
      "تخصيص الموضع والثيم والصوت والمحاذاة العربية",
      "توليد ونسخ كود استدعاء VBA تلقائياً"
    ],
    walkthrough: [
      {
        num: "01",
        title: "مصمم إشعارات ومعاينة فورية",
        desc: "عدّل العنوان والرسالة والمدة واختبر الإشعار مباشرة قبل نسخ الكود.",
        points: ["إيقاف العداد عند تمرير الماوس", "إطلاق متتالي لاختبار التكديس"]
      }
    ],
    gallery: [{ src: "assets/apps/popup-msg.png", caption: "واجهة نظام الإشعارات العائمة PopUp MSG" }],
    whatsappMessage: "السلام عليكم، أستفسر عن نظام الإشعارات العائمة PopUp MSG من موقع Foksh."
  },
  {
    id: "tbl-protector",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "ملف .accdb",
    title: "منظومة الحصانة التلقائية (Tbl Protector)",
    summary: "مولّد ذكي لاستدعاءات حماية وفك حماية الجداول والاستعلامات داخل آكسيس مع إنشاء كود VBA جاهز.",
    cover: "assets/apps/tbl-protector.png",
    downloadUrl: "",
    demoNote: "ملف .accdb مفتوح المصدر: Tbl Protector - 2026.accdb",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".accdb",
      size: "0.90 MB",
      updated: "2026"
    },
    features: [
      "تطبيق على قاعدة البيانات الحالية أو قاعدة خارجية",
      "أوضاع الحماية وفك الحماية وتشغيل استعلامات البيانات",
      "دعم استثناء حقل معيّن أو تطبيق التغيير على جميع الجداول",
      "توليد ونسخ كود VBA وتنفيذه مباشرة من الواجهة"
    ],
    walkthrough: [
      {
        num: "01",
        title: "إعداد سريع بخطوات واضحة",
        desc: "حدّد القاعدة والجدول والخيارات الإضافية لتحصل على الكود الجاهز فوراً.",
        points: ["خيار الجداول المرتبطة", "التحقق من وجود الكائن قبل التنفيذ"]
      }
    ],
    gallery: [{ src: "assets/apps/tbl-protector.png", caption: "واجهة منظومة الحصانة التلقائية Tbl Protector" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Tbl Protector من موقع Foksh."
  },
  {
    id: "cross-arch-packager",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "v1.5",
    license: "أداة مساعدة لآكسيس",
    title: "مُحزِّم آكسيس الذكي (Cross Arch Packager 1.5)",
    summary: "أداة تنفيذية لتغليف قواعد بيانات آكسيس وإنشاء اختصارات سطح المكتب مع اختيار الأيقونة ومسار الإخراج.",
    cover: "assets/apps/cross-arch-packager.png",
    downloadUrl: "",
    demoNote: "ملف تنفيذي جاهز للرفع إلى GitHub Releases: Cross Arch Packager 1.5.exe",
    specs: {
      os: "Windows 10 / 11",
      runtime: "تشغيل مباشر على Windows لخدمة قواعد آكسيس",
      fileType: ".exe",
      size: "0.80 MB",
      updated: "2026"
    },
    features: [
      "تحديد مسار قاعدة البيانات والأيقونة واسم الاختصار بسهولة",
      "مؤشر تقدم دائري أنيق أثناء تجهيز الحزمة",
      "واجهة داكنة ذهبية ثنائية اللغة (العربية / English)",
      "ملف تنفيذي خفيف وسريع الحجم (0.80 MB)"
    ],
    walkthrough: [
      {
        num: "01",
        title: "تجهيز سريع للاختصارات والحزم",
        desc: "اختر قاعدة البيانات والأيقونة ومكان الحفظ ثم اضغط إنشاء.",
        points: ["دعم مسارات سطح المكتب المخصصة", "مؤشر نسبة الإنجاز المباشر"]
      }
    ],
    gallery: [{ src: "assets/apps/cross-arch-packager.png", caption: "واجهة Cross Arch Packager 1.5" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Cross Arch Packager 1.5 من موقع Foksh."
  },
  {
    id: "access-setup-builder",
    span: "span-7",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "معالج حزم التثبيت (Access Setup Builder)",
    summary: "معالج ذكي لإنشاء حزم تثبيت احترافية لتطبيقات آكسيس مع ضبط المسارات والاختصارات وإعدادات الموثوقية.",
    cover: "assets/apps/access-setup-builder.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Access Setup Builder - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "7.65 MB",
      updated: "2026"
    },
    features: [
      "واجهة معالج متدرجة من 6 أقسام واضحة",
      "تحديد قواعد البيانات والملفات المرفقة والمسارات",
      "تهيئة المواقع الموثوقة ومشغّل آكسيس والاختصارات",
      "تنسيقات مخصصة وبناء ملف حزمة التثبيت النهائي"
    ],
    walkthrough: [
      {
        num: "01",
        title: "بناء حزمة تثبيت دون خطوات معقدة",
        desc: "يجمع بيانات التطبيق وقواعده واختصاراته ضمن حزمة منظمة واحدة.",
        points: ["دعم .accdb و .accde و .mdb و .mde", "إعدادات موثوقية مدمجة"]
      }
    ],
    gallery: [{ src: "assets/apps/access-setup-builder.png", caption: "واجهة Access Setup Builder" }],
    whatsappMessage: "السلام عليكم، أستفسر عن معالج Access Setup Builder من موقع Foksh."
  },
  {
    id: "foksh-sms",
    span: "span-5",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "آكسيس + تطبيق هاتف",
    title: "نظام الرسائل القصيرة (FokshSMS)",
    summary: "نظام إرسال رسائل SMS من داخل آكسيس مع متابعة حالة الإرسال وتطبيق أندرويد مرافق للربط.",
    cover: "assets/apps/foksh-sms.png",
    downloadUrl: "",
    demoNote: "يشمل ملفات SMS Foksh 32/64 (.accde) والتطبيق المرافق FokshSMS V.2.0.apk.",
    specs: {
      os: "Windows 10 / 11 (+ Android للجسر)",
      runtime: "Microsoft Access (32-bit / 64-bit)",
      fileType: ".accde / .apk",
      size: "1.76 – 1.81 MB (+ APK 13.31 MB)",
      updated: "2026"
    },
    features: [
      "إرسال رسائل قصيرة مع عدّاد حروف وفحص تلقائي لحالة الاتصال",
      "لوحة إحصاءات فورية: نجح، فشل، قيد الانتظار، تم الإرسال",
      "حفظ الرسائل بعد الإرسال وبحث سريع في السجل",
      "يتوفر بنسختي 32-bit و 64-bit مع تطبيق APK مرافق"
    ],
    walkthrough: [
      {
        num: "01",
        title: "لوحة تحكم كاملة للرسائل",
        desc: "إدخال الرقم والرسالة ومتابعة نتيجة الإرسال لحظياً ضمن واجهة داكنة مريحة.",
        points: ["دعم حفظ السجل", "مؤشر حالة الجهاز المتصل"]
      }
    ],
    gallery: [{ src: "assets/apps/foksh-sms.png", caption: "واجهة نظام الرسائل القصيرة FokshSMS" }],
    whatsappMessage: "السلام عليكم، أستفسر عن نظام FokshSMS من موقع Foksh."
  },
  {
    id: "converter",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2025",
    license: "تطبيق آكسيس",
    title: "محوّل الملفات الذكي (Smart Converter)",
    summary: "أداة متكاملة داخل آكسيس لتحويل ودمج وتقسيم وحماية ملفات PDF والمستندات والصور.",
    cover: "assets/apps/converter.png",
    downloadUrl: "",
    demoNote: "نسختان متوفرتان: 32-bit (13.84 MB) و 64-bit (13.86 MB) — جاهزتان لـ GitHub Releases.",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access (32-bit / 64-bit)",
      fileType: ".zip",
      size: "13.84 – 13.86 MB",
      updated: "2025"
    },
    features: [
      "تحويل PDF إلى PNG والصور إلى PDF و DOCX إلى PDF والعكس",
      "دمج عدة ملفات PDF أو تقسيم ملف إلى أجزاء",
      "تعيين كلمة مرور لملفات PDF أو فك التشفير وتغيير كلمة السر",
      "متوفر بنسختي 32-bit و 64-bit"
    ],
    walkthrough: [
      {
        num: "01",
        title: "أقسام واضحة للتحويل والدمج والحماية",
        desc: "واجهة مباشرة تجمع أكثر أدوات المستندات اليومية استخداماً في نافذة واحدة.",
        points: ["تحويل متعدد الصيغ", "إدارة كلمات سر ملفات PDF"]
      }
    ],
    gallery: [{ src: "assets/apps/converter.png", caption: "واجهة محوّل الملفات الذكي" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة Smart Converter من موقع Foksh."
  },
  {
    id: "email-sender",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "مُرسل البريد الإلكتروني (Gmail Sender)",
    summary: "نموذج إرسال رسائل Gmail من داخل آكسيس مع المرفقات، نسخ Cc/Bcc، وفاصل زمني بين الرسائل.",
    cover: "assets/apps/email-sender.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: EmailSender - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "0.94 MB",
      updated: "2026"
    },
    features: [
      "جلب بريد المُرسل تلقائياً من الجدول المخصص",
      "دعم حقول To و Cc و Bcc وإدارة المرفقات",
      "ضبط تأخير زمني بين الرسائل وإرسال نسخة للمُرسل",
      "تصميم أنيق ومباشر وسهل الدمج في أي نظام آكسيس"
    ],
    walkthrough: [
      {
        num: "01",
        title: "واجهة بريد جاهزة للربط",
        desc: "اختر المستلمين وأضف المرفقات وخيارات الإرسال بنقرات بسيطة.",
        points: ["مسح سريع للحقول", "تحكم بعدد الثواني بين الرسائل"]
      }
    ],
    gallery: [{ src: "assets/apps/email-sender.png", caption: "واجهة Gmail Sender Email" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة EmailSender من موقع Foksh."
  },
  {
    id: "employees-system",
    span: "span-7",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2024",
    license: "تطبيق آكسيس",
    title: "نظام الحضور والانصراف والإجازات",
    summary: "نظام موارد بشرية مبني بآكسيس لإدارة بيانات الموظفين، الحضور والانصراف، وطلبات الإجازات.",
    cover: "assets/apps/employees-system.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Employees System - 2024.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "12.93 MB",
      updated: "2024"
    },
    features: [
      "إدارة ملفات الموظفين وإضافتهم وتصنيفاتهم",
      "تسجيل الحضور والانصراف ومتابعة ساعات العمل",
      "قسم متكامل لطلبات وتصنيف الإجازات",
      "شاشة رئيسية بسيطة وسريعة الاستخدام اليومي"
    ],
    walkthrough: [
      {
        num: "01",
        title: "وصول سريع لمهام الموارد البشرية",
        desc: "أيقونات واضحة لإضافة الموظفين والحضور وطلب الإجازة من شاشة واحدة.",
        points: ["تصنيف الإجازات وساعات العمل", "تنظيم عملي للشاشات"]
      }
    ],
    gallery: [{ src: "assets/apps/employees-system.png", caption: "الشاشة الرئيسية لنظام الحضور والانصراف والإجازات" }],
    whatsappMessage: "السلام عليكم، أستفسر عن نظام الحضور والانصراف والإجازات من موقع Foksh."
  },
  {
    id: "language-check",
    span: "span-5",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "V 2.5 (2025)",
    license: "ملف .accdb",
    title: "فاحص اللغة والترميز العربي (LanguageCheck)",
    summary: "أداة مساعدة تتحقق من دعم ويندوز للغة العربية كترميز أساسي وتُسهّل ضبط إعدادات المنطقة ولوحة المفاتيح.",
    cover: "assets/apps/language-check.png",
    downloadUrl: "",
    demoNote: "ملف .accdb مفتوح المصدر: LanguageCheck V 2.5 - 2025.accdb",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".accdb",
      size: "0.75 MB",
      updated: "2025"
    },
    features: [
      "فحص تلقائي لدعم اللغة العربية في إعدادات النظام",
      "اختيار الدولة وتفعيل ترميز العربية لتجنب الرموز الغريبة",
      "خيارات إضافة لغة لوحة المفاتيح أو تغيير لغة الواجهة",
      "رسالة تنبيه واضحة قبل إعادة تشغيل الجهاز"
    ],
    walkthrough: [
      {
        num: "01",
        title: "حل عملي لمشكلة الرموز العربية",
        desc: "مثالي لدمجه داخل تطبيقاتك الموزّعة على أجهزة مستخدمين مختلفة.",
        points: ["واجهة صغيرة وواضحة", "إعداد سهل للمستخدم غير التقني"]
      }
    ],
    gallery: [{ src: "assets/apps/language-check.png", caption: "واجهة أداة LanguageCheck V 2.5" }],
    whatsappMessage: "السلام عليكم، أستفسر عن أداة LanguageCheck V 2.5 من موقع Foksh."
  },
  {
    id: "foksh-turtle",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "تطبيق آكسيس",
    title: "سلحفاة فوكش للرسم البرمجي (Foksh Turtle)",
    summary: "بيئة تعليمية ممتعة داخل آكسيس للرسم الهندسي بأوامر عربية مباشرة مثل «كرر 12 (مربع 60 يمين 30)».",
    cover: "assets/apps/foksh-turtle.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Foksh Turtle - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "0.51 MB",
      updated: "2026"
    },
    features: [
      "كتابة أوامر برمجية هندسية باللغة العربية مباشرة",
      "دعم الحلقات التكرارية والأشكال الهندسية المتداخلة",
      "شريط أدوات للحفظ وتغيير الألوان وإدارة الرسومات",
      "خفيفة جداً ومناسبة للتعليم والتجربة البرمجية"
    ],
    walkthrough: [
      {
        num: "01",
        title: "منطق البرمجة بأسلوب بصري جذاب",
        desc: "اكتب الأمر في الشريط السفلي وشاهد الشكل الهندسي يُرسم مباشرةً على اللوحة.",
        points: ["دعم التكرار والألوان", "تصدير وحفظ الأوامر"]
      }
    ],
    gallery: [{ src: "assets/apps/foksh-turtle.png", caption: "لقطة حية لرسم هندسي داخل Foksh Turtle" }],
    whatsappMessage: "السلام عليكم، أستفسر عن تطبيق Foksh Turtle من موقع Foksh."
  },
  {
    id: "domino-network",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "لعبة آكسيس",
    title: "لعبة الدومينو (Domino Network)",
    summary: "لعبة دومينو احترافية مطوّرة بالكامل داخل آكسيس بتصميم جلد دافئ، عدّاد نقاط، ولعب ضد الكمبيوتر أو الشبكة.",
    cover: "assets/apps/domino-network.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Domino Network - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "7.62 MB",
      updated: "2026"
    },
    features: [
      "واجهة طاولة جلدية متقنة وحجارة واضحة عالية الدقة",
      "حساب تلقائي للنقاط وعدد الحجارة المتبقية في البنك",
      "دعم اللعب الفردي وإعادة الجولة بنقرة سريعة",
      "تجربة إبداعية تثبت قدرات آكسيس الرسومية"
    ],
    walkthrough: [
      {
        num: "01",
        title: "تجربة لعب سلسة داخل آكسيس",
        desc: "تحكم بسيط بالماوس مع إشعار فوري بدور اللاعب والنتائج.",
        points: ["مؤشر واضح للبنك والنقاط", "تفاعل سريع وسلس"]
      }
    ],
    gallery: [{ src: "assets/apps/domino-network.png", caption: "واجهة لعبة Domino Network" }],
    whatsappMessage: "السلام عليكم، أستفسر عن لعبة Domino Network من موقع Foksh."
  },
  {
    id: "uno-game",
    span: "span-7",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "لعبة آكسيس",
    title: "لعبة أونو (Uno Game)",
    summary: "لعبة أونو كاملة داخل آكسيس مع أوراق مخصصة، اختيار الألوان لورقة الجوكر، ومستويات ذكاء للكمبيوتر.",
    cover: "assets/apps/uno-game.png",
    downloadUrl: "",
    demoNote: "نسختان متوفرتان: 32-bit (3.55 MB) و 64-bit (3.57 MB) — جاهزتان لـ GitHub Releases.",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access (32-bit / 64-bit)",
      fileType: ".zip",
      size: "3.55 – 3.57 MB",
      updated: "2026"
    },
    features: [
      "تصميم طاولة لعب أنيق وأوراق مخصّصة باسم Foksh",
      "دعم كامل لورقة الجوكر واختيار اللون وإعدادات القوانين",
      "إشعارات عربية مرحة ومباشرة أثناء اللعب",
      "متوفرة بنسختي 32-bit و 64-bit"
    ],
    walkthrough: [
      {
        num: "01",
        title: "قواعد لعب قابلة للتخصيص",
        desc: "تحكم بقوانين +2 والأرقام ومستوى الصعوبة والنتيجة النهائية قبل بدء الجولة.",
        points: ["مؤشر واضح لاتجاه اللعب", "سحب ولعب مباشر بالماوس"]
      }
    ],
    gallery: [{ src: "assets/apps/uno-game.png", caption: "لقطة حية من داخل لعبة Uno Game" }],
    whatsappMessage: "السلام عليكم، أستفسر عن لعبة Uno Game من موقع Foksh."
  },
  {
    id: "connect-4",
    span: "span-5",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "لعبة آكسيس",
    title: "لعبة أربعة في صف (Connect 4)",
    summary: "لعبة Connect 4 ممتعة داخل آكسيس للاعبَين مع لوحة نقاط، مؤثرات صوتية، وواجهة سحابية مشرقة.",
    cover: "assets/apps/connect-4.png",
    downloadUrl: "",
    demoNote: "نسختان متوفرتان: 32-bit (3.30 MB) و 64-bit (3.32 MB) — جاهزتان لـ GitHub Releases.",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access (32-bit / 64-bit)",
      fileType: ".zip",
      size: "3.30 – 3.32 MB",
      updated: "2026"
    },
    features: [
      "منافسة بين لاعبين بأسماء قابلة للتخصيص وعدّاد نقاط",
      "تحكم كامل بالماوس مع زر كتم الصوت وبدء جولة جديدة",
      "واجهة جذابة مناسبة لجميع الأعمار",
      "متوفرة بنسختي 32-bit و 64-bit"
    ],
    walkthrough: [
      {
        num: "01",
        title: "مباريات سريعة وواجهة مرحة",
        desc: "رسائل دور اللاعب واضحة مع إعادة تشغيل فورية للجولة الجديدة.",
        points: ["مؤشر الدور الحالي", "تشغيل خفيف وسريع"]
      }
    ],
    gallery: [{ src: "assets/apps/connect-4.png", caption: "لقطة من داخل لعبة Connect 4" }],
    whatsappMessage: "السلام عليكم، أستفسر عن لعبة Connect 4 من موقع Foksh."
  },
  {
    id: "plants-vs-snake",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "لعبة آكسيس",
    title: "لعبة النباتات ضد الثعبان (Plants VS Snake)",
    summary: "لعبة مسلية داخل آكسيس تجمع بين فكرة النباتات الكلاسيكية والتحدي السريع بأسلوب مبتكر.",
    cover: "assets/apps/plants-vs-snake.png",
    downloadUrl: "",
    demoNote: "ملف مضغوط جاهز للرفع إلى GitHub Releases: Plants VS Snake - 2026.zip",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".zip",
      size: "2.88 MB",
      updated: "2026"
    },
    features: [
      "فكرة لعب مبتكرة ومشوّقة داخل بيئة آكسيس",
      "حجم خفيف وسرعة عالية في التحميل والتشغيل",
      "تصميم شعار وهوية بصرية مميزة للعبة",
      "تشغيل مباشر عبر الماوس ولوحة المفاتيح"
    ],
    walkthrough: [
      {
        num: "01",
        title: "تحدٍّ سريع داخل آكسيس",
        desc: "مثال ممتع لتوظيف المؤقتات والرسوميات داخل قواعد البيانات.",
        points: ["سهلة التشغيل", "أداء خفيف على كل الأجهزة"]
      }
    ],
    gallery: [{ src: "assets/apps/plants-vs-snake.png", caption: "غلاف لعبة Plants VS Snake" }],
    whatsappMessage: "السلام عليكم، أستفسر عن لعبة Plants VS Snake من موقع Foksh."
  },
  {
    id: "xo-game",
    span: "span-6",
    platform: "access",
    status: "متاح الآن",
    statusType: "ready",
    version: "2026",
    license: "ملف .accdb",
    title: "لعبة إكس أو (X-O / Tic-Tac-Toe)",
    summary: "لعبة X-O خفيفة ومرحة داخل آكسيس ضد الكمبيوتر مع تمييز خط الفوز ورسائل عربية طريفة.",
    cover: "assets/apps/xo-game.png",
    downloadUrl: "",
    demoNote: "ملف .accdb مفتوح المصدر: X-O Game - 2026.accdb",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access",
      fileType: ".accdb",
      size: "1.79 MB",
      updated: "2026"
    },
    features: [
      "لعب فوري ضد الكمبيوتر مع حساب النقاط لكل لاعب",
      "تمييز بصري أخضر للخانة الثلاثية الفائزة",
      "تعليقات عربية مرحة بعد كل جولة",
      "ملف .accdb مفتوح للاستفادة البرمجية"
    ],
    walkthrough: [
      {
        num: "01",
        title: "جولات سريعة وإعادة فورية",
        desc: "واجهة مبهجة مع زر NEW لإعادة اللعب ومتابعة النتيجة مباشرة.",
        points: ["حجم خفيف جداً", "كود نظيف للتعلّم والتعديل"]
      }
    ],
    gallery: [{ src: "assets/apps/xo-game.png", caption: "واجهة لعبة X-O Game" }],
    whatsappMessage: "السلام عليكم، أستفسر عن لعبة X-O Game من موقع Foksh."
  }
];
