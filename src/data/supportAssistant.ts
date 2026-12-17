import { LanguageCode } from '../types';

export interface SupportChatMessage {
  id: string;
  sender: 'user' | 'support';
  senderLabel?: string;
  text: string;
  createdAt: string;
  actionType?: 'telegram' | 'whatsapp' | 'subscription';
  isAuto?: boolean;
}

export interface SupportFaqItem {
  id: string;
  tag: string;
  question: string;
  answer: string;
}

export interface SupportLocaleStrings {
  greetingWithName: (name: string) => string;
  greetingGuest: string;
  inputPlaceholder: string;
  sendBtn: string;
  viewPlansBtn: string;
  faqSectionTitle: string;
  defaultAutoReply: string;
  faqs: SupportFaqItem[];
  whatsappUrl: string;
  proCodeWhatsappUrl: string;
}

export const TELEGRAM_DIRECT_URL = 'https://t.me/VIPViralBoostPro';
export const WHATSAPP_DIRECT_URL =
  'https://api.whatsapp.com/send?text=%E0%A6%86%E0%A6%B8%E0%A6%B8%E0%A6%BE%E0%A6%B2%E0%A6%BE%E0%A6%AE%E0%A7%81%20%E0%A6%86%E0%A6%B2%E0%A6%BE%E0%A6%87%E0%A6%95%E0%A7%81%E0%A6%AE%2C%20ViralBoost%20Pro%20%E0%A6%B8%E0%A6%BE%E0%A6%AA%E0%A7%8B%E0%A6%B0%E0%A7%8D%E0%A6%9F%20%E0%A6%AA%E0%A7%8D%E0%A6%B0%E0%A7%9F%E0%A7%8B%E0%A6%9C%E0%A6%A8%E0%A5%A4';

export const SUPPORT_FAQS: SupportFaqItem[] = [
  {
    id: 'faq_refund',
    tag: '১০০% নিশ্চয়তা',
    question: 'কোনো কারণে সাবস্ক্রিপশন না পেলে কি টাকা ফেরত পাব?',
    answer:
      'অবশ্যই! যদি কোনো কারণে পেমেন্ট করার পর আপনার সাবস্ক্রিপশন না পেয়ে থাকেন, তাহলে যাচাই সাপেক্ষে আপনার সম্পূর্ণ টাকা ১০০% ফেরত দেওয়া হবে। প্রয়োজনে সরাসরি WhatsApp অথবা Telegram-এ মেসেজ করুন।',
  },
  {
    id: 'faq_subscription',
    tag: 'সাবস্ক্রিপশন সুবিধা',
    question: 'সাবস্ক্রিপশন নিলে কী কী সুবিধা পাবেন?',
    answer:
      '১ বছরের সাবস্ক্রিপশন নিলেই পুরো বছর আনলিমিটেড বুস্ট করতে পারবেন। প্রতিদিন ৩০টি ভিডিও বুস্ট করার সুযোগ পাবেন, আলাদা করে কোনো প্যাকেজ কিনতে হবে না—সবগুলোই ১০০% রিয়েল লাইক ও ভিউ।',
  },
  {
    id: 'faq_business',
    tag: 'প্রমোশন ব্যবসা',
    question: 'প্রমোশন নিয়ে যারা ব্যবসা করেন তারা কি এটি ব্যবহার করেন?',
    answer:
      'ইতোমধ্যেই অনেকেই এই অ্যাপটি ব্যবহার করছেন—বিশেষ করে যারা প্রমোশন নিয়ে ব্যবসা করেন, তারা এই অ্যাপের কার্যকারিতা ও সুবিধা সম্পর্কে ভালোভাবেই জানেন। তাই সঠিক নিয়মে আবেদন করে সুবিধা উপভোগ করুন।',
  },
  {
    id: 'faq_account',
    tag: 'অ্যাকাউন্ট ও গাইড',
    question: 'কিভাবে অ্যাকাউন্ট খুলবেন ও ব্যবহার শিখবেন?',
    answer:
      'হোয়াটসঅ্যাপ অথবা টেলিগ্রাম চ্যানেলে দেওয়া ভিডিওগুলো মনোযোগ দিয়ে সম্পূর্ণ দেখুন—তাহলেই সহজেই বুঝতে পারবেন। মনে রাখবেন, সবকিছু হাতে-কলমে শেখানো সম্ভব নয়—কিছু বিষয় নিজে থেকেও বুঝে শিখতে হয়।',
  },
  {
    id: 'faq_pro_code',
    tag: 'VIP Pro ও সাপোর্ট',
    question: 'পেমেন্ট করার পর কীভাবে VIP Pro চালু হবে?',
    answer:
      'পেমেন্ট আবেদন সফলভাবে জমা দেওয়ার পর Support Team আপনার পেমেন্ট তথ্য যাচাই করবে। যাচাই সম্পন্ন হলে আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে VIP Pro সক্রিয় হয়ে যাবে।',
  },
];

