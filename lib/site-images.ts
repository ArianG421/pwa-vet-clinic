// Photos and illustrations from the clinic's current site
// (oresundsveterinarklinik.se), stored as webp in public/images/site.
// The clinic approved their use on the new site (see the decision log).
//
// Banners are decorative strips at the top of each subpage, without text,
// just as on the clinic's site, so their alt text is empty.

export type SiteImage = { src: string; width: number; height: number };

const img = (name: string, width: number, height: number): SiteImage => ({
  src: `/images/site/${name}.webp`,
  width,
  height,
});

export const banners = {
  field: img("banner-field", 1920, 1097), // rapeseed field under a blue sky
  bridge: img("banner-bridge", 1280, 854), // the Öresund bridge
  meadow: img("banner-meadow", 1920, 1280), // beach meadow
} as const;

export type BannerName = keyof typeof banners;

export const logo = { src: "/images/site/logo.webp", width: 400, height: 144 };
export const logoWhite = { src: "/images/site/logo-white.webp", width: 400, height: 144 };

export const heroImages = [img("hero-1", 1920, 851), img("hero-2", 1920, 851), img("hero-3", 1920, 851)];

export const homeIntroImage = img("home-intro", 1260, 840);
export const dogOutline = img("dog-outline", 281, 227);
export const petsIllustration = img("pets", 203, 131);
export const aboutImage = img("about", 1080, 1350);

// "Inför ett besök" and the shop page.
export const visitImages = {
  reception: img("visit-reception", 1100, 1467),
  vaccination: img("visit-vaccination", 1100, 1467),
  surgery: img("visit-surgery", 1100, 1467),
  xray: img("visit-xray", 1066, 1030),
} as const;
export const shopImage = img("shop", 1600, 749);

type CategoryImages = { banner: BannerName; icon: string; photos: SiteImage[] };

// Keyed by service category slug (lib/data/services.ts).
export const categoryImages: Record<string, CategoryImages> = {
  surgery: { banner: "field", icon: "surgery", photos: [img("service-surgery", 1160, 1547)] },
  "preventive-care": { banner: "field", icon: "preventive-care", photos: [img("service-preventive-care", 957, 940)] },
  dental: { banner: "field", icon: "dental", photos: [img("service-dental", 1160, 954), img("service-dental-2", 1160, 1401)] },
  diagnostics: { banner: "bridge", icon: "diagnostics", photos: [img("service-diagnostics", 1160, 1547)] },
  imaging: { banner: "bridge", icon: "imaging", photos: [img("service-imaging", 1024, 717)] },
  orthopedics: {
    banner: "meadow",
    icon: "orthopedics",
    photos: [img("service-orthopedics", 800, 1067), img("service-orthopedics-2", 800, 1067)],
  },
  endoscopy: { banner: "field", icon: "endoscopy", photos: [img("service-endoscopy", 1160, 773)] },
  emergency: { banner: "meadow", icon: "emergency", photos: [img("service-emergency", 1160, 774)] },
};

export function categoryIconSrc(slug: string): string {
  return `/images/site/icons/${categoryImages[slug]?.icon ?? slug}.webp`;
}

// Staff portraits by team member slug (lib/data/team.ts). A member without
// a photo gets a placeholder; remove an entry here when someone leaves.
export const staffPhotos: Record<string, string> = {
  "johanna-wadstrom": "johanna",
  "yaacob-sharon": "yaacob",
  "elina-thern": "elina",
  "dragan-panic": "dragan",
  "elisabet-kinnby": "elisabet",
  "katrine-lindegaard": "katrine",
  "josefine-lofgren": "josefine",
  "malin-freij": "malin",
  "emelie-stavenheim": "emelie",
  "paulina-engbe": "paulina",
  "emma-anna-panic": "emma",
  "linn-hanssen": "linn",
  "caroline-dahlgren": "caroline",
  "ellinor-wernquist": "ellinor",
  "annika-eriksson": "annika",
};

export function staffPhotoSrc(slug: string): string | null {
  const name = staffPhotos[slug];
  return name ? `/images/site/staff/${name}.webp` : null;
}

// Four illustrations under the emergency page text, as on the clinic's site.
export const emergencyIllustrations = [
  img("emergency-cat", 750, 310),
  img("emergency-paw", 750, 311),
  img("emergency-dog", 750, 310),
  img("emergency-heart", 750, 310),
];
