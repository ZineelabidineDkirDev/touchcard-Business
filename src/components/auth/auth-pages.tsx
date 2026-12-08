"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { signIn, signOut, updatePassword, type AuthState } from "@/app/actions/auth";
import { useI18n } from "@/i18n/provider";
import { EASE } from "@/components/ui/motion";
import { SUPPORT_EMAIL as DEFAULT_SUPPORT_EMAIL, WHATSAPP_NUMBER } from "@/lib/contact";

type L = "fr" | "en" | "ar";
const LOGO = "/brand/touchcard-mark.svg";
const LOGO_DARK = "/brand/touchcard-mark-dark.svg";
const PRICES: Record<string, string> = { contact: "149 DH", "google-review": "199 DH", "e-business": "399 DH", service: "499 DH" };
const CARD_NAMES: Record<string, string> = { contact: "E-Contact", "google-review": "Avis Google", "e-business": "E-Business", service: "Personnalisée" };

/* ------------------------------------------------------------------ */
/* Textes (FR / EN / AR)                                               */
/* ------------------------------------------------------------------ */
const COPY = {
  fr: {
    back: "Retour à l’accueil", language: "Changer de langue", email: "Adresse e-mail", emailPh: "vous@exemple.com",
    password: "Mot de passe", passwordPh: "8 caractères minimum", show: "Afficher le mot de passe", hide: "Masquer le mot de passe",
    wait: "Patientez…", backLogin: "Retour à la connexion", or: "ou", sample: "Chiffres d’exemple.",
    login: {
      titleA: "Bon retour", titleB: "parmi nous.", intro: "Connectez-vous pour gérer votre carte, vos contacts et vos statistiques.",
      forgot: "Mot de passe oublié ?", submit: "Se connecter", request: "Pas encore client ? Faire une demande",
      registered: "Compte créé. Vérifiez votre e-mail si une confirmation est demandée.",
      updated: "Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.",
      chip: "Espace client sécurisé", aside: "Votre carte, vos contacts et vos chiffres, réunis au même endroit.",
      views: "Vues du profil · 7 jours", contacts: "3 nouveaux contacts", since: "depuis votre dernière visite", yourName: "Votre nom",
    },
    activation: {
      title: "Activez votre compte", hello: (n: string) => `Bonjour ${n}, choisissez un mot de passe pour accéder à votre espace TouchCard.`, helloAnon: "Choisissez un mot de passe pour accéder à votre espace TouchCard.",
      newPw: "Mot de passe", resetPw: "Nouveau mot de passe", confirm: "Confirmer le mot de passe", confirmPh: "Répétez le mot de passe",
      rules: ["8 caractères minimum", "Un chiffre", "Les deux mots de passe sont identiques"],
      strength: "Force", levels: ["—", "Faible", "Moyen", "Bon", "Excellent"],
      error: "Vérifiez que le mot de passe respecte les règles et que les deux saisies sont identiques.",
      submit: "Activer mon compte", already: "Déjà activé\u00a0?", signIn: "Se connecter",
      sideChip: "Demande validée", sideTitle: "Votre espace est prêt.", sideText: "Il ne reste qu’à choisir votre mot de passe pour activer votre compte.",
      sideSteps: ["Demande envoyée", "Espace configuré par TouchCard", "Activez votre compte"],
      doneTitle: "Mot de passe enregistré.", doneText: "Utilisez-le désormais pour vous connecter à votre espace TouchCard Business.", doneBtn: "Continuer",
      footer: "Page d’activation personnelle. Ne partagez jamais votre mot de passe.",
    },
    forgot: {
      kicker: "Sécurité du compte", titleA: "Mot de passe", titleB: "oublié ?",
      intro: "Pour votre sécurité, la récupération du compte est traitée directement par l’équipe TouchCard.",
      how: "Comment ça marche", steps: ["Écrivez-nous sur WhatsApp depuis le numéro indiqué dans votre demande.", "Communiquez l’adresse e-mail de votre compte.", "Après vérification, vous recevez un mot de passe provisoire.", "À la connexion suivante, vous choisissez un nouveau mot de passe."],
      wa: "Contacter l’équipe sur WhatsApp", waMsg: "Bonjour TouchCard, j’ai oublié le mot de passe de mon espace client. E-mail du compte : ",
      orMail: "Ou écrivez-nous par e-mail", gmail: "Gmail", outlook: "Outlook", otherMail: "Autre application e-mail",
      mailSubject: "Mot de passe oublié — espace TouchCard Business",
      chip: "Récupération vérifiée", aside: "Nous vérifions votre identité avant de vous redonner l’accès à votre espace.",
    },
    reset: {
      kicker: "Sécurité du compte", titleA: "Nouveau", titleB: "mot de passe.",
      intro: "Choisissez un mot de passe d’au moins 8 caractères.", submit: "Enregistrer le nouveau mot de passe",
    },
    pending: {
      logout: "Se déconnecter", kicker: "Votre demande",
      titleA: "Votre espace se prépare,", titleCorrection: "Une précision est nécessaire,",
      intro: "Votre demande est bien reçue. Réglez votre carte sur WhatsApp : dès confirmation du paiement, l’équipe TouchCard valide votre demande et crée votre espace.",
      introPaid: "Paiement reçu, merci ! L’équipe TouchCard valide votre demande et crée votre espace dans l’heure.",
      introApproved: "Votre demande est validée. Votre espace client est en cours de création et s’ouvrira automatiquement.",
      introCorrection: "Notre équipe a besoin d’une précision pour poursuivre l’étude de votre demande. Consultez le message ci-dessous et répondez-nous sur WhatsApp.",
      note: "Message de l’équipe TouchCard", reqNo: "N° de demande", card: "Carte",
      steps: [["Demande envoyée", "Reçue par notre équipe"], ["Paiement sur WhatsApp", "Confirmé par notre équipe"], ["Validation TouchCard", "Vérification de la demande"], ["Création de votre espace", "1 heure maximum"], ["Ouverture de votre espace", "Accès à votre tableau de bord"]],
      done: "Terminé", current: "En cours", next: "À venir",
      delayKicker: "Création de votre espace", delay: "1 heure maximum", delayText: "Votre espace est généré automatiquement dans l’heure qui suit la validation.",
      delayCorrection: "Le traitement reprend dès réception de votre réponse.",
      payTitle: "Paiement pas encore fait ?", payText: "Envoyez-nous un message : notre équipe vous confirme le montant et la façon de régler.",
      pay: "Payer via WhatsApp", reply: "Répondre sur WhatsApp",
      refresh: "Cette page se met à jour toute seule toutes les 30 secondes.", thanks: "Merci pour votre confiance !",
      blockedTitle: "Demande non validée", blockedText: "Votre demande a été refusée ou annulée. Pour toute précision, contactez l’équipe TouchCard.",
      contact: "Contacter l’équipe",
      waMsg: (ref: string, card: string, name: string) => `Bonjour TouchCard, je souhaite finaliser le paiement de ma demande ${ref}${card ? ` (${card})` : ""}. Nom : ${name}.`,
      waReply: (ref: string) => `Bonjour TouchCard, je réponds à votre demande de précision pour ma demande ${ref} : `,
    },
  },
  en: {
    back: "Back to home", language: "Change language", email: "Email address", emailPh: "you@example.com",
    password: "Password", passwordPh: "At least 8 characters", show: "Show password", hide: "Hide password",
    wait: "Please wait…", backLogin: "Back to login", or: "or", sample: "Sample figures.",
    login: {
      titleA: "Welcome", titleB: "back.", intro: "Log in to manage your card, your contacts and your statistics.",
      forgot: "Forgot password?", submit: "Log in", request: "Not a client yet? Send a request",
      registered: "Account created. Check your email if confirmation is required.",
      updated: "Your password has been changed. You can now log in.",
      chip: "Secure client workspace", aside: "Your card, your contacts and your numbers, all in one place.",
      views: "Profile views · 7 days", contacts: "3 new contacts", since: "since your last visit", yourName: "Your name",
    },
    activation: {
      title: "Activate your account", hello: (n: string) => `Hello ${n}, choose a password to access your TouchCard workspace.`, helloAnon: "Choose a password to access your TouchCard workspace.",
      newPw: "Password", resetPw: "New password", confirm: "Confirm password", confirmPh: "Repeat the password",
      rules: ["At least 8 characters", "One number", "Both passwords match"],
      strength: "Strength", levels: ["—", "Weak", "Fair", "Good", "Excellent"],
      error: "Check that the password follows the rules and that both entries match.",
      submit: "Activate my account", already: "Already activated?", signIn: "Log in",
      sideChip: "Request approved", sideTitle: "Your workspace is ready.", sideText: "All that's left is to choose your password to activate your account.",
      sideSteps: ["Request sent", "Workspace set up by TouchCard", "Activate your account"],
      doneTitle: "Password saved.", doneText: "Use it from now on to sign in to your TouchCard Business workspace.", doneBtn: "Continue",
      footer: "Personal activation page. Never share your password.",
    },
    forgot: {
      kicker: "Account security", titleA: "Forgot your", titleB: "password?",
      intro: "For your security, account recovery is handled directly by the TouchCard team.",
      how: "How it works", steps: ["Message us on WhatsApp from the number in your request.", "Tell us the email address of your account.", "After verification, you receive a temporary password.", "At your next login, you choose a new password."],
      wa: "Contact the team on WhatsApp", waMsg: "Hello TouchCard, I forgot the password of my client workspace. Account email: ",
      orMail: "Or email us", gmail: "Gmail", outlook: "Outlook", otherMail: "Other email app",
      mailSubject: "Forgot password — TouchCard Business workspace",
      chip: "Verified recovery", aside: "We verify your identity before giving you access to your workspace again.",
    },
    reset: {
      kicker: "Account security", titleA: "New", titleB: "password.",
      intro: "Choose a password of at least 8 characters.", submit: "Save the new password",
    },
    pending: {
      logout: "Log out", kicker: "Your request",
      titleA: "Your workspace is on its way,", titleCorrection: "We need one detail,",
      intro: "Your request is received. Pay for your card on WhatsApp: once payment is confirmed, the TouchCard team approves your request and creates your workspace.",
      introPaid: "Payment received, thank you! The TouchCard team approves your request and creates your workspace within the hour.",
      introApproved: "Your request is approved. Your client workspace is being created and will open automatically.",
      introCorrection: "Our team needs one detail to continue reviewing your request. Read the message below and reply on WhatsApp.",
      note: "Message from the TouchCard team", reqNo: "Request no.", card: "Card",
      steps: [["Request sent", "Received by our team"], ["Payment on WhatsApp", "Confirmed by our team"], ["TouchCard approval", "Request review"], ["Workspace creation", "1 hour maximum"], ["Your workspace opens", "Access to your dashboard"]],
      done: "Done", current: "In progress", next: "Upcoming",
      delayKicker: "Workspace creation", delay: "1 hour maximum", delayText: "Your workspace is generated automatically within an hour of approval.",
      delayCorrection: "Processing resumes as soon as we receive your answer.",
      payTitle: "Not paid yet?", payText: "Send us a message: our team confirms the amount and how to pay.",
      pay: "Pay via WhatsApp", reply: "Reply on WhatsApp",
      refresh: "This page refreshes by itself every 30 seconds.", thanks: "Thank you for your trust!",
      blockedTitle: "Request not approved", blockedText: "Your request was declined or cancelled. For more information, contact the TouchCard team.",
      contact: "Contact the team",
      waMsg: (ref: string, card: string, name: string) => `Hello TouchCard, I would like to complete the payment for my request ${ref}${card ? ` (${card})` : ""}. Name: ${name}.`,
      waReply: (ref: string) => `Hello TouchCard, here is the detail you asked for regarding my request ${ref}: `,
    },
  },
  ar: {
    back: "العودة إلى الرئيسية", language: "تغيير اللغة", email: "البريد الإلكتروني", emailPh: "you@example.com",
    password: "كلمة المرور", passwordPh: "8 أحرف على الأقل", show: "إظهار كلمة المرور", hide: "إخفاء كلمة المرور",
    wait: "يرجى الانتظار…", backLogin: "العودة إلى تسجيل الدخول", or: "أو", sample: "أرقام توضيحية.",
    login: {
      titleA: "مرحباً", titleB: "بعودتك.", intro: "سجّل الدخول لإدارة بطاقتك وجهات اتصالك وإحصائياتك.",
      forgot: "نسيت كلمة المرور؟", submit: "تسجيل الدخول", request: "لست عميلاً بعد؟ قدّم طلباً",
      registered: "تم إنشاء الحساب. تحقق من بريدك الإلكتروني إذا طُلب التأكيد.",
      updated: "تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.",
      chip: "مساحة عميل آمنة", aside: "بطاقتك وجهات اتصالك وأرقامك في مكان واحد.",
      views: "مشاهدات الملف · 7 أيام", contacts: "3 جهات اتصال جديدة", since: "منذ زيارتك الأخيرة", yourName: "اسمك",
    },
    activation: {
      title: "فعّل حسابك", hello: (n: string) => `مرحباً ${n}، اختر كلمة مرور للوصول إلى مساحتك على TouchCard.`, helloAnon: "اختر كلمة مرور للوصول إلى مساحتك على TouchCard.",
      newPw: "كلمة المرور", resetPw: "كلمة المرور الجديدة", confirm: "تأكيد كلمة المرور", confirmPh: "أعد كتابة كلمة المرور",
      rules: ["8 أحرف على الأقل", "رقم واحد", "كلمتا المرور متطابقتان"],
      strength: "القوة", levels: ["—", "ضعيفة", "متوسطة", "جيدة", "ممتازة"],
      error: "تحقق من أن كلمة المرور تحترم القواعد وأن الإدخالين متطابقان.",
      submit: "تفعيل حسابي", already: "تم التفعيل مسبقاً؟", signIn: "تسجيل الدخول",
      sideChip: "تمت الموافقة على الطلب", sideTitle: "مساحتك جاهزة.", sideText: "لم يتبقَّ سوى اختيار كلمة المرور لتفعيل حسابك.",
      sideSteps: ["تم إرسال الطلب", "جهّز TouchCard مساحتك", "فعّل حسابك"],
      doneTitle: "تم حفظ كلمة المرور.", doneText: "استخدمها من الآن لتسجيل الدخول إلى مساحتك على TouchCard Business.", doneBtn: "متابعة",
      footer: "صفحة تفعيل شخصية. لا تشارك كلمة مرورك أبداً.",
    },
    forgot: {
      kicker: "أمان الحساب", titleA: "نسيت", titleB: "كلمة المرور؟",
      intro: "لأمانك، يتولى فريق TouchCard استرجاع الحساب مباشرة.",
      how: "كيف يعمل ذلك", steps: ["راسلنا على واتساب من الرقم المذكور في طلبك.", "أرسل لنا البريد الإلكتروني لحسابك.", "بعد التحقق، تستلم كلمة مرور مؤقتة.", "عند الدخول التالي، تختار كلمة مرور جديدة."],
      wa: "تواصل مع الفريق على واتساب", waMsg: "مرحباً TouchCard، نسيت كلمة مرور مساحتي. البريد الإلكتروني للحساب: ",
      orMail: "أو راسلنا عبر البريد الإلكتروني", gmail: "Gmail", outlook: "Outlook", otherMail: "تطبيق بريد آخر",
      mailSubject: "نسيت كلمة المرور — مساحة TouchCard Business",
      chip: "استرجاع موثّق", aside: "نتحقق من هويتك قبل إعادة الوصول إلى مساحتك.",
    },
    reset: {
      kicker: "أمان الحساب", titleA: "كلمة مرور", titleB: "جديدة.",
      intro: "اختر كلمة مرور من 8 أحرف على الأقل.", submit: "حفظ كلمة المرور الجديدة",
    },
    pending: {
      logout: "تسجيل الخروج", kicker: "طلبك",
      titleA: "مساحتك قيد التجهيز،", titleCorrection: "نحتاج إلى توضيح،",
      intro: "تم استلام طلبك. ادفع ثمن بطاقتك عبر واتساب: بمجرد تأكيد الدفع، يوافق فريق TouchCard على طلبك وينشئ مساحتك.",
      introPaid: "تم استلام الدفع، شكراً! يوافق فريق TouchCard على طلبك وينشئ مساحتك خلال ساعة.",
      introApproved: "تمت الموافقة على طلبك. يتم إنشاء مساحتك وستُفتح تلقائياً.",
      introCorrection: "يحتاج فريقنا إلى توضيح لمتابعة دراسة طلبك. اطلع على الرسالة أدناه وأجبنا على واتساب.",
      note: "رسالة من فريق TouchCard", reqNo: "رقم الطلب", card: "بطاقة",
      steps: [["تم إرسال الطلب", "استلمه فريقنا"], ["الدفع عبر واتساب", "يؤكده فريقنا"], ["موافقة TouchCard", "مراجعة الطلب"], ["إنشاء مساحتك", "ساعة واحدة كحد أقصى"], ["فتح مساحتك", "الوصول إلى لوحة التحكم"]],
      done: "تم", current: "جارٍ", next: "لاحقاً",
      delayKicker: "إنشاء مساحتك", delay: "ساعة واحدة كحد أقصى", delayText: "تُنشأ مساحتك تلقائياً خلال ساعة من الموافقة.",
      delayCorrection: "تُستأنف المعالجة فور استلام ردك.",
      payTitle: "لم تدفع بعد؟", payText: "أرسل لنا رسالة: يؤكد لك فريقنا المبلغ وطريقة الدفع.",
      pay: "الدفع عبر واتساب", reply: "الرد على واتساب",
      refresh: "تتحدث هذه الصفحة تلقائياً كل 30 ثانية.", thanks: "شكراً لثقتك!",
      blockedTitle: "لم تتم الموافقة على الطلب", blockedText: "تم رفض طلبك أو إلغاؤه. لمزيد من المعلومات، تواصل مع فريق TouchCard.",
      contact: "تواصل مع الفريق",
      waMsg: (ref: string, card: string, name: string) => `مرحباً TouchCard، أود إتمام دفع طلبي ${ref}${card ? ` (${card})` : ""}. الاسم: ${name}.`,
      waReply: (ref: string) => `مرحباً TouchCard، هذا التوضيح المطلوب بخصوص طلبي ${ref}: `,
    },
  },
};

