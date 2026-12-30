import { siteUrl } from "./site";

export default function sitemap() {
  const lastModified = new Date();
  return [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: siteUrl + "/about",
      lastModified,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: siteUrl + "/grow",
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
