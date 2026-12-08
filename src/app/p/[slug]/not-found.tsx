import { NotFoundView } from "@/components/common/not-found-view";

export default function CardNotFound() {
  return <NotFoundView title="Carte introuvable" text="Cette carte n’existe pas ou n’est plus publiée par son titulaire. Demandez-lui un nouveau lien ou scannez à nouveau son QR code." />;
}