function useCopy() {
  const { locale, setLocale } = useI18n();
  const l = (["fr", "en", "ar"].includes(locale) ? locale : "fr") as L;
  return { c: COPY[l], locale: l, setLocale, dir: (l === "ar" ? "rtl" : "ltr") as "rtl" | "ltr" };
}

/* ------------------------------------------------------------------ */
/* Éléments communs                                                    */
/* ------------------------------------------------------------------ */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function I({ d, className = "h-4 w-4", children }: { d?: string; className?: string; children?: ReactNode }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>{d ? <path d={d} /> : children}</svg>;
}
const CHECK = "m5 12.5 4.5 4.5L19 7.5";
const ARROW = "M5 12h14m-6-6 6 6-6 6";
const field = "h-14 w-full rounded-2xl border-[1.5px] border-[#E3E1DA] bg-white px-[18px] text-base font-medium text-[#0A0703] outline-none transition-[border-color,box-shadow] placeholder:text-[#A19D94] focus:border-[#0A0703] focus:shadow-[0_0_0_4px_rgba(215,255,8,.55)]";
const btn = "inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-[transform,background-color,color] duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const btnInk = `${btn} h-14 bg-[#0A0703] px-7 text-base text-white hover:bg-[#2A241C]`;
const btnOutline = `${btn} h-14 border-[1.5px] border-[#0A0703] px-7 text-base text-[#0A0703] hover:bg-[#F4F3EE]`;
const btnMail = `${btn} h-14 gap-2.5 border-[1.5px] border-[#E2E0D8] bg-white px-4 text-base text-[#0A0703] hover:border-[#0A0703]`;
const btnWa = `${btn} h-14 bg-[#25D366] px-7 text-base text-white hover:bg-[#1EBE5D]`;

