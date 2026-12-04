/**
 * Everything under Settings, in the order of its own nav: the second column
 * beside the product's sections. `soon` marks a page that is named and has
 * its place, and says plainly that it isn't built yet.
 */
export const SETTINGS: { title: string; items: { slug: string; label: string; soon?: string; staff?: true; href?: string }[] }[] = [
  {
    title: "CRM",
    items: [
      { slug: "deal-fields", label: "Deal fields" },
      { slug: "pipelines", label: "Pipeline automations" },
      { slug: "targets", label: "Sales targets" },
      { slug: "lead-inbox", label: "Sol's mailbox" },
      { slug: "zapier", label: "Zapier" },
      { slug: "import", label: "Bring in contacts and deals" },
      { slug: "pylon", label: "Bring in from Pylon" },
      { slug: "hubspot", label: "Bring in from HubSpot" },
    ],
  },
  {
    title: "Pricing",
    items: [
      { slug: "price-lists", label: "Price lists" },
      { slug: "datasheets", label: "Product datasheets" },
      { slug: "parts", label: "Parts on every job" },
      { slug: "installation-rates", label: "Installation rates" },
      { slug: "commission", label: "Sales commission" },
      { slug: "margin", label: "Margin and fixed costs" },
    ],
  },
  {
    title: "Library",
    items: [{ slug: "standards", label: "Standards and regulations" }],
  },
  {
    title: "Proposal defaults",
    items: [
      { slug: "electricity", label: "Electricity rates" },
      { slug: "company", label: "Company details" },
      { slug: "theme", label: "Logo, theme, colours and fonts" },
      { slug: "wording", label: "About you and wording" },
      { slug: "customiser", label: "Proposal customiser" },
      { slug: "payment", label: "Payment terms and bank details" },
      { slug: "warranty", label: "Workmanship warranty" },
      { slug: "conditions", label: "Special conditions" },
      { slug: "terms", label: "Terms and conditions" },
      { slug: "installation-time", label: "Installation time" },
      { slug: "signed-emails", label: "Emails for proposals and chat" },
    ],
  },
  {
    title: "After the sale",
    items: [
      { slug: "suppliers", label: "Suppliers and ordering" },
      { slug: "installers", label: "Installers" },
      { slug: "installer-invoices", label: "Installer invoices" },
      { slug: "automations", label: "Customer reminders" },
    ],
  },
  {
    title: "Business",
    items: [
      { slug: "users", label: "Users and permissions" },
      { slug: "calls", label: "Phone assistant" },
      { slug: "usage", label: "Usage" },
      { slug: "billing", label: "Billing" },
      { slug: "xero", label: "Xero" },
      { slug: "card-payments", label: "Payment gateway" },
    ],
  },
  {
    // RENUABL's own staff only (`ADMIN_EMAILS`): never shown to a business.
    title: "RENUABL staff",
    items: [
      { slug: "view-as", label: "View as", staff: true },
      // renuabl.com.au's own visitors (29 Nov 2026): the staff page, opened from here with the Business sign-in.
      { slug: "analytics", label: "Website analytics", staff: true, href: "/design/analytics" },
    ],
  },
];

export const SETTINGS_HOME = "/design/settings";
export const settingsPath = (slug: string) => `${SETTINGS_HOME}/${slug}`;
export const settingBySlug = (slug: string) => SETTINGS.flatMap((g) => g.items).find((i) => i.slug === slug) ?? null;
