/**
 * Supported cities and localities (slugs). Validated on every profile write.
 * Adding a city = adding an entry here (no migration needed). Labels are for clients.
 */
export const SUPPORTED_LOCATIONS = {
  mumbai: {
    label: "Mumbai",
    state: "Maharashtra",
    localities: {
      andheri: "Andheri",
      powai: "Powai",
      bandra: "Bandra",
      thane: "Thane",
      "navi-mumbai": "Navi Mumbai",
      goregaon: "Goregaon",
      malad: "Malad",
      "vile-parle": "Vile Parle",
      santacruz: "Santacruz",
      khar: "Khar",
      juhu: "Juhu",
      ghatkopar: "Ghatkopar",
      chembur: "Chembur",
      kurla: "Kurla",
      bkc: "Bandra Kurla Complex",
      "lower-parel": "Lower Parel",
      worli: "Worli",
      dadar: "Dadar",
      vashi: "Vashi",
      kharghar: "Kharghar",
    },
  },
} as const satisfies Record<string, { label: string; state: string; localities: Record<string, string> }>;

export type CitySlug = keyof typeof SUPPORTED_LOCATIONS;

export const CITY_SLUGS = Object.keys(SUPPORTED_LOCATIONS) as [CitySlug, ...CitySlug[]];

export function isSupportedLocality(city: string, locality: string): boolean {
  const entry = SUPPORTED_LOCATIONS[city as CitySlug];
  return Boolean(entry && Object.hasOwn(entry.localities, locality));
}
