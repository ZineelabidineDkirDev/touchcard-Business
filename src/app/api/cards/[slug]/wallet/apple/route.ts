import { buildApplePass } from "@/lib/wallet/apple";
import { loadWalletCard } from "@/lib/wallet/load-card";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = await loadWalletCard(slug);
  if (!card) return new Response("Not found", { status: 404 });
  try {
    const pass = buildApplePass(card, new URL(request.url).origin);
    if (!pass) return new Response("Apple Wallet n'est pas encore configuré.", { status: 404 });
    return new Response(new Uint8Array(pass), {
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": 'attachment; filename="' + slug + '.pkpass"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("apple wallet pass", error);
    return new Response("La carte Wallet n'a pas pu être générée.", { status: 500 });
  }
}
