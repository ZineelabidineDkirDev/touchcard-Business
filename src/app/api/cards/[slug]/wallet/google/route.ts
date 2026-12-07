import { googleWalletSaveUrl } from "@/lib/wallet/google";
import { loadWalletCard } from "@/lib/wallet/load-card";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = await loadWalletCard(slug);
  if (!card) return new Response("Not found", { status: 404 });
  try {
    const saveUrl = googleWalletSaveUrl(card, new URL(request.url).origin);
    if (!saveUrl) return new Response("Google Wallet n'est pas encore configuré.", { status: 404 });
    return Response.redirect(saveUrl, 302);
  } catch (error) {
    console.error("google wallet pass", error);
    return new Response("La carte Wallet n'a pas pu être générée.", { status: 500 });
  }
}
