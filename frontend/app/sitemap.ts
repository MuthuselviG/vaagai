import { MetadataRoute } from "next";
import {
  fetchCAAvailableMonths,
  CA_UNIT_ORDER,
  fetchRohitKalaiClass6HistoryTerm1Units,
  fetchRohitKalaiClass6HistoryTerm2Units,
  fetchVerifiedCreatorSlugs,
  fetchReadingPacks,
} from "../lib/supabase";
import { OWN_READING_PAGE } from "../lib/packTests";

// Rebuilt hourly so a pack added to the database shows up without a deploy.
export const revalidate = 3600;

const BASE = "https://mcqpalagu.in";

// Same year list used by the /mock and /subjects PYQ links.
const PYQ_YEARS = [2025, 2024, 2022, 2019, 2018, 2016, 2014, 2013, 2012];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const months = await fetchCAAvailableMonths().catch(() => [] as string[]);
  const term1Units = await fetchRohitKalaiClass6HistoryTerm1Units().catch(() => []);
  const term2Units = await fetchRohitKalaiClass6HistoryTerm2Units().catch(() => []);
  const creatorSlugs = await fetchVerifiedCreatorSlugs().catch(() => [] as string[]);

  const packPages = (await fetchReadingPacks().catch(() => []))
    .filter((pack) => !OWN_READING_PAGE[pack.id])
    .map((pack) => ({ url: `${BASE}${pack.path}`, lastModified: new Date(pack.created_at), changeFrequency: "monthly" as const, priority: 0.7 }));

  const yearPages = PYQ_YEARS.flatMap((year) => [
    { url: `${BASE}/mock/${year}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${BASE}/pyq/group4/${year}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
  ]);

  const expertPages = creatorSlugs.map((slug) => ({
    url: `${BASE}/experts/${slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const TERM1_UNITS_PATH = "/tnpsc-study-materials/rohit-kalai/class-6-history-samacheer-kalvi/term-1/units";
  const TERM2_UNITS_PATH = "/tnpsc-study-materials/rohit-kalai/class-6-history-samacheer-kalvi/term-2/units";

  const rohitKalaiUnitPages = [
    {
      url: `${BASE}${TERM1_UNITS_PATH}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...term1Units.map((u) => ({
      url: `${BASE}${TERM1_UNITS_PATH}/${u.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    {
      url: `${BASE}${TERM2_UNITS_PATH}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...term2Units.map((u) => ({
      url: `${BASE}${TERM2_UNITS_PATH}/${u.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  const monthPages = months.flatMap((month) => {
    const unitPages = CA_UNIT_ORDER.flatMap((slug) => [
      {
        url: `${BASE}/tnpsc-study-materials/current-affairs/${month}/${slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      },
      {
        url: `${BASE}/tnpsc-study-materials/current-affairs/${month}-tamil/${slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      },
    ]);
    return [
      {
        url: `${BASE}/tnpsc-study-materials/current-affairs/${month}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
      {
        url: `${BASE}/tnpsc-study-materials/current-affairs/${month}-tamil`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
      ...unitPages,
    ];
  });

  return [
    { url: BASE, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE}/subjects`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/tnpsc-study-materials`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/current-affairs/boss-battle`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/current-affairs/boss-battle-tamil`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/current-affairs`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/tnpsc-study-materials/current-affairs`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/tnpsc-study-materials/ai-tnpsc-group-4-pyq-analysis`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/tnpsc-study-materials/ai-tnpsc-group-4-pyq-analysis-tamil`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/mock`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/experts`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/tnpsc-study-materials/er-thangamuthu/tvk-maths/test-01`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/tnpsc-study-materials/er-thangamuthu/tvk-maths/group-1-maths-pyq`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/tnpsc-study-materials/rohit-kalai/class-6-history-samacheer-kalvi`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/tnpsc-study-materials/rohit-kalai/class-6-history-samacheer-kalvi/term-1`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/tnpsc-study-materials/daily-gk-thoughts/june-2026`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/tnpsc-study-materials/er-thangamuthu/niti-aayog`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    ...rohitKalaiUnitPages,
    ...packPages,
    ...monthPages,
    ...yearPages,
    ...expertPages,
  ];
}
