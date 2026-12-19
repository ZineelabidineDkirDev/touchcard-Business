// Textes de la page d'accueil (maquette validée), en français, anglais et arabe.
export type LandingLocale = "fr" | "en" | "ar";

const fr = {
  nav: { solutions: "Solutions", how: "Fonctionnement", platform: "Plateforme", pricing: "Tarifs", faq: "FAQ" },
  login: "Connexion", becomeClient: "Devenir client", mySpace: "Mon espace", openMenu: "Ouvrir le menu", closeMenu: "Fermer le menu", language: "Changer de langue", mainNav: "Navigation principale",
  hero: {
    badge: "Cartes NFC professionnelles et espace client", badgeNew: "Nouveau",
    titleA: "Une carte.", titleB: "Tout votre réseau.",
    desc: "Bien plus qu’une carte de visite. Créez votre identité digitale, partagez-la par NFC ou QR code, développez vos contacts et fidélisez vos clients depuis une seule plateforme.",
    demo: "Voir la démo",
    proofs: ["Aucune application à installer", "NFC, QR code et lien", "Livraison au Maroc"],
    cardNfc: "CARTE NFC", cardName: "Salma Bennani", cardYour: "Votre nom",
    chipTitle: "Contact enregistré", chipDesc: "Nouveau prospect ajouté au CRM",
  },
  usage: { lead: "Pensé pour les professionnels qui rencontrent du monde :", items: ["Commerciaux & agences", "Cabinets & professions de santé", "Commerces & restaurants", "Entreprises & équipes"] },
  how: {
    title: "De la rencontre à la connexion, en trois gestes.",
    intro: "Un geste. Une connexion. Une relation qui continue. Votre carte fait le travail, votre espace garde la trace de chaque échange.",
    steps: [
      { title: "Créez votre carte", desc: "Ajoutez votre identité, vos coordonnées, vos liens et vos services professionnels." },
      { title: "Partagez en un geste", desc: "Approchez la carte d’un téléphone, montrez votre QR code ou envoyez votre lien." },
      { title: "Transformez les échanges", desc: "Retrouvez vos contacts, suivez les interactions et relancez au bon moment." },
    ],
  },
  solutions: {
    title: "Tout ce qu’il faut pour transformer une rencontre en client.",
    intro: "Six modules réunis dans un seul espace. Activez ceux dont votre activité a besoin.",
    nfcTitle: "Cartes NFC & QR", nfcDesc: "Partagez vos coordonnées en un geste. Une carte, un scan, et votre contact est enregistré.",
    nfcTags: ["Profil personnalisable", "QR unique", "Puce NFC"], tap: "Tap & connect",
    modules: [
      { abbr: "CRM", title: "CRM & prospects", desc: "Centralisez les contacts collectés, qualifiez vos prospects et gardez le fil de chaque opportunité.", detail: "Contacts · Pipeline · Suivi" },
      { abbr: "KPI", title: "Analyses", desc: "Suivez les vues, les scans et les clics pour mesurer l’impact de votre présence.", detail: "Statistiques · Rapports" },
      { abbr: "RDV", title: "Rendez-vous & agenda", desc: "Vos clients réservent un créneau depuis votre carte. Vous confirmez en un geste depuis votre calendrier.", detail: "Créneaux · Calendrier" },
      { abbr: "CAT", title: "Prestations & tarifs", desc: "Présentez vos services, vos prix et vos photos directement sur votre carte.", detail: "Catalogue · Photos" },
      { abbr: "DEV", title: "Commandes & devis", desc: "Recevez les commandes et les demandes de devis de vos clients, puis suivez-les depuis votre espace.", detail: "Demandes · Suivi" },
    ],
  },
  platform: {
    title: "Votre profil côté client. Votre tableau de bord côté pro.",
    intro: "Le destinataire ouvre votre profil dans son navigateur, sans application. Vous suivez les vues, les scans et les nouveaux contacts depuis votre espace.",
    points: [
      { title: "Un profil qui se met à jour", desc: "Changez de numéro ou de poste : la carte reste la même." },
      { title: "Contacts centralisés", desc: "Chaque échange arrive dans votre CRM, prêt à être suivi." },
      { title: "Des chiffres lisibles", desc: "Vues, scans et clics, semaine après semaine." },
    ],
    phoneJob: "Directrice commerciale · Atlas Conseil", save: "Enregistrer le contact",
    actions: [["Appeler", "+212 6…"], ["WhatsApp", "Message"], ["E-mail", "Écrire"], ["Avis Google", "Noter"]],
    views: "Vues du profil", days: "7 jours", newContacts: "Nouveaux contacts", week: "+12 cette semaine", sample: "Chiffres d’exemple.",
  },
  pricing: {
    title: "Choisissez la carte qui vous ressemble.",
    intro: "La carte se paie une fois, profil digital inclus. Pour E-Business et Personnalisée, l’espace business est inclus la 1re année, puis {renewal} par an.",
    compare: "Comparer les offres", ttc: "Prix TTC, hors livraison.", popular: "Populaire", choose: "Choisir",
    included: "Inclus", notIncluded: "Non inclus",
    plans: [
      { name: "Contact", tagline: "L’essentiel pour partager vos coordonnées" },
      { name: "Avis Google", tagline: "Plus d’avis clients en un geste" },
      { name: "E-Business", tagline: "Carte et services digitaux réunis" },
      { name: "Personnalisée", tagline: "Votre logo, votre design, votre service" },
    ],
    rows: ["Profil digital & coordonnées", "Partage NFC, QR code et lien", "Accès direct à votre page Google", "Services et liens professionnels", "Contacts centralisés (CRM)", "Statistiques des interactions", "Logo et design personnalisés"],
    note: "Les tarifs concernent les modèles de cartes NFC. Les options de personnalisation et la livraison sont confirmées avant la validation de la commande.",
    stars: "5 étoiles",
  },
  ebiz: {
    title: "Tous les services de l’espace E-Business",
    intro: "Avec la carte E-Business, votre espace s’adapte à votre métier. Choisissez le service qui vous correspond lors de votre demande.",
    cta: "Choisir E-Business",
    items: ["Commerce & vente de produits", "Beauté & bien-être", "Éducation & formation", "Profil professionnel & portfolio", "Prestations & devis", "Boutique en ligne & commandes", "Rendez-vous & réservations", "Restaurant & café", "Immobilier & visites", "Hébergement & chambres", "Clinique vétérinaire", "Cabinet médical", "Artisan & dépannage", "Photographe & vidéaste", "Pâtisserie & gâteaux", "Artiste", "Musicien, chanteur & DJ", "Artisanat d’art & fait main", "Location de voitures", "Salle de sport & abonnements", "École & centre de formation"],
  },
  faq: {
    title: "Vos questions, nos réponses.", intro: "Une question qui n’est pas ici ? Notre équipe vous répond.", contact: "Nous contacter",
    items: [
      ["Qu’est-ce qu’une carte de visite digitale ?", "C’est un profil professionnel en ligne qui rassemble vos coordonnées, vos liens et vos informations. Vous le partagez par QR code, lien ou carte NFC."],
      ["Le destinataire doit-il installer une application ?", "Non. Le profil s’ouvre dans le navigateur du téléphone, sans application à installer."],
      ["Puis-je commander plusieurs cartes ?", "Oui. Vous pouvez commander jusqu’à 10 cartes avec le même profil, à +{extra} par carte supplémentaire. La gestion de plusieurs collaborateurs avec des profils différents arrive bientôt."],
      ["Puis-je modifier mes informations après création ?", "Oui. Vos informations se gèrent depuis votre espace et se mettent à jour sans changer de carte."],
      ["Les cartes NFC sont-elles incluses ?", "Chaque offre comprend le modèle de carte et les fonctionnalités indiquées dans les tarifs. Les options et la livraison sont confirmées avant la commande."],
      ["Quels sont les tarifs ?", "{contact} pour Contact, {review} pour Avis Google, {business} pour E-Business et {custom} pour Personnalisée, hors livraison et options. Pour E-Business et Personnalisée, l’espace business est inclus la 1re année, puis {renewal} par an. Besoin de plusieurs cartes avec le même profil ? +{extra} par carte supplémentaire, jusqu’à 10."],
    ] as [string, string][],
  },
  cta: { title: "Votre prochain contact commence ici.", desc: "Une identité qui vous ressemble. Un partage sans friction. Des relations professionnelles qui durent.", pricing: "Voir les tarifs" },
  footer: {
    desc: "La plateforme qui connecte votre identité professionnelle, vos contacts et votre relation client.",
    platform: "Plateforme", resources: "Ressources", contact: "Contact", profileDash: "Profil & tableau de bord", country: "Maroc", whatsapp: "WhatsApp",
    rights: "Tous droits réservés.",
  },
};

