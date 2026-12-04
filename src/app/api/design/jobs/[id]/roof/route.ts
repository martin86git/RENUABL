import { answer, requireMember, viewerOf } from "@/lib/server/design-context";
import { jobById } from "@/lib/server/design-crm-repo";
import { keptPicture, roofImagery } from "@/lib/server/design-nearmap-repo";
import { satelliteImage } from "@/lib/server/roof-view";

/**
 * GET: a deal's roof from above, at the designer's size, as its page shows it (4 Dec 2026, Martin: "it should default to
 * another image, only when say a nearmap image has been used for the latest design. but otherwise it should default to
 * the google map"): the Nearmap capture the roof's design is drawn on when that is the picture in use, else Google's.
 * Where it is comes from the deal, never the request; only a deal this member may see.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return answer(async () => {
    const { id } = await ctx.params;
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const found = await jobById(who.member.businessId, id, viewerOf(who.member));
    const job = found?.job;
    if (!job || job.lat === null || job.lng === null) return new Response(null, { status: 404 });
    const { lat, lng } = job;
    try {
      if (job.projectId) {
        const imagery = await roofImagery(who.member.businessId, lat, lng).catch(() => null);
        if (imagery && imagery.use !== "google") {
          const bytes = await keptPicture(who.member.businessId, lat, lng, imagery.use).catch(() => null);
          if (bytes)
            return new Response(new Uint8Array(bytes), {
              headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=300" },
            });
        }
      }
      return (
        (await satelliteImage({ line: "", suburb: "", state: "", postcode: "", lat, lng }, "designer")) ??
        new Response(null, { status: 404 })
      );
    } catch {
      return new Response(null, { status: 502 });
    }
  });
}
