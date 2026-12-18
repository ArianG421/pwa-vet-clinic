import Image from "next/image";
import { banners, type BannerName } from "@/lib/site-images";

// Photo strip without text at the top of every subpage, as on the clinic's
// site. Decorative, so the alt text is empty; the page's h1 follows below.
export function PageBanner({ name }: { name: BannerName }) {
  const banner = banners[name];
  return (
    <div className="relative h-40 w-full overflow-hidden sm:h-56 lg:h-[19rem]">
      <Image
        src={banner.src}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: name === "field" ? "center 62%" : "center 55%" }}
      />
    </div>
  );
}