export type LandingCopy = typeof fr;

const en: LandingCopy = {
  nav: { solutions: "Solutions", how: "How it works", platform: "Platform", pricing: "Pricing", faq: "FAQ" },
  login: "Log in", becomeClient: "Become a client", mySpace: "My workspace", openMenu: "Open menu", closeMenu: "Close menu", language: "Change language", mainNav: "Main navigation",
  hero: {
    badge: "Professional NFC cards and client workspace", badgeNew: "New",
    titleA: "One card.", titleB: "Your whole network.",
    desc: "Much more than a business card. Create your digital identity, share it by NFC or QR code, grow your contacts and keep your clients coming back, all from one platform.",
    demo: "See the demo",
    proofs: ["No app to install", "NFC, QR code and link", "Delivery in Morocco"],
    cardNfc: "NFC CARD", cardName: "Salma Bennani", cardYour: "Your name",
    chipTitle: "Contact saved", chipDesc: "New lead added to the CRM",
  },
  usage: { lead: "Built for professionals who meet people:", items: ["Sales teams & agencies", "Clinics & healthcare professionals", "Shops & restaurants", "Companies & teams"] },
  how: {
    title: "From meeting to connection, in three steps.",
    intro: "One tap. One connection. A relationship that continues. Your card does the work, your workspace keeps track of every exchange.",
    steps: [
      { title: "Create your card", desc: "Add your identity, contact details, links and professional services." },
      { title: "Share in one tap", desc: "Hold the card near a phone, show your QR code or send your link." },
      { title: "Turn exchanges into business", desc: "Find your contacts, track interactions and follow up at the right time." },
    ],
  },
  solutions: {
    title: "Everything you need to turn a meeting into a client.",
    intro: "Six modules in a single workspace. Turn on the ones your business needs.",
    nfcTitle: "NFC & QR cards", nfcDesc: "Share your details in one tap. One card, one scan, and your contact is saved.",
    nfcTags: ["Customizable profile", "Unique QR", "NFC chip"], tap: "Tap & connect",
    modules: [
      { abbr: "CRM", title: "CRM & leads", desc: "Centralize collected contacts, qualify your leads and keep track of every opportunity.", detail: "Contacts · Pipeline · Follow-up" },
      { abbr: "KPI", title: "Analytics", desc: "Track views, scans and clicks to measure the impact of your presence.", detail: "Statistics · Reports" },
      { abbr: "RDV", title: "Bookings & calendar", desc: "Clients book a slot from your card. You confirm it in one tap from your calendar.", detail: "Slots · Calendar" },
      { abbr: "CAT", title: "Services & prices", desc: "Show your services, prices and photos right on your card.", detail: "Catalog · Photos" },
      { abbr: "DEV", title: "Orders & quotes", desc: "Receive your clients’ orders and quote requests, then track them from your workspace.", detail: "Requests · Follow-up" },
    ],
  },
  platform: {
    title: "Your profile for clients. Your dashboard for you.",
    intro: "The recipient opens your profile in their browser, with no app. You track views, scans and new contacts from your workspace.",
    points: [
      { title: "A profile that stays up to date", desc: "New number or new job: the card stays the same." },
      { title: "Centralized contacts", desc: "Every exchange lands in your CRM, ready to follow up." },
      { title: "Clear numbers", desc: "Views, scans and clicks, week after week." },
    ],
    phoneJob: "Sales director · Atlas Conseil", save: "Save contact",
    actions: [["Call", "+212 6…"], ["WhatsApp", "Message"], ["E-mail", "Write"], ["Google review", "Rate"]],
    views: "Profile views", days: "7 days", newContacts: "New contacts", week: "+12 this week", sample: "Sample figures.",
  },
  pricing: {
    title: "Choose the card that fits you.",
    intro: "Each card is paid once, digital profile included. For E-Business and Custom, the business space is included the first year, then {renewal} per year.",
    compare: "Compare plans", ttc: "Prices incl. tax, excluding delivery.", popular: "Popular", choose: "Choose",
    included: "Included", notIncluded: "Not included",
    plans: [
      { name: "Contact", tagline: "The essentials to share your details" },
      { name: "Google Review", tagline: "More client reviews in one tap" },
      { name: "E-Business", tagline: "Card and digital services together" },
      { name: "Custom", tagline: "Your logo, your design, your service" },
    ],
    rows: ["Digital profile & contact details", "Sharing by NFC, QR code and link", "Direct access to your Google page", "Professional services and links", "Centralized contacts (CRM)", "Interaction statistics", "Custom logo and design"],
    note: "Prices apply to NFC card models. Customization options and delivery are confirmed before the order is approved.",
    stars: "5 stars",
  },
  ebiz: {
    title: "Every service in the E-Business space",
    intro: "With the E-Business card, your space adapts to your trade. Pick the service that fits you when you send your request.",
    cta: "Choose E-Business",
    items: ["Retail & product sales", "Beauty & wellness", "Education & training", "Professional profile & portfolio", "Services & quotes", "Online shop & orders", "Appointments & bookings", "Restaurant & café", "Real estate & viewings", "Accommodation & rooms", "Veterinary clinic", "Medical practice", "Tradesman & repairs", "Photographer & videographer", "Pastry & cakes", "Artist", "Musician, singer & DJ", "Arts & handicrafts", "Car rental", "Gym & memberships", "School & training centre"],
  },
  faq: {
    title: "Your questions, our answers.", intro: "Can’t find your question? Our team will answer.", contact: "Contact us",
    items: [
      ["What is a digital business card?", "It is an online professional profile that brings together your contact details, links and information. You share it by QR code, link or NFC card."],
      ["Does the recipient need to install an app?", "No. The profile opens in the phone’s browser, with no app to install."],
      ["Can I order several cards?", "Yes. You can order up to 10 cards with the same profile, at +{extra} per extra card. Managing several colleagues with different profiles is coming soon."],
      ["Can I edit my information later?", "Yes. You manage your information from your workspace and it updates without changing cards."],
      ["Are NFC cards included?", "Each plan includes the card model and the features shown in the pricing. Options and delivery are confirmed before ordering."],
      ["How much does it cost?", "{contact} for Contact, {review} for Google Review, {business} for E-Business and {custom} for Custom, excluding delivery and options. For E-Business and Custom, the business space is included the first year, then {renewal} per year. Need several cards with the same profile? +{extra} per extra card, up to 10."],
    ],
  },
  cta: { title: "Your next contact starts here.", desc: "An identity that looks like you. Effortless sharing. Professional relationships that last.", pricing: "See pricing" },
  footer: {
    desc: "The platform that connects your professional identity, your contacts and your client relationships.",
    platform: "Platform", resources: "Resources", contact: "Contact", profileDash: "Profile & dashboard", country: "Morocco", whatsapp: "WhatsApp",
    rights: "All rights reserved.",
  },
};

