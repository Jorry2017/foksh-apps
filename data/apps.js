/* Single source of truth for 𝔉𝔒𝔎𝔖ℌ site configuration & apps catalog. */
window.FOKSH_CONFIG = {
  brandName: "Foksh",
  brandMark: "𝔉𝔒𝔎𝔖ℌ",
  whatsapp: "962787818180",
  whatsappDisplay: "+962 78 781 8180",
  defaultLang: "ar",
  year: "2027"
};

window.FOKSH_APPS = [
  {
    id: "mishkal",
    span: "span-7",
    platform: "access",
    status: "إصدار مميّز",
    statusType: "ready",
    version: "v1.0",
    license: "تملّك / حسب الاتفاق",
    title: "مشكال (Mishkal)",
    summary: "نظام مطوّر بـ آكسيس مع 4 ثيمات ديناميكية ونافذة اختيار ثيمات مرئية عصرية.",
    cover: "assets/cover-mishkal.jpg",
    downloadUrl: "",
    demoNote: "يمكن إضافة بيانات الدخول التجريبية أو تعليمات التشغيل هنا عند رفع النسخة.",
    specs: {
      os: "Windows 10 / 11",
      runtime: "Microsoft Access أو Access Runtime",
      fileType: ".accdb / .accde",
      size: "— أضف الحجم بعد التصدير",
      updated: "2026"
    },
    features: [
      "4 ثيمات ديناميكية مدمجة مع محرّك ألوان وتخطيط متكامل",
      "نافذة اختيار ثيمات مرئية ببطاقات معاينة مصغّرة",
      "مزامنة فورية بين شاشة الثيمات وإعدادات النظام",
      "واجهة تشغيل مرتّبة وسهلة الاستخدام"
    ],
    walkthrough: [
      {
        num: "01",
        title: "شاشة البداية والتشغيل السريع",
        desc: "واجهة تشغيل مرتّبة تقود المستخدم مباشرةً إلى الشاشة الرئيسية دون تعقيد.",
        points: ["تنظيم واضح للقوائم والأوامر", "مظهر متناسق مع الثيم المختار"]
      },
      {
        num: "02",
        title: "محرّك الثيمات الديناميكي ومعرض المعاينة",
        desc: "اختيار بصري فوري بين 4 ثيمات وحفظ الاختيار تلقائياً داخل الإعدادات.",
        points: ["4 بطاقات معاينة مرئية واضحة", "تطبيق فوري وتوحيد ألوان النوافذ"]
      }
    ],
    gallery: [
      { src: "assets/cover-mishkal.jpg", caption: "تصوّر بصري — استبدله بلقطات شاشة فعلية من مشكال لاحقاً" }
    ],
    whatsappMessage: "السلام عليكم، أرغب بالاستفسار عن تطبيق مشكال من موقع Foksh."
  },
  {
    id: "windows-template",
    span: "span-5",
    platform: "windows",
    status: "قريباً",
    statusType: "soon",
    version: "قريباً",
    license: "مجاني / مدفوع",
    title: "تطبيقات ويندوز",
    summary: "مساحة مخصصة لعرض برامج الكمبيوتر بروابط تحميل مباشرة وتفاصيل التشغيل.",
    cover: "assets/cover-windows.jpg",
    downloadUrl: "",
    demoNote: "استبدل هذه الخانة في ملف data/apps.js باسم تطبيقك الفعلي ومتطلباته.",
    specs: {
      os: "Windows 10 / 11 (64-bit)",
      runtime: "مثبّت EXE أو نسخة محمولة",
      fileType: ".exe / .zip",
      size: "—",
      updated: "قريباً"
    },
    features: [
      "رابط تحميل مباشر سريع ومنظم",
      "متطلبات تشغيل واضحة قبل التحميل",
      "معرض صور وشرح لأهم المزايا",
      "زر طلب سريع عبر واتساب"
    ],
    walkthrough: [
      {
        num: "01",
        title: "جاهز لإضافة شرح تطبيقك",
        desc: "عدّل بيانات التطبيق في data/apps.js لإضافة أي عدد من الأقسام والصور.",
        points: ["إضافة مرنة للمزايا", "معرض صور مكبّرة"]
      }
    ],
    gallery: [
      { src: "assets/cover-windows.jpg", caption: "غلاف استعراضي لقسم تطبيقات ويندوز" }
    ],
    whatsappMessage: "السلام عليكم، أرغب بالاستفسار عن تطبيقات ويندوز القادمة عبر Foksh."
  },
  {
    id: "android-template",
    span: "span-6",
    platform: "android",
    status: "قريباً",
    statusType: "soon",
    version: "قريباً",
    license: "APK / Google Play",
    title: "تطبيقات أندرويد",
    summary: "عرض احترافي لتطبيقات الأندرويد مع رابط التحميل وحجم التطبيق والإصدار المدعوم.",
    cover: "assets/cover-android.jpg",
    downloadUrl: "",
    demoNote: "أضف رابط متجر Google Play أو رابط ملف APK هنا عند الجاهزية.",
    specs: {
      os: "Android 8.0 فأحدث",
      runtime: "تطبيق أندرويد",
      fileType: ".apk",
      size: "—",
      updated: "قريباً"
    },
    features: [
      "تحديد واضح لإصدار Android المدعوم",
      "دعم روابط Google Play أو APK مباشر",
      "معرض صور بتكبير كامل",
      "تواصل مباشر للدعم والاستفسار"
    ],
    walkthrough: [
      {
        num: "01",
        title: "جاهز لإضافة لقطات التطبيق",
        desc: "أضف اسم تطبيقك وصوره في data/apps.js ليظهر تلقائياً في مستعرض أندرويد.",
        points: ["متجاوب مع الهاتف والكمبيوتر", "تصفية فورية لقسم أندرويد"]
      }
    ],
    gallery: [
      { src: "assets/cover-android.jpg", caption: "غلاف استعراضي لقسم تطبيقات أندرويد" }
    ],
    whatsappMessage: "السلام عليكم، أرغب بالاستفسار عن تطبيقات أندرويد القادمة عبر Foksh."
  },
  {
    id: "custom-development",
    span: "span-6",
    platform: "custom",
    status: "متاح الآن",
    statusType: "ready",
    version: "حسب المشروع",
    license: "تطوير مخصص",
    title: "برمجة نظام خاص حسب الطلب",
    summary: "تطوير حلول عملية مخصصة على آكسيس أو ويندوز أو أندرويد بتصميم عصري ومريح.",
    cover: "assets/cover-custom.jpg",
    downloadUrl: "",
    demoNote: "تواصل عبر واتساب بوصف مختصر للفكرة لنحدد المنصة الأنسب والمدة.",
    specs: {
      os: "آكسيس · ويندوز · أندرويد",
      runtime: "حسب طبيعة المشروع",
      fileType: "نسخة جاهزة للتشغيل",
      size: "حسب المتطلبات",
      updated: "2026"
    },
    features: [
      "اختيار المنصة الأنسب قبل بدء البرمجة",
      "واجهات عربية عصرية مريحة للمستخدم",
      "تسليم منظم مع شرح واضح للاستخدام",
      "دعم وتطوير مستقبلي مرن"
    ],
    walkthrough: [
      {
        num: "01",
        title: "تحديد الفكرة والمنصة",
        desc: "تحليل الاحتياج اليومي والميزانية والمنصة الأنسب للتنفيذ.",
        points: ["تواصل مباشر عبر واتساب", "خطة تنفيذ واضحة"]
      },
      {
        num: "02",
        title: "البناء والتسليم",
        desc: "تطوير تدريجي مع معاينة النسخ التجريبية وتسليم نسخة مستقرة.",
        points: ["شرح استخدام واضح", "قابلية للتوسع لاحقاً"]
      }
    ],
    gallery: [
      { src: "assets/cover-custom.jpg", caption: "خدمة التطوير المخصص عبر Foksh" }
    ],
    whatsappMessage: "السلام عليكم، أرغب بطلب تطوير تطبيق خاص عبر Foksh."
  }
];