export const QUICK_SUPPORT_CHIPS: string[] = SUPPORT_FAQS.map((faq) => faq.question);

const SUPPORT_TRANSLATIONS: Record<LanguageCode, SupportLocaleStrings> = {
  BN: {
    greetingWithName: (name) =>
      `আসসালামু আলাইকুম ${name}! ViralBoost Pro সাপোর্ট টিমে স্বাগতম। আপনার যেকোনো প্রশ্ন এখানে লিখুন অথবা Telegram ও WhatsApp-এ সরাসরি মেসেজ করুন।`,
    greetingGuest:
      'আসসালামু আলাইকুম! ViralBoost Pro সাপোর্ট টিমে স্বাগতম। আপনার যেকোনো প্রশ্ন এখানে লিখুন অথবা Telegram ও WhatsApp-এ সরাসরি মেসেজ করুন।',
    inputPlaceholder: 'যেকোনো প্রশ্ন লিখুন...',
    sendBtn: 'পাঠান',
    viewPlansBtn: 'প্ল্যান দেখুন',
    faqSectionTitle: 'সাবস্ক্রিপশন ও অ্যাপ সম্পর্কিত প্রশ্নোত্তর',
    defaultAutoReply:
      'আপনার যেকোনো প্রশ্ন বা প্রয়োজনে দ্রুত সমাধান পেতে আমাদের Telegram অথবা WhatsApp-এ সরাসরি মেসেজ করুন। আমাদের সাপোর্ট টিম আপনাকে সহযোগিতা করবে।',
    faqs: SUPPORT_FAQS,
    whatsappUrl: WHATSAPP_DIRECT_URL,
    proCodeWhatsappUrl: WHATSAPP_DIRECT_URL,
  },
  EN: {
    greetingWithName: (name) =>
      `Hello ${name}! Welcome to ViralBoost Pro Support Team. Type any question below or message us directly on Telegram & WhatsApp.`,
    greetingGuest:
      'Hello! Welcome to ViralBoost Pro Support Team. Type any question below or message us directly on Telegram & WhatsApp.',
    inputPlaceholder: 'Type any question...',
    sendBtn: 'Send',
    viewPlansBtn: 'View Plans',
    faqSectionTitle: 'Subscription & App FAQs',
    defaultAutoReply:
      'For fast assistance with any question or request, please message us directly on Telegram or WhatsApp. Our support team will gladly help you.',
    faqs: [
      {
        id: 'faq_refund',
        tag: '100% Guarantee',
        question: 'Will I get a refund if I do not receive my subscription?',
        answer:
          'Yes! If your subscription is not activated after payment for any reason, we guarantee a 100% refund upon verification. Contact us directly via WhatsApp or Telegram anytime.',
      },
      {
        id: 'faq_subscription',
        tag: 'VIP Benefits',
        question: 'What benefits do I get with a VIP subscription?',
        answer:
          'A 1-year VIP subscription unlocks unlimited boosts all year round—up to 30 video boosts every day without paying per package, delivering 100% real likes and views.',
      },
      {
        id: 'faq_business',
        tag: 'Agency & Business',
        question: 'Do promotion agencies and resellers use this app?',
        answer:
          'Many creators and promotion businesses already rely on ViralBoost Pro daily. Apply through the official steps to unlock full promotion tools for yourself and clients.',
      },
      {
        id: 'faq_account',
        tag: 'Account & Guide',
        question: 'How do I create an account and learn how to use it?',
        answer:
          'Watch the step-by-step video guides inside our Telegram channel or WhatsApp support carefully—everything is quick to learn once you review the walkthrough.',
      },
      {
        id: 'faq_pro_code',
        tag: 'VIP Pro & Support',
        question: 'How will VIP Pro be activated after payment?',
        answer:
          'After you submit your payment application, our Support Team will verify your payment details. Once verified, VIP Pro will be automatically activated on your account.',
      },
    ],
    whatsappUrl: 'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
    proCodeWhatsappUrl:
      'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
  },
  HI: {
    greetingWithName: (name) =>
      `नमस्ते ${name}! ViralBoost Pro सपोर्ट टीम में आपका स्वागत है। अपना प्रश्न नीचे लिखें या Telegram और WhatsApp पर सीधे संदेश भेजें।`,
    greetingGuest:
      'नमस्ते! ViralBoost Pro सपोर्ट टीम में आपका स्वागत है। अपना प्रश्न नीचे लिखें या Telegram और WhatsApp पर सीधे संदेश भेजें।',
    inputPlaceholder: 'कोई भी प्रश्न लिखें...',
    sendBtn: 'भेजें',
    viewPlansBtn: 'प्लान देखें',
    faqSectionTitle: 'सब्सक्रिप्शन व ऐप से जुड़े प्रश्नोत्तर',
    defaultAutoReply:
      'किसी भी प्रश्न या त्वरित सहायता के लिए कृपया हमें Telegram या WhatsApp पर सीधे मैसेज करें। हमारी सपोर्ट टीम आपकी मदद करेगी।',
    faqs: [
      {
        id: 'faq_refund',
        tag: '100% गारंटी',
        question: 'पेमेंट के बाद सब्सक्रिप्शन न मिलने पर क्या रिफंड मिलेगा?',
        answer:
          'बिल्कुल! यदि किसी कारणवश भुगतान के बाद सब्सक्रिप्शन सक्रिय नहीं होता है, तो जाँच के बाद आपका 100% पैसा वापस कर दिया जाएगा। WhatsApp या Telegram पर संपर्क करें।',
      },
      {
        id: 'faq_subscription',
        tag: 'VIP लाभ',
        question: 'VIP सब्सक्रिप्शन लेने पर क्या-क्या सुविधाएँ मिलेंगी?',
        answer:
          '1 वर्ष का VIP सब्सक्रिप्शन लेने पर पूरे साल अनलिमिटेड बूस्ट, रोज़ाना 30 वीडियो ऑर्डर और बिना अलग पैकेज खरीदे 100% असली लाइक व व्यू मिलते हैं।',
      },
      {
        id: 'faq_business',
        tag: 'प्रमोशन बिज़नेस',
        question: 'क्या प्रमोशन बिज़नेस करने वाले लोग इसका उपयोग करते हैं?',
        answer:
          'जी हाँ, कई क्रिएटर्स और प्रमोशन एजेंसी इस ऐप का नियमित उपयोग करती हैं। सही प्रक्रिया से आवेदन करके आप भी सभी सुविधाओं का लाभ उठा सकते हैं।',
      },
      {
        id: 'faq_account',
        tag: 'अकाउंट गाइड',
        question: 'अकाउंट कैसे बनाएं और ऐप चलाना कैसे सीखें?',
        answer:
          'हमारे Telegram चैनल और WhatsApp पर दिए गए गाइड वीडियो ध्यान से देखें—कुछ ही मिनटों में आप सभी फीचर्स आसानी से समझ जाएंगे।',
      },
      {
        id: 'faq_pro_code',
        tag: 'VIP Pro व सपोर्ट',
        question: 'पेमेंट करने के बाद VIP Pro कैसे चालू होगा?',
        answer:
          'पेमेंट आवेदन सफलतापूर्वक जमा करने के बाद Support Team आपकी पेमेंट जानकारी की जांच करेगी। जांच पूरी होते ही आपके अकाउंट में अपने-आप VIP Pro सक्रिय हो जाएगा।',
      },
    ],
    whatsappUrl: 'https://api.whatsapp.com/send?text=Namaste%2C%20I%20need%20ViralBoost%20Pro%20support.',
    proCodeWhatsappUrl:
      'https://api.whatsapp.com/send?text=Namaste%2C%20I%20need%20ViralBoost%20Pro%20support.',
  },
  MY: {
    greetingWithName: (name) =>
      `မင်္ဂလာပါ ${name}! ViralBoost Pro Support Team မှ ကြိုဆိုပါတယ်။ မေးမြန်းလိုသည်များကို ရေးသားနိုင်သလို Telegram နှင့် WhatsApp မှလည်း တိုက်ရိုက် ဆက်သွယ်နိုင်ပါတယ်။`,
    greetingGuest:
      'မင်္ဂလာပါ! ViralBoost Pro Support Team မှ ကြိုဆိုပါတယ်။ မေးမြန်းလိုသည်များကို ရေးသားနိုင်သလို Telegram နှင့် WhatsApp မှလည်း တိုက်ရိုက် ဆက်သွယ်နိုင်ပါတယ်။',
    inputPlaceholder: 'မေးမြန်းလိုသည်ကို ရေးပါ...',
    sendBtn: 'ပို့မည်',
    viewPlansBtn: 'Plan များကြည့်မည်',
    faqSectionTitle: 'Subscription နှင့် App ဆိုင်ရာ အမေးအဖြေများ',
    defaultAutoReply:
      'မည်သည့်မေးခွန်းအတွက်မဆို အမြန်ဆုံး အကူအညီရယူရန် Telegram သို့မဟုတ် WhatsApp မှတစ်ဆင့် တိုက်ရိုက် မက်ဆေ့ချ်ပို့ပါ။ ကျွန်ုပ်တို့၏ Support Team မှ ကူညီပေးပါမည်။',
    faqs: [
      {
        id: 'faq_refund',
        tag: '၁၀၀% အာမခံ',
        question: 'ငွေပေးချေပြီး Subscription မရပါက ငွေပြန်ရနိုင်ပါသလား?',
        answer:
          'ဟုတ်ကဲ့! ငွေပေးချေပြီးနောက် Subscription မရရှိပါက စစ်ဆေးပြီး သင့်ငွေကို ၁၀၀% အပြည့်အဝ ပြန်အမ်းပေးပါမည်။ WhatsApp သို့မဟုတ် Telegram မှ ဆက်သွယ်နိုင်ပါသည်။',
      },
      {
        id: 'faq_subscription',
        tag: 'VIP အကျိုး',
        question: 'VIP Subscription ယူလျှင် မည်သည့်အကျိုးကျေးဇူးများ ရမည်နည်း?',
        answer:
          '၁ နှစ် VIP Subscription ဖြင့် တစ်နှစ်ပတ်လုံး အကန့်အသတ်မရှိ Boost လုပ်နိုင်ပြီး နေ့စဉ် ဗီဒီယို ၃၀ အထိ ပက်ကေ့ဂျ်ထပ်ဝယ်စရာမလိုဘဲ အသုံးပြုနိုင်ပါသည်။',
      },
      {
        id: 'faq_business',
        tag: 'စီးပွားရေးလုပ်ငန်း',
        question: 'Promotion ဝန်ဆောင်မှုလုပ်သူများ ဤ App ကို အသုံးပြုကြပါသလား?',
        answer:
          'ဟုတ်ကဲ့၊ Promotion လုပ်ငန်းလုပ်ကိုင်သူအများအပြား ဤ App ကို နေ့စဉ် အသုံးပြုနေကြပါသည်။ နည်းလမ်းမှန်ကန်စွာ လျှောက်ထားပြီး အသုံးပြုနိုင်ပါသည်။',
      },
      {
        id: 'faq_account',
        tag: 'အကောင့်လမ်းညွှန်',
        question: 'အကောင့်ဖွင့်နည်းနှင့် အသုံးပြုနည်းကို မည်သို့လေ့လာရမည်နည်း?',
        answer:
          'ကျွန်ုပ်တို့၏ Telegram Channel သို့မဟုတ် WhatsApp တွင် ပေးထားသော ဗီဒီယိုလမ်းညွှန်များကို ဂရုတစိုက် ကြည့်ရှုပါက အလွယ်တကူ နားလည်အသုံးပြုနိုင်ပါမည်။',
      },
      {
        id: 'faq_pro_code',
        tag: 'VIP Pro နှင့် Support',
        question: 'ငွေပေးချေပြီးနောက် VIP Pro မည်သို့ဖွင့်မည်နည်း?',
        answer:
          'ငွေပေးချေမှုလျှောက်လွှာ တင်သွင်းပြီးနောက် Support Team မှ သင့်ငွေပေးချေမှုအချက်အလက်ကို စစ်ဆေးပါမည်။ စစ်ဆေးပြီးသည်နှင့် သင့်အကောင့်တွင် VIP Pro အလိုအလျောက် ပွင့်သွားပါမည်။',
      },
    ],
    whatsappUrl: 'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
    proCodeWhatsappUrl:
      'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
  },
  AR: {
    greetingWithName: (name) =>
      `مرحباً ${name}! أهلاً بك في فريق دعم ViralBoost Pro. اكتب سؤالك هنا أو راسلنا مباشرة عبر Telegram وWhatsApp.`,
    greetingGuest:
      'مرحباً! أهلاً بك في فريق دعم ViralBoost Pro. اكتب سؤالك هنا أو راسلنا مباشرة عبر Telegram وWhatsApp.',
    inputPlaceholder: 'اكتب أي سؤال هنا...',
    sendBtn: 'إرسال',
    viewPlansBtn: 'عرض الخطط',
    faqSectionTitle: 'الأسئلة الشائعة حول الاشتراك والتطبيق',
    defaultAutoReply:
      'للحصول على مساعدة سريعة حول أي استفسار، تواصل معنا مباشرة عبر Telegram أو WhatsApp وسيتولى فريق الدعم خدمتك فوراً.',
    faqs: [
      {
        id: 'faq_refund',
        tag: 'ضمان 100%',
        question: 'هل أسترد أموالي إذا لم يتم تفعيل الاشتراك بعد الدفع؟',
        answer:
          'بالتأكيد! إذا لم تحصل على الاشتراك لأي سبب بعد إرسال الدفع، نضمن لك استرداد المبلغ بالكامل 100% بعد المراجعة. راسلنا عبر WhatsApp أو Telegram.',
      },
      {
        id: 'faq_subscription',
        tag: 'مزايا VIP',
        question: 'ما هي المزايا التي أحصل عليها عند الاشتراك في VIP؟',
        answer:
          'اشتراك VIP السنوي يمنحك ترويجاً غير محدود طوال العام حتى 30 فيديو يومياً دون الحاجة لشراء باقات منفصلة مع مشاهدات وإعجابات حقيقية.',
      },
      {
        id: 'faq_business',
        tag: 'أعمال الترويج',
        question: 'هل يستخدم أصحاب خدمات الترويج هذا التطبيق؟',
        answer:
          'نعم، يعتمد الكثير من صناع المحتوى وأصحاب مشاريع الترويج على التطبيق يومياً. قدّم طلبك بالطريقة الصحيحة واستفد من جميع الميزات.',
      },
      {
        id: 'faq_account',
        tag: 'الدليل والحساب',
        question: 'كيف أنشئ حساباً وأتعلم طريقة استخدام التطبيق؟',
        answer:
          'شاهد شروحات الفيديو المنشورة في قناة Telegram أو عبر WhatsApp بتركيز لتفهم كل الخطوات بسهولة وسرعة.',
      },
      {
        id: 'faq_pro_code',
        tag: 'VIP Pro والدعم',
        question: 'كيف سيتم تفعيل VIP Pro بعد الدفع؟',
        answer:
          'بعد إرسال طلب الدفع بنجاح، سيقوم فريق Support Team بالتحقق من بيانات الدفع الخاصة بك. وبمجرد اكتمال التحقق، سيتم تفعيل VIP Pro تلقائيًا في حسابك.',
      },
    ],
    whatsappUrl: 'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
    proCodeWhatsappUrl:
      'https://api.whatsapp.com/send?text=Hello%2C%20I%20need%20ViralBoost%20Pro%20support.',
  },
  MS: {
    greetingWithName: (name) =>
      `Hai ${name}! Selamat datang ke Pasukan Sokongan ViralBoost Pro. Tulis soalan anda di bawah atau mesej kami terus di Telegram & WhatsApp.`,
    greetingGuest:
      'Hai! Selamat datang ke Pasukan Sokongan ViralBoost Pro. Tulis soalan anda di bawah atau mesej kami terus di Telegram & WhatsApp.',
    inputPlaceholder: 'Tulis sebarang soalan...',
    sendBtn: 'Hantar',
    viewPlansBtn: 'Lihat Pelan',
    faqSectionTitle: 'Soalan Lazim Langganan & Aplikasi',
    defaultAutoReply:
      'Untuk bantuan pantas bagi sebarang soalan, sila mesej kami terus di Telegram atau WhatsApp. Pasukan sokongan kami sedia membantu anda.',
    faqs: [
      {
        id: 'faq_refund',
        tag: 'Jaminan 100%',
        question: 'Adakah wang saya dipulangkan jika langganan tidak diterima?',
        answer:
          'Ya! Jika langganan anda tidak diaktifkan selepas pembayaran atas sebarang sebab, kami menjamin pulangan wang 100% selepas semakan. Hubungi WhatsApp atau Telegram kami.',
      },
      {
        id: 'faq_subscription',
        tag: 'Manfaat VIP',
        question: 'Apakah kelebihan apabila melanggan pelan VIP?',
        answer:
          'Langganan VIP 1 tahun membuka boost tanpa had sepanjang tahun—sehingga 30 video sehari tanpa perlu membeli pakej berasingan dengan tontonan dan suka sebenar.',
      },
      {
        id: 'faq_business',
        tag: 'Perniagaan Promosi',
        question: 'Adakah agensi dan peniaga promosi menggunakan aplikasi ini?',
        answer:
          'Ramai pencipta dan perniagaan promosi menggunakan ViralBoost Pro setiap hari. Mohon mengikut langkah rasmi untuk menikmati semua kemudahan promosi.',
      },
      {
        id: 'faq_account',
        tag: 'Akaun & Panduan',
        question: 'Bagaimana cara membuka akaun dan belajar menggunakannya?',
        answer:
          'Tonton video panduan yang disediakan di saluran Telegram atau WhatsApp kami dengan teliti untuk memahami cara penggunaan dengan mudah.',
      },
      {
        id: 'faq_pro_code',
        tag: 'VIP Pro & Sokongan',
        question: 'Bagaimana VIP Pro akan diaktifkan selepas pembayaran?',
        answer:
          'Selepas permohonan pembayaran berjaya dihantar, Support Team akan menyemak maklumat pembayaran anda. Setelah disahkan, VIP Pro akan diaktifkan secara automatik pada akaun anda.',
      },
    ],
    whatsappUrl: 'https://api.whatsapp.com/send?text=Hai%2C%20saya%20perlukan%20sokongan%20ViralBoost%20Pro.',
    proCodeWhatsappUrl:
      'https://api.whatsapp.com/send?text=Hai%2C%20saya%20perlukan%20sokongan%20ViralBoost%20Pro.',
  },
};

