import type { Metadata } from "next";
import { A, Bullets, Callout, InfoRows, LegalPage } from "@/components/legal/legal-page";
import { LEGAL, whatsappDisplay } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, hébergement et conditions d’utilisation du site TouchCard Business.",
  alternates: { canonical: "/mentions-legales" },
};

const PENDING = "En cours d’immatriculation";

export default function MentionsLegalesPage() {
  const wa = `https://wa.me/${LEGAL.whatsapp}`;
  return (
    <LegalPage
      path="/mentions-legales"
      eyebrow="Informations légales"
      title="Mentions légales"
      intro="Qui édite TouchCard Business, où le service est hébergé et les règles d’utilisation du site et des cartes publiées."
      summary={[
        "TouchCard Business est un service marocain de cartes de visite digitales et NFC.",
        "Chaque client est responsable du contenu publié sur sa propre carte.",
        "Pour toute question ou pour signaler un contenu, écrivez-nous sur WhatsApp.",
      ]}
      sections={[
        {
          id: "editeur", title: "Éditeur du site",
          body: <>
            <p>Le site et l’application TouchCard Business sont édités par :</p>
            <InfoRows rows={[
              ["Nom commercial", LEGAL.brand],
              ["Exploitant", LEGAL.publisherName || PENDING],
              ["Statut", LEGAL.status || PENDING],
              ["ICE", LEGAL.ice || PENDING],
              ["Identifiant fiscal", LEGAL.identifiantFiscal || PENDING],
              ["Immatriculation", LEGAL.registre || PENDING],
              ["Adresse", [LEGAL.address, LEGAL.city].filter(Boolean).join(", ")],
              ["Contact", <span key="c"><A href={wa}>WhatsApp {whatsappDisplay(LEGAL.whatsapp)}</A>{LEGAL.email && <> · <A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A></>}</span>],
            ]} />
            <p>Directeur de la publication : {LEGAL.publisherName || "l’exploitant de TouchCard Business"}.</p>
          </>,
        },
        {
          id: "hebergement", title: "Hébergement",
          body: <>
            <InfoRows rows={[
              ["Application", <span key="h">{LEGAL.host.name} · {LEGAL.host.detail} · <A href={LEGAL.host.site}>{LEGAL.host.site.replace("https://", "")}</A></span>],
              ["Données", <span key="d">{LEGAL.database.name} · {LEGAL.database.detail} · <A href={LEGAL.database.site}>{LEGAL.database.site.replace("https://", "")}</A></span>],
            ]} />
          </>,
        },
        {
          id: "service", title: "Le service",
          body: <>
            <p>TouchCard Business permet aux professionnels de créer une carte de visite digitale, partagée par carte NFC, QR code ou lien, et de recevoir des demandes de leurs propres clients : commandes, réservations, rendez-vous, devis.</p>
            <p>L’achat d’une carte est régi par nos <A href="/cgv">conditions générales de vente</A>. Le traitement des données personnelles est décrit dans notre <A href="/confidentialite">politique de confidentialité</A>.</p>
          </>,
        },
        {
          id: "contenus", title: "Contenus publiés par les clients",
          body: <>
            <p>Chaque carte publique (adresse en <strong>/p/…</strong>) est rédigée par le professionnel qui en est titulaire : textes, photos, prix, horaires, liens. Il en est seul responsable et garantit en détenir les droits.</p>
            <p>Sont interdits notamment :</p>
            <Bullets items={[
              "les contenus illicites, trompeurs, diffamatoires ou portant atteinte à la vie privée d’autrui ;",
              "l’usage de marques, logos ou photos sans autorisation ;",
              "la vente de produits ou services interdits par la loi marocaine.",
            ]} />
            <Callout>Vous constatez un contenu illicite sur une carte ? Signalez-le-nous sur <A href={wa}>WhatsApp</A> en indiquant l’adresse de la carte. Nous pouvons dépublier une carte sans préavis en cas de contenu manifestement illicite.</Callout>
          </>,
        },
        {
          id: "propriete", title: "Propriété intellectuelle",
          body: <>
            <p>La marque TouchCard, le logo, le design du site, les modèles de cartes et le logiciel sont la propriété de l’exploitant de TouchCard Business. Toute reproduction sans autorisation écrite est interdite.</p>
            <p>Les contenus ajoutés par un client sur sa carte restent sa propriété. Il nous autorise uniquement à les héberger et à les afficher pour faire fonctionner sa carte.</p>
          </>,
        },
        {
          id: "responsabilite", title: "Responsabilité",
          body: <>
            <p>Nous faisons le nécessaire pour que le site et les cartes soient disponibles en continu, sans pouvoir le garantir en cas de maintenance, de panne d’un prestataire technique ou de force majeure.</p>
            <p>Les liens vers des sites tiers (réseaux sociaux, Google Maps, WhatsApp…) sont fournis pour faciliter l’usage des cartes : nous ne contrôlons pas ces sites.</p>
          </>,
        },
        {
          id: "droit", title: "Droit applicable",
          body: <p>Le site est soumis au droit marocain. En cas de litige, une solution amiable est recherchée en priorité ; à défaut, les tribunaux marocains compétents sont saisis.</p>,
        },
      ]}
    />
  );
}
