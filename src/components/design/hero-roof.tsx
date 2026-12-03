import Image from "next/image";

/**
 * The front page hero's picture (3 Dec 2026, Martin: something more relatable to a solar retailer than Sol's sun; "Don't use
 * a fake house, use the home from the mobile examples… a cropped version of it… the bottom control dock in view"): the real
 * designer on a phone, panels being laid on a roof with the loupe, the panel counter and the dock along its foot. A crop of
 * phone-lay.webp, the screenshot Manage on the go shows; no address is on it.
 */
export function HeroRoof() {
  return (
    <div className="relative mx-auto mt-8 w-full max-w-[20rem] sm:mt-10 sm:max-w-[24rem]">
      <div className="overflow-hidden rounded-[1.75rem] bg-primary p-1.5 shadow-lift ring-1 ring-ink/10">
        <Image
          src="/design/landing/hero-roof.webp"
          alt="The RENUABL designer on a phone: panels being laid on a roof, with the panel counter and the tool dock"
          width={720}
          height={536}
          priority
          sizes="(min-width: 640px) 24rem, 20rem"
          className="block h-auto w-full rounded-[1.4rem]"
        />
      </div>
    </div>
  );
}