export function getSupportLocaleStrings(lang: LanguageCode = 'BN'): SupportLocaleStrings {
  return SUPPORT_TRANSLATIONS[lang] || SUPPORT_TRANSLATIONS.EN;
}

export function matchSupportFaqQuestion(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  for (const l of Object.keys(SUPPORT_TRANSLATIONS) as LanguageCode[]) {
    const found = SUPPORT_TRANSLATIONS[l].faqs.find((f) => f.question.trim() === trimmed);
    if (found) return found.id;
  }
  return null;
}

export function generateSupportAutoReply(
  rawInput: string,
  _userName?: string,
  lang: LanguageCode = 'BN',
): { text: string; actionType?: SupportChatMessage['actionType'] } {
  const localeStrings = getSupportLocaleStrings(lang);
  const matchedFaqId = matchSupportFaqQuestion(rawInput);

  if (matchedFaqId) {
    const targetFaq = localeStrings.faqs.find((f) => f.id === matchedFaqId);
    if (targetFaq) {
      return {
        text: targetFaq.answer,
        actionType: matchedFaqId === 'faq_subscription' ? 'subscription' : 'telegram',
      };
    }
  }

  return {
    text: localeStrings.defaultAutoReply,
    actionType: 'telegram',
  };
}

export function localizeSupportBotMessage(
  text: string,
  lang: LanguageCode,
  isAuto?: boolean,
): string {
  if (!isAuto) return text;
  if (lang === 'BN' || !/[\u0980-\u09FF]/.test(text)) return text;
  const target = getSupportLocaleStrings(lang);
  const trimmed = text.trim();

  for (const l of Object.keys(SUPPORT_TRANSLATIONS) as LanguageCode[]) {
    const matchedFaq = SUPPORT_TRANSLATIONS[l].faqs.find((f) => f.answer.trim() === trimmed);
    if (matchedFaq) {
      const localized = target.faqs.find((f) => f.id === matchedFaq.id);
      if (localized) return localized.answer;
    }
  }

  return target.defaultAutoReply;
}
