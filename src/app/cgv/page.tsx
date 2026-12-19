import type { Metadata } from "next";
import { A, Bullets, Callout, InfoRows, LegalPage } from "@/components/legal/legal-page";
import { CARD_LABELS, MAX_CARDS, formatDh } from "@/lib/admin/request-status";
import { delayLabel } from "@/lib/admin/settings";
import { getPublicPricing } from "@/lib/public-pricing";
import { LEGAL, whatsappDisplay } from "@/lib/legal";
import { GRACE_DAYS } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Conditions générales de vente",
  description: "Prix, contenu des offres, paiement, délais de création et de livraison, remboursement des cartes TouchCard Business.",
  alternates: { canonical: "/cgv" },
};

const OFFER_CONTENT: Record<string, string> = {
  contact: "Carte NFC + profil digital personnel (coordonnées, liens, QR code)",
  "google-review": "Carte NFC qui ouvre directement votre page d’avis Google + profil",
  "e-business": "Carte NFC + page professionnelle, services, demandes clients et tableau de bord",
  service: "Carte NFC à votre logo et à votre design + page professionnelle complète",
};

export default async function CgvPage() {
  const pricing = await getPublicPricing();
  const CARD_PRICES = pricing.prices;
  const renewal = formatDh(pricing.renewalPrice);
  const wa = `https://wa.me/${LEGAL.whatsapp}`;
  const creation = delayLabel(pricing.creationDelayHours);
  return (
    <LegalPage
      path="/cgv"
      eyebrow="Conditions générales de vente"
      title="Conditions générales de vente"
      intro="Ce que vous achetez, à quel prix, comment se passent le paiement, la création de votre espace, la livraison de la carte et le remboursement."
      summary={[
        "Carte payée une fois, prix TTC, livraison en plus selon la ville.",
        `Espace business (E-Business, Personnalisée) : 1re année incluse, puis ${renewal} TTC par an.`,
        `Votre espace est créé sous ${creation} après réception du paiement.`,
        `La carte NFC est fabriquée et livrée en ${LEGAL.deliveryDelay} en moyenne.`,
        "Remboursement intégral tant que la fabrication n’a pas commencé ; carte défectueuse remplacée gratuitement.",
      ]}
      sections={[
        {
          id: "objet", title: "Objet",
          body: <>
            <p>Les présentes conditions s’appliquent à toute commande d’une carte TouchCard Business passée par le formulaire <A href="/demande">Créer ma carte</A>, par WhatsApp ou auprès d’un commercial TouchCard. Passer commande vaut acceptation de ces conditions.</p>
            <p>Vendeur : {LEGAL.publisherName || LEGAL.brand}{LEGAL.ice ? `, ICE ${LEGAL.ice}` : ""}. Coordonnées complètes dans les <A href="/mentions-legales">mentions légales</A>.</p>
          </>,
        },
        {
          id: "offres", title: "Offres et prix",
          body: <>
            <InfoRows rows={Object.keys(CARD_LABELS).map((k) => [
              `${CARD_LABELS[k]} · ${formatDh(CARD_PRICES[k] ?? 0)}`,
              OFFER_CONTENT[k] ?? "",
            ])} />
            <Bullets items={[
              "Les prix sont indiqués en dirhams, toutes taxes comprises, pour une carte.",
              `Cartes supplémentaires : vous pouvez commander jusqu’à ${MAX_CARDS} cartes du même modèle avec le même profil, à ${formatDh(pricing.extraCardPrice)} chacune en plus de la première.`,
              "Les frais de livraison et les options (finition particulière, design sur mesure avancé) s’ajoutent et vous sont indiqués avant le paiement.",
              "Le prix applicable est celui confirmé dans le récapitulatif envoyé avec votre numéro de demande (TC-…).",
              "Cartes E-Contact et Avis Google : le profil digital est inclus dans le prix, sans abonnement.",
              `Cartes E-Business et Personnalisée : l’espace business (catalogue, commandes, réservations, devis) est inclus la première année, puis renouvelable chaque année au prix de ${renewal} TTC.`,
            ]} />
          </>,
        },
        {
          id: "commande", title: "Commande",
          body: <>
            <p>Vous remplissez le formulaire de demande : informations professionnelles, carte choisie, besoins. Vous recevez un numéro de demande (TC-…) et un récapitulatif, puis nous vous contactons sur WhatsApp pour confirmer le prix et les options.</p>
            <p>La commande est ferme à la réception du paiement. Nous pouvons refuser une demande, notamment pour une activité illicite ou des informations manifestement fausses ; aucun paiement n’est alors conservé.</p>
          </>,
        },
        {
          id: "paiement", title: "Paiement",
          body: <>
            <p>Le paiement est intégral et se fait avant la création de l’espace et la fabrication de la carte, selon les moyens indiqués dans notre message de paiement (virement bancaire ou autre moyen proposé).</p>
            <p>Un justificatif vous est remis à votre demande.</p>
          </>,
        },
        {
          id: "creation", title: "Création de l’espace",
          body: <>
            <p>Votre espace client est créé sous <strong>{creation}</strong> après réception du paiement. Vous recevez vos identifiants et choisissez votre mot de passe personnel à la première connexion.</p>
            <p>Vous pouvez ensuite modifier vous-même les informations de votre carte à tout moment, sans changer de carte physique.</p>
          </>,
        },
        {
          id: "livraison", title: "Fabrication et livraison de la carte",
          body: <>
            <Bullets items={[
              <>Délai indicatif : <strong>{LEGAL.deliveryDelay}</strong> après validation du design et du paiement. Les cartes personnalisées peuvent demander un délai supplémentaire, annoncé avant la commande.</>,
              "Livraison partout au Maroc ; les frais dépendent de la ville et vous sont indiqués avant le paiement.",
              "À la réception, vérifiez la carte et testez-la sur votre téléphone. Signalez tout défaut ou erreur sous 7 jours.",
              "Un retard de livraison ne vous empêche pas d’utiliser votre carte digitale, active dès la création de l’espace (lien et QR code).",
            ]} />
          </>,
        },
        {
          id: "remboursement", title: "Annulation et remboursement",
          body: <>
            <Bullets items={[
              <><strong>Avant le début de la fabrication</strong> : vous pouvez annuler et être remboursé intégralement, hors éventuels frais de transfert bancaire.</>,
              <><strong>Après le début de la fabrication</strong> : la carte étant personnalisée à votre nom et à vos informations, elle n’est ni reprise ni remboursée, conformément à la loi n° 31-08 sur la protection du consommateur (biens confectionnés selon les spécifications du client).</>,
              <><strong>Carte défectueuse ou non conforme</strong> à ce qui a été validé : remplacement gratuit, ou remboursement si le remplacement est impossible.</>,
              "Erreur dans les informations fournies par le client : la réimpression est possible au prix d’une carte, livraison en plus.",
            ]} />
            <Callout>Pour annuler ou signaler un défaut, écrivez-nous sur <A href={wa}>WhatsApp {whatsappDisplay(LEGAL.whatsapp)}</A> avec votre numéro de demande (TC-…).</Callout>
          </>,
        },
        {
          id: "service", title: "Durée et disponibilité du service",
          body: <>
            <p>Cartes E-Contact et Avis Google : le profil digital reste accessible sans abonnement tant que le service TouchCard Business est exploité.</p>
            <p>Cartes E-Business et Personnalisée : l’espace business fonctionne par abonnement annuel ({renewal} TTC par an, première année incluse dans le prix de la carte).</p>
            <Bullets items={[
              "Nous vous prévenons par WhatsApp 30 jours, 7 jours avant et le jour de l’échéance.",
              `Sans renouvellement, vous disposez de ${GRACE_DAYS} jours de grâce. Ensuite, les commandes, réservations et demandes de devis en ligne sont suspendues et l’espace passe en lecture seule.`,
              "Votre carte de contact (coordonnées, WhatsApp, enregistrement du contact) reste toujours visible, et vos données sont conservées.",
              "Tout est réactivé dès réception du paiement du renouvellement.",
              "Clients ayant acheté leur carte avant le 18 décembre 2026 : première échéance un an après la date de leur paiement.",
            ]} />
            <p>En cas d’arrêt du service, vous êtes prévenu au moins 3 mois à l’avance et pouvez récupérer vos informations.</p>
            <p>Nous pouvons faire évoluer les fonctionnalités. Une fonctionnalité incluse dans l’offre achetée n’est pas retirée sans solution équivalente.</p>
          </>,
        },
        {
          id: "client", title: "Engagements du client",
          body: <Bullets items={[
            "Fournir des informations exactes et publier un contenu licite dont il détient les droits.",
            "Garder son mot de passe confidentiel ; toute action depuis son espace est réputée faite par lui.",
            "Traiter lui-même les demandes reçues de ses propres clients (commandes, réservations, rendez-vous) et respecter leurs données personnelles.",
          ]} />,
        },
        {
          id: "responsabilite", title: "Responsabilité",
          body: <p>TouchCard Business fournit l’outil ; la relation commerciale entre le professionnel et ses propres clients ne nous engage pas. Notre responsabilité est limitée au montant payé pour la carte concernée, sauf faute grave.</p>,
        },
        {
          id: "litiges", title: "Droit applicable et litiges",
          body: <p>Ces conditions sont soumises au droit marocain. En cas de désaccord, contactez-nous d’abord pour trouver une solution amiable ; à défaut, les tribunaux marocains compétents sont saisis. Nous pouvons modifier ces conditions : la version applicable est celle en vigueur au jour de votre commande.</p>,
        },
      ]}
    />
  );
}
