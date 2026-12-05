/**
 * Updates: what has changed in RENUABL, a day a row, newest first, each change in a few words with where it applies
 * (1 Nov 2026, Martin: Primero's copied across, wave 7). Written by hand: add a line here with each change someone
 * using the product would notice, in plain words, never a file or function name. Everyone sees the same list; a count
 * on the gear says how many came in since that person last opened it. Pure, tested.
 */
import type { ISODate } from "../types";

export interface Update {
  day: ISODate;
  area: string;
  words: string;
}

export const UPDATES: readonly Update[] = [
  {
    day: "2026-12-05",
    area: "Sales",
    words:
      "Commission: each salesperson sees their own for the period, how close they are to the hurdle and what their proposals out would add.",
  },
  {
    day: "2026-12-05",
    area: "Settings",
    words: "Sales commission by system size, a set amount a sale, or a share of the margin, each with a hurdle and a cap if you want.",
  },
  {
    day: "2026-12-05",
    area: "Today",
    words: "Type /address, or design and a street, in Sol's box on Today to open the designer on that roof.",
  },
  {
    day: "2026-12-05",
    area: "Today",
    words: "Your logo sits beside RENUABL at the top, and Sol’s box on Today finds too: type / for a customer or deal.",
  },
  {
    day: "2026-12-05",
    area: "Voice agents",
    words: "In the dial pad, type # to find a deal: Sol reads where it's at and suggests what your agent will call about.",
  },
  {
    day: "2026-12-05",
    area: "Voice agents",
    words: "Choose which sales agent rings new leads from your website, from its roles.",
  },
  {
    day: "2026-12-05",
    area: "Voice agents",
    words:
      "Give your voice agent a number to ring and what to do on the call, from the dial pad in its window: a supplier, a support line, a network.",
  },
  {
    day: "2026-12-05",
    area: "Voice agents",
    words: "Your agent's window is calmer: its chats and the contacts open from rounds at the top right.",
  },
  {
    day: "2026-12-05",
    area: "Team chat",
    words:
      "Deal chats have their own tab: Team, Deals, Customers. A request marked done no longer counts as unread. Sol is on the floating bar.",
  },
  {
    day: "2026-12-05",
    area: "Settings",
    words: "Sol stops reading your mailbox for the day if something floods it, tells you, and Keep reading today lifts it.",
  },
  {
    day: "2026-12-05",
    area: "Settings",
    words: "Sol checks your mailbox every ten minutes in business hours again, and says when he next checks and what it has cost.",
  },
  {
    day: "2026-12-04",
    area: "Settings",
    words: "Give Sol a mailbox of his own: he answers what isn't a lead after a countdown, and leaves prices and bookings for you.",
  },
  {
    day: "2026-12-04",
    area: "Deals",
    words: "A deal's timeline can show everything, or only its notes, emails or calls, each with how many there are.",
  },
  {
    day: "2026-12-04",
    area: "Team chat",
    words: "Sol flags Reply needed and Book installation in a deal's chat, and clears them once answered or booked.",
  },
  {
    day: "2026-12-04",
    area: "Team chat",
    words: "Sol's requests on a deal lead with what is needed, such as Design required, with the customer's own words behind Context.",
  },
  {
    day: "2026-12-04",
    area: "Sol",
    words: "A picture you send Sol shows in your message as a picture, and opens larger when pressed; a PDF shows as a tile with its name.",
  },
  {
    day: "2026-12-03",
    area: "RENUABL admin",
    words: "The live test call opens larger, can be resized, and has a box on its left to tell the agent what to mention.",
  },
  {
    day: "2026-12-03",
    area: "RENUABL admin",
    words: "Test calls from the homepage show on their own tab as they ring, with how each ended, its summary and what was said.",
  },
  {
    day: "2026-12-03",
    area: "CRM",
    words: "Zapier: a private address for your Zaps or website form. Each lead posted becomes a deal at once.",
  },
  {
    day: "2026-12-03",
    area: "Voice agents",
    words: "Voice agents: Making calls and Answering calls each have their own settings, with a first question and objective for calls in.",
  },
  {
    day: "2026-12-03",
    area: "Settings",
    words: "Add-ons in the settings menu: switch on Sol AI, Voice AI or Marketing to see their plans.",
  },
  {
    day: "2026-12-03",
    area: "Designer",
    words: "Proceed to proposal opens the proposal from any roof, and the quote now lists which designs go on it.",
  },
  {
    day: "2026-12-03",
    area: "Deals",
    words: "A deal shows the roof on the right and keeps the name in view as you scroll. Sol's card there has an X.",
  },
  {
    day: "2026-12-02",
    area: "CRM",
    words: "Lead inbox: list senders that are always leads, ones that never are, and subject words. It checks twice a day.",
  },
  {
    day: "2026-12-02",
    area: "CRM",
    words: "Bringing deals in: a stage two pipelines share, such as Installed, is offered under each of them.",
  },
  {
    day: "2026-12-02",
    area: "Deals",
    words:
      "A deal's Network tab now works through the pre-approval, then the grid connection once installed, with the network's portal a press away.",
  },
  {
    day: "2026-12-02",
    area: "Marketing",
    words: "Marketing lists are now filed in a column beside your contacts, with imported sheets under them, and a list can be renamed.",
  },
  {
    day: "2026-12-02",
    area: "Deals",
    words: "A won deal shows in the Post sale pipeline only, not in Sales as well.",
  },
  {
    day: "2026-12-02",
    area: "Deals",
    words: "Bringing deals in from HubSpot, every stage you have is offered, including ones you added, listed under your own pipelines.",
  },
  {
    day: "2026-12-02",
    area: "CRM",
    words: "Bring in from HubSpot: old deals still open come in as Lost, and one button moves old leads already in to Lost.",
  },
  {
    day: "2026-12-02",
    area: "Deals",
    words: "Deals can be filtered by the year they were made.",
  },
  {
    day: "2026-12-02",
    area: "CRM",
    words: "Lead inbox: connect another mailbox on the page, choose who each new deal goes to, and keep a customer's email on their deal.",
  },
  {
    day: "2026-12-02",
    area: "Deals",
    words:
      "Adding a stage asks only its name and where it goes. Bringing deals in from a sheet, you choose which of your stages each lands in.",
  },
  {
    day: "2026-12-01",
    area: "Everywhere",
    words: "Dark mode, under the cog: switch it on and RENUABL turns dark on this device.",
  },
  {
    day: "2026-12-01",
    area: "Voice agents",
    words: "A voice agent now has roles, all live at once: each kind of call goes to its own role, with its own script and reason.",
  },
  {
    day: "2026-12-01",
    area: "Calls",
    words: "A voice agent's window stays on screen with its calls, deals and settings open: the panels narrow to fit.",
  },
  {
    day: "2026-12-01",
    area: "Calls",
    words: "A voice agent's live call shows who it's talking to: their name, number and deal. An unknown caller shows by their number.",
  },
  {
    day: "2026-12-01",
    area: "Voice agents",
    words: "A voice agent’s settings are now folder tabs across the top, and the boxes you type in stand out from the card, light or dark.",
  },
  {
    day: "2026-12-01",
    area: "Calls",
    words: "A voice agent’s chat now opens beside its live call, and turns to that call when it ends.",
  },
  {
    day: "2026-12-01",
    area: "Voice agents",
    words: "A voice agent’s chat always stays on show: its calls open beside it, and each panel closes with its own X.",
  },
  {
    day: "2026-12-01",
    area: "Calls",
    words: "Voice agents never call anyone “New lead”: with no name on record they ask who they’re speaking with and keep it.",
  },
  {
    day: "2026-11-30",
    area: "Admin",
    words: "For staff, the analytics round in the menu is larger, ringed in orange, and opens inside RENUABL admin.",
  },
  {
    day: "2026-11-30",
    area: "Design tool",
    words: "Sol’s chat box now sits in the dock under him. The Ready to install checks close with a click outside.",
  },
  {
    day: "2026-11-30",
    area: "Website",
    words: "A link to renuabl.com.au shared in a text now shows a bolder picture: Sol large, with the voice agents beside him.",
  },
  {
    day: "2026-11-30",
    area: "Settings",
    words: "For staff, Website analytics is now a tab of RENUABL admin, and its link in the settings menu stands out in orange.",
  },
  {
    day: "2026-11-30",
    area: "Today",
    words: "On a phone, asking Sol from Today now drops the keyboard and his chat fills the screen, with no gap showing Today underneath.",
  },
  {
    day: "2026-11-30",
    area: "Marketing",
    words: "Type or paste emails onto a list, from Contacts or a campaign's send box. A test can go to up to 10 addresses.",
  },
  {
    day: "2026-11-30",
    area: "Billing",
    words: "Growth (marketing email and custom proposals) is now $59 a month, including GST.",
  },
  {
    day: "2026-11-30",
    area: "Front page",
    words: "Get started opens its own page: make your account with Google or your email, then choose your plan.",
  },
  {
    day: "2026-11-30",
    area: "Deals",
    words:
      "Each visit your customer makes to their proposal is on the deal's timeline: how long, where their time went and what they pressed.",
  },
  {
    day: "2026-11-30",
    area: "Proposals",
    words: "The proposal screen shows what your customer read, the systems they pressed, what they missed and what it may mean.",
  },
  {
    day: "2026-11-30",
    area: "Marketing",
    words: "Marketing has Reports: open, click, unsubscribe, bounce and spam rates for every campaign, a health check, and links clicked.",
  },
  {
    day: "2026-11-30",
    area: "Marketing",
    words:
      "In the email builder, a block's tools (Improve, centre, move, remove) now sit above the block instead of over its first line of words.",
  },
  {
    day: "2026-11-27",
    area: "Deals",
    words: "A won or signed deal leaves the Sales pipeline for Post sale by itself. Switch it off in Settings, Pipeline automations.",
  },
  {
    day: "2026-11-27",
    area: "Design tool",
    words: "Designer: fill in the solar, inverter and battery a home already has. Kept, it counts in the yield and the bill.",
  },
  {
    day: "2026-11-27",
    area: "Everywhere",
    words: "Every page has a close button beside minimise: it takes you back without keeping a tab.",
  },
  {
    day: "2026-11-27",
    area: "Marketing",
    words: "A dark logo on your emails now reads on a phone in dark mode too: it is outlined in white when the phone darkens the email.",
  },
  {
    day: "2026-11-27",
    area: "CRM",
    words: "Bring in from HubSpot has Check first: how many deals would join one already here, and which might be doubles.",
  },
  {
    day: "2026-11-27",
    area: "Support",
    words: "Add screenshots or photos to a support ticket or a reply: choose, paste or drop them in.",
  },
  {
    day: "2026-11-27",
    area: "Marketing",
    words: "Email builder: every logo you upload is kept. Hover your logo and press Switch logo to pick another or draw it larger.",
  },
  {
    day: "2026-11-27",
    area: "Marketing",
    words: "In a sequence, Add from a campaign starts an email from one you have already built, as a copy you can change.",
  },
  {
    day: "2026-11-27",
    area: "Marketing",
    words: "Email headings and words have 17 fonts to choose from, grouped as Plain, Serif and Display.",
  },
  {
    day: "2026-11-27",
    area: "Design tool",
    words: "When a design's light turns green, Ready to install shows over the roof with what was checked.",
  },
  {
    day: "2026-11-27",
    area: "Marketing",
    words:
      "A top bar, picture, picture tiles or video in an email can be made Full, Column or Narrow, so a bar lines up with the picture under it.",
  },
  {
    day: "2026-11-27",
    area: "Support",
    words: "RENUABL support, under the cog: raise a ticket when something isn't working and RENUABL answers there.",
  },
  {
    day: "2026-11-27",
    area: "Grid connections",
    words: "Raise on Grid connections, or ask Sol: the details and serials to copy, the network's portal, and where the connection stands.",
  },
  {
    day: "2026-11-27",
    area: "Sol",
    words: "Sol's draft emails have Polish, Relaxed, Professional and Formal buttons, and Cc addresses lock in as you type them.",
  },
  {
    day: "2026-11-27",
    area: "Settings",
    words: "Product datasheets also swaps sheets found online before for the Australian version, where there is one.",
  },
  {
    day: "2026-11-26",
    area: "Settings",
    words: "Product datasheets can now find every datasheet on your price lists in one go, the Australian version first.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "Pages you minimise and Sol's minimised chats now wait as tabs in a strip across the top of the screen, like a web browser's.",
  },
  {
    day: "2026-11-26",
    area: "Proposals",
    words: "Finding datasheets online now shows a spinner on the button and on each product it's looking for.",
  },
  {
    day: "2026-11-26",
    area: "Designer",
    words: "On a phone, laying panels shows a counter in the dock: panels, kW and how many to go. Portrait and landscape are larger.",
  },
  {
    day: "2026-11-26",
    area: "Pre-approvals",
    words:
      "Ask Sol for a network's pre-approval portal, or press Apply on Pre-approvals: the details to copy, the portal, where it stands.",
  },
  {
    day: "2026-11-26",
    area: "Everywhere",
    words: "A minimised page waits as a tab on the top left of the grey pad, on every page, named by its section.",
  },
  {
    day: "2026-11-26",
    area: "Everywhere",
    words: "Every page's minimise is now the same larger round, inside the grey pad's top right corner.",
  },
  {
    day: "2026-11-26",
    area: "Pre-approvals",
    words:
      "Ask Sol for a network's pre-approval portal, or press Apply on Pre-approvals: the details to copy, the portal, where it stands.",
  },
  {
    day: "2026-11-26",
    area: "Marketing",
    words: "Email buttons: choose a button's shape, size, width and colour, on a Button block and on the top bar's button.",
  },
  {
    day: "2026-11-26",
    area: "Today",
    words: "Minimise sits beside the chat's first message with a mark of its own; a minimised chat opens again from any page.",
  },
  {
    day: "2026-11-26",
    area: "Calls",
    words: "Calling from the computer: Note-taker on the call bar types up both sides live, then writes the call up on the deal.",
  },
  {
    day: "2026-11-26",
    area: "Voice agents",
    words: "Texting a customer from a voice agent's call window lets you sign off as yourself or as the agent.",
  },
  {
    day: "2026-11-26",
    area: "Design tool",
    words: "Sides now draws your panels on the angled photos as you lay them, beside the plan, on the side that shows them best.",
  },
  {
    day: "2026-11-26",
    area: "Settings",
    words: "Bring in from HubSpot shows a moving bar and a timer while it looks, so you can see it is still working.",
  },
  {
    day: "2026-11-26",
    area: "Settings",
    words: "Bring in from HubSpot joins a deal to the customer's existing deal for the same job, rather than making a second.",
  },
  {
    day: "2026-11-26",
    area: "Settings",
    words: "Bring in from Pylon now fills in the jobs your export brought in, with their signed PDFs, instead of skipping them.",
  },
  {
    day: "2026-11-26",
    area: "Deals",
    words: "A deal's timeline now says whenever its address changes. The designer moves a deal only after you say yes.",
  },
  {
    day: "2026-11-26",
    area: "Deals",
    words: "A deal's Installation details show its installer invoice: what the quote allowed, what was billed, and Compare.",
  },
  {
    day: "2026-11-26",
    area: "Marketing",
    words: "Email builder: a Top bar block (a line and a button above your logo) and a panel colour for any block.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "On a phone, Sol's chat stops above the foot bar, so its send button is never hidden behind it.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "On a phone, the dock's turning ball steps aside while Sol's chat is open, so his microphone isn't covered.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "In Sol's draft emails, pick a written web address and press Link to turn it into linked words.",
  },
  {
    day: "2026-11-26",
    area: "Everywhere",
    words: "A minus at the top right of a page puts it aside as a chip at the foot of the screen; press the chip to go back.",
  },
  {
    day: "2026-11-26",
    area: "Deals",
    words: "The deal's buttons down the left are a little smaller.",
  },
  {
    day: "2026-11-26",
    area: "Installations",
    words: "The job card lists each product's datasheet, for your team, the installer's link and the inspector.",
  },
  {
    day: "2026-11-26",
    area: "Proposals",
    words: "The configurator lists the datasheets for the system the customer has picked.",
  },
  {
    day: "2026-11-26",
    area: "Proposals",
    words: "Each quoted panel, inverter, battery and EV charger's datasheet is listed on the customer's proposal and its PDF.",
  },
  {
    day: "2026-11-26",
    area: "Proposals",
    words: "The proposal screen says which datasheets are missing, with a button to find them online.",
  },
  {
    day: "2026-11-26",
    area: "Settings",
    words: "Battery and EV charger datasheets can be uploaded or found online in Product datasheets.",
  },
  {
    day: "2026-11-26",
    area: "Voice agents",
    words: "The voice agent's window is taller, the chat on the left, its deals and settings as slim panels to the right.",
  },
  {
    day: "2026-11-26",
    area: "Voice agents",
    words: "Each call can have an objective: a call appointment, a home visit, an install date, or helping them go ahead.",
  },
  {
    day: "2026-11-26",
    area: "Voice agents",
    words: "A voice agent's script is numbered lines, and you can add a line to it directly.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "Sol's side panel and the box on a deal suggest the rest of a question too, and the team's common questions join your own.",
  },
  {
    day: "2026-11-26",
    area: "Today",
    words: "Sol's box learns from what you ask him: your own questions come up first as you type.",
  },
  {
    day: "2026-11-26",
    area: "Deals",
    words: "Tap the stage on a deal's cover to move it. Delete is now in the ⋯ menu, not a button of its own.",
  },
  {
    day: "2026-11-26",
    area: "Today",
    words:
      "Sol's box is a line taller, send and the microphone sit apart on the right, and it suggests the rest of a question as you type.",
  },
  {
    day: "2026-11-26",
    area: "Today",
    words: "Summarise, Write, Find and Technical are shortcuts inside Sol's box on Today.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "Sol counts new leads by the day the deal came in, and no longer corrects an earlier answer inside a new one.",
  },
  {
    day: "2026-11-25",
    area: "Proposals",
    words: "On a phone, tap one of your own blocks in the proposal builder to type its heading and words.",
  },
  {
    day: "2026-11-25",
    area: "Deals",
    words: "A deal opens on its timeline: every email, note, call, design saved and proposal, newest first.",
  },
  {
    day: "2026-11-25",
    area: "Proposals",
    words: "The proposal screen says what the configurator can't offer the customer yet, and why.",
  },
  {
    day: "2026-11-25",
    area: "Proposals",
    words: "A design not saved yet no longer reads as no design: the proposal offers to save it and carry on.",
  },
  {
    day: "2026-11-25",
    area: "Designer",
    words: "On a phone, Sol's chat box opens above the tools at the foot of the map, not behind them.",
  },
  {
    day: "2026-11-25",
    area: "Deals",
    words: "A deal's email has Polish to tidy your words, and Sol, write it: say what to send and Sol drafts it.",
  },
  {
    day: "2026-11-26",
    area: "Sol",
    words: "Sol knows your voice agents by name and can read their calls. Typing an agent's name offers it as a chip.",
  },
  {
    day: "2026-11-26",
    area: "Deals",
    words: "On a phone, a deal's install day sits on its own line under the kit at the top of the deal.",
  },
  { day: "2026-11-26", area: "Billing", words: "When you pay RENUABL, a receipt is emailed with your tax invoice attached as a PDF." },
  { day: "2026-11-25", area: "Designer", words: "Tap Sol to ask him; his + opens the tools. Zoom − and + sit either side of him." },
  { day: "2026-11-25", area: "Designer", words: "Undo pops up beside a change you just made on the map, for a few seconds." },
  {
    day: "2026-11-25",
    area: "Designer",
    words: "Bigger kit icons, the EV charger on the battery's end, and the switchboard in Sol's tools.",
  },
  {
    day: "2026-11-25",
    area: "Designer",
    words: "The calculator is in the designer's dock, and in Sol's tools on a phone: it opens his size-a-system card.",
  },
  { day: "2026-11-25", area: "Designer", words: "The Draw the roof view is gone from the designer's tools: the roof is always the photo." },
  {
    day: "2026-11-25",
    area: "Settings",
    words:
      "Connect Xero: signed proposals raise the customer's invoice, Xero's payments mark deals paid, and installer invoices go as bills.",
  },
  {
    day: "2026-11-25",
    area: "Designer",
    words: "The Google | Nearmap switch is one round, G or N; pressing it shows G and N to pick, and N opens Nearmap's pictures.",
  },
  {
    day: "2026-11-25",
    area: "Installations",
    words: "The job card shows the whole house from above with the panels on it, before the close-up layout, and emails it too.",
  },
  {
    day: "2026-11-25",
    area: "Installations",
    words: "A tentative install's deal is picked from RENUABL's own searchable list, not the phone's picker, and the dates fit a phone.",
  },
  {
    day: "2026-11-25",
    area: "Settings",
    words: "Installation reminders can go from your own Gmail or Outlook: choose it under Sent from, and they come from your address.",
  },
  {
    day: "2026-11-25",
    area: "Settings",
    words:
      "The installation reminder's preview shows your business's own name, with the customer's name and day marked as filled in for each one.",
  },
  { day: "2026-11-25", area: "Sol", words: "Typing a customer's name to Sol brings them up; tapping the name opens their deal." },
  {
    day: "2026-11-24",
    area: "Design tool",
    words: "Sol's tools are shorter: Strings, Shade and Whole map are on the map already. His Finalise the quote has a Not now.",
  },
  {
    day: "2026-11-24",
    area: "Installations",
    words: "On a phone the figures over Installations, After install and Grid sit three across in one slim band, and long addresses wrap.",
  },
  {
    day: "2026-11-24",
    area: "Installations",
    words: "The job card lists the system in parts with icons, solar and battery on their own lines, and a Racking part.",
  },
  {
    day: "2026-11-24",
    area: "Orders",
    words: "A job's order is tidier on a phone: the address, signed day and install day each on a line.",
  },
  {
    day: "2026-11-24",
    area: "Deals",
    words: "On a phone, choosing whose deals to show opens RENUABL's own menu, not the phone's picker.",
  },
  {
    day: "2026-11-24",
    area: "Proposals",
    words: "On Proposals open and closed, Open the design is now the designer's orange round alone, so the buttons fit a phone.",
  },
  {
    day: "2026-11-24",
    area: "Deals",
    words: "The sample deal's tour runs once for you on any device, and Open deal from an agent's chat on a phone tucks the chat away.",
  },
  {
    day: "2026-11-24",
    area: "Proposals",
    words: "On a phone, the customer's Call me button is a slim tab at the screen's edge, so it no longer covers the page.",
  },
  {
    day: "2026-11-24",
    area: "Proposals",
    words: "Publishing a proposal now takes you straight down to Send to customer and its links.",
  },
  {
    day: "2026-11-24",
    area: "Today",
    words: "On a phone, the tray under Sol's box sits neatly under it and fades at its edge when it scrolls.",
  },
  {
    day: "2026-11-24",
    area: "Today",
    words: "The tray under Sol's box has a Pipeline shortcut, and its tabs can be dragged into your own order.",
  },
  {
    day: "2026-11-24",
    area: "Designer",
    words:
      "Sol asks about the bill and the system size first, then the battery on its own card, and his box on a phone grows to fit what he says.",
  },
  { day: "2026-11-24", area: "Sol", words: "A screenshot pasted into Sol's box now shows as a preview inside the box." },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "With Sol open beside a page, the page refits: nothing sits under him or the floating bar, and Settings keeps a tidy gap.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Today's chat with Sol and his side panel are now two separate conversations: what you ask in one doesn't show in the other.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Sol's sun is softer everywhere: a little on phones, a little more on computers.",
  },
  {
    day: "2026-11-24",
    area: "Proposals",
    words: "Search your open and closed proposals, and each sale now shows the day it was signed, with when the last one was at the top.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Sol's chat opens with today's date and his etched brain, and your messages are graphite bubbles.",
  },
  {
    day: "2026-11-24",
    area: "Your account",
    words:
      "Add a deal owner without inviting them, so past deals can carry a salesperson's name. Invite them later and they keep their deals.",
  },
  {
    day: "2026-11-24",
    area: "Team chat",
    words: "On a phone, direct messages are a row of faces, deal chats are cards with the latest line, and days are marked in a chat.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Sol answers shorter, draws technical answers, and keeps a library of tips under Technical.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Sol's chat is white and cleaner, with a greeting, suggestions and four topics that each open their own prompts.",
  },
  {
    day: "2026-11-24",
    area: "Calendar",
    words:
      "On a computer, drag the calendar's edge or corner to make it wider or taller; it stays that size, and a double click puts it back.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "The example questions in Sol's chat show for your first three chats, then step aside.",
  },
  {
    day: "2026-11-24",
    area: "Sol",
    words: "Sol's chat opens fresh each time, with your last chat a press away, a taller box to type in, and a quieter header.",
  },
  {
    day: "2026-11-24",
    area: "Today",
    words: "Every tour has a Skip button, so you can leave it at any step.",
  },
  {
    day: "2026-11-24",
    area: "Deals",
    words: "On a phone, the pipeline's columns are narrower so the next one shows, and each card says it in fewer words.",
  },
  {
    day: "2026-11-24",
    area: "Billing",
    words: "Top-up packs are clearer cards: the credits large, extra credits in green, the price below, and the best value marked.",
  },
  {
    day: "2026-11-24",
    area: "Marketplace",
    words: "On a phone, the Marketplace dock's icons are plain blue outlines, no dark tiles.",
  },
  {
    day: "2026-11-23",
    area: "Email",
    words: "On a phone, Email is tighter: the filters across the width, then search with Compact, Refresh and Compose as rounds.",
  },
  {
    day: "2026-11-23",
    area: "Today",
    words:
      "Today is Sol's screen alone. The deal feed opens Deals, the calendar sits beside email, and Sol's round opens Chat and Feed as a clover.",
  },
  {
    day: "2026-11-23",
    area: "Today",
    words: "Usage and top-ups open from the menu now, not Today. Sol shows on the post-sale dock again on iPhones.",
  },
  {
    day: "2026-11-23",
    area: "Today",
    words: "Chat and Feed's leaves are smaller, rounder, white and joined in the middle, and Proposals closed shows a green ring.",
  },
  {
    day: "2026-11-23",
    area: "Marketplace",
    words:
      "Make an offer on equipment for sale: pick 10% lower, the asking price or your own. The seller accepts or declines within 48 hours.",
  },
  {
    day: "2026-11-23",
    area: "Deals",
    words: "On a phone, the Deals page has Pipeline, Proposals open, Proposals closed and Calls along its top.",
  },
  {
    day: "2026-11-23",
    area: "Settings",
    words:
      "Bring in your HubSpot deals: match its stages and fields to yours, and each comes across with its contact, notes, emails and calls.",
  },
  {
    day: "2026-11-23",
    area: "Phone",
    words: "On the Marketplace dock, its blue round takes Sol's place, with My listings to its left and Messages to its right.",
  },
  {
    day: "2026-11-23",
    area: "Phone",
    words: "The ball on the phone's dock now has a third turn: the Marketplace, with listings, buy and sell, watching and messages.",
  },
  {
    day: "2026-11-23",
    area: "Designer",
    words: "On a phone, Select, Add a panel, the hand and Erase always sit either side of Sol at the foot of the roof.",
  },
  {
    day: "2026-11-23",
    area: "Signing in",
    words: "Back after the phone was locked, RENUABL waits to reconnect and goes back in by itself, instead of asking you to sign in.",
  },
  {
    day: "2026-11-23",
    area: "Today",
    words: "Topping up from the usage box now pays by card right in the box, without leaving the page.",
  },
  {
    day: "2026-11-23",
    area: "Today",
    words: "A usage gauge under the date on Today opens this month's usage, with packs to top up Sol and design credits.",
  },
  {
    day: "2026-11-23",
    area: "Usage",
    words:
      "A Usage page under the settings cog shows this month's allowances and Sol's use by day, and the owner is emailed at 50, 80 and 100%.",
  },
  {
    day: "2026-11-23",
    area: "Designer",
    words: "Today warns before STCs change, and you choose the installation period new quotes are priced for.",
  },
  {
    day: "2026-11-23",
    area: "Proposals",
    words: "Customer proposals carry a small, quiet Powered by RENUABL in the bottom corner and the footer.",
  },
  {
    day: "2026-11-23",
    area: "Deals",
    words: "On a phone, the tour of a deal folds Sol's box away while it points at other buttons, so nothing covers them.",
  },
  {
    day: "2026-11-23",
    area: "Phone",
    words: "On a phone, once RENUABL scrolls away a slim bar keeps it small at the top, so screenshots still show it.",
  },
  {
    day: "2026-11-23",
    area: "On a phone",
    words: "Scrolled well down a page, a small arrow in the bottom right takes you back to the top in one press.",
  },
  {
    day: "2026-11-23",
    area: "Your account",
    words: "Your team's own sign-in page, with your logo and a private code in its address. Copy it from Your account.",
  },
  {
    day: "2026-11-23",
    area: "Everywhere",
    words: "When Safari won't take dictation, the microphone says why and the next tap opens your keyboard to use its own.",
  },
  {
    day: "2026-11-22",
    area: "Today",
    words:
      "The Business and Feed switch is a smoother segmented control with icons, and Sol's brain etch is a lighter grey, on phones too.",
  },
  {
    day: "2026-11-22",
    area: "Quote",
    words: "Including RCBOs in the quote now asks how many, with a stepper beside it.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designs list: the leading quote, what's on the proposal and which is recommended are said in words on each design.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designer on a phone: zoom in and out with the + and − on the map's right; the magnifier beside them turns on pinch zoom.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designer on a phone: drag Sol's box up to read more, or down to fold it to a strip; tap the strip to open it again.",
  },
  {
    day: "2026-11-22",
    area: "Today",
    words: "A brief hiccup reaching your account no longer says you need to sign in; the page tries again by itself.",
  },
  {
    day: "2026-11-22",
    area: "Today",
    words: "Today on a phone: the page scrolls down through Needs you and Performance, and their cards fit the screen.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designer on a phone: the panel, inverter, battery and charger lists open over the whole screen, easy to browse.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designer on a phone: the map is about a fifth bigger, and Sol's box runs edge to edge under it.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Designer on a phone: roomier figures at the top, each named, and Sol's box runs to the foot of the screen.",
  },
  {
    day: "2026-11-22",
    area: "Phone assistants",
    words: "Each voice agent can be set to answer quicker or more carefully, under How it speaks in its settings.",
  },
  {
    day: "2026-11-22",
    area: "CRM",
    words: "Deals brought in from Pylon's export can be filled in from Pylon: the battery, panels, inverter and place on the map.",
  },
  {
    day: "2026-11-22",
    area: "Today",
    words: "Pages answer taps sooner on phones: Sol's sun does less work in the background, and his cards type their lines more lightly.",
  },
  {
    day: "2026-11-22",
    area: "Today",
    words: "Performance, Proposals, Calls and Sol's work open straight away, even the moment Today has opened.",
  },
  {
    day: "2026-11-24",
    area: "Marketing",
    words: "Email builder: a Personal letter look that reads like a person's email, for the best odds of Gmail's Primary tab.",
  },
  {
    day: "2026-11-24",
    area: "Marketing",
    words: "Marketing emails are wider, and each email can name its own sender.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Email builder: a Video block, the video's picture with a play button that opens it.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Email builder: a clear place at the top of the email to drop or upload your business logo.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Email builder: a Countdown block, a timer to the end of an offer that is right each time the email is opened.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Email builder: a Products block, each product with its picture, price, a few words and a button.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Email builder: a Spacer block, and Social links for Facebook, Instagram and more, shown as icons or names.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "A datasheet shared from another business is marked to check until someone in your business confirms it.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Product datasheets are shared across RENUABL: one any business adds is there for every business to design with.",
  },
  {
    day: "2026-11-22",
    area: "Phone assistants",
    words: "Your voice agents answer quicker on calls.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, the strings sit under the map, one line each, so the roof stays clear to tap; Auto and New in their header.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone: slimmer figures, more room for Sol in an outlined box, the eraser beside the hand, and a larger designs round.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, with one panel picked, All picks every panel in its array.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Double tap a 1° button on a phone to turn 5° a press, and again for 1°. Sideways, the controls sit where they do upright.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "Turned sideways in a phone's browser, the designer says how to open RENUABL from your Home Screen for the full screen.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, the pointer is on the map beside Add a panel, and holding a 1° button keeps turning the panels.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, Sol is a little larger with one big + to open his tools.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, picked panels get a controller under the map: turn 1° with either thumb, and Undo appears after a change.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, Add a panel sits on the map, and Sol is a round with a tool and a + in place of words.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, Sol's card for picked panels is tidier: turns in one row, portrait or landscape, tilt and delete.",
  },
  {
    day: "2026-11-22",
    area: "Designer",
    words: "On a phone, sideways too, Sol holds the tools, and a hand button grabs the map to move it.",
  },
  {
    day: "2026-11-22",
    area: "Marketing",
    words: "Emails take a background and text colour of their own, and the editor is clearer with more room.",
  },
  {
    day: "2026-11-21",
    area: "Marketing",
    words: "The email editor is drag and drop: drag blocks onto the email or into a new order, type straight into it, and undo any change.",
  },
  {
    day: "2026-11-21",
    area: "Deals",
    words:
      "Pipelines are yours to shape: rename any pipeline or stage, start a new pipeline, add stages of your own, and drag columns into your order.",
  },
  {
    day: "2026-11-21",
    area: "Sol",
    words: "Hover over any message in a chat with Sol to copy it, or press the arrow to reply to that message.",
  },
  {
    day: "2026-11-21",
    area: "Team chat",
    words: "Add your own photo under Your account, and your team sees it beside your name in team chat.",
  },
  {
    day: "2026-11-21",
    area: "Billing",
    words: "Calls & Texts beyond the free allowance is 50c a minute and 30c a text, and you're emailed at 80% of your spending cap.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "On a phone held upright, the figures run across the top of the screen and the panel, inverter and battery buttons are larger.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "On a phone held upright, Sol holds the tools: tap him for them, and pick panels to turn them from his card.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "The designs menu lists each design's inverter, battery and EV charger, and on a phone it opens over the screen.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "The Day button is gone from the designer.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "On a phone held upright: a larger roof, smaller buttons, and a magnifier under the roof to pinch and zoom.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "On a phone turned sideways, the designer's buttons are smaller, so the roof is in view.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "On a phone, turn it sideways and the designer fills the screen, with the roof as large as it goes.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words:
      "The designer catches more three-phase inverters on a single-phase home, and taking one inverter off a quote no longer takes two.",
  },
  {
    day: "2026-11-21",
    area: "Billing",
    words: "Calls & Texts is $49 a month with 30 minutes and 30 texts free, then by use, with a spending cap you set.",
  },
  {
    day: "2026-11-21",
    area: "Billing",
    words: "Cancelling Calls & Texts or Growth gives 30 days' notice: it stays on until then, and you can change your mind.",
  },
  {
    day: "2026-11-21",
    area: "Designer",
    words: "The quote builder shows a cost each and a total for every line: the total is how many times the cost each.",
  },
  {
    day: "2026-11-21",
    area: "CRM",
    words: "Bring in your contacts and deals from any CRM's export sheet, in Settings.",
  },
  {
    day: "2026-11-21",
    area: "Agents",
    words: "Thirteen more Deepgram voices to pick from: British, Filipino and American, each with a solar sample.",
  },
  {
    day: "2026-11-21",
    area: "Agents",
    words: "Ten more voices to pick from: New Zealand, Indian, Irish, South African and British, each with a solar sample.",
  },
  {
    day: "2026-11-21",
    area: "Sol",
    words: "Set up with Sol takes you through the seven things to set up, and ticks each off as it's done.",
  },
  {
    day: "2026-11-21",
    area: "Calls",
    words:
      "Calls & Texts now says when it's billed and what calls cost, asks for your number itself, and test calls work while it's set up.",
  },
  {
    day: "2026-11-21",
    area: "Design tool",
    words: "Pull a new panel sideways to add more, or any other way to pivot the row. Drag the + on a picked array to add rows.",
  },
  {
    day: "2026-11-21",
    area: "Sol",
    words: "Sol's chat is a soft mist blue with dark type, in place of the graphite.",
  },
  {
    day: "2026-11-21",
    area: "Agents",
    words: "Voices are picked from a list grouped by accent, with a play button to hear each first; the picture card plays the voice too.",
  },
  {
    day: "2026-11-21",
    area: "Today",
    words: "Today opens on how the month is going and what's worth changing. Salespeople see their own month.",
  },
  {
    day: "2026-11-21",
    area: "Deals",
    words: "A new account starts with one sample deal, not five. Open it for a short tour of everything on a deal.",
  },
  {
    day: "2026-11-21",
    area: "Sol",
    words: "Sol on the bar at the right is larger, standing out of its top like a bulb.",
  },
  {
    day: "2026-11-20",
    area: "Billing",
    words: "Have a code? Type it when you sign up: a code can make your first months free, or your plan free for good.",
  },
  {
    day: "2026-11-20",
    area: "CRM",
    words: "Bring in from Pylon also takes Pylon's CSV export: every sold job comes in dated the day it sold.",
  },
  {
    day: "2026-11-20",
    area: "Today",
    words: "Each morning Today opens on a chat with Sol: what needs you, your tools and past chats. Switch to Feed for your deals.",
  },
  {
    day: "2026-11-20",
    area: "Email",
    words: "Connect an Outlook mailbox beside Gmail: read, archive and send from it in the same inbox.",
  },
  {
    day: "2026-11-20",
    area: "Today",
    words: "Sol's welcome on a first visit is one chat pad: one Sol, smaller words, and each step's box inside it.",
  },
  {
    day: "2026-11-20",
    area: "Calls",
    words: "Ask by email first now shows you the email to read and change before it goes.",
  },
  {
    day: "2026-11-20",
    area: "Marketing",
    words: "Improve beside a subject or preview line: tell Sol what to change, then pick from three options.",
  },
  {
    day: "2026-11-20",
    area: "Marketing",
    words: "Emails can be laid out in 3, 4 or 5 sections Sol writes, each with picture tiles: drop in as many pictures as you need.",
  },
  {
    day: "2026-11-20",
    area: "Marketing",
    words: "New campaign now asks what you want to achieve first, then Sol writes the first draft from a few words.",
  },
  {
    day: "2026-11-20",
    area: "Menu",
    words: "The top menu is a little tighter, and the section under your pointer is easier to see.",
  },
  {
    day: "2026-11-20",
    area: "Routines",
    words: "Build a routine of your own: choose Sol or a voice agent, what starts it, and add, move or remove its steps.",
  },
  {
    day: "2026-11-20",
    area: "Settings",
    words: "Lead inbox: pick the mailbox your enquiries arrive in, and each new lead emailed there becomes a deal with the email on it.",
  },
  {
    day: "2026-11-20",
    area: "Design tool",
    words: "Deals waiting for a design are now compact rows, so more fit on the page.",
  },
  {
    day: "2026-11-20",
    area: "Today",
    words: "Sol's box on a deal is a warm orange wash with dark words, so it no longer looks like the dark header boxes.",
  },
  {
    day: "2026-11-20",
    area: "Sol",
    words: "Sol's sun now has a faint brain etched into it.",
  },
  {
    day: "2026-11-20",
    area: "Floating bar",
    words:
      "The bar on the right is slimmer and graphite, with team chat in its foot and Routines under it. Names show when you point at a round.",
  },
  {
    day: "2026-11-20",
    area: "Everywhere",
    words: "Routines show each step live: what's waiting and when it goes, calls lined up or on now, and who needs you.",
  },
  {
    day: "2026-11-20",
    area: "Team chat",
    words: "In team chat, Sol now sits between Team and Customers and flashes when he has something new for you.",
  },
  {
    day: "2026-11-20",
    area: "Everywhere",
    words: "Routines, under the bar on the right: each agent's routine as a flow, with its follow-up days, waits and calls to change.",
  },
  {
    day: "2026-11-20",
    area: "Everywhere",
    words: "Sol now heads the bar on the right, team chat sits under it, and the Marketplace is the blue button at the end of the menu.",
  },
  {
    day: "2026-11-20",
    area: "Sol",
    words: "The emails Sol drafts on your deals are in smaller type.",
  },
  {
    day: "2026-11-20",
    area: "Sol",
    words: "The buttons under Sol's notes are a little smaller.",
  },
  {
    day: "2026-11-20",
    area: "Sol",
    words: "Sol's notes on your deals sit in a dark box with his orbiting sun, so they're the first thing you see.",
  },
  {
    day: "2026-11-20",
    area: "Sol",
    words: "Sol introduces himself and asks how you like to work. Now and then he'll ask how you'd like something done, and remember it.",
  },
  {
    day: "2026-11-19",
    area: "Everywhere",
    words: "The floating bar, the top corner and the strips over Today and Deals are glass too.",
  },
  {
    day: "2026-11-19",
    area: "Design tool",
    words: "Blackout backup no longer takes a battery module out of the savings. A module kept for blackouts is now its own option.",
  },
  {
    day: "2026-11-19",
    area: "Today",
    words: "Sol's Call button lets you pick who rings: a voice agent told what the call is about, you, or you with the note-taker.",
  },
  {
    day: "2026-11-19",
    area: "Everywhere",
    words: "The menu across the top has a glass finish.",
  },
  {
    day: "2026-11-19",
    area: "Today",
    words: "Sol's drafted emails open as a composer: Send from, To, Cc and Subject, with a taller box for the words.",
  },
  {
    day: "2026-11-19",
    area: "Today",
    words: "Needs you cards run the full width, with Sol's draft beside his note, so a card fits in view.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words:
      "A customer who asked for a call on their proposal can now cancel it or be rung straight away, and is told it is an AI assistant.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words:
      "Each option in a proposal's configurator shows what sets it apart: solar, the battery's size and maker, backup, EV charger and add-ons.",
  },
  {
    day: "2026-11-19",
    area: "Design tool",
    words: "Sol lists two versions as v1 and v2, and extras like a switchboard upgrade can go in v2 only.",
  },
  {
    day: "2026-11-19",
    area: "Design tool",
    words: "The shade analysis folds to a small widget and gives way to stringing; the rail lights strings and shade.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "Proposals show how much of the year's sun reaches the panels, and the configurator can show it panel by panel.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "Sharper panels, a solar line to the battery, a day's curve and a bigger picture of the home.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: the figures as precision dials, and a bigger picture of the home.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: storage a module up or down, included extras listed, rings for the impact and a living battery.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: the home and its figures fit one screen, and a new battery with a charge bar.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: inverters to choose from, each with its own batteries, and the choices on pads with icons.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: blackout backup shows once a battery is picked, and an ordered one says why its choices are fixed.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: Due today beside Order, a deposit % set on the proposal screen, and a bar to announce a special.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: battery makers, blackout backup and an EV charger, what it offsets, four install weeks, and Order.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The configurator: a second way to read a proposal, choosing the size, panel and battery, with one price and one step.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "The cover in the builder: your own title, and the choice of systems and the battery are blocks to move or hide.",
  },
  {
    day: "2026-11-19",
    area: "Proposals",
    words: "How we work and the three figures are blocks in the builder: reword the steps, hide them or move them.",
  },
  {
    day: "2026-11-19",
    area: "Sol",
    words: "Type a follow-up while Sol is answering: it goes to him as soon as he's done.",
  },
  {
    day: "2026-11-19",
    area: "Sol",
    words: "Minimise Sol's panel to a tab on the edge of the screen, and bring him back with one press.",
  },
  {
    day: "2026-11-19",
    area: "Deals",
    words: "A sold deal's own card now says when its grid or Solar Victoria approvals are still open, as Today does.",
  },
  {
    day: "2026-11-19",
    area: "Sol",
    words: "Sol searches the web further before he answers, and no longer talks about search limits.",
  },
  {
    day: "2026-11-19",
    area: "Design tool",
    words: "Over 5 kW on single phase, Sol names the network and offers to raise the pre-approval request.",
  },
  {
    day: "2026-11-19",
    area: "Procurement",
    words: "Pre-approvals lists deals still being sold once their pre-approval is requested, with the network to apply to.",
  },
  {
    day: "2026-11-19",
    area: "Phone assistant",
    words: "Press a voice agent's picture in its chat to choose its colour, or upload a picture as before.",
  },
  {
    day: "2026-11-18",
    area: "Phone assistant",
    words: "Take voices you don't like off the voice list with the cross beside each, and bring them back any time.",
  },
  {
    day: "2026-11-18",
    area: "Phone assistant",
    words: "Cold calls no longer ask for anyone by name, and a voice agent opens the way its script says.",
  },
  {
    day: "2026-11-18",
    area: "Phone assistant",
    words: "A voice agent can keep several scripts: make a new one and choose which it uses. Eight more Australian voices to pick.",
  },
  {
    day: "2026-11-18",
    area: "Phone assistant",
    words: "Set your voice agent's name, how it's said, and the reason for its calls, beside its chat. Cold calls are a choice.",
  },
  {
    day: "2026-11-18",
    area: "Proposals",
    words: "The proposal screen has Sol's price check too: your price and margin against your own signed jobs, before you publish.",
  },
  {
    day: "2026-11-18",
    area: "Design tool",
    words:
      "The design tool fits a phone: the roof runs the screen's width, with the kit and tools above it and Ask Sol and a toolbar below.",
  },
  {
    day: "2026-11-18",
    area: "Quote builder",
    words: "Sol checks a quote's price and margin against your own signed jobs, and flags costs typed far from your price list.",
  },
  {
    day: "2026-11-18",
    area: "Settings",
    words: "Set a margin floor under Margin: Sol warns on a quote below it before you send the proposal.",
  },
  {
    day: "2026-11-18",
    area: "Phone assistant",
    words:
      "Each deal in your phone assistant's list shows the deal mark, icons for solar, battery and EV charger, and when it last rang them.",
  },
  {
    day: "2026-11-18",
    area: "Deals",
    words: 'Type "start the design" in Sol\'s box on a deal and the designer opens at once. Start the design in his chat works too.',
  },
  {
    day: "2026-11-18",
    area: "Sol",
    words: "Sol's chat has a quieter header: new chat and history are small icons in the corner.",
  },
  {
    day: "2026-11-18",
    area: "Sol",
    words: "While Sol works on an answer he thinks first, then prepares to launch, then takes off as it lands.",
  },
  {
    day: "2026-11-18",
    area: "Sol",
    words: "Back after 15 minutes, Sol's chat opens clean, with your last chat a press away.",
  },
  {
    day: "2026-11-18",
    area: "Calls",
    words: "Hear a voice before you pick it: press play beside it. Six more voices, two of them Australian.",
  },
  {
    day: "2026-11-18",
    area: "Sol",
    words: "Sol's answers are set quieter: a touch smaller, in a soft grey, with names, figures and key points in white.",
  },
  {
    day: "2026-11-18",
    area: "Deals",
    words: "Every new deal form has Assign to: pick who in your team gets the lead, or leave it to your lead rule.",
  },
  {
    day: "2026-11-17",
    area: "Sol",
    words: "Ask Sol to set up a call: a card checks the time the customer agreed, books it on your press, and offers a reminder before.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "Press a business's name on a News post to see its page, follow it, or ask to connect.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "Ask the industry a question on News. Sol offers an answer, and you mark it answered.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "Share a finished install on News as a win: the system and suburb, never the customer.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "News tells you when someone likes, comments or votes on your posts.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "Sol asks the industry a poll each Monday and posts last week's results.",
  },
  {
    day: "2026-11-17",
    area: "Today",
    words: "Follow words and businesses on News, mute topics, and get a Monday email of the week.",
  },
  {
    day: "2026-11-17",
    area: "Calendar",
    words: "Days with something on are washed in orange in your calendar, and each event sits on its own orange card.",
  },
  {
    day: "2026-11-17",
    area: "Calls",
    words: "Voice agents answer sooner: far less silence between you finishing and them starting to speak.",
  },
  {
    day: "2026-11-17",
    area: "CRM",
    words: "Sol · Leads now emails each new lead a short hello with a link to their page, within minutes.",
  },
  { day: "2026-11-17", area: "CRM", words: "A new lead can have their own page: their home with the design, and a chat Sol answers." },
  {
    day: "2026-11-17",
    area: "Calls",
    words: "When a call can't go out because the phone service is out of call credit, you're told so.",
  },
  {
    day: "2026-11-17",
    area: "Calls",
    words: "Sales voice agents now speak as a natural phone call unless you choose otherwise under How it speaks.",
  },
  {
    day: "2026-11-16",
    area: "Calls",
    words: "Train your voice agent: it rings you, knows you're its trainer, and what you ask for waits in its chat to keep or drop.",
  },
  {
    day: "2026-11-16",
    area: "Calls",
    words: 'Lock a rule in: say "lock that in" on a training call, or use the padlock in the script. Locked rules are followed every call.',
  },
  {
    day: "2026-11-16",
    area: "Calls",
    words: "How it speaks: make your voice agent a natural phone call, with short turns, a beat before answering and an easy opening.",
  },
  {
    day: "2026-11-16",
    area: "Today",
    words: "News now has Beyond solar: EVs, Tesla and driverless cars, clean energy, and business news each morning.",
  },
  {
    day: "2026-11-16",
    area: "Today",
    words: "You can like and comment on Sol's news stories, as on posts.",
  },
  {
    day: "2026-11-16",
    area: "Today",
    words: "Posts can ask a poll. Results show once you've voted.",
  },
  {
    day: "2026-11-16",
    area: "Today",
    words: "News shows what's most talked about this week at the top.",
  },
  {
    day: "2026-11-16",
    area: "Today",
    words:
      "Sol's suggestions under each deal in the Deals list: press one and he writes the email, opened in the feed's place to check and send.",
  },
  {
    day: "2026-11-16",
    area: "CRM",
    words: "Sol now sits at the top of each deal: what last happened, the email he has lined up, and what the deal needs from you.",
  },
  {
    day: "2026-11-16",
    area: "CRM",
    words: "Bring your sold jobs in from Pylon: paste your Pylon key in Settings and each one becomes a deal with its signed proposal.",
  },
  {
    day: "2026-11-16",
    area: "Design tool",
    words: "Dragging out a row of panels, Sol counts it as it grows: the panels, the kW, and how many more to reach the target.",
  },
  {
    day: "2026-11-16",
    area: "Sol",
    words: "Sol books calls in your Google Calendar with a Meet link to send. Connect your calendar again from the date tile first.",
  },
  {
    day: "2026-11-16",
    area: "Billing",
    words: "Add-ons: Calls & Texts, $29 a month, and Growth (custom proposals and marketing email), $19. Add them in Settings → Billing.",
  },
  {
    day: "2026-11-16",
    area: "Calls",
    words: "With Calls & Texts on your plan, your agents call and text from a business number of your own.",
  },
  {
    day: "2026-11-16",
    area: "Designer",
    words: "The address sits under the map: search another there, or Create deal to put the design on a new customer's deal.",
  },
  {
    day: "2026-11-16",
    area: "Designer",
    words: "Press Tab in Sol's box to use the example. On a new design it starts Sol's step by step questions.",
  },
  {
    day: "2026-11-15",
    area: "Team chat",
    words: "Text a customer back from their deal's chat. Their replies show under their name, and each deal shows its address.",
  },
  {
    day: "2026-11-15",
    area: "Phone assistant",
    words: "Your phone assistant now asks for the person, waits for their answer, then says who is calling. It says Renuabl as renewable.",
  },
  {
    day: "2026-11-15",
    area: "Calls",
    words: "Texts you send end with your name and company. Replies show under Deals in team chat, and its round flashes.",
  },
  {
    day: "2026-11-15",
    area: "Today",
    words: "Deals has its own strip beside Today's, and an admin's Pipeline button changes the toggles under it to that pipeline's stages.",
  },
  {
    day: "2026-11-15",
    area: "Proposals",
    words: "In the builder, drag a block's picture to move it and drag its corners to make it bigger or smaller.",
  },
  {
    day: "2026-11-15",
    area: "Proposals",
    words: "Five more type styles for proposals: Classic, Elegant, Geometric, Friendly and Technical, each shown in its own face.",
  },
  {
    day: "2026-11-15",
    area: "Today",
    words: "The strip across the top is one row of tiles: each part with its count and a line under it, the one in view marked in orange.",
  },
  {
    day: "2026-11-15",
    area: "Today",
    words: "The Deals list scrolls without a scroll bar, and New, In progress and All are each outlined so they read as one group.",
  },
  {
    day: "2026-11-15",
    area: "Proposals",
    words: "In the Builder every block is a dashed box with its name on it, and in a custom design you can add a block between two.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "An orange frame round Sol's chat and the page beside it shows when he can see that page. The eye in his header turns it off.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's chat has no pads now: white text on charcoal, with points that follow on stepped in and joined by a fine line.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's chat sits on charcoal with a white pad for each part of his answer, lighter type, and key points in italics.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's chat is black and white: your message in a fine outline, his answer like a page, the key point highlighted.",
  },
  {
    day: "2026-11-15",
    area: "Proposals",
    words: "A Builder switch on the proposal: drop your logo and cover photo on the page, and in a custom design drag blocks about.",
  },
  {
    day: "2026-11-15",
    area: "Proposals",
    words: "Proposals now show the Nearmap picture the design was drawn on, so the panels sit on the roof where you placed them.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's answers come in numbered sections of rows, amounts at the right. Press a row's arrow to work on it with him.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's chat has a warm ground and quieter type, opens his answer at its top, and no longer shrinks the logo.",
  },
  {
    day: "2026-11-15",
    area: "Designer",
    words: "Once the panels are laid and strung, Sol offers Finalise the quote; the quote ends with Proceed to proposal, saved first.",
  },
  {
    day: "2026-11-15",
    area: "Sol",
    words: "Sol's answers are easier to read: white cards on a deeper ground, key points as their own card, figures in bold.",
  },
  {
    day: "2026-11-14",
    area: "Sol",
    words: "Sol is a standalone sun now: no dark round behind him, a little larger, with a fine orbit turning round him.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Call now: ring a call your assistant has lined up for later straight away. Outside calling hours it asks you to confirm first.",
  },
  {
    day: "2026-11-14",
    area: "Team chat",
    words: "In team chat, the plus by Channels adds a channel of your own, and the plus by Direct messages adds someone.",
  },
  {
    day: "2026-11-14",
    area: "Today",
    words: "Every news story shows the day it was published and how long ago, or says when the page gave no date.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When a panel is shaded, Sol lists your options: an optimiser on it, rewiring the string, moving it or taking it off.",
  },
  {
    day: "2026-11-14",
    area: "Agents",
    words: "Add an agent in one step: its name, what it's for and its instructions. You can now have more than one sales agent.",
  },
  {
    day: "2026-11-14",
    area: "Agents",
    words: "Your phone assistant's window sits level with the agents bar, with one search, its day in the header and the mic in the box.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When a panel is shaded, Sol lists your options: an optimiser on it, rewiring the string, moving it or taking it off.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When a panel is shaded, Sol lists your options: an optimiser on it, rewiring the string, moving it or taking it off.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your post-sale voice agent opens its own chat from the bar, with its own script, chats and calls, as your sales agent does.",
  },
  {
    day: "2026-11-14",
    area: "Sales",
    words: "Sales is back in the menu: the pipeline of deals by stage, proposals open and closed, and calls. Today scrolls again.",
  },
  {
    day: "2026-11-14",
    area: "Deals",
    words: "On a deal, Call, Email and Files sit together as one group, and Details is the button that holds the deal's notes and chats.",
  },
  {
    day: "2026-11-14",
    area: "Agents",
    words: "A microphone in your phone assistant's chat box: press it and talk instead of typing.",
  },
  {
    day: "2026-11-14",
    area: "Agents",
    words: "Typing to your phone assistant from its day starts a new chat and stays in it. Earlier chats are listed there to open again.",
  },
  {
    day: "2026-11-14",
    area: "Agents",
    words: "Your second phone assistant is now your post-sale voice agent, beside your sales one. The chief of staff moved under the plus.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "On the floating bar each agent has just its name under it, and the plus to add an agent is back.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "The floating bar on the right is back, with just team chat and your agents. The calculator and email stay at the top.",
  },
  {
    day: "2026-11-14",
    area: "Today",
    words: "Today has more contrast: a deeper grey ground with white cards straight on it, so what needs you stands out.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "No more bar down the right: team chat and your agents float bottom right. The calculator and email are at the top.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your phone assistant opens on its day: today's calls in order. Its deals are a plain list; press one for its detail.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your agents sit in a bar of their own beside team chat, each with its name and job under it. Tools are in a second bar.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your phone assistant's window: drag its edges and divider to resize, clearer sides, and a live call shows inside it.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Practice a call: your assistant rings your mobile and talks to you as a customer, shown live with a timer and Hang up.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your chief of staff answers in a line or two, with the deal, figures and timeline in a window beside the chat.",
  },
  {
    day: "2026-11-14",
    area: "Today",
    words:
      "Today is calmer: cards sit centred at their own width, calls show as cards like New in, and the summary line that repeated them is gone.",
  },
  {
    day: "2026-11-14",
    area: "Designer",
    words:
      "Asked about a bollard, fire sheeting or an awning, Sol shows a small drawing of the battery on its wall with that thing marked.",
  },
  {
    day: "2026-11-14",
    area: "Today",
    words:
      "Needs you is tighter: what a deal needs sits top right, and a signed deal offers free install days and the email, booked in one click.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "Your phone assistant's deals sit beside its chat: pick one to see its calls, act on it, or ask about it.",
  },
  {
    day: "2026-11-14",
    area: "Calls",
    words: "One phone number for your whole business: every phone agent rings from it. Your chief of staff is chat only for now.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Add an agent from the plus on the rail. It says first what the agent needs, including when a new phone number is needed.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Chat to your chief of staff in writing: open it from the rail and ask about a deal. It reads your deals only.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Your assistants' rounds on the rail are bigger, and each call under way shows as a round of its own under them.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "From a finished call: have your assistant ring back to ask one thing, text the customer, talk it over, or open the deal.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Your phone assistant's calls keep a transcript but no audio, so it no longer says calls are recorded.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Ask by email first: the customer chooses yes or no, and your assistant rings only after a yes.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "A second phone assistant, for admin: from a sold deal it rings the customer and pencils in their install day.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words:
      "While your assistant is on calls, a pill at the bottom right says so on every page. Open any call live, or watch them all side by side.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Your assistant waits for the other end to speak, and tells a phone's call screening only who is calling and why.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Your chief of staff never shares a voice or name with your phone assistant, so nobody mistakes one for the other.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Search a contact at the top of your assistant's chat, then call them or send them a text from there.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words:
      "A chief of staff for your team: call it from the app or the team line with your PIN to ask about your deals. Customers never reach it.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Until you give your phone assistant a picture, it shows as a sound wave in a colour of its own, in place of a letter.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Hang up on your assistant's call from its call window, if it says something you don't agree with.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Your assistant answers in short bubbles, one point each, and its chat can be minimised and sits beside its call window.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "The cog in your assistant's chat opens its settings beside it: Voice, and Script, everything it has been told to say.",
  },
  {
    day: "2026-11-13",
    area: "Calls",
    words: "Change your phone assistant's picture, name and voice from its chat: the pencil on its face, or just ask it.",
  },
  {
    day: "2026-11-13",
    area: "Everywhere",
    words: "The round at the top right is now a settings cog, in place of your initials.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Talk to your phone assistant from its face on the rail: tell it what to say and how, and it keeps your notes for every call.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When a panel is shaded, Sol lists your options: an optimiser on it, rewiring the string, moving it or taking it off.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Read the transcript of a call from the deal timeline, under the call: your assistant's calls and yours from the computer.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When a panel is shaded, Sol lists your options: an optimiser on it, rewiring the string, moving it or taking it off.",
  },
  {
    day: "2026-11-12",
    area: "Team chat",
    words: "Drag team chat's window from its left edge, foot or corner, and its list of conversations from its edge, so long names show.",
  },
  {
    day: "2026-11-12",
    area: "Deals",
    words: 'Sol\'s design requests are short now: "Call with Michelle complete. Design required." What they said is behind Why.',
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "While your assistant is on a call, the window pulses and its clock is lit; type to tell it an answer or what to mention.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Hand a call to your phone assistant from Call and watch it: its face, how long the call has run and what's said, live.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Call a customer from your computer through a headset, with Mute and Hang up; the call is recorded and played back on the deal.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "No more block tray: once the panel is chosen your pointer lays panels, and Sol counts down how many until the target.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Call on a deal or a Today card asks who calls: you, you with the note-taker, or your phone assistant.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words:
      "Roof faces are no longer read by themselves: trace them by hand. A block of panels tapped anywhere is laid there to move into place.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words: "Pick your phone assistant's voice in Settings, an Australian one included, and ring your own mobile to hear it.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "Sol asks whether existing panels are being replaced or worked around, and the battery can be any size you type.",
  },
  {
    day: "2026-11-12",
    area: "Calls",
    words:
      "Name your phone assistant and give it a picture in Settings. Calls on a deal lead with what came of them; a booked call shows its time.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "When Sol can't string every panel, he says why and offers an inverter with more inputs, taking them off, or stringing by hand.",
  },
  {
    day: "2026-11-12",
    area: "Designer",
    words: "Sol asks for the bill or a system size; the battery sizes itself, and the 3 free hours can make a second design.",
  },
  {
    day: "2026-11-12",
    area: "Deals",
    words:
      "A deal has one menu down the left: Design, Proposal, Call, Email, Notes and Files; the job card once sold, service once installed.",
  },
  {
    day: "2026-11-12",
    area: "Today",
    words: "New in lists the leads waiting for a design, each with Design; Needs you is for deals whose proposal has gone out.",
  },
  {
    day: "2026-11-11",
    area: "Designer",
    words: "Sol leads a new design: the home, the size from the bill, the panel, placing, inverter, strings, battery and backup.",
  },
  {
    day: "2026-11-11",
    area: "Today",
    words:
      "New in shows who arrived this week and whether anyone has called. Owners see a line per salesperson and choose who new leads go to.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "A roof opens on Nearmap where it has one, its faces read and offered to confirm before any panel goes down.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Panels come as blocks to place: pick a block, see where it lands on a face, tap to lay it. Resize, split or join them.",
  },
  {
    day: "2026-11-10",
    area: "Jobs",
    words: "CRM, Procurement and Installation are one menu, Jobs: every job by stage, Selling to Done, as a list, board, calendar or map.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words:
      "Today is one page: what needs you, what Sol does next, what is in hand, and the industry news. Each deal says what it needs once.",
  },
  {
    day: "2026-11-10",
    area: "Installation",
    words:
      "The install calendar breathes: each week's booked and can-do sits in its own row, reminders are a bell, and the month sits under the title.",
  },
  {
    day: "2026-11-10",
    area: "Team chat",
    words: "The bell is gone: customers' messages and your mentions are under Customers, a switch at the top of team chat.",
  },
  {
    day: "2026-11-10",
    area: "Installation",
    words:
      "Click a day on the install calendar to add a tentative install, a day off or a note. Tentative installs show on the week's capacity.",
  },
  {
    day: "2026-11-10",
    area: "Installation",
    words: "The install calendar fits the whole month in view: one toolbar row, a slimmer capacity strip and shorter days.",
  },
  {
    day: "2026-11-10",
    area: "Customers",
    words: "A Compact switch on Customers and Contacts: each person on one line, so many more fit on the screen.",
  },
  {
    day: "2026-11-10",
    area: "Job card",
    words: "The job card is titled by what is installed (solar kW, battery kWh) with the address, the drawings top right.",
  },
  {
    day: "2026-11-10",
    area: "Deals",
    words: "Sol on a deal opens with the box in view: the suggested questions are gone.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "On a Nearmap picture the roof's pitch is read from Nearmap's heights: by itself on a new roof, or from the pitch mark.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "The day now plays in a low bar along the foot of the roof picture, so the roof and the sun stay in view.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Before laying panels on a home that has some, Sol asks whether they are being replaced or added to.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Show me where: tap a roof face and it fills with the panels Sol sized, face by face.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "A Day button plays a design through a summer, autumn or winter day: the sun across the roof, the battery filling and emptying.",
  },
  {
    day: "2026-11-10",
    area: "Proposals",
    words: "A proposal's output now shows a day with the system, hour by hour, for the system the customer is looking at.",
  },
  {
    day: "2026-11-10",
    area: "Menu",
    words: "The menu at the top is one tidy white bar, and the place you are in is lit in black with orange words.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "A News tab: each morning Sol reads the solar industry's news and says what each story means for you, with its source.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "News has more stories each day, new products among them, with a picture on each and a mark for confirmed or rumoured.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "News reports recalls, approved-list changes and maker notices, and says which of your customers' systems they touch.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "Saving a supplier price list shows on the News tab what went up and down since your last prices.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "News stories each carry a picture, or a drawn one for their topic, and stand apart from posts so the feed is easy to scan.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "Post to every business on RENUABL from the News tab: words, a photo or a link, with likes, comments and Report.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Photo or Drawn, bottom right of the roof picture: Drawn shows the roof as a drawing, panels as panels and the kit on its wall.",
  },
  {
    day: "2026-11-10",
    area: "Today",
    words: "Today is tidier: a new deal is the orange + beside the tabs, and whose deals and which pipeline are one menu.",
  },
  {
    day: "2026-11-10",
    area: "Deals",
    words:
      "A deal's banner shows its panels, battery, inverter and charger as icons with their sizes. Details and Activity keep their tabs at the top.",
  },
  {
    day: "2026-11-10",
    area: "Deals",
    words: "A deal's banner shows the system in figures beside its roof. On wide screens its tools and pages sit down either side.",
  },
  {
    day: "2026-11-10",
    area: "Deals",
    words: "A deal's Call sits beside Email in its tabs, with the note-taker inside it. Sol is his own round there too.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "The kit rounds at the top light up when on the design, showing the inverter's kW and battery's kWh. No parts line under them.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "In the designs menu, New design is orange and each design's label sits in its own card.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Design it for me puts the whole system on one roof face when one holds it, east or west as well as north.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "The inverter and battery go on the home's own south wall, not on the house next door.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Sol's panel closes with its cross, Escape or a press on the map; Ask Sol brings it back as you left it.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Pergolas, clear roofs and the house next door are left off when the roof's faces are read.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Did you know? tips point out quicker ways as you design. The lightbulb switches them off.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "When one face holds every panel, Sol offers to split some onto a face looking another way.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words: "Sol's calculator puts in the solar size for the home's use, and says why. Type over it to use your own.",
  },
  {
    day: "2026-11-10",
    area: "Designer",
    words:
      "The corner button now opens your designs: start a new one, copy one or publish. Under the kit, the make and model on the design.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "When the sunnier roof is full, panels go on the south side too. Faces look wrong? Ask Sol to read the roof again.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "A Sides button beside Google and Nearmap shows the house in Nearmap's angled photos, from the north, east, south and west.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Panels fill more of an awkwardly shaped roof face, and a roof outline left from an earlier try is read into its faces again.",
  },
  {
    day: "2026-11-09",
    area: "Design tool",
    words: "Click an inverter, battery, switchboard or EV charger on the roof to pick it; Remove (or Delete) takes it off.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Existing panels being replaced? Say so and their roof is used. Open roof past them is used too, and Sol shows he's working.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Nearmap's angled photos replace the 3D view, which wasn't sharp enough to be of use.",
  },
  {
    day: "2026-11-09",
    area: "Deals",
    words: "A new deal asks what they're interested in: Solar, Battery, EV charger, any together, or something else.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "On a Nearmap picture, Design it for me reads the roof's faces from Nearmap's heights, each with its own pitch and direction.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Sol speaks first on a new roof: a system from what they use, or what it should achieve. Plus a calculator in his box.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Ask Sol can delete a design for you. He asks first, and nothing goes until you say yes.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "Design it for me looks for panels, vents and skylights already on the roof first, keeps clear of them and marks them.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words: "On a Nearmap picture, traced roof faces and the shade analysis use Nearmap's newer heights, and say when they were measured.",
  },
  {
    day: "2026-11-09",
    area: "Designer",
    words:
      "Ask Sol now sees the design's price, costs and payback, so he can say how to bring the payback down. His box is black and rises from Sol.",
  },
  {
    day: "2026-11-09",
    area: "Today",
    words: "A deal that needs you has Done and Later. Needs you counts down as you clear it, and at zero says what you got done today.",
  },
  {
    day: "2026-11-09",
    area: "Today",
    words: "The pipeline has a New deal button, and the pipeline picker on the feed opens wherever you press it.",
  },
  {
    day: "2026-11-08",
    area: "Designer",
    words: "Ask Sol to add a battery or storage and he picks the inverter maker's battery, stacked to what the home needs.",
  },
  {
    day: "2026-11-08",
    area: "Sol",
    words: "When Sol offers a few ways forward, they come as a card of numbered choices: press one, or type something else.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Filter your deals on Today by pipeline, and show everyone's or only yours.",
  },
  {
    day: "2026-11-08",
    area: "Installation",
    words:
      "Grid connections lists installed, inspected jobs to connect, with the retailer and distributor. The distributor fills in from the address.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words:
      "Every email sent from a deal is listed under its Email box, with whether the customer opened it. Your team opening it never counts.",
  },
  {
    day: "2026-11-08",
    area: "Everywhere",
    words: "Search sits beside the RENUABL wordmark, and the calculator is on the bar down the right, under team chat.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "A deal's Email tab has its lists, symbols, pictures and files along the bottom of the message box.",
  },
  {
    day: "2026-11-08",
    area: "Email",
    words: "Sol's summary of an email reads at a glance: the takeaway first, then the next step in a box of its own.",
  },
  {
    day: "2026-11-08",
    area: "Everywhere",
    words: "A calculator by the search: sums, and a bill or a day's use turned into a rough solar and battery size at once.",
  },
  {
    day: "2026-11-08",
    area: "Everywhere",
    words: "CRM sits in the menu again; procurement, installation and service stay folded behind the layers icon.",
  },
  {
    day: "2026-11-08",
    area: "Sol",
    words: "New chat at the top of Sol's panel starts afresh in one press; the last conversation is kept in Past conversations.",
  },
  {
    day: "2026-11-08",
    area: "Email",
    words: "Compact, beside Refresh, makes the inbox smaller so you see more emails at once. It stays as you left it.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Today's first tab is Deals, with Sol's mark. Calls beside it logs Sol's phone calls and the ones your team logs on a deal.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words:
      "New deal starts on someone new, with a way to find an existing customer you are selling to again. On Today it sits at the left.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Type in a deal's team chat on Today and it opens larger over the page, headed by the deal, its address and roof.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "The box at the foot of Your deals is gone: ask Sol in a deal's chat or from his round. Show me my day sits by the greeting.",
  },
  {
    day: "2026-11-08",
    area: "Email",
    words:
      "New emails take pictures and files (paste a screenshot in), links and a text size. Polish tidies the words; Sol writes it for you.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "Proposals sent and Proposals signed are on the bar down the right: a paper plane, and a proposal with a tick.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "A deal opens on Activity, with the deal at a glance above its record. Team chat, Sol, files and the job card are icons.",
  },
  {
    day: "2026-11-08",
    area: "Installation",
    words: "The install calendar, Upcoming and In the works are one Installations page, shown as a calendar or a list.",
  },
  {
    day: "2026-11-08",
    area: "Installation",
    words:
      "After install takes each installed job through four steps in order: invoice, follow up the CoES, claim the STCs, raise the grid connection.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "A deal's system reads at a glance: the home first, then solar, inverter and battery a line each with how many and the size.",
  },
  {
    day: "2026-11-08",
    area: "Email",
    words: "Write a new email from the inbox with Compose (or press C). It goes through your own Gmail and lands in your Sent.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Each deal card lights the one thing to do now: reply, review, design, send the proposal, call or book. The rest go quiet.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Review Sol's email on the card: change it, send now, put it off an hour or to tomorrow at 9, hold it, or don't send it.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "New deal is on Today, and each card has a Deal button in place of Open.",
  },
  {
    day: "2026-11-08",
    area: "Service",
    words:
      "Start a new service case with the + by the cases, or ask Sol: a card finds the deal as you type. Sol on Service keeps to its own chat.",
  },
  {
    day: "2026-11-08",
    area: "Everywhere",
    words: "The section you're in is now marked in orange in the menu at the top.",
  },
  {
    day: "2026-11-08",
    area: "Sol",
    words: "Sol's questions can be answered where they are: Yes or No in one press, or Reply to answer one from earlier in the chat.",
  },
  {
    day: "2026-11-08",
    area: "Design tool",
    words: "The quote stays open until you go back to the design. Its lines run down one side and scroll in their own box.",
  },
  {
    day: "2026-11-08",
    area: "Design tool",
    words: "What needs deciding on the quote sits beside the lines: roof, storeys, phase, Solar Victoria and costs decided on each job.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "The first tab on Today is now Your deals, and the RENUABL logo lines up with the menu beside it.",
  },
  {
    day: "2026-11-08",
    area: "Sol",
    words: "Ask Sol to fix a product's datasheet and he finds, reads and swaps it himself, Australian sheet first, marked to check.",
  },
  {
    day: "2026-11-08",
    area: "Calls",
    words: "The note-taker sums up the call as it listens, then sorts the points for the design, proposal and price when you finish.",
  },
  {
    day: "2026-11-08",
    area: "Today",
    words: "Each deal's team chat is its own card beside it. Tell Sol what to write in the card's field, and Call opens the note-taker.",
  },
  {
    day: "2026-11-08",
    area: "Proposals",
    words:
      "A proposal with a battery opens on the battery: your customer's evenings laid over the roof, or their home's day when it's a battery alone.",
  },
  {
    day: "2026-11-08",
    area: "Proposals",
    words:
      "A deal's proposal opens in the same window as the designer, from the deal, its card on Today or the menu, and you can switch between them.",
  },
  {
    day: "2026-11-08",
    area: "Designer",
    words:
      "The designer opens as a window in the middle of the page, from a deal, Today or anywhere else, and closes back to where you were.",
  },
  {
    day: "2026-11-08",
    area: "Design tool",
    words: "Save (or Ctrl+S) and Make primary are in the bar. The side panel tucks away: hover the tab on the right.",
  },
  {
    day: "2026-11-08",
    area: "Team chat",
    words: "Deal chats you follow are in the team chat window too, with their unread. Press # there to open any deal's chat.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "A deal's design is its first tab, the orange round: the roof opens right there in the deal.",
  },
  {
    day: "2026-11-08",
    area: "Design tool",
    words: "With Select, point just past a panel's edge to see the next one: click to add it, or drag for a row.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words: "A deal's call button opens the note-taker: ring the customer from your phone while it listens and writes up the call.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words:
      "A deal opens on its roof: the design across the top with the customer over it, and the tabs underneath. Its fields are under Details.",
  },
  {
    day: "2026-11-08",
    area: "Menu",
    words:
      "CRM, Procurement, Installation and Service fold behind the layers button at the top. Rest on it to open them, or pin them open.",
  },
  {
    day: "2026-11-08",
    area: "Deals",
    words:
      "Every deal has a team chat, beside its card on Today and on its Team tab. Sol leaves notes there and asks for help, like a design.",
  },
  {
    day: "2026-11-07",
    area: "Today",
    words:
      "Today opens on your deals as a live feed. Write to a customer with Sol, have Sol call, or bring in a teammate, right on the card.",
  },
  {
    day: "2026-11-06",
    area: "Deals",
    words: "A deal opens on a card of who it's for, each line changed where it is. Service is the spanner at the end of the tabs.",
  },
  {
    day: "2026-11-06",
    area: "Sol",
    words: "Try another answer under Sol's latest reply, and ask him to take you to a page, a deal or a design.",
  },
  {
    day: "2026-11-06",
    area: "Sol",
    words: "Sol's draft emails are changed and sent from his card, with Cc, also on a deal's Email tab.",
  },
  {
    day: "2026-11-06",
    area: "Deals",
    words: "Email opens count only the customer's, and each email says how many times it was opened.",
  },
  {
    day: "2026-11-06",
    area: "Messages",
    words: "In a customer's chat, copy or reply to a message, tell Sol what to write, and keep your own unread count.",
  },
  {
    day: "2026-11-06",
    area: "Design tool",
    words: "Unsaved designs are kept as a draft and open where you left off; star products to keep them at the top.",
  },
  {
    day: "2026-11-06",
    area: "Design tool",
    words: "Add an EV charger from your price lists to a design, and the kit is drawn smaller on the roof.",
  },
  {
    day: "2026-11-06",
    area: "Team chat",
    words: "Ask @Sol to move an install, add to an order or mark a stage, and he answers with a Yes or No card.",
  },
  {
    day: "2026-11-06",
    area: "Today",
    words: "To action has coloured pills, a customer search and Work through; the top bar makes room on narrow windows.",
  },
  {
    day: "2026-11-05",
    area: "Proposals",
    words:
      "An email or chat reply to the customer counts as the follow-up due; Sol drafts follow-ups only once a proposal has reached them.",
  },
  {
    day: "2026-11-05",
    area: "Sol",
    words: "Sol always answers in words after checking something, and answers each of a customer's questions in its own paragraph.",
  },
  {
    day: "2026-11-05",
    area: "Deals",
    words: "The call note-taker keeps a neighbour's home or a past job off this customer's system, and lists anything unclear to check.",
  },
  {
    day: "2026-11-05",
    area: "Design tool",
    words: "The designer slides over the page you're on as a drawer, so you're back where you were the moment it's done.",
  },
  {
    day: "2026-11-05",
    area: "Today",
    words: "Each Sol on the pipeline says what it does, with an on and off switch, and sends in business hours.",
  },
  {
    day: "2026-11-05",
    area: "Sol",
    words:
      "Sol's answers read at a glance: short paragraphs, round bullets, key points and questions highlighted. Speak or attach on Today.",
  },
  {
    day: "2026-11-05",
    area: "Today",
    words: "Sol welcomes you on your first visit: connect email and calendar, add your team as Admin or User, then a quick tour.",
  },
  {
    day: "2026-11-05",
    area: "Your account",
    words: "Your first sign-in asks your name, so Today greets you properly. You can set a password there too, to sign in with next time.",
  },
  {
    day: "2026-11-05",
    area: "Design tool",
    words:
      "On a Nearmap picture, the roof's outline can go down as a face to check (right-click the picture), with panels laid on a flat roof.",
  },
  {
    day: "2026-11-05",
    area: "Email",
    words:
      "Opening an email marks it read in Gmail, and you can archive it or mark it unread here. Connected before today? Connect it again once.",
  },
  {
    day: "2026-11-05",
    area: "Billing",
    words:
      "A new retailer chooses its users and pays for its plan right after signing in. Your first month is $29 a user, and you can cancel any time.",
  },
  {
    day: "2026-11-05",
    area: "Email",
    words: "Connect more than one Gmail, say your own and sales@, and read them as one inbox. Inbox is also a tab on Today.",
  },
  {
    day: "2026-11-05",
    area: "Everywhere",
    words:
      "Press the date in the top corner to see your calendar. Connect Google Calendar or Outlook in one press, without leaving the page.",
  },
  {
    day: "2026-11-05",
    area: "Today",
    words: "Sol at work on each stage of the Pipeline board: see what he has lined up, and when each email goes.",
  },
  {
    day: "2026-11-05",
    area: "Today",
    words: "On the Pipeline board, an envelope shows a deal has been emailed, with an eye on it once the latest email is opened.",
  },
  {
    day: "2026-11-03",
    area: "Design tool",
    words: "The three designs follow the bill: change it and they are made again for it, unless you have changed them by hand.",
  },
  {
    day: "2026-11-03",
    area: "Everywhere",
    words:
      "The top bar is cleaner: the menu sits in the middle, Settings is under your profile, and notifications and email are on the right.",
  },
  {
    day: "2026-11-03",
    area: "Sol",
    words:
      "Ask Sol to show you a deal's roof design and he draws it in the chat: the panel layout and strings on the roof photo, with Open the design.",
  },
  {
    day: "2026-11-03",
    area: "Marketplace",
    words:
      "The Marketplace has its own menu from a blue home, and a look inside before it opens: job listings, buy and sell, find partners.",
  },
  {
    day: "2026-11-03",
    area: "Today",
    words: "Today is one conversation with Sol: press Show me my day and he writes it up for you, then answers your questions below.",
  },
  {
    day: "2026-11-03",
    area: "Design tool",
    words: "A pitch for each roof: add a garage or patio at its own angle; the pitch card is smaller and you can type the figure.",
  },
  {
    day: "2026-11-03",
    area: "Design tool",
    words: "Panels and inverters with no datasheet figures: RENUABL finds the datasheet online, reads it and marks it to check.",
  },
  {
    day: "2026-11-03",
    area: "Everywhere",
    words: "RENUABL Marketplace has its own blue button beside the sections, and Sol a new mark: a sun, with the AI's stars above it.",
  },
  {
    day: "2026-11-03",
    area: "Design tool",
    words: "Nearmap pictures in the designer: choose a capture date, fetch it once, and see what your plan includes at the roof.",
  },
  {
    day: "2026-11-03",
    area: "My Jobs",
    words: "Installers open on My Jobs: today, tomorrow, this week or this month, each job with its roof, the kit and where to collect it.",
  },
  {
    day: "2026-11-03",
    area: "Marketplace",
    words: "Equipment trading is now Buy & sell, and Messages gathers every conversation you have with other businesses.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "Designing a large roof no longer freezes the page: laying panels on hundreds of roof spots now takes a moment.",
  },
  {
    day: "2026-11-02",
    area: "Deals",
    words: "Emails to customers take bullets, numbering, symbols, pictures and files. Paste a screenshot or drop it on the box.",
  },
  {
    day: "2026-11-02",
    area: "Sol",
    words: "Sol's side panel sees the page beside it: ask about the design or deal you have open. Press Looking at to leave it out.",
  },
  {
    day: "2026-11-02",
    area: "Sol",
    words: "Drag the left edge of Sol's panel to make it wider or narrower; double-click it to reset.",
  },
  {
    day: "2026-11-02",
    area: "Settings",
    words:
      "An installer's Billing is design jobs only: the jobs left, buying a pack, its tax invoices and billing details, no plan or users.",
  },
  {
    day: "2026-11-02",
    area: "Today",
    words: "An installer's and an inspector's Today now says what waits: jobs to answer, inspections to book and requests to connect.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "For installers the design tool is for sites: no deal search, publishing or proposals, and a job card no longer asks your name.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "Share live: the customer watches their roof designed on their phone during the call, switches designs and picks one.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "Publishing a site with no deal now says why and puts the design on a deal from the Publish button.",
  },
  {
    day: "2026-11-02",
    area: "Marketplace",
    words: "Installers bid on job listings and inspectors trade equipment; a bid won by an installer lands in its Jobs as the job card.",
  },
  {
    day: "2026-11-02",
    area: "Installation",
    words: "Installers nominate the inspector: they see the design and photos, then book, pass or note defects, with the certificate.",
  },
  {
    day: "2026-11-02",
    area: "Installation",
    words: "Send a job to an installer you're connected with: it waits in their Jobs, and once they accept they see its job card.",
  },
  {
    day: "2026-11-02",
    area: "Connections",
    words: "Find the installers and inspectors you work with and connect, like a friend request. Listing your business is up to you.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "Keyboard shortcuts: a key for each tool, arrows to nudge, Ctrl+A for every panel, and ? to see them all.",
  },
  {
    day: "2026-11-02",
    area: "Installation",
    words: "As built on the job card: the installer records what went on the roof with every serial, held against the design.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "A photo of the switchboard: Sol reads it and suggests the switchboard upgrade and RCBO, put on the quote in one press.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words: "The bill box reads a photo or PDF of the customer's bill, then one press sizes the system to it.",
  },
  {
    day: "2026-11-02",
    area: "Design tool",
    words:
      "Ask Sol to change it (press /): type or say “fit 8 kW on the north face”, “use the Sigenergy battery”, “why is string B failing?”",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A new roof designs itself as it opens: the three designs are ready to check, unless Google's roof data is out of date.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Sol searches the web for networks, rebates, approvals, products and wholesalers, with a sources icon under each answer.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Sol keeps what he finds for the whole team, with its sources: see What Sol knows on his page, or press Remember this.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A Ready to install light in the bar: green only when the design would pass, with what to fix and a button to each.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Ready for you on Today: Sol drafts each proposal follow-up as it falls due, ready to check and send in one press.",
  },
  {
    day: "2026-11-01",
    area: "Deals",
    words: "After a call, one press adds the notes, fills in the deal's fields, sets your reminder and drafts the recap email.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Past conversations behind the clock in Sol's chat; after a while away he asks whether to carry on or start afresh.",
  },
  {
    day: "2026-11-01",
    area: "Proposals",
    words:
      "Customers can pay their deposit and each payment milestone by card from their proposal, once you connect your own Stripe account.",
  },
  {
    day: "2026-11-01",
    area: "Settings",
    words: "Billing shows your Sol credits, every invoice as a tax invoice to download, and the business details printed on them.",
  },
  {
    day: "2026-11-01",
    area: "Settings",
    words: "A Standards library: upload the standards you've bought (AS/NZS 3000, 3008, 5139 and more) for your whole team to download.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Sol helps with the electrical rules, names the clause to look up in your copy, and reads your datasheets' figures.",
  },
  {
    day: "2026-11-01",
    area: "Settings",
    words: "Product datasheets now keep the sheet itself, for anyone in your team to open again.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Sol has a new mark and his own round at the end of the sections; the search asks him too, and on a phone he's mid-bar.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A landscape panel clicks flush against a portrait one (and back), the shared edge lit; a joined panel faces its array's way.",
  },
  {
    day: "2026-11-01",
    area: "Quotes",
    words:
      "Switchboard, RCBO and a battery's bollard, fire sheeting and awning are decided on each job; left out, the proposal says they may apply.",
  },
  {
    day: "2026-11-01",
    area: "Proposals",
    words: "Up to ten designs a roof; offer up to four beside the primary as options, and mark the one you recommend.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A new home: one bar for a deal or an address, the orange + for a new design, Up next on its roof, and the queue as roof cards.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "The bill box takes kWh as well as dollars, and Sol can find the customer's usage in their file.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "The customer's name in the bar opens their deal; a chat round lights orange while the customer is waiting.",
  },
  {
    day: "2026-11-01",
    area: "Proposals",
    words: "Send a new lead an indicative proposal: systems to compare, a site visit, then the final one. They reply in the chat.",
  },
  {
    day: "2026-11-01",
    area: "Proposals",
    words: "Sol can answer customers in their proposal's chat as they write, saying he's an AI (Settings, Emails).",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words:
      "The figures over the picture are three boxes: Solar, Battery, and For this home, which stays red until the customer's bill is in.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words:
      "Panels let go near a traced roof edge or guide line turn square to it and sit clear of it; a new array offers its tilt to change or keep.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "Opens zoomed in on the roof; the hand drags the picture at any zoom; model numbers in the panel, inverter and battery lists.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A new site asks for the roof pitch first (or that it is flat), then keeps it as a small mark on the picture to change.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "Add a panel opens a card: portrait, landscape, or follow the roof face.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "The whole roof picture fits on the screen, and scrolling moves the page: hold Ctrl (⌘ on a Mac) to zoom.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "Designer, Quote and Proposal sit at the top of the column beside the picture; right click the picture for every tool.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Copy or pin any message in Sol's chat; pinned ones stay at the top and through Clear.",
  },
  {
    day: "2026-11-01",
    area: "Everywhere",
    words: "The design tool is an orange button in the top bar, and search is the round magnifier beside it.",
  },
  {
    day: "2026-11-01",
    area: "Marketplace",
    words: "Equipment: sell spare panels, inverters and batteries to other businesses, or buy theirs, and message about it.",
  },
  {
    day: "2026-11-01",
    area: "Marketplace",
    words: "Job listings: list a sold job for installers to bid on, or bid on jobs near you.",
  },
  {
    day: "2026-11-01",
    area: "Email",
    words: "Your own Gmail inbox in RENUABL: each email with its customer's deal, private notes, and Sol to sum up or draft a reply.",
  },
  {
    day: "2026-11-01",
    area: "Deals",
    words: "The note-taker: listens to your side of a call and writes up the notes for the deal.",
  },
  {
    day: "2026-11-01",
    area: "Users",
    words: "View as: the owner sees RENUABL exactly as someone in the team does, read only.",
  },
  {
    day: "2026-11-01",
    area: "Settings",
    words: "Updates and Feedback, under the gear: what's new, and a place to raise ideas and issues.",
  },
  {
    day: "2026-11-01",
    area: "Procurement",
    words: "Pre-approvals, Solar Victoria and Book an installation: every sold job at the approval it's waiting on.",
  },
  {
    day: "2026-11-01",
    area: "Installation",
    words: "The install calendar shows the next six weeks booked against what you can do.",
  },
  {
    day: "2026-11-01",
    area: "Installation",
    words: "Job cards: the system, layout and strings for each install, emailed to your installer with a link for their phone.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "A design home: deals waiting for a design, designs done this week, recent designs.",
  },
  {
    day: "2026-11-01",
    area: "Design tool",
    words: "Designer, Quote and Proposal beside the roof, with a timeline of every proposal sent.",
  },
  {
    day: "2026-11-01",
    area: "Users",
    words: "A Designer role: sees every deal, designs and publishes, no settings.",
  },
  {
    day: "2026-11-01",
    area: "Customers",
    words: "Customers and contacts apart, with solar, battery and EV marks, and a group email with unsubscribe.",
  },
  {
    day: "2026-11-01",
    area: "Deals",
    words: "The deal clock and hot, warm or cold with reasons; email opens; attachments on each deal.",
  },
  {
    day: "2026-11-01",
    area: "Today",
    words: "Today: up first, before you call, to action, a calendar and your pipeline in one pad.",
  },
  {
    day: "2026-11-01",
    area: "Team chat",
    words: "Team chat: channels and direct messages, deal cards, files, and @Sol.",
  },
  {
    day: "2026-11-01",
    area: "Sol",
    words: "Sol, your assistant: finds deals, drafts emails, keeps reminders, draws charts.",
  },
  {
    day: "2026-10-31",
    area: "Everywhere",
    words: "A new look: sections across the top, search with Ctrl K, and every page on one pad.",
  },
];

/** The days, newest first, each with its changes. */
export function updatesByDay(list: readonly Update[] = UPDATES): { day: ISODate; items: Update[] }[] {
  const days = [...new Set(list.map((u) => u.day))].sort((a, b) => b.localeCompare(a));
  return days.map((day) => ({ day, items: list.filter((u) => u.day === day) }));
}

/** How many changes came in after the day someone last opened Updates; never opened, the newest day's. */
export function unseenUpdates(seenDay: ISODate | null, list: readonly Update[] = UPDATES): number {
  if (!list.length) return 0;
  if (!seenDay) {
    const newest = list.reduce((d, u) => (u.day > d ? u.day : d), list[0].day);
    return list.filter((u) => u.day === newest).length;
  }
  return list.filter((u) => u.day > seenDay).length;
}

/** The newest day on the list: what opening Updates marks as seen. */
export const newestDay = (list: readonly Update[] = UPDATES): ISODate | null =>
  list.length ? list.reduce((d, u) => (u.day > d ? u.day : d), list[0].day) : null;
