import { CUSTOMERS_FULL, cleanCustomerInput, cleanJobInput } from "@/lib/domain/design/crm";
import { answer, readBody, requireMember } from "@/lib/server/design-context";
import { LIST_PAGE, createCustomer, listCustomers, pageOf } from "@/lib/server/design-crm-repo";

/**
 * GET: the business's customers, whoever something last happened with first,
 * each with how many jobs they have and the one stage to show beside them.
 * The first time a business asks, its sample customer is added.
 */
export async function GET(request: Request) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    // A page at a time (?page=n), as the jobs: a business with thousands of customers is more than one answer may carry.
    const page = pageOf(request);
    const rows = await listCustomers(who.member.businessId, { offset: page * LIST_PAGE, limit: LIST_PAGE + 1 });
    return Response.json({ ok: true, customers: rows.slice(0, LIST_PAGE), more: rows.length > LIST_PAGE });
  });
}

/**
 * POST { firstName, lastName (or name), phone, email, address, lat, lng,
 * source, notes, deal?, owner? }: a new customer, checked first. With an address,
 * their first job is made for it (a lead called "Solar") and answered as
 * `job`; without one, or with `deal: false`, `job` is null.
 */
export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("design");
    if ("refuse" in who) return who.refuse;
    const read = await readBody(request, 20_000);
    if ("refuse" in read) return read.refuse;
    const customer = cleanCustomerInput(read.body);
    if (!customer.ok) return Response.json({ ok: false, message: customer.message }, { status: 422 });
    const { address, lat, lng } = customer.value;
    // `deal: false` adds the customer alone: the screen then asks whether to start a deal for them.
    const job = address && read.body.deal !== false ? cleanJobInput({ address, lat, lng }) : null;
    const made = await createCustomer(
      who.member.businessId,
      customer.value,
      job?.ok ? job.value : null,
      who.member.email,
      typeof read.body.owner === "string" ? read.body.owner : null,
    );
    if (made === "full") return Response.json({ ok: false, message: CUSTOMERS_FULL }, { status: 422 });
    return Response.json({ ok: true, customer: made.customer, job: made.job });
  });
}
