import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Robots d'indexation et d'aperçu de liens : ils doivent recevoir un vrai statut 404 pour une carte absente.
// La page est envoyée en streaming (statut 200 déjà parti) : on vérifie donc la carte ici, pour eux seulement,
// afin de ne rien ajouter au temps de chargement des visiteurs.
const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|linkedin|embedly|preview|lighthouse/i;

const NOT_FOUND_HTML = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Carte introuvable | TouchCard Business</title></head><body style="margin:0;font-family:system-ui,sans-serif;background:#fff;color:#0A0703;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"><main><h1>Carte introuvable</h1><p>Cette carte n’existe pas ou n’est plus publiée.</p><p><a href="/" style="color:#0A0703">TouchCard Business</a></p></main></body></html>`;

async function publishedCardExists(slug: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return true;
  try {
    const res = await fetch(`${url}/rest/v1/cards?select=id&is_published=eq.true&slug=eq.${encodeURIComponent(slug)}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return true; // en cas de doute, on laisse la page répondre
    return ((await res.json()) as unknown[]).length > 0;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const card = request.nextUrl.pathname.match(/^\/p\/([^/]+)\/?$/);
  if (card && BOTS.test(request.headers.get("user-agent") ?? "") && !(await publishedCardExists(decodeURIComponent(card[1])))) {
    return new NextResponse(NOT_FOUND_HTML, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
