import HomeClient from "./components/HomeClient";
import { getPublishedOpportunities, getSiteSettings } from "../lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [settings, opportunities] = await Promise.all([
    getSiteSettings(),
    getPublishedOpportunities(),
  ]);

  return <HomeClient settings={settings} opportunities={opportunities} />;
}
