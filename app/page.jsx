import HomeClient from "./components/HomeClient";
import { getApprovedReviews, getPublishedOpportunities, getSiteSettings } from "../lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [settings, opportunities, approvedReviews] = await Promise.all([
    getSiteSettings(),
    getPublishedOpportunities(),
    getApprovedReviews(),
  ]);

  return (
    <HomeClient
      settings={settings}
      opportunities={opportunities}
      reviews={approvedReviews}
    />
  );
}
