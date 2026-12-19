import { ProspectIntake } from "@/components/prospects/prospect-intake";
import { getPublicPricing } from "@/lib/public-pricing";

export default async function DemandePage() {
  return <ProspectIntake pricing={await getPublicPricing()} />;
}
