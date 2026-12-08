/**
 * Illustrations de plats (snack, café, restaurant) quand l'établissement n'a pas encore de photo.
 * Le dessin est choisi d'après le nom du plat, puis sa description.
 */
const fold = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const INK = "#0A0703";
const BREAD = "#E9B05C";
const GREEN = "#7BC043";
const RED = "#E5533D";
const YELLOW = "#FFD23F";

const DRAWINGS: { test: RegExp; draw: React.ReactNode }[] = [
  { test: /petit.?dej|msemen|harcha|baghrir|omelette|oeufs?\b|beldi/, draw: <>
    <ellipse cx="60" cy="74" rx="46" ry="10" fill="#FFFFFF" />
    <ellipse cx="45" cy="60" rx="19" ry="13" fill="#FFFFFF" /><circle cx="45" cy="60" r="6" fill="#FFC23F" />
    <rect x="66" y="44" width="28" height="28" rx="4" fill={BREAD} transform="rotate(12 80 58)" />
    <path d="M72 52l14 3M70 60l14 3" stroke="#B5762A" />
  </> },
  { test: /burger/, draw: <>
    <path d="M28 50a32 22 0 0 1 64 0z" fill="#E9A23B" />
    <path d="M46 38l3 1M60 34l3 1M72 39l3 1" stroke="#FFF3D6" strokeWidth="3" />
    <path d="M26 54q6 6 12 0t12 0 12 0 12 0 12 0 12 0" fill="none" stroke={GREEN} strokeWidth="5" />
    <path d="M30 58h60l-10 8-8-8" fill={YELLOW} />
    <rect x="28" y="60" width="64" height="10" rx="5" fill="#6B3E26" />
    <path d="M28 72h64v3a9 9 0 0 1-9 9H37a9 9 0 0 1-9-9z" fill="#E9A23B" />
  </> },
  { test: /tacos|wrap|shawarma|chawarma|kebab|burrito/, draw: <>
    <rect x="24" y="32" width="72" height="44" rx="15" fill="#F2C572" />
    <path d="M40 36l-6 36M56 36l-6 36M72 36l-6 36M88 40l-5 28" stroke="#B5762A" />
    <path d="M30 80h60" stroke={INK} strokeWidth="3" />
  </> },
  { test: /sandwich|panini|baguette|sub\b|croque|hot.?dog/, draw: <>
    <path d="M16 58c0-12 20-20 44-20s44 8 44 20-20 18-44 18-44-6-44-18z" fill={BREAD} />
    <path d="M22 60q8-6 16 0t16 0 16 0 16 0 14 0" fill="none" stroke={GREEN} strokeWidth="5" />
    <path d="M28 67h64" stroke={RED} strokeWidth="4" />
    <path d="M40 45l8 5M58 42l8 5M76 44l8 5" stroke="#B5762A" />
  </> },
  { test: /pizza/, draw: <>
    <path d="M60 88 27 28q33-13 66 0z" fill={YELLOW} />
    <path d="M27 28q33-13 66 0" fill="none" stroke="#C8862F" strokeWidth="9" />
    <circle cx="51" cy="42" r="6" fill={RED} /><circle cx="70" cy="46" r="6" fill={RED} /><circle cx="60" cy="63" r="5" fill={RED} />
    <circle cx="62" cy="36" r="2.5" fill={INK} stroke="none" /><circle cx="54" cy="56" r="2.5" fill={INK} stroke="none" />
  </> },
  { test: /crepe|gaufre|dessert|gateau|tarte|glace|patisser|cheesecake|tiramisu|fondant|cookie|brownie|pancake/, draw: <>
    <rect x="14" y="76" width="92" height="7" rx="3.5" fill="#FFFFFF" />
    <path d="M22 74 60 28l38 46z" fill="#F2C572" />
    <path d="M38 58q8 7 14-2t14 2 14-2" fill="none" stroke="#5A3B22" strokeWidth="4" />
    <circle cx="48" cy="66" r="4.5" fill="#FFF3B0" /><circle cx="62" cy="68" r="4.5" fill="#FFF3B0" /><circle cx="74" cy="66" r="4.5" fill="#FFF3B0" />
  </> },
  { test: /salade|bowl/, draw: <>
    <path d="M34 52c0-12 10-18 18-14-2 8-8 12-18 14zM52 52c2-14 14-18 22-12-4 8-12 12-22 12zM72 52c2-10 10-14 18-10-3 6-9 10-18 10z" fill={GREEN} />
    <circle cx="62" cy="46" r="5" fill={RED} />
    <path d="M20 52h80a40 30 0 0 1-80 0z" fill="#FFFFFF" />
  </> },
  { test: /tajine|tagine|couscous|plat\b|grill|brochette|poulet|viande|poisson|pates|pasta|spaghet|lasagne|riz\b|kefta/, draw: <>
    <ellipse cx="60" cy="78" rx="46" ry="9" fill="#FFFFFF" />
    <path d="M30 74h60L64 24h-8z" fill="#C8642F" />
    <circle cx="60" cy="20" r="5" fill="#C8642F" />
    <path d="M38 62h44" stroke="#D7FF08" strokeWidth="5" />
  </> },
  { test: /\bcafe\b|cappuccino|latte|espresso|nespresso|nous.?nous|chocolat chaud/, draw: <>
    <rect x="20" y="80" width="80" height="6" rx="3" fill="#FFFFFF" />
    <path d="M30 40h50v18a22 22 0 0 1-22 22h-6a22 22 0 0 1-22-22z" fill="#FFFFFF" />
    <path d="M80 46h5a9 9 0 0 1 0 18h-7" fill="none" />
    <path d="M33 45h44" stroke="#5A3B22" strokeWidth="6" />
    <path d="M45 30c-4-5 4-8 0-14M57 30c-4-5 4-8 0-14M69 30c-4-5 4-8 0-14" fill="none" />
  </> },
  { test: /\bthe\b|infusion|verveine/, draw: <>
    <path d="M60 28c-6-8-2-15 7-17 2 8-1 14-7 17z" fill={GREEN} />
    <path d="M42 30h36l-6 52H48z" fill="#E9B44C" />
    <path d="M44 40h32" stroke="#FFF3D6" strokeWidth="3" />
    <rect x="34" y="82" width="52" height="5" rx="2.5" fill="#FFFFFF" />
  </> },
  { test: /jus|smoothie|milkshake|soda|limonade|mojito|boisson|\beau\b|coca|panache|ice tea|cocktail/, draw: <>
    <path d="M66 30l8-18h9" fill="none" />
    <path d="M42 30h36l-5 54H47z" fill="#FFA62B" />
    <circle cx="42" cy="32" r="11" fill="#FFC861" />
    <path d="M42 21v22M31 32h22M34 24l16 16M50 24 34 40" stroke="#E9932B" strokeWidth="2" />
  </> },
];

const DEFAULT_DRAWING = <>
  <rect x="16" y="76" width="88" height="7" rx="3.5" fill="#FFFFFF" />
  <path d="M24 74a36 34 0 0 1 72 0z" fill="#FFFFFF" />
  <circle cx="60" cy="36" r="5" fill="#D7FF08" />
</>;

export function FoodIllustration({ name, description }: { name: string; description?: string | null }) {
  const own = fold(name);
  const extra = fold(description ?? "");
  const drawing = (DRAWINGS.find((item) => item.test.test(own)) ?? DRAWINGS.find((item) => item.test.test(extra)))?.draw ?? DEFAULT_DRAWING;
  return <div aria-hidden="true" className="flex aspect-[1/0.9] items-center justify-center bg-[#F4F3EE] p-4">
    <svg viewBox="0 0 120 100" className="h-full w-full max-w-[150px]">
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{drawing}</g>
    </svg>
  </div>;
}