function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" /></svg>;
}

function Highlight({ children, delay = 0.3 }: { children: ReactNode; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-block px-[.12em]">
      <motion.span aria-hidden="true" className="absolute inset-0 origin-left rounded-[.14em] bg-[#D7FF08] rtl:origin-right" initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay, ease: EASE }} />
      <span className="relative">{children}</span>
    </span>
  );
}

function LangPills({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useCopy();
  return (
    <span className={`flex gap-2 ${className}`}>
      {(["fr", "en", "ar"] as const).map((l) => (
        <button key={l} type="button" onClick={() => setLocale(l)} aria-pressed={locale === l} className={`rounded-full px-2.5 py-1 text-[13px] font-semibold uppercase ${locale === l ? "bg-[#0A0703] text-[#D7FF08]" : "border border-[#ECEBE6] hover:bg-[#F4F3EE]"}`}>{l}</button>
      ))}
    </span>
  );
}

function Notice({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <motion.div role={tone === "error" ? "alert" : "status"} initial={{ opacity: 0, x: tone === "error" ? -6 : 0 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
      className={`rounded-[14px] border px-4 py-3 text-sm leading-[1.55] ${tone === "error" ? "border-[#F5C2B8] bg-[#FFF1EE] text-[#9A2A12]" : "border-[#C9EC00] bg-[#F6FFD0] font-medium text-[#0A0703]"}`}>
      {children}
    </motion.div>
  );
}

function PasswordField({ id, name, label, placeholder, autoComplete, value, onChange, extra }: { id: string; name: string; label: string; placeholder: string; autoComplete: string; value?: string; onChange?: (v: string) => void; extra?: ReactNode }) {
  const { c } = useCopy();
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3"><label htmlFor={id} className="text-[15px] font-semibold">{label}</label>{extra}</div>
      <div className="relative">
        <input id={id} name={name} type={show ? "text" : "password"} required minLength={8} autoComplete={autoComplete} placeholder={placeholder}
          {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : {})} className={`${field} pe-14`} dir="ltr" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? c.hide : c.show} aria-pressed={show}
          className="absolute end-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#6F6B63] transition-colors hover:bg-[#F4F3EE] hover:text-[#0A0703]">
          {show ? <I className="h-5 w-5"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.2 9.5 7-.4 1.1-1.3 2.4-2.6 3.6M6.2 6.2C3.9 7.6 2.8 9.7 2.5 12c.7 2.1 3.5 6 9.5 6 1 0 1.9-.1 2.7-.4" /></I>
            : <I className="h-5 w-5"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></I>}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mise en page « deux colonnes » (maquette Connexion)                  */
/* ------------------------------------------------------------------ */
type AsideVariant = "login" | "recovery";

function AuthShell({ children, aside }: { children: ReactNode; aside: AsideVariant }) {
  const { c, locale, setLocale, dir } = useCopy();
  const reduce = useReducedMotion();
  const next = (locale === "fr" ? "en" : locale === "en" ? "ar" : "fr") as L;
  return (
    <div dir={dir} className="flex min-h-screen bg-white text-[#0A0703]">
      <main className="flex min-h-screen flex-1 flex-col px-4 py-6 sm:px-[max(5vw,24px)] sm:py-7 lg:basis-1/2">
        <motion.div initial={reduce ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5" aria-label="TouchCard Business">
            <img src={LOGO} alt="" className="h-[38px] w-[38px]" />
            <span className="text-lg font-bold tracking-[-0.02em] sm:text-xl">TouchCard <span className="hidden font-medium text-[#6F6B63] sm:inline">Business</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="hidden items-center gap-2 text-sm font-medium text-[#5E5A52] hover:text-[#0135B4] md:inline-flex"><I d="M19 12H5m6 6-6-6 6-6" className="h-4 w-4 rtl:-scale-x-100" />{c.back}</Link>
            <button type="button" onClick={() => setLocale(next)} aria-label={c.language} className="h-[42px] rounded-full border border-[#ECEBE6] bg-white px-3.5 text-[13px] font-semibold uppercase hover:bg-[#F4F3EE]">{locale}</button>
          </div>
        </motion.div>
        <div className="flex flex-1 items-center justify-center py-10 sm:py-12">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#6F6B63]"><span>© 2026 TouchCard Business</span><LangPills /></div>
      </main>
      <AuthAside variant={aside} />
    </div>
  );
}

function AuthAside({ variant }: { variant: AsideVariant }) {
  const { c } = useCopy();
  const reduce = useReducedMotion();
  const float = (amp: number, dur: number, delay = 0) => (reduce ? undefined : { animate: { y: [0, amp, 0] }, transition: { duration: dur, repeat: Infinity, ease: "easeInOut" as const, delay } });
  const chip = variant === "login" ? c.login.chip : c.forgot.chip;
  const text = variant === "login" ? c.login.aside : c.forgot.aside;
  return (
    <aside className="relative m-4 hidden min-h-[calc(100vh-32px)] flex-1 flex-col justify-between overflow-hidden rounded-[36px] bg-[#0A0703] p-10 text-white lg:flex lg:basis-1/2 xl:p-12" aria-hidden="true">
      <motion.div className="absolute left-1/2 top-[44%] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D7FF08] xl:h-[620px] xl:w-[620px]"
        initial={reduce ? false : { scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: EASE }} />
      <div className="absolute -right-[120px] -top-[140px] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(1,53,180,.55),transparent_70%)]" />
      <div className="relative inline-flex items-center gap-2 self-start rounded-full bg-white/8 px-3.5 py-2 text-[13px] font-medium"><span className="h-2 w-2 rounded-full bg-[#D7FF08]" />{chip}</div>

      <div className="relative h-[420px]" dir="ltr">
        {/* carte noire */}
        <motion.div className="absolute left-[6%] top-[18%] w-[58%]" style={{ rotate: -10 }} initial={reduce ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: EASE }}>
          <motion.div {...float(-12, 7)} className="flex aspect-[1.586] flex-col justify-between rounded-[20px] bg-[linear-gradient(135deg,#1A1510,#050301)] p-[22px] shadow-[0_40px_60px_-24px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.1)]">
            <div className="flex items-center gap-2"><img src={LOGO_DARK} alt="" className="h-8 w-8" /><span className="text-sm font-semibold">TouchCard</span></div>
            <div className="text-xl font-semibold">{c.login.yourName}</div>
          </motion.div>
        </motion.div>

        {variant === "login" && <>
          <motion.div className="absolute right-[4%] top-[6%] w-1/2" style={{ rotate: 8 }} initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.35, ease: EASE }}>
            <motion.div {...float(10, 6.5)} className="rounded-[22px] bg-white p-5 text-[#0A0703] shadow-[0_30px_50px_-24px_rgba(0,0,0,.6)]">
              <div className="text-[13px] text-[#6F6B63]">{c.login.views}</div>
              <div className="mt-1 text-[30px] font-semibold tracking-[-0.03em]">1 284</div>
              <div className="mt-2.5 flex h-14 items-end gap-[5px]">
                {[35, 50, 42, 66, 58, 80, 100].map((h, i) => <motion.span key={i} className={`flex-1 origin-bottom rounded-[5px] ${i === 6 ? "bg-[#0A0703]" : "bg-[#ECEBE6]"}`} style={{ height: `${h}%` }} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: 0.6 + i * 0.05, ease: EASE }} />)}
              </div>
            </motion.div>
          </motion.div>
          <motion.div className="absolute bottom-[4%] right-[12%]" initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.9 }}>
            <motion.div {...float(8, 6, 1)} className="flex items-center gap-3 rounded-[18px] bg-white py-3 pe-[18px] ps-3 text-[#0A0703] shadow-[0_24px_40px_-20px_rgba(0,0,0,.6)]">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] text-white"><I className="h-5 w-5"><circle cx="9" cy="7" r="4" /><path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6" /></I></span>
              <span><span className="block text-sm font-semibold">{c.login.contacts}</span><span className="block text-xs text-[#6F6B63]">{c.login.since}</span></span>
            </motion.div>
          </motion.div>
        </>}

        {variant === "recovery" && (
          <motion.div className="absolute right-[10%] top-[8%]" initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.4 }}>
            <motion.div {...float(10, 6)} className="flex h-[150px] w-[150px] items-center justify-center rounded-[36px] bg-white text-[#0A0703] shadow-[0_30px_50px_-24px_rgba(0,0,0,.6)]">
              <I className="h-16 w-16"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /><circle cx="12" cy="15.5" r="1.4" /></I>
            </motion.div>
          </motion.div>
        )}
      </div>

      <div className="relative">
        <p className="max-w-[420px] text-[26px] font-semibold leading-[1.25] tracking-[-0.02em]">{text}</p>
        {variant === "login" && <p className="mt-2.5 text-[13px] text-white/55">{c.sample}</p>}
      </div>
    </aside>
  );
}

