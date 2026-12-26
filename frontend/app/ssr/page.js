import { PortalDashboard } from "@/components/portal-dashboard";
import { fetchPortalData } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mode SSR | Ruang UKM",
};

export default async function SSRPage() {
  const result = await fetchPortalData();
  return <PortalDashboard data={result.data} errorMessage={result.errorMessage} mode="ssr" />;
}
