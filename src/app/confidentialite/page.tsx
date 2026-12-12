import type { Metadata } from "next";
import { A, Bullets, Callout, InfoRows, LegalPage } from "@/components/legal/legal-page";
import { LEGAL, whatsappDisplay } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Données collectées par TouchCard Business, utilisation, conservation et exercice de vos droits (loi 09-08).",
  alternates: { canonical: "/confidentialite" },
};

export default function ConfidentialitePage() {
  const wa = `https://wa.me/${LEGAL.whatsapp}`;
  return (
    <LegalPage
      path="/confidentialite"
      eyebrow="Données personnelles"
      title="Politique de confidentialité"
      intro="Quelles données nous collectons, pourquoi, qui y a accès, combien de temps nous les gardons et comment exercer vos droits, conformément à la loi n° 09-08."
      summary={[
        "Nous ne collectons que ce qui sert à créer et faire fonctionner votre carte.",
        "Nous ne vendons jamais vos données et n’affichons aucune publicité.",
        "Les statistiques des cartes ne gardent ni adresse IP ni identifiant du visiteur.",
        "Vous pouvez accéder à vos données, les corriger ou les supprimer à tout moment.",
      ]}
      sections={[
        {
          id: "responsable", title: "Responsable du traitement",
          body: <>
            <InfoRows rows={[
              ["Responsable", LEGAL.publisherName || LEGAL.brand],
              ["Contact", <span key="c"><A href={wa}>WhatsApp {whatsappDisplay(LEGAL.whatsapp)}</A>{LEGAL.email && <> · <A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A></>}</span>],
              ["Déclaration CNDP", LEGAL.cndpReference || "Déclaration en cours auprès de la CNDP"],
            ]} />
            <p>Pour les demandes que vos propres clients envoient depuis votre carte (commandes, réservations, rendez-vous…), c’est <strong>vous, professionnel</strong>, qui êtes responsable de ces données ; TouchCard les héberge et les traite uniquement pour votre compte.</p>
          </>,
        },
        {
          id: "donnees", title: "Données collectées",
          body: <>
            <InfoRows rows={[
              ["Demande de carte", "Nom, nom de l’entreprise, téléphone, e-mail, ville, secteur d’activité, besoins, liens (site, réseaux sociaux), carte choisie."],
              ["Espace client", "E-mail de connexion, mot de passe (chiffré, jamais lisible par nous), contenu de la carte (textes, photos, prix, horaires, adresse)."],
              ["Visiteurs d’une carte", "Compteurs anonymes de vues, de scans NFC ou QR et de clics. Aucune adresse IP ni identifiant n’est enregistré."],
              ["Formulaires d’une carte", "Nom, téléphone, e-mail facultatif, message, dates, articles choisis ; selon le métier : véhicule et dates de location, motif d’un rendez-vous, informations d’inscription d’un élève (saisies par un parent)."],
            ]} />
            <Callout>Rendez-vous médicaux : ne renseignez que le strict nécessaire. Le motif du rendez-vous est facultatif et n’est visible que par le cabinet concerné.</Callout>
          </>,
        },
        {
          id: "finalites", title: "Pourquoi nous les utilisons",
          body: <Bullets items={[
            "Traiter votre demande, vous contacter sur WhatsApp et créer votre espace (exécution de la commande).",
            "Publier votre carte et transmettre les demandes de vos clients dans votre espace, avec une notification par e-mail.",
            "Vous proposer un premier texte de profil à partir des informations de votre demande (assistance par intelligence artificielle, que vous relisez avant publication).",
            "Vous montrer les statistiques de votre carte.",
            "Assurer la sécurité du service : limitation des envois abusifs, prévention de la fraude.",
            "Respecter nos obligations comptables et légales.",
          ]} />,
        },
        {
          id: "destinataires", title: "Qui y a accès",
          body: <>
            <p>Vos données sont accessibles uniquement à l’équipe TouchCard qui gère votre demande et, pour les demandes reçues via votre carte, à vous seul. Chaque espace est cloisonné : un client ne voit jamais les données d’un autre.</p>
            <p>Nous faisons appel à des prestataires techniques, qui n’utilisent pas vos données pour leur propre compte :</p>
            <Bullets items={[
              <><strong>{LEGAL.database.name}</strong> : base de données et connexion sécurisée.</>,
              <><strong>{LEGAL.host.name}</strong> : hébergement de l’application.</>,
              <><strong>Google</strong> : envoi des e-mails (Gmail), aide à la rédaction du profil (Gemini), plan Google Maps affiché sur les cartes qui ont une adresse, ajout à Google Wallet si vous l’utilisez.</>,
              <><strong>Apple</strong> : ajout à Apple Wallet, si vous l’utilisez.</>,
              <><strong>WhatsApp</strong> : uniquement lorsque vous choisissez d’écrire ou de répondre par WhatsApp.</>,
            ]} />
            <p>Certains de ces prestataires sont situés hors du Maroc. Ces transferts sont limités au fonctionnement du service et encadrés par les garanties de ces prestataires. Nous ne vendons ni ne louons aucune donnée.</p>
          </>,
        },
        {
          id: "conservation", title: "Durée de conservation",
          body: <InfoRows rows={[
            ["Demande non aboutie", "12 mois après le dernier échange, puis suppression."],
            ["Espace client et carte", "Tant que le compte existe ; supprimés dans les 30 jours après une demande de suppression."],
            ["Demandes reçues via une carte", "Tant que le professionnel les conserve dans son espace ; supprimées avec son compte."],
            ["Pièces comptables", "Durée imposée par la loi."],
          ]} />,
        },
        {
          id: "cookies", title: "Cookies",
          body: <>
            <p>Nous utilisons uniquement les cookies nécessaires au maintien de votre connexion à l’espace client. La langue choisie est mémorisée dans votre navigateur. Aucun cookie publicitaire ni outil de suivi commercial.</p>
            <p>Le plan Google Maps affiché sur certaines cartes peut déposer des cookies Google, régis par la politique de confidentialité de Google.</p>
          </>,
        },
        {
          id: "securite", title: "Sécurité",
          body: <Bullets items={[
            "Connexion chiffrée (HTTPS) sur tout le site.",
            "Mots de passe chiffrés ; mot de passe provisoire remplacé par le vôtre à la première connexion.",
            "Accès aux données contrôlé espace par espace dans la base de données.",
            "Limitation automatique des envois répétés depuis les formulaires publics.",
          ]} />,
        },
        {
          id: "droits", title: "Vos droits",
          body: <>
            <p>Conformément à la loi n° 09-08, vous pouvez à tout moment :</p>
            <Bullets items={[
              "accéder à vos données et en obtenir une copie ;",
              "les faire corriger ou compléter (la plupart se modifient directement depuis votre espace) ;",
              "vous opposer à leur utilisation pour un motif légitime, ou demander leur suppression.",
            ]} />
            <Callout>Écrivez-nous sur <A href={wa}>WhatsApp {whatsappDisplay(LEGAL.whatsapp)}</A>{LEGAL.email && <> ou à <A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A></>}. Nous répondons sous 30 jours au plus. Vous pouvez aussi saisir la CNDP : <A href="https://www.cndp.ma">www.cndp.ma</A>.</Callout>
            <p>Si vous avez envoyé une demande à un professionnel via sa carte (commande, rendez-vous…), adressez-vous d’abord à lui : il est responsable de ces données. Nous l’aiderons à répondre.</p>
          </>,
        },
        {
          id: "modifications", title: "Modifications",
          body: <p>Cette politique peut évoluer avec le service. La date de mise à jour figure en haut de la page ; en cas de changement important, les clients sont prévenus dans leur espace ou par e-mail. Voir aussi nos <A href="/mentions-legales">mentions légales</A> et nos <A href="/cgv">conditions générales de vente</A>.</p>,
        },
      ]}
    />
  );
}