function Heading({ kicker, a, b, intro }: { kicker?: string; a: string; b: string; intro: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: EASE }}>
      {kicker && <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#F4F3EE] px-3 py-1.5 text-[13px] font-semibold"><span className="h-2 w-2 rounded-full bg-[#9BC200]" />{kicker}</p>}
      <h1 className="text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-[1.05] tracking-[-0.04em]">{a} <Highlight>{b}</Highlight></h1>
      <p className="mt-3.5 text-[17px] leading-[1.6] text-[#5E5A52]">{intro}</p>
    </motion.div>
  );
}

function Rise({ i, children, className = "" }: { i: number; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.16 + i * 0.08, ease: EASE }}>{children}</motion.div>;
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */
export function LoginView({ notice }: { notice?: "registered" | "password_updated" }) {
  const { c } = useCopy();
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  return (
    <AuthShell aside="login">
      <form action={action} className="flex flex-col gap-5">
        <Heading a={c.login.titleA} b={c.login.titleB} intro={c.login.intro} />
        {notice && <Notice tone="success">{notice === "registered" ? c.login.registered : c.login.updated}</Notice>}
        <Rise i={1}>
          <label htmlFor="l-email" className="mb-2 block text-[15px] font-semibold">{c.email}</label>
          <input id="l-email" name="email" type="email" required autoComplete="email" placeholder={c.emailPh} className={field} dir="ltr" />
        </Rise>
        <Rise i={2}>
          <PasswordField id="l-pass" name="password" label={c.password} placeholder={c.passwordPh} autoComplete="current-password"
            extra={<Link href="/forgot-password" className="text-sm font-medium text-[#0135B4] hover:underline">{c.login.forgot}</Link>} />
        </Rise>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        <Rise i={3} className="mt-1 flex flex-col gap-3">
          <button disabled={pending} className={btnInk}>
            {pending ? c.wait : c.login.submit}
            {pending ? <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-[#D7FF08]" /> : <I d={ARROW} className="h-[18px] w-[18px] rtl:-scale-x-100" />}
          </button>
          <div className="flex items-center gap-3 text-[13px] text-[#A19D94]"><span className="h-px flex-1 bg-[#ECEBE6]" />{c.or}<span className="h-px flex-1 bg-[#ECEBE6]" /></div>
          <Link href="/demande" className={btnOutline}>{c.login.request}</Link>
        </Rise>
      </form>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Activation du compte (première connexion) et nouveau mot de passe   */
/* ------------------------------------------------------------------ */
/* Jauge identique à la maquette : 4 critères, 4 barres */
function scoreOf(pw: string) {
  return [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
}
const BAR_COLORS = ["#E3E1DA", "#E8593C", "#F2B705", "#9BC200", "#0A0703"];

function NewPasswordForm({ mode, onDone }: { mode: "setup" | "update"; onDone?: () => void }) {
  const { c } = useCopy();
  const a = c.activation;
  const [state, action, pending] = useActionState<AuthState, FormData>(async (prev, fd) => {
    const result = await updatePassword(prev, fd);
    if (mode === "setup" && result.success) onDone?.();
    return result;
  }, {});
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState(false);
  const score = scoreOf(pw);
  const rules = [pw.length >= 8, /\d/.test(pw), pw.length > 0 && pw === confirm];
  return (
    <form noValidate action={action} onSubmit={(e) => { if (!rules.every(Boolean)) { e.preventDefault(); setLocalError(true); } }} className="flex flex-col gap-5">
      {mode === "setup" && <input type="hidden" name="clientSetup" value="1" />}
      <Rise i={2}>
        <PasswordField id="p-new" name="password" label={mode === "setup" ? a.newPw : a.resetPw} placeholder={c.passwordPh} autoComplete="new-password" value={pw} onChange={(v) => { setPw(v); setLocalError(false); }} />
        <div aria-hidden="true" className="mt-2.5 grid grid-cols-4 gap-1.5">
          {[0, 1, 2, 3].map((i) => <motion.span key={i} className="h-1.5 rounded-full" animate={{ backgroundColor: i < score ? BAR_COLORS[score] : "#ECEBE6" }} transition={{ duration: 0.3 }} />)}
        </div>
        <div className="mt-2 text-[13px] text-[#6F6B63]" aria-live="polite">{a.strength} : <span className="font-semibold text-[#0A0703]">{a.levels[score]}</span></div>
      </Rise>
      <Rise i={3}><PasswordField id="p-confirm" name="confirmation" label={a.confirm} placeholder={a.confirmPh} autoComplete="new-password" value={confirm} onChange={(v) => { setConfirm(v); setLocalError(false); }} /></Rise>
      <Rise i={3}>
        <ul className="grid gap-2 text-sm">
          {a.rules.map((r, i) => (
            <li key={r} className={`flex items-center gap-2.5 transition-colors ${rules[i] ? "text-[#0A0703]" : "text-[#6F6B63]"}`}>
              <motion.span animate={{ backgroundColor: rules[i] ? "#D7FF08" : "#ECEBE6", scale: rules[i] ? [1, 1.15, 1] : 1 }} transition={{ duration: 0.3 }} className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                <I d={CHECK} className="h-[11px] w-[11px]" />
              </motion.span>{r}
            </li>
          ))}
        </ul>
      </Rise>
      {localError && <Notice tone="error">{a.error}</Notice>}
      {state.error && !localError && <Notice tone="error">{state.error}</Notice>}
      {state.success && mode === "update" && <Notice tone="success">{state.success}</Notice>}
      <Rise i={4}>
        <button disabled={pending} className={`${btnInk} w-full`}>
          {pending ? c.wait : mode === "setup" ? a.submit : c.reset.submit}
          {pending ? <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-[#D7FF08]" /> : <I d={ARROW} className="h-[18px] w-[18px] rtl:-scale-x-100" />}
        </button>
      </Rise>
    </form>
  );
}

/* Activation du compte : reprend la maquette « Inscription » (visuel lime + formulaire) */
export function ActivationView({ email, firstName }: { email?: string; firstName?: string }) {
  const { c, locale, setLocale, dir } = useCopy();
  const a = c.activation;
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  const next = (locale === "fr" ? "en" : locale === "en" ? "ar" : "fr") as L;
  return (
    <div dir={dir} className="flex min-h-screen bg-white text-[#0A0703]">
      {/* visuel lime */}
      <aside className="relative m-4 hidden min-h-[calc(100vh-32px)] flex-col justify-between overflow-hidden rounded-[36px] bg-[#D7FF08] p-10 lg:flex lg:basis-[46%] xl:p-12">
        <Link href="/" className="relative flex items-center gap-2.5" aria-label="TouchCard Business">
          <img src={LOGO} alt="" className="h-[38px] w-[38px]" />
          <span className="text-xl font-bold tracking-[-0.02em]">TouchCard <span className="font-medium text-[#3D3A34]">Business</span></span>
        </Link>
        <motion.div aria-hidden="true" className="absolute -right-[140px] top-[120px] h-[480px] w-[480px] rounded-full border-[1.5px] border-dashed border-[#0A0703]/25 rtl:-left-[140px] rtl:right-auto"
          animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }} />
        <motion.div className="relative" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#0A0703] px-3.5 py-2 text-[13px] font-semibold text-[#D7FF08]">{a.sideChip}</span>
          <h2 className="mt-5 max-w-[460px] text-[clamp(2.5rem,4.4vw,3.75rem)] font-semibold leading-[1.03] tracking-[-0.045em]">{a.sideTitle}</h2>
          <p className="mt-4 max-w-[420px] text-lg leading-[1.6] text-[#3D3A34]">{a.sideText}</p>
        </motion.div>
        <ol className="relative grid gap-3">
          {a.sideSteps.map((step, i) => {
            const last = i === a.sideSteps.length - 1;
            return (
              <motion.li key={step} initial={reduce ? false : { opacity: 0, x: dir === "rtl" ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.25 + i * 0.1, ease: EASE }}
                className={`flex items-center gap-3.5 rounded-[18px] px-4 py-3.5 text-[15px] font-medium ${last && !done ? "bg-[#0A0703] text-white" : "bg-[#0A0703]/6"}`}>
                <span className={`inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${last && !done ? "bg-[#D7FF08] text-[#0A0703]" : "bg-[#0A0703] text-[#D7FF08]"}`}>
                  {last && !done ? i + 1 : <I d={CHECK} className="h-3.5 w-3.5" />}
                </span>{step}
              </motion.li>
            );
          })}
        </ol>
      </aside>

      {/* formulaire */}
      <main className="flex min-h-screen flex-1 flex-col px-4 py-6 sm:px-[max(5vw,24px)] sm:py-7">
        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden" aria-label="TouchCard Business">
            <img src={LOGO} alt="" className="h-[38px] w-[38px]" /><span className="text-lg font-bold tracking-[-0.02em]">TouchCard</span>
          </Link>
          <button type="button" onClick={() => setLocale(next)} aria-label={c.language} className="h-[42px] rounded-full border border-[#ECEBE6] bg-white px-3.5 text-[13px] font-semibold uppercase hover:bg-[#F4F3EE]">{locale}</button>
        </div>
        <div className="flex flex-1 items-center justify-center py-10 sm:py-12">
          <div className="w-full max-w-[440px]">
            {/* rappel compact du parcours (téléphone) */}
            {!done && (
              <ol className="mb-8 flex items-center gap-2 lg:hidden" aria-label={a.sideTitle}>
                {a.sideSteps.map((step, i) => <li key={step} className={`h-1.5 flex-1 rounded-full ${i < 2 ? "bg-[#0A0703]" : "bg-[#D7FF08]"}`} title={step} />)}
              </ol>
            )}
            {done ? (
              <div className="text-center">
                <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 1.08, 1], opacity: 1 }} transition={{ duration: 0.45, ease: EASE }} className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-[#D7FF08]"><I d={CHECK} className="h-11 w-11" /></motion.span>
                <Rise i={0}><h1 className="mt-6 text-[44px] font-semibold tracking-[-0.04em]">{a.doneTitle}</h1></Rise>
                <Rise i={1}><p className="mt-3 text-[17px] leading-[1.6] text-[#5E5A52]">{a.doneText}</p></Rise>
                <Rise i={2}><Link href="/dashboard" className={`${btnInk} mt-7`}>{a.doneBtn}<I d={ARROW} className="h-[18px] w-[18px] rtl:-scale-x-100" /></Link></Rise>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <Rise i={0}>
                  <h1 className="text-[clamp(2.25rem,3.8vw,3rem)] font-semibold leading-[1.05] tracking-[-0.04em]">{a.title}</h1>
                  <p className="mt-3 text-[17px] leading-[1.6] text-[#5E5A52]">{firstName ? a.hello(firstName) : a.helloAnon}</p>
                </Rise>
                {email && (
                  <Rise i={1}>
                    <label htmlFor="a-email" className="mb-2 block text-[15px] font-semibold">{c.email}</label>
                    <input id="a-email" type="email" value={email} readOnly className={`${field} bg-[#F4F3EE] text-[#5E5A52]`} dir="ltr" />
                  </Rise>
                )}
                <NewPasswordForm mode="setup" onDone={() => setDone(true)} />
                <p className="text-center text-sm text-[#6F6B63]">{a.already} <Link href="/login" className="font-semibold text-[#0A0703] underline underline-offset-4 hover:text-[#0135B4]">{a.signIn}</Link></p>
              </div>
            )}
          </div>
        </div>
        <div className="text-[13px] text-[#6F6B63]">{a.footer}</div>
      </main>
    </div>
  );
}

export function ResetPasswordView() {
  const { c } = useCopy();
  return (
    <AuthShell aside="recovery">
      <div className="flex flex-col gap-6">
        <Heading kicker={c.reset.kicker} a={c.reset.titleA} b={c.reset.titleB} intro={c.reset.intro} />
        <NewPasswordForm mode="update" />
        <Link href="/login" className="text-center text-sm font-semibold text-[#0A0703] underline underline-offset-4 hover:text-[#0135B4]">{c.backLogin}</Link>
      </div>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Mot de passe oublié                                                 */
/* ------------------------------------------------------------------ */
export function ForgotPasswordView({ supportEmail }: { supportEmail?: string }) {
  const { c } = useCopy();
  const SUPPORT_EMAIL = (supportEmail || DEFAULT_SUPPORT_EMAIL).trim();
  const [email, setEmail] = useState("");
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(c.forgot.waMsg + (email.trim() || "…"))}`;
  const body = c.forgot.waMsg + (email.trim() || "…");
  const to = encodeURIComponent(SUPPORT_EMAIL), su = encodeURIComponent(c.forgot.mailSubject), bd = encodeURIComponent(body);
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}&body=${bd}`;
  const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${su}&body=${bd}`;
  const mailHref = `mailto:${SUPPORT_EMAIL}?subject=${su}&body=${bd}`;
  return (
    <AuthShell aside="recovery">
      <div className="flex flex-col gap-6">
        <Heading kicker={c.forgot.kicker} a={c.forgot.titleA} b={c.forgot.titleB} intro={c.forgot.intro} />
        <Rise i={1}>
          <p className="mb-3 text-[15px] font-semibold">{c.forgot.how}</p>
          <ol className="grid gap-2.5">
            {c.forgot.steps.map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-[15px] leading-[1.5] text-[#3D3A34]">
                <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${i === 0 ? "bg-[#0A0703] text-[#D7FF08]" : "bg-[#F1F0EB]"}`}>{i + 1}</span>{s}
              </li>
            ))}
          </ol>
        </Rise>
        <Rise i={2}>
          <label htmlFor="f-email" className="mb-2 block text-[15px] font-semibold">{c.email}</label>
          <input id="f-email" type="email" autoComplete="email" placeholder={c.emailPh} value={email} onChange={(e) => setEmail(e.target.value)} className={field} dir="ltr" />
        </Rise>
        <Rise i={3} className="flex flex-col gap-3">
          <a href={href} target="_blank" rel="noopener noreferrer" className={btnWa}><WhatsAppIcon />{c.forgot.wa}</a>
          {SUPPORT_EMAIL && <>
            <p className="mt-1 text-center text-[13px] font-semibold text-[#6F6B63]">{c.forgot.orMail}</p>
            <div className="grid grid-cols-2 gap-3">
              <a href={gmailHref} target="_blank" rel="noopener noreferrer" className={btnMail}><GmailIcon />{c.forgot.gmail}</a>
              <a href={outlookHref} target="_blank" rel="noopener noreferrer" className={btnMail}><OutlookIcon />{c.forgot.outlook}</a>
            </div>
            <a href={mailHref} className="text-center text-[13px] font-semibold text-[#3D3A34] underline underline-offset-4">{c.forgot.otherMail}</a>
          </>}
          <Link href="/login" className={btnOutline}>{c.backLogin}</Link>
        </Rise>
      </div>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Page d'attente (compte créé, espace pas encore ouvert)              */
/* ------------------------------------------------------------------ */
export type PendingData = {
  name: string; requestId: string; status: string; adminNotes: string | null; cardType: string | null; blocked: boolean; paymentStatus?: string | null;
};

export function PendingView({ data }: { data: PendingData }) {
  const { c, locale, setLocale, dir } = useCopy();
  const p = c.pending;
  const reduce = useReducedMotion();
  const next = (locale === "fr" ? "en" : locale === "en" ? "ar" : "fr") as L;
  const correction = data.status === "correction_requested";
  const approved = ["approved", "in_production", "completed"].includes(data.status);
  const paid = approved || data.paymentStatus === "paid";
  // Ordre de la maquette : demande → paiement → validation → création de l'espace → activation du compte
  const current = approved ? 3 : paid ? 2 : 1;
  const ref = `TC-${data.requestId.slice(0, 8).toUpperCase()}`;
  const cardName = data.cardType ? CARD_NAMES[data.cardType] ?? "" : "";
  const price = data.cardType ? PRICES[data.cardType] ?? "" : "";
  const payHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(p.waMsg(`${ref} (${data.requestId})`, cardName ? `${p.card} ${cardName}${price ? `, ${price}` : ""}` : "", data.name))}`;
  const replyHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(p.waReply(`${ref} (${data.requestId})`))}`;
  const contactHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`${p.waReply(`${ref} (${data.requestId})`)}`)}`;
  const pad = "px-4 sm:px-6 lg:px-[max(4vw,16px)]";
  const wrap = "mx-auto w-full max-w-[1240px]";

  return (
    <div dir={dir} className="min-h-screen overflow-x-clip bg-white text-[#0A0703]">
      <header className="sticky top-0 z-30 border-b border-[#ECEBE6] bg-white/92 backdrop-blur-xl">
        <div className={`${wrap} ${pad} flex items-center justify-between gap-3 py-3.5`}>
          <Link href="/" className="flex items-center gap-2.5" aria-label="TouchCard Business">
            <img src={LOGO} alt="" className="h-[38px] w-[38px]" />
            <span className="text-lg font-bold tracking-[-0.02em] sm:text-xl">TouchCard <span className="hidden font-medium text-[#6F6B63] sm:inline">Business</span></span>
          </Link>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setLocale(next)} aria-label={c.language} className="h-[42px] rounded-full border border-[#ECEBE6] bg-white px-3.5 text-[13px] font-semibold uppercase hover:bg-[#F4F3EE]">{locale}</button>
            <form action={signOut}><button className={`${btn} h-11 whitespace-nowrap border-[1.5px] border-[#0A0703] px-4 text-sm hover:bg-[#0A0703] hover:text-white sm:px-5 sm:text-[15px]`}>{p.logout}</button></form>
          </div>
        </div>
      </header>

      <section className={`relative overflow-hidden pb-20 pt-12 sm:pt-16 lg:pb-28 ${pad}`}>
        <motion.div aria-hidden="true" className="absolute -right-[150px] -top-[190px] h-[300px] w-[300px] rounded-full bg-[#D7FF08] opacity-90 sm:-right-[180px] sm:-top-[220px] sm:h-[520px] sm:w-[520px] rtl:-left-[180px] rtl:right-auto"
          initial={reduce ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} transition={{ duration: 0.9, ease: EASE }} />
        <div className={`relative ${wrap}`}>
          {data.blocked ? (
            <div className="mx-auto max-w-[720px] py-10 text-center">
              <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1EE] text-[#9A2A12]"><I d="M6 6l12 12M18 6 6 18" className="h-7 w-7" /></motion.span>
              <h1 className="mt-6 text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.05] tracking-[-0.04em]">{p.blockedTitle}</h1>
              <p className="mx-auto mt-5 max-w-[560px] text-lg leading-[1.6] text-[#5E5A52]">{p.blockedText}</p>
              <a href={contactHref} target="_blank" rel="noopener noreferrer" className={`${btnWa} mt-8`}><WhatsAppIcon />{p.contact}</a>
            </div>
          ) : (
            <>
              <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}
                className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white py-1.5 pe-4 ps-1.5 text-sm font-medium text-[#3D3A34]">
                <span className="shrink-0 rounded-full bg-[#0A0703] px-2.5 py-1 text-xs font-semibold text-[#D7FF08]">{p.kicker}</span>
                <span>{p.reqNo} <strong className="font-mono" title={data.requestId}>{ref}</strong></span>
              </motion.p>
              <motion.h1 initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
                className="mt-6 max-w-[900px] text-[clamp(2.4rem,5.6vw,4.75rem)] font-semibold leading-[1.04] tracking-[-0.045em]">
                {correction ? p.titleCorrection : p.titleA} <Highlight delay={0.4}>{data.name}.</Highlight>
              </motion.h1>
              <motion.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
                className="mt-5 max-w-[640px] text-[17px] leading-[1.6] text-[#5E5A52] sm:text-[19px]">{correction ? p.introCorrection : approved ? p.introApproved : paid ? p.introPaid : p.intro}</motion.p>

              <div className="mt-10 grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
                {/* suivi de la demande */}
                <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.24, ease: EASE }} className="rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:rounded-[32px] sm:p-8">
                  {correction && data.adminNotes && (
                    <div className="mb-6 rounded-[20px] border border-[#F2D27A] bg-[#FFF6DB] p-5 text-[#6B4A00]">
                      <p className="text-xs font-bold uppercase tracking-[.14em]">{p.note}</p>
                      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-[1.6]">{data.adminNotes}</p>
                      <a href={replyHref} target="_blank" rel="noopener noreferrer" className={`${btn} mt-4 h-11 bg-[#25D366] px-5 text-sm text-white hover:bg-[#1EBE5D]`}><WhatsAppIcon className="h-4 w-4" />{p.reply}</a>
                    </div>
                  )}
                  <ol className="relative">
                    {p.steps.map(([title, sub], i) => {
                      const isDone = i < current, isCur = i === current, last = i === p.steps.length - 1;
                      return (
                        <motion.li key={title} initial={reduce ? false : { opacity: 0, x: dir === "rtl" ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.35 + i * 0.08, ease: EASE }} className="relative flex gap-4 pb-6 last:pb-0">
                          {!last && <span aria-hidden="true" className={`absolute start-[19px] top-11 h-[calc(100%-36px)] w-0.5 rounded-full ${isDone ? "bg-[#0A0703]" : "bg-[#ECEBE6]"}`} />}
                          <span className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isDone ? "bg-[#D7FF08] text-[#0A0703]" : isCur ? "bg-[#0A0703] text-[#D7FF08]" : "border-[1.5px] border-[#E3E1DA] text-[#A19D94]"}`}>
                            {isDone ? <I d={CHECK} className="h-[18px] w-[18px]" /> : i + 1}
                            {isCur && !reduce && <motion.span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-[#0A0703]" animate={{ scale: [1, 1.45], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }} />}
                          </span>
                          <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-1.5">
                            <div className="min-w-0"><div className={`text-[17px] font-semibold ${!isDone && !isCur ? "text-[#A19D94]" : ""}`}>{title}</div><div className="text-sm text-[#6F6B63]">{sub}</div></div>
                            <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${isDone ? "bg-[#F4F3EE]" : isCur ? "bg-[#D7FF08]" : "text-[#A19D94]"}`} aria-current={isCur ? "step" : undefined}>{isDone ? p.done : isCur ? p.current : p.next}</span>
                          </div>
                        </motion.li>
                      );
                    })}
                  </ol>
                  <p className="mt-6 flex items-center gap-2 border-t border-[#ECEBE6] pt-5 text-[13px] text-[#6F6B63]">
                    <motion.span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#9BC200]" animate={reduce ? undefined : { opacity: [1, 0.3, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />{p.refresh}
                  </p>
                </motion.div>

                {/* délai + paiement */}
                <div className="grid gap-5">
                  <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.32, ease: EASE }} className="relative overflow-hidden rounded-[28px] bg-[#0A0703] p-6 text-white sm:rounded-[32px] sm:p-8">
                    <div aria-hidden="true" className="absolute -bottom-[110px] -right-[70px] h-[190px] w-[190px] rounded-full bg-[#D7FF08] rtl:-left-[70px] rtl:right-auto" />
                    <div aria-hidden="true" className="absolute -left-[100px] -top-[120px] h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,rgba(1,53,180,.5),transparent_70%)]" />
                    <div className="relative">
                      <div className="text-xs font-semibold tracking-[.16em] text-[#D7FF08]">{p.delayKicker.toUpperCase()}</div>
                      <div className="mt-3 text-[clamp(2.2rem,4vw,3rem)] font-semibold leading-none tracking-[-0.04em]">{p.delay}</div>
                      <p className="mt-4 max-w-[260px] text-[15px] leading-[1.6] text-white/70">{correction ? p.delayCorrection : p.delayText}</p>
                    </div>
                  </motion.div>
                  {!paid && (
                    <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.4, ease: EASE }} className="rounded-[28px] border border-[#ECEBE6] p-6 sm:rounded-[32px] sm:p-7">
                      <div className="flex items-start justify-between gap-4">
                        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{p.payTitle}</h2>
                        {price && <div className="text-end"><div className="whitespace-nowrap text-xs text-[#6F6B63]">{p.card} {cardName}</div><div className="whitespace-nowrap text-2xl font-semibold tracking-[-0.02em]">{price}</div></div>}
                      </div>
                      <p className="mt-2 text-[15px] leading-[1.6] text-[#5E5A52]">{p.payText}</p>
                      <a href={payHref} target="_blank" rel="noopener noreferrer" className={`${btnWa} mt-5 w-full`}><WhatsAppIcon />{p.pay}</a>
                    </motion.div>
                  )}
                  <p className="text-center text-lg font-semibold">{p.thanks}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <footer className={`border-t border-[#ECEBE6] py-7 ${pad}`}>
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#6F6B63]`}>
          <span className="flex items-center gap-2"><img src={LOGO} alt="" className="h-[22px] w-[22px]" />© 2026 TouchCard Business</span>
          <LangPills />
        </div>
      </footer>
    </div>
  );
}

function GmailIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <path d="M2 6.5 12 13l10-6.5V18a2 2 0 0 1-2 2h-2V9.8L12 14 6 9.8V20H4a2 2 0 0 1-2-2z" fill="#EA4335" />
    <path d="M2 6.5A2.5 2.5 0 0 1 6 4.5l6 4.5 6-4.5a2.5 2.5 0 0 1 4 2L12 13z" fill="#C5221F" />
    <path d="M18 20V9.8l4-3.3V18a2 2 0 0 1-2 2z" fill="#34A853" /><path d="M6 20V9.8L2 6.5V18a2 2 0 0 0 2 2z" fill="#4285F4" />
  </svg>;
}
function OutlookIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <rect x="9" y="5" width="13" height="14" rx="1.5" fill="#28A8EA" /><path d="M9 9l6.5 4L22 9" fill="none" stroke="#fff" strokeWidth="1.4" />
    <rect x="2" y="7" width="10" height="10" rx="1.5" fill="#0364B8" />
    <ellipse cx="7" cy="12" rx="2.4" ry="2.9" fill="none" stroke="#fff" strokeWidth="1.6" />
  </svg>;
}