const ar: LandingCopy = {
  nav: { solutions: "الحلول", how: "طريقة العمل", platform: "المنصة", pricing: "الأسعار", faq: "الأسئلة الشائعة" },
  login: "تسجيل الدخول", becomeClient: "كن عميلاً", mySpace: "مساحتي", openMenu: "فتح القائمة", closeMenu: "إغلاق القائمة", language: "تغيير اللغة", mainNav: "التنقل الرئيسي",
  hero: {
    badge: "بطاقات NFC مهنية ومساحة للعملاء", badgeNew: "جديد",
    titleA: "بطاقة واحدة.", titleB: "كل شبكتك.",
    desc: "أكثر من مجرد بطاقة أعمال. أنشئ هويتك الرقمية وشاركها عبر NFC أو رمز QR، ونمِّ جهات اتصالك وحافظ على ولاء عملائك من منصة واحدة.",
    demo: "شاهد العرض",
    proofs: ["لا حاجة لتثبيت تطبيق", "NFC ورمز QR ورابط", "التوصيل داخل المغرب"],
    cardNfc: "بطاقة NFC", cardName: "سلمى بناني", cardYour: "اسمك",
    chipTitle: "تم حفظ جهة الاتصال", chipDesc: "عميل محتمل جديد في نظام CRM",
  },
  usage: { lead: "صُممت للمهنيين الذين يلتقون بالناس:", items: ["المندوبون التجاريون والوكالات", "العيادات والمهن الصحية", "المتاجر والمطاعم", "الشركات والفرق"] },
  how: {
    title: "من اللقاء إلى التواصل، في ثلاث خطوات.",
    intro: "لمسة واحدة. تواصل واحد. علاقة تستمر. بطاقتك تقوم بالعمل، ومساحتك تحتفظ بأثر كل تواصل.",
    steps: [
      { title: "أنشئ بطاقتك", desc: "أضف هويتك وبيانات الاتصال وروابطك وخدماتك المهنية." },
      { title: "شارك بلمسة واحدة", desc: "قرّب البطاقة من الهاتف أو اعرض رمز QR أو أرسل رابطك." },
      { title: "حوّل التواصل إلى فرص", desc: "اعثر على جهات اتصالك وتابع التفاعلات وتواصل في الوقت المناسب." },
    ],
  },
  solutions: {
    title: "كل ما تحتاجه لتحويل لقاء إلى عميل.",
    intro: "ست وحدات في مساحة واحدة. فعّل ما يحتاجه نشاطك.",
    nfcTitle: "بطاقات NFC و QR", nfcDesc: "شارك بياناتك بلمسة واحدة. بطاقة، مسح، وتُحفظ جهة الاتصال.",
    nfcTags: ["ملف قابل للتخصيص", "رمز QR فريد", "شريحة NFC"], tap: "Tap & connect",
    modules: [
      { abbr: "CRM", title: "إدارة العملاء المحتملين", desc: "اجمع جهات الاتصال في مكان واحد وصنّف العملاء المحتملين وتابع كل فرصة.", detail: "جهات الاتصال · المتابعة" },
      { abbr: "KPI", title: "التحليلات", desc: "تابع المشاهدات وعمليات المسح والنقرات لقياس أثر حضورك.", detail: "إحصائيات · تقارير" },
      { abbr: "RDV", title: "المواعيد والأجندة", desc: "يحجز عملاؤك موعداً من بطاقتك، وتؤكده أنت بلمسة من التقويم.", detail: "مواعيد · تقويم" },
      { abbr: "CAT", title: "الخدمات والأسعار", desc: "اعرض خدماتك وأسعارك وصورك مباشرة على بطاقتك.", detail: "كتالوج · صور" },
      { abbr: "DEV", title: "الطلبات وعروض الأسعار", desc: "استقبل طلبات عملائك وطلبات عروض الأسعار وتابعها من مساحتك.", detail: "طلبات · متابعة" },
    ],
  },
  platform: {
    title: "ملفك لعملائك. ولوحة التحكم لك.",
    intro: "يفتح المستلم ملفك في المتصفح دون تطبيق. وتتابع أنت المشاهدات وعمليات المسح وجهات الاتصال الجديدة من مساحتك.",
    points: [
      { title: "ملف يتحدّث باستمرار", desc: "غيّرت رقمك أو منصبك؟ البطاقة تبقى نفسها." },
      { title: "جهات اتصال في مكان واحد", desc: "كل تواصل يصل إلى نظام CRM جاهزاً للمتابعة." },
      { title: "أرقام واضحة", desc: "المشاهدات والمسح والنقرات أسبوعاً بعد أسبوع." },
    ],
    phoneJob: "مديرة تجارية · Atlas Conseil", save: "حفظ جهة الاتصال",
    actions: [["اتصال", "‎+212 6…"], ["واتساب", "رسالة"], ["البريد", "كتابة"], ["تقييم Google", "تقييم"]],
    views: "مشاهدات الملف", days: "7 أيام", newContacts: "جهات اتصال جديدة", week: "+12 هذا الأسبوع", sample: "أرقام توضيحية.",
  },
  pricing: {
    title: "اختر البطاقة التي تشبهك.",
    intro: "دفعة واحدة لكل بطاقة. الملف الرقمي ومساحة العميل مشمولان.",
    compare: "قارن العروض", ttc: "الأسعار شاملة الضريبة، دون التوصيل.", popular: "الأكثر طلباً", choose: "اختيار",
    included: "مشمول", notIncluded: "غير مشمول",
    plans: [
      { name: "Contact", tagline: "الأساسيات لمشاركة بياناتك" },
      { name: "تقييمات Google", tagline: "تقييمات أكثر بلمسة واحدة" },
      { name: "E-Business", tagline: "البطاقة والخدمات الرقمية معاً" },
      { name: "مخصصة", tagline: "شعارك وتصميمك وخدمتك" },
    ],
    rows: ["الملف الرقمي وبيانات الاتصال", "المشاركة عبر NFC ورمز QR والرابط", "وصول مباشر إلى صفحتك على Google", "الخدمات والروابط المهنية", "جهات اتصال مركزية (CRM)", "إحصائيات التفاعل", "شعار وتصميم مخصصان"],
    note: "تخص الأسعار نماذج بطاقات NFC. يتم تأكيد خيارات التخصيص والتوصيل قبل اعتماد الطلب.",
    stars: "5 نجوم",
  },
  ebiz: {
    title: "كل خدمات مساحة E-Business",
    intro: "مع بطاقة E-Business تتكيف مساحتك مع مهنتك. اختر الخدمة المناسبة لك عند إرسال طلبك.",
    cta: "اختيار E-Business",
    items: ["التجارة وبيع المنتجات", "التجميل والعناية", "التعليم والتكوين", "الملف المهني والأعمال", "الخدمات وعروض الأسعار", "متجر إلكتروني وطلبات", "المواعيد والحجوزات", "مطعم ومقهى", "العقار والزيارات", "الإيواء والغرف", "عيادة بيطرية", "عيادة طبية", "حرفي وإصلاحات", "مصور وفيديو", "حلويات وكعك", "فنان", "موسيقي ومغني و DJ", "الصناعة التقليدية", "كراء السيارات", "قاعة رياضة واشتراكات", "مدرسة ومركز تكوين"],
  },
  faq: {
    title: "أسئلتكم، وأجوبتنا.", intro: "لم تجد سؤالك؟ فريقنا يجيبك.", contact: "اتصل بنا",
    items: [
      ["ما هي بطاقة الأعمال الرقمية؟", "هي ملف مهني على الإنترنت يجمع بيانات الاتصال والروابط والمعلومات. تشاركه عبر رمز QR أو رابط أو بطاقة NFC."],
      ["هل يحتاج المستلم إلى تثبيت تطبيق؟", "لا. يُفتح الملف في متصفح الهاتف دون أي تطبيق."],
      ["هل يمكنني طلب عدة بطاقات؟", "نعم. يمكنك طلب حتى 10 بطاقات بنفس الملف، بـ +{extra} لكل بطاقة إضافية. إدارة عدة زملاء بملفات مختلفة قريباً."],
      ["هل يمكنني تعديل معلوماتي لاحقاً؟", "نعم. تدير معلوماتك من مساحتك وتتحدث دون تغيير البطاقة."],
      ["هل بطاقات NFC مشمولة؟", "كل عرض يشمل نموذج البطاقة والميزات المذكورة في الأسعار. يتم تأكيد الخيارات والتوصيل قبل الطلب."],
      ["ما هي الأسعار؟", "{contact} لـ Contact، و{review} لتقييمات Google، و{business} لـ E-Business، و{custom} للبطاقة المخصصة، دون التوصيل والخيارات. تحتاج عدة بطاقات بنفس الملف؟ +{extra} لكل بطاقة إضافية، حتى 10."],
    ],
  },
  cta: { title: "جهة اتصالك القادمة تبدأ من هنا.", desc: "هوية تشبهك. مشاركة بلا عناء. علاقات مهنية تدوم.", pricing: "عرض الأسعار" },
  footer: {
    desc: "المنصة التي تربط هويتك المهنية وجهات اتصالك وعلاقتك بعملائك.",
    platform: "المنصة", resources: "موارد", contact: "اتصال", profileDash: "الملف ولوحة التحكم", country: "المغرب", whatsapp: "واتساب",
    rights: "جميع الحقوق محفوظة.",
  },
};

export const LANDING_COPY: Record<LandingLocale, LandingCopy> = { fr, en, ar };
/** Ordre des offres dans le tableau des tarifs (clés de CARD_PRICES). */
export const PLAN_KEYS = ["contact", "google-review", "e-business", "service"] as const;
/** Inclusion par offre (Contact, Avis Google, E-Business, Personnalisée), dans l'ordre des lignes du tableau. */
export const PLAN_MATRIX = [[1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]];
