/**
 * E-mail « Nouvelle demande TouchCard (New Order) » envoyé à l'administrateur.
 * Mise en page en tableaux + styles en ligne : rendu fiable dans Gmail (iPhone, Android, web).
 */
export type ProspectEmailData = {
  ref: string;
  name: string;
  card: string;
  quantity: number;
  service: string;
  design: string;
  brand: string;
  sector: string;
  city: string;
  phone: string;
  email: string;
  address: string;
  total: string;
  totalDetail: string;
  receivedAt: string;
  link: string;
  origin: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function row(label: string, value: string, opts: { href?: string; last?: boolean } = {}) {
  if (!value) return "";
  const v = opts.href ? `<a href="${esc(opts.href)}" style="color:#0A0703;text-decoration:none">${esc(value)}</a>` : esc(value);
  return `<tr>
    <td style="padding:11px 0;${opts.last ? "" : "border-bottom:1px solid #ECEAE4;"}font-size:13px;color:#7A766D;width:42%;vertical-align:top">${esc(label)}</td>
    <td style="padding:11px 0;${opts.last ? "" : "border-bottom:1px solid #ECEAE4;"}font-size:14px;font-weight:600;color:#0A0703;text-align:right;vertical-align:top">${v}</td>
  </tr>`;
}

function section(title: string, rows: string) {
  if (!rows.trim()) return "";
  return `<tr><td style="padding:0 28px 18px">
    <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.12em;color:#A19D94;text-transform:uppercase">${esc(title)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>
  </td></tr>`;
}

export function prospectEmailSubject(name: string) {
  return `Nouvelle demande TouchCard (New Order) - ${name}`;
}

export function prospectEmailText(d: ProspectEmailData) {
  return [
    `Nouvelle demande TouchCard (New Order) - ${d.ref}`, "",
    `Client : ${d.name}`,
    `Type de carte : ${d.card}`, `Nombre de cartes : ${d.quantity}`, `Service choisi : ${d.service}`,
    d.design && `Design : ${d.design}`,
    [d.brand, d.sector].filter(Boolean).length ? `Activité : ${[d.brand, d.sector].filter(Boolean).join(" · ")}` : "",
    d.city && `Ville : ${d.city}`, d.phone && `Téléphone : ${d.phone}`, d.email && `E-mail : ${d.email}`, d.address && `Adresse : ${d.address}`, "",
    `TOTAL À PAYER : ${d.total}${d.totalDetail ? ` (${d.totalDetail})` : ""}`, "",
    `Ouvrir la demande : ${d.link}`,
  ].filter((l): l is string => typeof l === "string").join("\n");
}

export function prospectEmailHtml(d: ProspectEmailData) {
  const digits = d.phone.replace(/[^\d]/g, "").replace(/^0/, "212");
  const wa = digits ? `https://wa.me/${digits}` : "";
  const initial = esc((d.name.trim()[0] ?? "C").toUpperCase());
  const activity = [d.brand, d.sector].filter(Boolean).join(" · ");

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(prospectEmailSubject(d.name))}</title></head>
<body style="margin:0;padding:0;background:#EFEDE7;font-family:${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(`${d.card} × ${d.quantity} · ${d.service} · ${d.total}`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EFEDE7;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:20px;overflow:hidden;border-collapse:separate">

  <!-- En-tête -->
  <tr><td style="background:#0A0703;padding:20px 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="vertical-align:middle">
        <img src="${esc(d.origin)}/brand/touchcard-wallet-logo.png" width="34" height="34" alt="TouchCard" style="display:inline-block;vertical-align:middle;border:0">
        <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:17px;font-weight:700;color:#FFFFFF;letter-spacing:-.01em">TouchCard <span style="color:#D7FF08">Business</span></span>
      </td>
      <td align="right" style="vertical-align:middle">
        <span style="display:inline-block;background:#D7FF08;color:#0A0703;font-size:12px;font-weight:800;letter-spacing:.04em;padding:7px 12px;border-radius:999px;white-space:nowrap">${esc(d.ref)}</span>
      </td>
    </tr></table>
  </td></tr>

  <!-- Titre -->
  <tr><td style="padding:28px 28px 6px">
    <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.12em;color:#5E7A00;text-transform:uppercase">● New Order</p>
    <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:800;color:#0A0703;letter-spacing:-.02em">Nouvelle demande TouchCard</h1>
    <p style="margin:6px 0 0;font-size:13px;color:#7A766D">Reçue le ${esc(d.receivedAt)}</p>
  </td></tr>

  <!-- Client -->
  <tr><td style="padding:20px 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F5F1;border-radius:16px;border-collapse:separate"><tr>
      <td style="padding:16px;width:52px;vertical-align:middle">
        <div style="width:48px;height:48px;border-radius:14px;background:#0A0703;color:#D7FF08;font-size:22px;font-weight:800;line-height:48px;text-align:center">${initial}</div>
      </td>
      <td style="padding:16px 16px 16px 0;vertical-align:middle">
        <p style="margin:0;font-size:17px;font-weight:700;color:#0A0703">${esc(d.name)}</p>
        ${activity ? `<p style="margin:3px 0 0;font-size:13px;color:#5E5A52">${esc(activity)}${d.city ? ` · ${esc(d.city)}` : ""}</p>` : ""}
      </td>
    </tr></table>
  </td></tr>

  ${section("Commande",
    row("Type de carte", d.card) +
    row("Nombre de cartes", String(d.quantity)) +
    row("Service choisi", d.service) +
    row("Design", d.design, { last: true }))}

  ${section("Coordonnées",
    row("Téléphone", d.phone, { href: d.phone ? `tel:${d.phone.replace(/\s/g, "")}` : undefined }) +
    row("E-mail", d.email, { href: d.email ? `mailto:${d.email}` : undefined }) +
    row("Adresse", d.address, { last: true }))}

  <!-- Total -->
  <tr><td style="padding:4px 28px 22px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0A0703;border-radius:16px;border-collapse:separate"><tr>
      <td style="padding:18px 20px;vertical-align:middle">
        <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;color:#D7FF08;text-transform:uppercase">Total à payer</p>
        ${d.totalDetail ? `<p style="margin:4px 0 0;font-size:12px;color:#A19D94">${esc(d.totalDetail)}</p>` : ""}
      </td>
      <td align="right" style="padding:18px 20px;vertical-align:middle;font-size:28px;font-weight:800;color:#FFFFFF;white-space:nowrap;letter-spacing:-.02em">${esc(d.total)}</td>
    </tr></table>
  </td></tr>

  <!-- Actions -->
  <tr><td style="padding:0 28px 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="padding-right:${wa ? "6px" : "0"}">
        <a href="${esc(d.link)}" style="display:block;background:#D7FF08;color:#0A0703;text-decoration:none;font-weight:800;font-size:15px;text-align:center;padding:15px 10px;border-radius:999px">Ouvrir la demande</a>
      </td>
      ${wa ? `<td style="padding-left:6px">
        <a href="${esc(wa)}" style="display:block;background:#FFFFFF;color:#0A0703;text-decoration:none;font-weight:700;font-size:15px;text-align:center;padding:13px 10px;border-radius:999px;border:2px solid #0A0703">WhatsApp client</a>
      </td>` : ""}
    </tr></table>
  </td></tr>

  <!-- Pied -->
  <tr><td style="background:#F6F5F1;padding:16px 28px;border-top:1px solid #ECEAE4">
    <p style="margin:0;font-size:12px;line-height:1.6;color:#7A766D">Notification automatique de votre espace admin TouchCard. La demande est aussi visible dans <b style="color:#0A0703">Admin › Demandes</b>.</p>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}
