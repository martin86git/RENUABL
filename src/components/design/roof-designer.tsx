"use client";

import Link from "next/link";
import { lineOf } from "@/lib/domain/design/array-line";
import { shadeFromReport, type DesignShade } from "@/lib/domain/design/design-shade";
import { useRouter } from "next/navigation";
import { accessColour, shadeHint, shadeReport, type ShadeReport } from "@/lib/domain/design/shade";
import { loadTerrain, type Heights } from "@/lib/services/terrain";
import { loadRoofCheck } from "@/lib/services/roof-check";
import { useDesignTips } from "./design-tips";
import { SolGuide } from "./sol-guide";
import {
  FREE_HOURS,
  guideStep,
  guiding,
  layingWords,
  panelCounter,
  panelCells,
  cellWords,
  panelsFor,
  type GuideFacts,
  type GuideStepId,
  type GuideTarget,
} from "@/lib/domain/design/sol-guide";
import { SolNudges } from "./sol-nudges";
import { WalkthroughRecorder } from "./walkthrough-recorder";
import { PRESENTING_EVENT } from "@/lib/services/walkthrough";
import {
  leftOffWords,
  nudgesFor,
  openedAs,
  PRE_APPROVALS_HREF,
  SHADE_LOSS,
  type Nudge,
  type NudgeAction,
} from "@/lib/domain/design/sol-nudges";
import { goUnderneath } from "./design-drawer";
import { SideViewsButton, type SideDesign } from "./side-views";
import { batteryFill } from "@/lib/domain/design/battery-fill";
import {
  HAS_SOLAR_NOTE,
  REPLACING_NOTE,
  EXISTING_QUESTION,
  avoidFor,
  hasSolar,
  keptClearWords,
  notRoofWords,
  thingLabel,
  withoutExisting,
  type RoofCheck,
} from "@/lib/domain/design/roof-check";
import { existingDaily, existingForFinance, existingLine, type ExistingSystem } from "@/lib/domain/design/existing-system";
import { ExistingAsk, ExistingSystemCard } from "./existing-system-card";
import { loadModelFit, loadRoofInfo, loadRoofModel } from "@/lib/services/roof-model";
import { loadNearmapOutline } from "@/lib/services/nearmap";
import { OLD_FACE_CORNERS, mendCutOutline } from "@/lib/domain/design/nearmap";
import { MOUNT_STANDOFF, clearanceFor, inRows, laidAs, packFaces, reorient, splitPartner } from "@/lib/domain/design/pack";
import { edgeShift, snapShift } from "@/lib/domain/design/snap";
import { faceFromAspect, readAspect, type AspectReading } from "@/lib/domain/design/face-aspect";
import { facesFromHeights } from "@/lib/domain/design/roof-faces";
import { PITCH_NOT_READ, pitchOfRoof, pitchReadWords, type PitchReading } from "@/lib/domain/design/roof-pitch";
import { NO_BILL_KW, SELF_DESIGN_AIMS, SELF_DESIGN_LABELS, selfDesign, type SelfDesignResult } from "@/lib/domain/design/self-design";
import { todayInMarket } from "@/lib/domain/market";
import { GROUND_COLOURS, faceShade, facesFromModel, groundOf, tidyGround, type DrawnFace, type Ground } from "@/lib/domain/design/drawing";
import { CELLS_UP_TO } from "@/lib/domain/design/illustrated-roof";
import { FlowLine, PanelArt, RoofArt, WallStrip, useRoofGhost, type ArtFace } from "./illustrated-roof";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import {
  BatteryCharging,
  Cable,
  Check,
  Copy,
  Eraser,
  Hand,
  Maximize,
  MessageCircle,
  MousePointer2,
  PenTool,
  ReceiptText,
  Plus,
  PlugZap,
  Redo2,
  RotateCcw,
  Ruler,
  Share,
  Smartphone,
  SquarePlus,
  Save,
  Star,
  Tag,
  TriangleAlert,
  WandSparkles,
  Sparkles,
  LoaderCircle,
  FileText,
  Layers,
  SunMedium,
  House,
  Minus,
  LayoutGrid,
  Radio,
  Send,
  ThumbsUp,
  Trash2,
  X,
  ChevronDown,
  Ellipsis,
  Move,
  Settings2,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Zap,
  Search,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
  Calculator,
  SquareKanban,
} from "lucide-react";
import { DESIGN_TEMPERATURES, HOT_CELL, checkString, type StringCheck } from "@/lib/domain/design/electrical";
import type { CatalogueBattery, CatalogueCharger, CatalogueInverter, CataloguePanel } from "@/lib/domain/design/catalogue";
import { DRAFT_WAIT_MS, keptWhen } from "@/lib/domain/design/draft";
import { FavouriteStar, useFavourites } from "./favourite-star";
import type { Workspace } from "@/lib/domain/design/pricing";
import { listed } from "@/lib/domain/design/pricing";
import {
  costSystem,
  MAX_ROOFS,
  stcValue,
  editedLines,
  solarVicBar,
  defaultQuote,
  sharedHome,
  withHomeOf,
  lineKey,
  type LineEdit,
  undecidedLines,
  DAY,
  designFinance,
  type BillInterval,
  type DesignExtras,
  type QuoteFields,
  type SystemSpec,
} from "@/lib/domain/design/quote";
import type { RebateRates } from "@/lib/domain/rebates";
import { DesignQuote, HomeToggles } from "./design-quote";
import { SOL_TOGGLE } from "@/lib/services/sol";
import { useDealNetwork } from "@/lib/services/deal-network";
import {
  endLive as endLiveLink,
  liveLink,
  liveStatus as liveStatusOf,
  pushLive as pushLiveSnapshot,
  startLive as startLiveLink,
  type LiveStatus,
} from "@/lib/services/live";
import { LIVE_LIMITS, LIVE_POLL_MS, liveStatusWords, type LiveSnapshot } from "@/lib/domain/design/live";
import { SolIcon, SolStars } from "./sol-icon";
import { SolMark } from "./sol-sun";
import { PanelCounter, SolController, SolEmerging, SolTray, solNotch } from "./sol-tray";
import type { RoofModel } from "@/lib/domain/roof-layout";
import { mismatchNote, modelOffset, suggestPanels } from "@/lib/domain/design/suggest";
import { stcPricingDate } from "@/lib/domain/design/stc-change";
import { heldModulesOf, shiftingKwhOf, systemSpecOf } from "@/lib/domain/design/system";
import { arrayOversize, suggestInverters, type InverterSuggestion } from "@/lib/domain/design/inverter-suggest";
import { clashRefusal, clashWords, clashesWithSupply, supplyClashes } from "@/lib/domain/design/supply-match";
import { autoStringDesign } from "@/lib/domain/design/auto-string";
import { batteryFits, suggestBatteries } from "@/lib/domain/design/battery-suggest";
import { TILT, bestTilt, compass, gainOverFlat } from "@/lib/domain/design/tilt";
import { applySettle, settleToEdges, type RoofEdge } from "@/lib/domain/design/edge-gravity";
import { pivotDrag, TOUCH_PIVOT, type PivotState } from "@/lib/domain/design/array-pivot";
import { arrayFrame, growArray, growCount, growHandles, type ArrayFrame, type GrowSide } from "@/lib/domain/design/array-grow";
import { billFieldsFromPhoto, billWith, dailyFromBillFields, usageFromAmount, type BillPhotoRead } from "@/lib/domain/design/design-bill";
import { EVENING_WORTH_STORING, openingAdvice, quickSize, type BatteryChoice, type KwSize } from "@/lib/domain/design/quick-size";
import { SolCalculator, SolOpening, type Opening } from "./sol-opening";
import { SolThinking, useSolLaunch } from "./sol-thinking";
import { CaptureButtons } from "@/components/ui/capture";
import { hitRun, labelAt, msbRuns, runWords, RUN_NOTE } from "@/lib/domain/design/msb-run";
import { switchboardAdvice, type SwitchboardAdvice, type SwitchboardRead } from "@/lib/domain/design/switchboard";
import {
  lightOf,
  readiness,
  readinessLight,
  readyWords,
  shadeLight,
  type CheckLight,
  type ReadinessItem,
} from "@/lib/domain/design/readiness";
import { ReadyMoment } from "./ready-moment";
import { designGreeting, type ProposalGlance } from "@/lib/domain/design/design-greeting";
import {
  faces as facesWay,
  parseCommand,
  asksForGuide,
  examplePrompt,
  allByQuery,
  pricesInWords,
  pickByQuery,
  confirmWord,
  deleteQuestion,
  type Choice,
  type DesignCommand,
  type Facing as Way,
} from "@/lib/domain/design/design-commands";
import { DictateButton } from "./dictate";
import { usePageAbout } from "@/lib/services/page-context";
import { MAX_PROPOSAL_OPTIONS } from "@/lib/domain/design/proposal";
import { lineupWords, proposalLineup, withLeading, withOnProposal, withRecommended } from "@/lib/domain/design/proposal-lineup";
import {
  DESIGN_GOALS,
  FACINGS,
  LABEL_KINDS,
  MAX_BATTERY_QTY,
  MAX_DESIGNS,
  MAX_INVERTERS,
  ROOF_IMAGE,
  angleOfLongestEdge,
  applyCommentOp,
  designPanels,
  designSummary,
  faceArea,
  faceFacing,
  freed,
  inverterSpot,
  inside,
  clearOf,
  flushGhostAt,
  facingLike,
  looseCorners,
  ARRAY_GAP,
  panelGap,
  metresPerPixel,
  monthlyProduction,
  panelFacing,
  panelOf,
  panelPlaces,
  planSize,
  stringIsMixed,
  type DesignBattery,
  type DesignCharger,
  type DesignComment,
  type DesignSet,
  type DesignLabel,
  type Face,
  type Facing,
  type GuideLine,
  type InverterSpec,
  type LabelKind,
  type LoosePanel,
  type PanelSize,
  type PanelSpec,
  type PanelString,
  type Point,
  type DesignGoal,
  type RoofDesign,
  roofAfterRemoving,
  roofOf,
} from "@/lib/domain/design/roof-design";

const GOLD = "var(--sun-line)";
/**
 * The inverter, battery, main switchboard and EV charger are drawn this much smaller than the picture's other marks
 * (5 Nov 2026, Martin, as Primero's: they were too big beside the house), so they sit in proportion to it.
 */
const KIT_SIZE = 0.6;

/** How much lighter the roof being designed is drawn than the buildings around it, in drawing mode. */
const OWN_ROOF_LIFT = 62;
/** One colour a string, so they can be told apart on the roof. */
const STRING_COLOURS = ["#86efac", "#f9a8d4", "#fdba74", "#fde047", "#7dd3fc", "#c4b5fd", "#fca5a5", "#5eead4"];
/**
 * Each of the home's roofs in a colour of its own, when there are several (10 Nov 2026, Martin: Roof 1 and Roof 2 on the
 * left edge didn't say which panels were on which): the mark carries it, and the panels and faces on that roof are
 * edged in it. Never the signal orange, which is for what is picked.
 */
const ROOF_COLOURS = ["#38bdf8", "#c084fc", "#34d399", "#fbbf24"];
/** Strings are lettered: A, B, C. */
const letter = (index: number) => String.fromCharCode(65 + (index % 26));
/** A string check's verdict as a mark and a colour. */
const VERDICT: Record<StringCheck["verdict"], { mark: string; tone: string; pad: string }> = {
  good: { mark: "✓", tone: "text-positive", pad: "bg-white/10 text-white" },
  caution: { mark: "!", tone: "text-sun-ink", pad: "bg-sun-bright text-ink" },
  bad: { mark: "✕", tone: "text-danger", pad: "bg-[#fdecea] text-danger" },
  unknown: { mark: "?", tone: "text-muted", pad: "bg-white/10 text-white/80" },
};

type Tool = "select" | "pan" | "erase" | "trace" | "rule" | "panel" | "string" | "label" | "comment";
const TOOLS: { tool: Tool; icon: LucideIcon; name: string; hint: string }[] = [
  {
    tool: "select",
    icon: MousePointer2,
    name: "Select",
    hint: "Click a panel or label to pick it. Shift-click, or drag a box, to pick several. Drag to move them. Ctrl+C then Ctrl+V pastes a copy under the pointer.",
  },
  {
    tool: "pan",
    icon: Hand,
    name: "Move the picture",
    hint: "Zoom in with Ctrl (⌘ on a Mac) and the mouse wheel, a pinch, or the + button, then press and drag the picture to move around it.",
  },
  {
    tool: "trace",
    icon: PenTool,
    name: "Trace a roof face",
    hint: "Click each corner of the roof face, in order. The rows line up with its longest edge.",
  },
  {
    tool: "rule",
    icon: Ruler,
    name: "Guide line",
    hint: "Click one end of a roof edge, then the other: a gold line stays there to line panels up with, and picked panels show how far they are from it. Click a guide line with this tool to remove it.",
  },
  {
    tool: "panel",
    icon: SquarePlus,
    name: "Add a panel",
    hint: "The outline of the next panel follows the pointer: beside a panel it takes the place the pointer is in, laid the same way; in the open it sits under the pointer. Click to place it, or press and drag to lay rows. Traced roof faces light up in gold, with the distance to each edge. What you've just laid stays picked: drag its round white handle to spin it into position.",
  },
  {
    tool: "string",
    icon: Cable,
    name: "String panels",
    hint: "Press and drag across panels to wire them in the order you pass over them, round corners and from row to row; or click them one at a time. Click one again to take it off. The strings are listed on the picture: start a new one there, and set the inverter input each is on. Hover over a string to see it checked against the inverter.",
  },
  { tool: "label", icon: Tag, name: "Add a label", hint: "Click where the inverter, battery, switchboard or a note belongs." },
  {
    tool: "erase",
    icon: Eraser,
    name: "Eraser",
    hint: "Click a panel, a label or a guide line to take it away, or press and drag across panels to clear them as you go. Undo brings them back.",
  },
  {
    tool: "comment",
    icon: MessageCircle,
    name: "Comment",
    hint: "Click a spot and type your remark in the box that opens there. Comments are kept with the designs.",
  },
];

/**
 * The controls that float on the picture share one look: a soft, slightly see-through plate with rounded corners,
 * so they read as one family resting on the roof rather than as boxes stuck to it.
 */
type SideView = "designer" | "quote" | "proposal";
const SIDE_KEY = "renuabl.design.side";
const SIDE_VIEWS: { id: SideView; label: string; hint: string }[] = [
  { id: "designer", label: "Designer", hint: "The home's roof, storeys and phase, Sol, and the deal's notes" },
  { id: "quote", label: "Quote", hint: "The quote, worked out as you draw" },
  { id: "proposal", label: "Proposal", hint: "The proposal, the chat with the customer and what has been sent" },
];

/** What the card says when the three designs were made by themselves as the roof opened. */
const AUTO_DESIGNED = "Designed as the roof opened, from Google's roof data and your prices: check each against the photo before sending.";

/** A key for each tool (2 Nov 2026, Martin: speed), as the shortcuts card lists them. */
const TOOL_KEYS: Record<string, Tool> = {
  v: "select",
  p: "panel",
  s: "string",
  t: "trace",
  e: "erase",
  h: "pan",
  g: "rule",
  l: "label",
  c: "comment",
};
const SHORTCUTS: [keys: string, does: string][] = [
  ["Ctrl S", "Save"],
  ["V", "Select"],
  ["P", "Add a panel (portrait, landscape or follow the roof)"],
  ["S", "String panels"],
  ["T", "Trace a roof face"],
  ["E", "Erase"],
  ["H", "Move the picture"],
  ["G", "Guide line"],
  ["L", "Add a label"],
  ["C", "Comment"],
  ["/", "Ask Sol to change it"],
  ["Arrows", "Nudge what is picked 5 cm (Shift: 50 cm)"],
  ["Ctrl A", "Pick every panel"],
  ["Ctrl C · Ctrl V", "Copy and paste what is picked"],
  ["Ctrl Z · Ctrl Y", "Undo and redo"],
  ["Delete", "Take out what is picked"],
  ["Q · D", "The Quote, or the Designer view"],
  ["Ctrl + wheel", "Zoom"],
  ["Esc", "Pick nothing, close what is open"],
  ["?", "These shortcuts"],
];

import { KnifeMenu, ToolFan } from "./tool-fan";
import { lotDoubt, registerWarning, titleCase, type NearbyHome, type PropertyLot } from "@/lib/domain/design/property-lot";
import type { Address } from "@/lib/domain/types";
import { HOME_SCREEN_LEAD, HOME_SCREEN_STEPS, phoneBrowserOf, type PhoneBrowser } from "@/lib/domain/design/home-screen";

const GLASS = "rounded-2xl border border-line bg-surface/75 shadow-lift backdrop-blur-md backdrop-saturate-150";
/**
 * A kit round lit because its part is on the design (10 Nov 2026, Martin: "light up, like a light, when they exist in a
 * design … it should feel like it's been selected"): the signal orange ring, a soft glow and an orange glyph.
 */
const KIT_LIT =
  "border-sun-line bg-surface text-sun-line ring-1 ring-sun-line shadow-[0_0_0_3px_rgb(255_90_31/0.18),0_0_18px_rgb(255_90_31/0.45)] hover:bg-canvas";

/** A panel's outline before it is placed, with the edge it shares with the panel it clicks against. */
type Ghost = LoosePanel & { join?: [Point, Point] };
/** A ghost as the panel it becomes: the join is only for drawing. */
const bare = ({ join, ...panel }: Ghost): LoosePanel => (void join, panel);

/** Something picked on the drawing: a panel in a row, a panel placed by hand, or a label. */
type Pick = { kind: "grid"; face: string; index: number } | { kind: "loose"; id: string } | { kind: "label"; id: string };

const keyOf = (p: Pick) => (p.kind === "grid" ? `g:${p.face}:${p.index}` : p.kind === "loose" ? `l:${p.id}` : `n:${p.id}`);
const same = (a: Pick, b: Pick) => keyOf(a) === keyOf(b);
// Ids are made many at a time when an array is laid, so they count up as well as carrying the time.
let made = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36).slice(-5)}${(made++ % 46656).toString(36)}`;
const middle = (corners: readonly Point[]): Point => ({
  x: corners.reduce((n, c) => n + c.x, 0) / corners.length,
  y: corners.reduce((n, c) => n + c.y, 0) / corners.length,
});
/** Where each of the dial's rounds sits on its arc: degrees from straight left, up (negative) or down. */
const DIAL_STEPS: [step: number, at: number][] = [
  [-5, -40],
  [-1, -20],
  [90, 0],
  [1, 20],
  [5, 40],
];

/** Narrower than this, the pop-up is a phone's: the picture across the screen, the controls in bands above and below it. */
const PHONE_BELOW = 640;
/**
 * A phone turned sideways (21 Nov 2026, Martin: "tilting the phone sideways and the designer fills the screen"): wider
 * than it is tall and no taller than this. The pop-up is then the whole screen (globals.css, the same test) and the
 * picture takes all the height under the figures.
 */
const SIDEWAYS_BELOW = 500;
const TURN_HINT_KEY = "renuabl.design.turn-hint";
const HOME_HINT_KEY = "renuabl.design.home-hint";
const isSideways = () => window.innerHeight > 0 && window.innerHeight <= SIDEWAYS_BELOW && window.innerWidth > window.innerHeight;
/**
 * The outline of Sol's chat box in the tray (30 Nov 2026, Martin: "keep it within the different shade of black text box
 * but make the outline of the box emerge out of the sol icon"): one line that starts at the top of his round, runs down
 * both sides of it, through a short neck and round the box under him, drawn outward from him as the box opens. Measured
 * from his middle; the box's top is `SOL_BOX_NECK` below it.
 */
const SOL_BOX_NECK = 60;
function SolBoxOutline({ w, h, rise }: { w: number; h: number; rise: number }) {
  const R = 41; // just outside his round
  const n = 22; // half the neck
  const r = 22; // the box's corners
  const D = SOL_BOX_NECK;
  const yn = Math.round(Math.sqrt(R * R - n * n) * 10) / 10;
  const half = w / 2;
  const side = (k: 1 | -1) => {
    const sweep = k === 1 ? 1 : 0;
    return [
      `M 0 ${-R}`,
      `A ${R} ${R} 0 0 ${sweep} ${k * n} ${yn}`,
      `L ${k * n} ${D - 12}`,
      `Q ${k * n} ${D} ${k * (n + 12)} ${D}`,
      `L ${k * (half - r)} ${D}`,
      `A ${r} ${r} 0 0 ${sweep} ${k * half} ${D + r}`,
      `L ${k * half} ${D + h - r}`,
      `A ${r} ${r} 0 0 ${sweep} ${k * (half - r)} ${D + h}`,
      `L 0 ${D + h}`,
    ].join(" ");
  };
  const neck = `M ${-(n + 12)} ${D + 1} Q ${-n} ${D} ${-n} ${D - 12} L ${-n} ${yn - 2} L ${n} ${yn - 2} L ${n} ${D - 12} Q ${n} ${D} ${n + 12} ${D + 1} Z`;
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute left-1/2 overflow-visible"
      width={1}
      height={1}
      // His middle: 36 px up from the dock row's foot, risen with the tray.
      style={{ bottom: 36 + rise }}
    >
      {/* The darker ground carried up the neck and behind him, so box and round read as one piece. */}
      <circle r={R} fill="#17181b" />
      <path d={neck} fill="#17181b" />
      {([1, -1] as const).map((k) => (
        <path
          key={k}
          d={side(k)}
          pathLength={1}
          className="sol-box-line"
          fill="none"
          stroke="var(--sun-line)"
          strokeOpacity={0.85}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** On a computer, Sol's round in the pop-up's foot: his middle above the picture's foot, and the notch his plate leaves. */
const DESK_SOL_MIDDLE = 64;
/** The graphite tray along the pop-up's foot on a computer (22 Nov 2026, Martin: "graphite tray end to end"), px tall. */
const DESK_TRAY = 72;

/** The notch in the Roof pill's left end that the picture's G round sits in, half in and half out (25 Nov 2026, Martin). */
const PICTURE_NOTCH: React.CSSProperties = {
  WebkitMaskImage: "radial-gradient(circle 25px at -8px 50%, transparent 24.5px, #000 25.5px)",
  maskImage: "radial-gradient(circle 25px at -8px 50%, transparent 24.5px, #000 25.5px)",
};

/** A round in the desktop pop-up's foot row (Select, Add a panel, the hand, Erase), lit while its tool is in hand. */
function FootRound(props: { label: string; on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-pressed={props.on}
      aria-label={props.label}
      title={props.label}
      className={clsx(
        "relative flex size-11 items-center justify-center rounded-full border shadow-lift transition",
        props.on ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface text-ink hover:bg-canvas",
      )}
    >
      {props.children}
    </button>
  );
}

/**
 * The bands on a phone held upright (21 Nov 2026, Martin: the picture higher and longer, the tools on it). Above the
 * picture only room for the top half of the kit, which sits on the picture's top edge; below it the toolbar hugging the
 * picture's foot (`bar`: zoom, Roof, Sides, the picture's switch), then Ask Sol, then the rail as a toolbar at the foot.
 */
// Below: the least room kept for Sol's card under the picture; his card then runs on to the foot of the screen (`rest`).
// 104 (22 Nov 2026, Martin: "the map should be at least 20% bigger", Sol "can also lower slightly"; it was 156).
// Above: none (22 Nov 2026, Martin: the empty band between the figures and the map was "wasted space"): the map
// starts right under the figures and the kit and designs round stand on it.
const PHONE_BANDS = { above: 0, below: 104, rail: 0, bar: 0 };
// The band under the picture while Sol's box is folded to its strip (3rem) at the foot of the screen.
const PHONE_FOLDED_BAND = 56;
/**
 * How tall the picture may be on a phone upright, as a share of its width: at least the photo's own shape, and up to
 * this, so the screen is used. A taller picture shows a narrower band of the photo, larger.
 */
const PHONE_TALLEST = 1.4;
/** How far the figures strip rises on a phone upright to meet the top of the screen: the window's padding and the page's. */
const PHONE_STRIP_LIFT = 16;
/** How much smaller the rail across the foot is drawn on a phone upright (its knife's sheet is drawn back up, tool-fan.tsx). */
const PHONE_RAIL_ZOOM = 0.72;
/** A phone upright opens one zoom press (1.4×) closer than the pop-up does, so the roof reads (21 Nov 2026, Martin). */
const PHONE_ZOOM = 1.4;
/** How far Sol's ← → buttons slide what is picked along its row, a tap (26 Nov 2026, Martin: "a left and right button to
    be able to tap the panel across"); held, it keeps sliding. */
const SLIDE_STEP_M = 0.05;
/** The view's size for a pinch: no closer than this many photo pixels across, no further out than the whole photo. */
const PINCH_MIN_W = 40;

/** What was read of a face's slope from Google's data, with the way to read it again. */
/**
 * The designer's bar; in the pop-up (8 Nov 2026, Martin: "so many it's overwhelming") its controls fold into one round that
 * brings them out down the left on hover or a press, with a dot while the work isn't saved and the customer's count.
 */
function BarRow(props: {
  tight?: boolean;
  /** On a phone: the rail lies across, and the knife's card comes up from the foot of the screen. */
  row?: boolean;
  panel?: { title: string; body: React.ReactNode; back: () => void };
  hold: boolean;
  unsaved: boolean;
  waiting: number;
  /** In the pop-up, the drawing tools: a second leg out to the right (8 Nov 2026, Martin: fewer icons on the map). */
  tools?: React.ReactNode;
  /** In the pop-up, the tools used most, as rounds beneath the knife (8 Nov 2026, Martin: stringing and shade). */
  quick?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!props.tight) return <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-2.5 lg:flex-nowrap">{props.children}</div>;
  return (
    <div className={clsx("flex items-center gap-2.5", props.row ? "flex-row" : "flex-col")}>
      <KnifeMenu
        sheet={props.row}
        label="Save, publish, the designs and the checks; stringing, tracing, the guide line, undo and redo"
        hold={props.hold}
        panel={props.panel}
        rank={knifeRank}
        sections={[{ title: "This design", children: props.children }, ...(props.tools ? [{ title: "Draw", children: props.tools }] : [])]}
        main={({ open }) => (
          <span
            className={clsx(
              "relative flex size-11 items-center justify-center rounded-full shadow-lift ring-1 transition",
              open ? "bg-ink text-canvas ring-ink" : "bg-surface text-ink ring-line hover:bg-canvas",
            )}
          >
            <Settings2 className="size-5" aria-hidden />
            {props.unsaved && (
              <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-sun-line ring-2 ring-surface" aria-label="not saved" />
            )}
            {props.waiting > 0 && (
              <span className="absolute -bottom-1 -right-1 min-w-5 rounded-full bg-sun-line px-1 text-center text-[10px] font-semibold leading-5 text-white ring-2 ring-surface">
                {props.waiting}
              </span>
            )}
          </span>
        )}
      />
      {props.quick && (
        <div
          className={clsx("flex items-center gap-2 border-line", props.row ? "flex-row border-l pl-2.5" : "flex-col border-t pt-2.5")}
          role="toolbar"
          aria-label="Quick tools"
        >
          {props.quick}
        </div>
      )}
    </div>
  );
}

/**
 * The knife's rows in the order a designer reaches for them (8 Nov 2026, Martin): the customer, then saving, the checks,
 * the designs and the primary, a draft to throw away, sharing live and the chat, and finding another address last.
 */
function knifeRank(name: string): number {
  const order: [RegExp, number][] = [
    [/^save|^saved/i, 2],
    [/to fix|ready to install/i, 3],
    [/^designs?\b/i, 4],
    [/primary/i, 5],
    [/discard|draft/i, 6],
    [/live/i, 7],
    [/chat/i, 8],
    [/another address/i, 9],
  ];
  return order.find(([re]) => re.test(name))?.[1] ?? 1;
}

/** A round on a fan's leg. */
function Leg(props: { label: string; on?: boolean; onClick: () => void; children: React.ReactNode; light?: CheckLight | null }) {
  const lightWords = props.light ? ` · ${LIGHT_WORDS[props.light]}` : "";
  return (
    <button
      type="button"
      onClick={props.onClick}
      title={props.label + lightWords}
      aria-label={props.label + lightWords}
      aria-pressed={props.on}
      className={clsx(
        "relative flex size-11 items-center justify-center rounded-full border shadow-lift backdrop-blur-md",
        props.on ? "border-primary bg-primary text-primary-ink" : "border-line bg-surface/95 text-ink hover:bg-surface",
      )}
    >
      {props.children}
      {/* The check's light (19 Nov 2026, Martin: the rail's icons light up like traffic lights as each check passes). */}
      {props.light && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 size-3 rounded-full ring-2 ring-surface"
          style={{ background: LIGHT_COLOURS[props.light], boxShadow: `0 0 6px ${LIGHT_COLOURS[props.light]}` }}
        />
      )}
    </button>
  );
}

const LIGHT_COLOURS: Record<CheckLight, string> = { pass: "#2fb36b", check: "#f2a516", fix: "#e5484d" };
const LIGHT_WORDS: Record<CheckLight, string> = { pass: "passed", check: "worth a check", fix: "to fix" };

function SlopeNote(props: {
  slope: AspectReading | "busy" | "none" | undefined;
  onRead: () => void;
  /** Whose heights are read: Nearmap's (with the capture's day in words) while its picture is in use, else Google's. */
  nearmap?: string | null;
}) {
  const { slope } = props;
  const whose = props.nearmap ? "Nearmap's" : "Google's";
  const heightsWords = props.nearmap ? `Nearmap's height data (${props.nearmap})` : "Google's height data";
  if (slope === "busy") return <p className="text-sm text-muted">Reading this face&apos;s slope from {heightsWords}…</p>;
  const again = (
    <button className="tap-area font-medium text-ink underline underline-offset-2" onClick={props.onRead}>
      {slope ? "Read it again" : `Read the slope from ${whose} data`}
    </button>
  );
  if (!slope) return <p className="text-sm text-ink-2">{again}</p>;
  if (slope === "none")
    return (
      <p className="text-sm text-ink-2">
        {whose} data couldn&apos;t tell which way this face slopes. Set the direction and pitch below. {again}
      </p>
    );
  const { aspect, disagrees } = slope;
  return (
    <p className="text-sm text-ink-2">
      {aspect.flat
        ? `Read as flat (about ${Math.round(aspect.pitch)}°) from ${aspect.from === "heights" ? heightsWords : "Google's roof model"}.`
        : `Slope read from ${aspect.from === "heights" ? heightsWords : "Google's roof model"}: down towards ${compass(aspect.azimuth)} at about ${Math.round(aspect.pitch)}°.`}{" "}
      {disagrees && <strong className="font-semibold text-ink">Google&apos;s roof model points another way. </strong>}
      {aspect.from === "heights" && props.nearmap ? "Measured when that picture was taken" : "Google's data can be older than the roof"}:
      check it against the photo. {again}
    </p>
  );
}

/**
 * The dial for whatever is picked: a half-round on the right edge of the picture, with the turns set round its arc
 * (a quarter turn in the middle, the fine ones either side), the cross to let go at the top and the bin at the foot,
 * and what it is about (how many are picked, their tilt and what that tilt makes) set inside it.
 */
function Dial(props: {
  label: string;
  /** Turns what is picked by so many degrees; null when there is nothing to turn (a label). */
  onTurn: ((degrees: number) => void) | null;
  onClose: () => void;
  closeTitle: string;
  onRemove?: () => void;
  /** Graphite with an orange ring (as Primero's, for what is picked), in place of the light plate. */
  dark?: boolean;
  /** On a phone, upright or sideways, drawn smaller from the picture's edge so it leaves the roof in view. */
  small?: boolean;
  /** On a phone upright: its size against the picture's (21 Nov 2026, Martin: in proportion with the map), and its middle down the picture. */
  fit?: { scale: number; top: string };
  children: React.ReactNode;
}) {
  // In rem: the dial's radius, and how far out from its centre (the middle of the picture's right edge) the rounds sit.
  const R = 12.5;
  const at = (degrees: number, out: number) => {
    const a = (degrees * Math.PI) / 180;
    return { left: `${R - out * Math.cos(a)}rem`, top: `${R + out * Math.sin(a)}rem` };
  };
  const round =
    "absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface shadow-lift ring-1 ring-line hover:ring-ink-2";
  return (
    <div
      className={clsx(
        "absolute right-0 top-[56%] z-10 -translate-y-1/2 rounded-l-full border border-r-0 shadow-lift backdrop-blur-md",
        props.small && !props.fit && "origin-right scale-[0.7]",
        props.fit && "origin-right",
        // Black glass, as the menus over the picture (10 Nov 2026, Martin): the map shows through, softened.
        props.dark
          ? "border-sun-line bg-surface/75 text-white ring-2 ring-sun-line backdrop-saturate-150"
          : "border-line bg-surface/75 backdrop-saturate-150",
      )}
      style={{
        width: `${R}rem`,
        height: `${R * 2}rem`,
        ...(props.fit ? { scale: String(props.fit.scale), top: props.fit.top } : {}),
      }}
      role="group"
      aria-label={props.label}
    >
      <button
        className={clsx(round, "size-9 text-ink-2 hover:text-ink")}
        style={at(-60, R - 3)}
        onClick={props.onClose}
        title={props.closeTitle}
        aria-label={props.closeTitle}
      >
        <X className="size-4" aria-hidden />
      </button>
      {props.onTurn &&
        DIAL_STEPS.map(([step, degrees]) => (
          <button
            key={step}
            className={clsx(round, "size-9 text-[12.5px] font-semibold tabular-nums text-ink")}
            style={at(degrees, R - 2.1)}
            onClick={() => props.onTurn?.(step)}
            aria-label={`Turn ${Math.abs(step)} degree${Math.abs(step) === 1 ? "" : "s"} ${step < 0 ? "anticlockwise" : "clockwise"}`}
          >
            {step === 90 ? "" : step > 0 ? "+" : "−"}
            {Math.abs(step)}°
          </button>
        ))}
      {props.onRemove && (
        <button
          className={clsx(round, "size-9 text-danger")}
          style={at(60, R - 3)}
          onClick={props.onRemove}
          title="Take out what is picked (Delete)"
          aria-label="Take out what is picked"
        >
          <Trash2 className="size-[18px]" aria-hidden />
        </button>
      )}
      {/* On the glass, the words sit on a small frosted card of their own so they read over any roof. */}
      <div
        className={clsx(
          "absolute right-3 top-1/2 w-[6.75rem] -translate-y-1/2 text-right",
          !props.dark && "rounded-2xl bg-surface/80 p-2.5 shadow-lift ring-1 ring-white/60 backdrop-blur-md",
        )}
      >
        {props.children}
      </div>
    </div>
  );
}

// A panel's angle goes all the way round: turned half way it looks the same, but faces the other way.
const full = (angle: number) => ((angle % 360) + 360) % 360;
/** What a tilt and direction make over a year beside lying flat, in words. */
const besideFlat = (tilt: number, facing: number) => {
  if (tilt === 0) return "Lying flat";
  const gain = Math.round(gainOverFlat(tilt, facing) * 100);
  return gain === 0 ? "The same as lying flat" : `${Math.abs(gain)}% ${gain > 0 ? "more" : "less"} than lying flat`;
};
const cm = (n: number) => Math.round(n * 100) / 100;

/**
 * Where panels being moved or drawn click into place: flush against the panels near them (`snapShift`), else at the
 * wind clearance from a traced face's edge or a guide line they come near (`edgeShift`; a face's own setback when
 * larger). Null when nothing is near.
 */
function placeShift(group: LoosePanel[], others: LoosePanel[], faces: Face[], guides: GuideLine[], size: PanelSize): Point | null {
  const flush = snapShift(group, others, size);
  if (flush) return flush;
  const wind = clearanceFor(MOUNT_STANDOFF);
  const shifts = [
    ...faces.map((f) =>
      edgeShift(
        group,
        f.points.map((a, i) => ({ a, b: f.points[(i + 1) % f.points.length] })),
        size,
        Math.max(wind, f.setback),
      ),
    ),
    edgeShift(group, guides, size, wind),
  ].filter((x): x is Point => x !== null);
  return shifts.length ? shifts.reduce((p, q) => (Math.hypot(q.x, q.y) < Math.hypot(p.x, p.y) ? q : p)) : null;
}

/** The main switchboard, as its button draws it: a board with two rows of breakers. */
function SwitchboardGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden>
      <rect x="3" y="2.5" width="14" height="15" rx="1.5" />
      <path d="M6.5 5.5v3M10 5.5v3M13.5 5.5v3M6.5 11v3M10 11v3M13.5 11v3" strokeLinecap="round" />
    </svg>
  );
}

/** A panel as the Landscape button draws it: a rectangle with a small triangle at one end, so its way round reads. */
/** A product's model number (its code on the price list) under its name in the panel, inverter and battery lists (as Primero's). */
function ModelNo({ sku }: { sku: string }) {
  if (!sku) return null;
  return (
    <span className="block font-mono text-[11px] leading-tight text-ink-2" title="Model number (the code on the price list)">
      {sku}
    </span>
  );
}

/** A panel drawn with its cells, upright or on its side: the card's two choices. */
function PanelDrawing({ landscape, size = 14 }: { landscape: boolean; size?: number }) {
  const w = landscape ? size : size * 0.64;
  const h = landscape ? size * 0.64 : size;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0">
      <g transform={`translate(${(size - w) / 2} ${(size - h) / 2})`}>
        <rect
          x={0.5}
          y={0.5}
          width={w - 1}
          height={h - 1}
          rx={1}
          fill="currentColor"
          fillOpacity={0.18}
          stroke="currentColor"
          strokeWidth={1}
        />
        {landscape ? (
          <>
            <line x1={w / 3} y1={1} x2={w / 3} y2={h - 1} stroke="currentColor" strokeWidth={0.5} />
            <line x1={(2 * w) / 3} y1={1} x2={(2 * w) / 3} y2={h - 1} stroke="currentColor" strokeWidth={0.5} />
            <line x1={1} y1={h / 2} x2={w - 1} y2={h / 2} stroke="currentColor" strokeWidth={0.8} />
          </>
        ) : (
          <>
            <line x1={1} y1={h / 3} x2={w - 1} y2={h / 3} stroke="currentColor" strokeWidth={0.5} />
            <line x1={1} y1={(2 * h) / 3} x2={w - 1} y2={(2 * h) / 3} stroke="currentColor" strokeWidth={0.5} />
            <line x1={w / 2} y1={1} x2={w / 2} y2={h - 1} stroke="currentColor" strokeWidth={0.8} />
          </>
        )}
      </g>
    </svg>
  );
}

function PanelGlyph(props: { across: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" aria-hidden>
      {props.across ? (
        <>
          <rect x="2" y="5.5" width="16" height="9" rx="1" />
          <path d="M4.5 8 L7 10 L4.5 12 Z" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <rect x="5.5" y="2" width="9" height="16" rx="1" />
          <path d="M8 4.5 L10 7 L12 4.5 Z" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}
/** A roof's slope drawn at its pitch: a base line, the slope rising from its left end, and the angle between them in orange. */
function RoofAngle({ pitch, size = 22 }: { pitch: number; size?: number }) {
  const t = (Math.min(60, Math.max(0, pitch)) * Math.PI) / 180;
  const x0 = 3;
  const y0 = 19;
  const x1 = x0 + 18 * Math.cos(t);
  const y1 = y0 - 18 * Math.sin(t);
  const r = 8;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d={`M${x0} ${y0} H21`} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" opacity={0.45} />
      <path d={`M${x0} ${y0} L${x1.toFixed(2)} ${y1.toFixed(2)}`} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path
        d={`M${x0 + r} ${y0} A${r} ${r} 0 0 0 ${(x0 + r * Math.cos(t)).toFixed(2)} ${(y0 - r * Math.sin(t)).toFixed(2)}`}
        className="stroke-sun-line"
        strokeWidth={1.6}
        fill="none"
      />
    </svg>
  );
}

/** The pitch with − and +, the figure itself a box to tap and type over (3 Nov 2026, Martin). Enter sets it, where it can. */
function PitchStepper({ pitch, onPitch, onEnter }: { pitch: number; onPitch: (pitch: number) => void; onEnter?: () => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const take = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 2);
    setTyped(digits);
    if (digits) onPitch(Math.min(70, Math.max(0, Number(digits))));
  };
  return (
    <div className="mt-1.5 flex items-center justify-center gap-2.5">
      <button
        onClick={() => onPitch(Math.max(0, pitch - 1))}
        className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-lg font-semibold hover:bg-line"
        aria-label="Roof pitch down a degree"
      >
        −
      </button>
      <label className="flex items-baseline rounded-md px-1 ring-1 ring-transparent focus-within:ring-sun-line hover:ring-line">
        <input
          type="text"
          inputMode="numeric"
          value={typed ?? String(pitch)}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => take(e.target.value)}
          onBlur={() => setTyped(null)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && onEnter) {
              e.preventDefault();
              onEnter();
            }
          }}
          aria-label="Roof pitch in degrees"
          className="w-[2.6ch] bg-transparent text-right text-2xl font-semibold tabular-nums outline-none"
        />
        <span className="text-2xl font-semibold">°</span>
      </label>
      <button
        onClick={() => onPitch(Math.min(70, pitch + 1))}
        className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-lg font-semibold hover:bg-line"
        aria-label="Roof pitch up a degree"
      >
        +
      </button>
    </div>
  );
}

/** The roof pitch as a small mark on the picture's left edge: the angle and its degrees; pressed, a pad to change it. */
/**
 * The home's roofs and their pitches, on the picture's left edge (3 Nov 2026, Martin: a house and a garage at different
 * angles; a flat roof keeps its mark, to be changed). One mark a roof, the one ringed the roof new panels go down at:
 * pressing another makes it that one (and lays any panels picked at its pitch); pressing the ringed one opens it to
 * change; + adds a roof. Roof 1 is the home's own pitch, flat when the roof is set flat.
 */
function RoofPitches(props: {
  roofs: number[];
  flat: boolean;
  active: number;
  open: boolean;
  onActive: (index: number) => void;
  onOpen: (open: boolean) => void;
  onPitch: (index: number, pitch: number) => void;
  onAdd: () => void;
  /** On a phone upright: its middle down the stage, in the picture's own (zoomed) units, so it sits by the picture's middle. */
  top?: string;
  onRemove: (index: number) => void;
  onNotFlat: () => void;
  /** What Nearmap's heights read for the home's roof, said beside the mark until put away. */
  note?: string | null;
  onNoteClose?: () => void;
  /** Reads the home's pitch from Nearmap's heights and sets it: offered on a Nearmap picture. */
  onRead?: () => void;
  reading?: boolean;
}) {
  const { roofs, flat, active, open } = props;
  const pitch = roofs[active] ?? 0;
  const several = roofs.length > 1;
  return (
    <div className="absolute left-3 top-1/2 z-30 -translate-y-1/2" {...(props.top ? { style: { top: props.top, zoom: 0.68 } } : {})}>
      <div className="flex flex-col items-center gap-1.5">
        {roofs.map((p, i) => {
          const isFlat = i === 0 && flat;
          return (
            <button
              key={i}
              onClick={() => (i === active ? props.onOpen(!open) : props.onActive(i))}
              className={clsx(
                "flex flex-col items-center gap-0.5 px-2 py-1.5 text-ink",
                GLASS,
                i === active ? "ring-2 ring-sun-line" : "opacity-80 hover:opacity-100",
              )}
              title={
                i === active
                  ? `${several ? `Roof ${i + 1}: ` : ""}${isFlat ? "flat" : `${p}°`}. New panels go down at it. Press to change it.`
                  : `Roof ${i + 1}, ${isFlat ? "flat" : `${p}°`}: lay new panels (and any picked) at it`
              }
              aria-expanded={i === active ? open : undefined}
              aria-label={`Roof ${i + 1}, ${isFlat ? "flat" : `${p} degrees`}${i === active ? ", in use: change it" : ": use it"}`}
            >
              <RoofAngle pitch={isFlat ? 0 : p} />
              <span className="text-xs font-semibold tabular-nums leading-none">{isFlat ? "Flat" : `${p}°`}</span>
              {several && <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-muted">Roof {i + 1}</span>}
              {several && (
                <span className="mt-0.5 h-1 w-7 rounded-full" style={{ background: ROOF_COLOURS[i % ROOF_COLOURS.length] }} aria-hidden />
              )}
            </button>
          );
        })}
        {roofs.length < MAX_ROOFS && (
          <button
            onClick={props.onAdd}
            className={clsx("flex size-8 items-center justify-center text-ink-2 hover:text-ink", GLASS)}
            title="Another roof at its own pitch (a garage, a patio)"
            aria-label="Add another roof pitch"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute left-full top-1/2 ml-2 w-56 -translate-y-1/2 rounded-2xl bg-surface p-3 text-ink shadow-lift ring-1 ring-line">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {several ? `Roof ${active + 1} pitch` : "Roof pitch"}
            </span>
            <button onClick={() => props.onOpen(false)} className="text-xs font-medium text-muted hover:text-ink">
              Done
            </button>
          </div>
          {active === 0 && flat ? (
            <>
              <p className="mt-2 text-sm text-ink-2">Set as a flat roof: panels lie flat unless tilted on frames.</p>
              <button
                onClick={props.onNotFlat}
                className="mt-2 w-full rounded-full bg-surface py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-surface-2"
              >
                It isn&apos;t flat: set a pitch
              </button>
            </>
          ) : (
            <PitchStepper pitch={pitch} onPitch={(n) => props.onPitch(active, n)} onEnter={() => props.onOpen(false)} />
          )}
          {active === 0 && props.onRead && (
            <button
              onClick={props.onRead}
              disabled={props.reading}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-surface py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-surface-2 disabled:text-muted"
              title="Measure the roof's pitch from Nearmap's height survey and set it"
            >
              <Ruler className="size-3.5" aria-hidden />
              {props.reading ? "Reading the heights…" : "Read it from Nearmap"}
            </button>
          )}
          {active === 0 && props.note && <p className="mt-2 text-[11px] leading-snug text-ink-2">{props.note}</p>}
          {active > 0 && (
            <button onClick={() => props.onRemove(active)} className="mt-2 w-full text-xs font-medium text-muted hover:text-danger">
              Remove roof {active + 1}
            </button>
          )}
        </div>
      )}
      {!open && props.note && (
        <div
          className="absolute left-full top-1/2 ml-2 flex w-60 -translate-y-1/2 items-start gap-1.5 rounded-2xl bg-surface p-2.5 text-ink shadow-lift ring-1 ring-line"
          role="status"
        >
          <Ruler className="mt-0.5 size-3.5 shrink-0 text-sun-line" aria-hidden />
          <p className="min-w-0 flex-1 text-[11px] leading-snug text-ink-2">{props.note}</p>
          <button
            onClick={props.onNoteClose}
            className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
            aria-label="Put the note away"
          >
            <X className="size-3" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * The roof's pitch, asked for on a new site (1 Nov 2026, Martin, as Primero's: so it isn't forgotten, above all on a
 * flat roof left at the 22° start). It comes in after a moment, small and to the side, so the roof is seen first. Kept
 * with the design's quote settings, so it asks again only if left unsaved.
 */
function PitchFirst(props: {
  pitch: number;
  flat: boolean;
  onSet: (pitch: number, roof?: "flat") => void;
  /** What Nearmap's heights suggest, when too little of the roof agreed to set it without asking. */
  hint?: string | null;
  reading?: boolean;
}) {
  const [pitch, setPitch] = useState(props.pitch);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 2500);
    return () => window.clearTimeout(t);
  }, []);
  if (!shown) return null;
  return (
    <div className="absolute right-3 top-1/2 z-30 w-52 -translate-y-1/2">
      <div className={clsx("p-3 text-ink", GLASS)} role="dialog" aria-label="Set the roof pitch">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">First, the roof</p>
        <h3 className="mt-0.5 text-[15px] font-semibold tracking-tight">What is the roof&apos;s pitch?</h3>
        <div className="mt-1 flex justify-center text-ink">
          <RoofAngle pitch={pitch} size={44} />
        </div>
        <PitchStepper pitch={pitch} onPitch={setPitch} onEnter={() => props.onSet(pitch)} />
        <p className="mt-1.5 text-center text-[11px] leading-snug text-muted">
          {props.hint ?? (props.reading ? "Reading Nearmap's heights for it…" : "Tap the figure to type it. New panels start at it.")}
        </p>
        {/* The flat roof is a button of its own beside Set (Martin: it was easy to miss as a line of text). */}
        <div className="mt-2.5 flex gap-1.5">
          <button
            onClick={() => (props.flat ? props.onSet(pitch) : props.onSet(props.pitch, "flat"))}
            className="flex-1 rounded-full bg-surface py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-surface-2"
          >
            {props.flat ? "Flat: carry on" : "It’s flat"}
          </button>
          <button
            onClick={() => props.onSet(pitch)}
            className="flex-1 rounded-full bg-primary py-1.5 text-xs font-semibold text-primary-ink hover:bg-forest"
          >
            Set {pitch}°
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The widest the picture may be and still fit the window with the bar and the figures above it: the picture is
 * given all the room there is, since it is where the work is done.
 */
/** The square round the address whose heights give the pitch when Nearmap has no outline of the home, metres. */
const PITCH_SQUARE_M = 20;

const FIT = `calc((100dvh - 14rem) * ${ROOF_IMAGE.width / ROOF_IMAGE.height})`;
const WHOLE: { x: number; y: number; w: number; h: number } = { x: 0, y: 0, w: ROOF_IMAGE.width, h: ROOF_IMAGE.height };
/**
 * How far in the designer opens on the roof: the middle of the picture, this many times closer than the whole of it.
 * One press of the zoom button (1.4×) back from 1.6 (3 Nov 2026, Martin: "too zoomed in").
 */
/** One press of zoom in or out (24 Nov 2026, Martin: 1.4 was too big a step for placing panels). */
const ZOOM_STEP = 1.2;
const OPEN_ZOOM = 1.6 / 1.4;
const OPENED: typeof WHOLE = {
  x: (ROOF_IMAGE.width - ROOF_IMAGE.width / OPEN_ZOOM) / 2,
  y: (ROOF_IMAGE.height - ROOF_IMAGE.height / OPEN_ZOOM) / 2,
  w: ROOF_IMAGE.width / OPEN_ZOOM,
  h: ROOF_IMAGE.height / OPEN_ZOOM,
};
/**
 * Where the view may sit: up to half of it past any edge of the picture (as Primero's: a view held inside the picture
 * can't move at all while the whole picture is showing, so the hand did nothing). A roof near an edge can be dragged to
 * the middle, and at least half the view always shows the picture.
 */
/**
 * What a kept view shows on a picture of `across` width to height, the middle kept: wider than the photo, a band across
 * it; taller (a phone held upright), a band down it.
 */
function shownView(kept: typeof WHOLE, across: number | null): typeof WHOLE {
  const photo = ROOF_IMAGE.width / ROOF_IMAGE.height;
  if (!across || Math.abs(across - photo) <= 0.01) return kept;
  if (across > photo) {
    const h = kept.w / across;
    return { x: kept.x, w: kept.w, h, y: kept.y + (kept.h - h) / 2 };
  }
  const w = kept.h * across;
  return { x: kept.x + (kept.w - w) / 2, w, h: kept.h, y: kept.y };
}
/** The kept view (the photo's shape) that shows `shown` on a picture of `across`: shownView turned round. */
function keptFor(shown: typeof WHOLE, w: number, across: number | null): typeof WHOLE {
  const h = (w * ROOF_IMAGE.height) / ROOF_IMAGE.width;
  const cut = shownView({ x: 0, y: 0, w, h }, across);
  return { x: shown.x - cut.x, y: shown.y - cut.y, w, h };
}
/** Keeps a view on the picture, up to half past its edges, and `reach` whole pictures further each way (the map widened). */
const within = (at: number, size: number, whole: number, reach = 0) =>
  Math.min(Math.max(-size / 2 - reach * whole, at), whole * (1 + reach) - size / 2);

/**
 * The roof designer: the roof from above, to scale, with a bar of tools down
 * its side. Trace roof faces and panels fill them in rows; pick panels one or
 * several at a time and move, turn or remove them; place single panels;
 * string panels up in wiring order; pin labels for the inverter, battery and
 * switchboard; zoom in and move around. Everything is saved with the design.
 */
export function RoofDesigner(props: {
  address: string;
  /** Open another address (a home round about picked when Sol asks "Is this the home?"). */
  onPickAddress?: (address: Address) => void;
  /** Open the address search under the picture. */
  onSearchAddress?: () => void;
  /** The land register has no such address, or Google's pin is on another lot: the words to warn with. */
  onAddressDoubt?: (words: string) => void;
  image: string;
  /**
   * The photo of the ground next to the roof's, `dx` and `dy` whole pictures across and down (-1 to 1): the map reaches a
   * picture further each way (4 Dec 2026, Martin: a home across two lots was cut off). Left out when the picture can't
   * be widened (a Nearmap capture, Google Solar's own photo).
   */
  around?: (dx: number, dy: number) => string;
  /** The designs for this roof: up to five options, one of them the primary. */
  set: DesignSet;
  /** The panels, inverters and batteries to choose from. Never their costs. */
  catalogue: CataloguePanel[];
  inverters: CatalogueInverter[];
  batteries: CatalogueBattery[];
  /** The EV chargers on the business's price lists (none signed out or without a list). Never their costs. */
  chargers?: CatalogueCharger[];
  /** When the work it opens on was kept as a draft (an earlier visit's unsaved work); null or left out when it opens on what is saved. */
  draftAt?: string | null;
  /** Keeps the work not yet saved as a draft, a moment after it stops changing (`closing`: the page is going). Answers a problem or null. */
  onDraft?: (set: DesignSet, extras: DesignExtras, closing: boolean) => Promise<string | null>;
  /** Throws the draft away and opens the roof as it was last saved. */
  onDiscardDraft?: () => void;
  yieldPerKwDay: number;
  /** The business's price lists, parts, installation rates and margin: what the quote is worked out from. */
  workspace: Workspace;
  /** The workspace once a price list or a price is kept from the quote builder's cart. */
  onWorkspace?: (next: Workspace) => void;
  /** The STC rules, as last read. */
  rates: RebateRates;
  /** For the quote's rebate zone. */
  postcode: string;
  /** The customer's bill, and each design's quote settings and hand changes, as last saved. */
  extras: DesignExtras;
  /** Keeps the designs, the bill and the quotes: resolves to an error message when they couldn't be kept. */
  onSave: (set: DesignSet, extras: DesignExtras, net: number | null) => Promise<string | null>;
  /** Inside the designer pop-up (8 Nov 2026): a squarer window, so the bar is trimmed to one line and the picture fits it. */
  tight?: boolean;
  /** Room kept under the picture in the first fold, in pixels: the address strip under it in the pop-up. */
  footRoom?: number;
  /** A roof with no deal asked to go on to its proposal: the deal is made first (the address strip's Create deal). */
  onNeedDeal?: () => void;
  /** What to say once saved: where the work is kept ("Saved to your account", "Saved on this device"). */
  savedLabel?: string;
  /** Makes the proposal from the design just saved. Answers with what went wrong, or null. */
  onPublish?: () => Promise<string | null>;
  /** For a roof opened from a deal: sends a note to the customer in the job's conversation, with the proposal just published. Answers what happened. */
  onNote?: (text: string) => Promise<{ ok: boolean; message: string }>;
  /** An installer's designer (business-kind.ts): sites only, so no Publish, no Proposal view and no Sol panel to open. */
  sitesOnly?: boolean;
  /** Looks for a product's datasheet online and keeps its figures, unchecked (datasheet-finder.ts). */
  onFindSheet?: (product: { kind: "panel" | "inverter"; sku: string; name: string }) => Promise<{ ok: boolean; message: string }>;
  /** The roof picture's menu (Google or a Nearmap capture), in the picture's bottom right corner. */
  pictureMenu?: React.ReactNode;
  /** Nearmap is set up for this roof, so its angled photos (Sides) can be shown beside the roof. */
  sidesReady?: boolean;
  /** The picture under the design is Nearmap's: drawn straight down, so Google's roof model needs no shifting onto it. */
  nearmapPicture?: boolean;
  /** When that Nearmap picture was captured, in words ("25 Apr 2026"), for the notes that name it. */
  nearmapCaptured?: string | null;
  /** A site with no deal: what Publish opens instead (the way to put it on a deal), since a proposal needs a customer. */
  noDeal?: React.ReactNode;
  /** Who the note goes to, for the box's wording. */
  customerName?: string;
  /** Back to the deal this roof is on: on a phone held upright, a deal mark in the dock under the map. */
  onOpenDeal?: () => void;
  /** Where this roof's proposal is, once there is one. */
  proposalHref?: string | null;
  /** Where the deal's proposal stands, for the greeting on the dock: undefined while it loads, null with none or no deal. */
  proposalGlance?: ProposalGlance | null;
  /**
   * The person may not see costs (the owner's setting, enforced on the server, which sends them no costs at all):
   * no quote and no price are shown, and no price is handed on when saving.
   */
  costsHidden?: boolean;
  /** Told whenever the design gains or loses unsaved changes, so the page can ask before leaving it. */
  onUnsaved?: (unsaved: boolean) => void;
  /** The start of the bar at the top of the page (the wordmark and the address), and the way out, drawn by the page. */
  bar?: React.ReactNode;
  /** The Designer view's foot: the deal's notes, for a roof opened from a deal. */
  notes?: React.ReactNode;
  /** The Proposal view under its buttons: the chat with the customer and the timeline of what was sent, or for a site with no deal, why not. */
  proposal?: React.ReactNode;
  /** How many of the customer's lines wait for an answer: a count on the Proposal tab. */
  waiting?: number;
  /** The deal this roof is on: Sol can look through its file for the customer's usage. */
  jobId?: string;
}) {
  const router = useRouter();
  // The design being worked on is held in the states below; the others wait in `designs`, whose entry for the
  // one being worked on is out of date until it is put away again (`everyDesign`).
  const first = props.set.designs[props.set.primary] ?? props.set.designs[0];
  const spot = { lat: first.lat, lng: first.lng };
  const [designs, setDesigns] = useState<RoofDesign[]>(props.set.designs);
  const [active, setActive] = useState(props.set.primary);
  const [primary, setPrimary] = useState(props.set.primary);
  // What is typed to narrow a list on the bar (the inverters, the batteries): emptied whenever a list opens or closes.
  const [seek, setSeek] = useState("");
  const [menu, setMenu] = useState<"designs" | "panels" | "inverters" | "batteries" | "chargers" | "bill" | false>(false);
  // A press anywhere outside a list's own holder puts the open list away.
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement | null)?.closest?.("[data-menu-host]")) {
        setMenu(false);
        setSeek("");
      }
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [menu]);
  /** Opens one of the bar's lists, or closes them: always with the search box empty. */
  const openMenu = (to: typeof menu) => {
    setMenu(to);
    setSeek("");
    setSearchDown(false);
    // The inverter suggestions fold each time a list opens, a press away (19 Nov 2026, Martin).
    setSuggesting(false);
  };
  // The battery on this design, and where it stands on the picture.
  const [battery, setBattery] = useState<DesignBattery | undefined>(first.battery);
  // The EV charger on this design, and where it will be mounted (5 Nov 2026): from the business's price lists.
  const [charger, setCharger] = useState<DesignCharger | undefined>(first.charger);
  // This person's favourite products: starred ones come first in each list.
  const favourites = useFavourites();
  // The customer's electricity bill, as typed in from it: what the summary's bill, saving and payback are worked out from.
  const [bill, setBillFields] = useState(props.extras.bill);
  // Sol looking through the deal's file for the customer's usage (1 Nov 2026, as Primero's): the figures go into the box
  // with the words he found them in, to check before saving; figures typed while he looked are kept.
  const [usageRead, setUsageRead] = useState<{ busy: boolean; notes: string[]; error?: string; photo?: boolean } | null>(null);
  // The switchboard from a photo (2 Nov 2026, Martin): what Sol reads on it, and the suggestions for the lines decided
  // on each job, applied to the quote in one press (and changed there like any decision).
  const [board, setBoard] = useState<{ busy: boolean; advice?: SwitchboardAdvice; error?: string; applied?: boolean } | null>(null);
  const readBoard = async (file: File) => {
    setBoard({ busy: true });
    try {
      const form = new FormData();
      form.append("photo", file);
      const res = await fetch("/api/design/switchboard", { method: "POST", body: form });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; read?: SwitchboardRead };
      if (!j.ok || !j.read) return setBoard({ busy: false, error: j.message ?? "The photo couldn't be read." });
      setBoard({ busy: false, advice: switchboardAdvice(j.read, { battery: Boolean(battery), ev: Boolean(charger) }) });
    } catch {
      setBoard({ busy: false, error: "We couldn't reach the server." });
    }
  };
  const applyBoard = (advice: SwitchboardAdvice) => {
    const edits = { ...quoteNow.edits };
    const decide = (label: string, include: boolean | null) => {
      if (include === null) return;
      edits[lineKey({ group: "Switchboard", label })] = include ? { on: true } : { removed: true };
    };
    decide("Switchboard upgrade", advice.upgrade);
    decide("RCBO", advice.rcbo);
    setQuote({ form: advice.phase ? { ...quoteNow.form, phase: advice.phase } : quoteNow.form, edits });
    setBoard({ busy: false, advice, applied: true });
  };
  // A bill photo or PDF read into the box (2 Nov 2026, Martin), by the homeowner site's own reader: nothing kept.
  const readBillPhoto = async (file: File) => {
    billTouched.current = false;
    setUsageRead({ busy: true, notes: [], photo: true });
    try {
      const form = new FormData();
      form.append("bill", file);
      form.append("address", props.address);
      const res = await fetch("/api/design/bill", { method: "POST", body: form });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; read?: BillPhotoRead };
      if (!j.ok || !j.read) return setUsageRead({ busy: false, notes: [], error: j.message ?? "That bill couldn't be read.", photo: true });
      const out = billFieldsFromPhoto(j.read, bill);
      if (!billTouched.current) {
        setBillFields(out.fields);
        setSaved("changed");
      }
      setUsageRead({ busy: false, notes: out.notes, photo: true });
    } catch {
      setUsageRead({ busy: false, notes: [], error: "We couldn't reach the server.", photo: true });
    }
  };
  const solLooked = useRef(false);
  const billTouched = useRef(false);
  /** Sol looks through the deal's file for what the home uses; answers with what he found (null when nothing). */
  const askSol = async (): Promise<{ fields: typeof bill; notes: string[] } | null> => {
    if (!props.jobId) return null;
    solLooked.current = true;
    billTouched.current = false;
    setUsageRead({ busy: true, notes: [] });
    try {
      const res = await fetch(`/api/design/jobs/${encodeURIComponent(props.jobId)}/usage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ current: bill }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; fields?: typeof bill; notes?: string[] };
      if (j.ok && j.fields) {
        const kept = billTouched.current;
        if (!kept) {
          setBillFields(j.fields);
          setSaved("changed");
        }
        setUsageRead({
          busy: false,
          notes: kept ? ["You changed the box while Sol looked, so yours are kept.", ...(j.notes ?? [])] : (j.notes ?? []),
        });
        return { fields: j.fields, notes: j.notes ?? [] };
      } else setUsageRead({ busy: false, notes: [], error: j.message ?? "Sol couldn't find it." });
    } catch {
      setUsageRead({ busy: false, notes: [], error: "We couldn't reach the server." });
    }
    return null;
  };
  // Each design's quote settings and hand changes, in the designs' order.
  // The home (phase, storeys, roof) and the costs decided on each job are the same on every design: brought into line with
  // the primary as the roof opens, then kept so (`sharedHome`).
  const [quotes, setQuotes] = useState<QuoteFields[]>(() => sharedHome(props.extras.quotes, props.set.primary));
  // The price after STCs, as the quote builder last worked it out; null when there is nothing to price.
  const [net, setNet] = useState<number | null>(null);
  // Someone who may not see costs has no real costs to price with: the quote's figure is never taken up.
  const costsHidden = Boolean(props.costsHidden);
  const onNet = useCallback((value: number | null) => setNet(costsHidden ? null : value), [costsHidden]);
  // The design someone has asked to delete, until they say they mean it.
  const [doomed, setDoomed] = useState<number | null>(null);
  const [faces, setFaces] = useState<Face[]>(first.faces);
  // What was read of each face's slope from Google's data this visit (`readSlope`), by face.
  const [slopes, setSlopes] = useState<Record<string, AspectReading | "busy" | "none">>({});
  const [loose, setLoose] = useState<LoosePanel[]>(first.loose ?? []);
  const [strings, setStrings] = useState<PanelString[]>(first.strings ?? []);
  /** What String automatically did, in plain words, until the strings are next changed by hand. */
  const [autoNote, setAutoNote] = useState<{
    ok: boolean;
    note: string;
    /** The product whose figures aren't on file, to look for its datasheet online. */
    missing?: { kind: "panel" | "inverter"; sku: string; name: string };
    /** Why panels were left off the strings, a phrase each. */
    why?: string[];
  } | null>(null);
  const [findingSheet, setFindingSheet] = useState(false);
  const [labels, setLabels] = useState<DesignLabel[]>(first.labels ?? []);
  const [panel, setPanel] = useState<PanelSpec | undefined>(first.panel);
  const [designLabel, setDesignLabel] = useState(first.label ?? "");
  // Guide lines along roof edges, and the one being drawn: its first end, and where the pointer has it reaching.
  const [rules, setRules] = useState<GuideLine[]>(first.guides ?? []);
  // The main switchboard (MSB), marked on the drawing like the inverter and battery, and dragged to where it is.
  const [msb, setMsb] = useState<Point | null>(first.switchboard ?? null);
  const [ruling, setRuling] = useState<{ a: Point; b: Point } | null>(null);
  // The inverters on this design: one, or more on a larger system.
  const [fitted, setFitted] = useState<InverterSpec[]>(first.inverters ?? []);
  // How far each placed inverter is from the switchboard, in a straight line from above (26 Nov 2026, Martin).
  const runs = msbRuns(fitted, msb);
  // Whether the inverter list is showing its suggestions for the panels on the design.
  const [suggesting, setSuggesting] = useState(false);
  // A three-phase inverter picked for a single-phase home (21 Nov 2026, Martin: warn, never let it on blindly): held here
  // until the home is set to three phase or another inverter is chosen.
  const [phaseAsk, setPhaseAsk] = useState<{ inverter: CatalogueInverter; count: number } | null>(null);
  // The string the pointer is over, on the picture or in the list of strings: its check is shown.
  const [hover, setHover] = useState<string | null>(null);
  // The string whose check is open on the picture: opened from its tick or cross in the strings box, never by hovering
  // (Martin: the check covered the roof as soon as the pointer crossed a string).
  const [checking, setChecking] = useState<string | null>(null);
  // Which way Add a panel lays new panels: chosen from the two bubbles beside the tool (Martin).
  // New panels' way round: portrait, landscape, or (null) following the roof face or the panel beside them.
  const [addLandscape, setAddLandscape] = useState<boolean | null>(null);
  // The two bubbles fanned out of Add a panel, like a hand of cards: open from a press on the tool, gone once one is chosen.
  const [fanOpen, setFanOpen] = useState(false);
  // The battery or the inverter under the pointer: its details show beside it.
  const [kit, setKit] = useState<"battery" | number | null>(null);
  // The kit picked on the picture (9 Nov 2026, Martin: delete an inverter or battery straight from the map): an inverter
  // by its place, the battery, the main switchboard or the EV charger. A small bar over it takes it off.
  const [kitPick, setKitPick] = useState<"battery" | "msb" | "charger" | number | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  // The tools, opened by a right click where the pointer is (1 Nov 2026, Martin, as Primero's): in % of the picture.
  const [toolMenu, setToolMenu] = useState<{ x: number; y: number } | null>(null);
  // An array just laid (as Primero's): its tilt is offered beside the turn buttons, to change or keep, while it is picked.
  const [tiltPop, setTiltPop] = useState<string[]>([]);
  // Faces traced this visit whose pitch nobody has looked at yet (as Primero's): their pitch pulses in orange until checked.
  const [pitchDue, setPitchDue] = useState<string[]>([]);
  // Beside the picture, one view at a time (1 Nov 2026, Martin: Primero's Designer / Quote / Proposal): the home and the
  // deal's notes, the quote, or the proposal with its chat and timeline. As Primero's, the tabs sit at the top of the
  // column beside the picture, which always shows. The choice is kept on this device.
  const [side, setSide] = useState<SideView | null>("designer");
  useEffect(() => {
    try {
      const kept = window.localStorage.getItem(SIDE_KEY);
      // Read once the page is in the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (kept === "quote" || kept === "proposal" || kept === "designer") setSide(kept);
    } catch {
      // Storage is off: the Designer view opens.
    }
  }, []);
  // On a phone held upright, a line saying the designer fills the screen turned sideways (21 Nov 2026, Martin), until put
  // away on this device.
  const [turnHint, setTurnHint] = useState(false);
  // Sideways, how tall Sol's plate at the foot is on screen, so he and the rounds beside him sit on its top edge.
  const [sideDeckH, setSideDeckH] = useState(0);
  const sideDeckBox = useRef<ResizeObserver | null>(null);
  const sideDeckRef = useCallback((el: HTMLDivElement | null) => {
    sideDeckBox.current?.disconnect();
    sideDeckBox.current = null;
    if (!el) {
      setSideDeckH(0);
      return;
    }
    const read = () => setSideDeckH(Math.round(el.getBoundingClientRect().height));
    read();
    sideDeckBox.current = new ResizeObserver(read);
    sideDeckBox.current.observe(el);
  }, []);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTurnHint(window.localStorage.getItem(TURN_HINT_KEY) !== "1");
    } catch {
      // Storage is off: the hint shows for the visit.
      setTurnHint(true);
    }
  }, []);
  const putTurnHintAway = () => {
    setTurnHint(false);
    try {
      window.localStorage.setItem(TURN_HINT_KEY, "1");
    } catch {
      // Storage is off: it stays away for the visit.
    }
  };
  // Sideways in a phone's browser, how to open RENUABL from the Home Screen for the full screen (22 Nov 2026, Martin: Safari's
  // bars took the room, and a page can't hide them). Never once opened from the Home Screen; until put away on this device.
  const [homeHint, setHomeHint] = useState<PhoneBrowser | null>(null);
  useEffect(() => {
    try {
      const top = window.top ?? window;
      const standalone =
        (top.navigator as Navigator & { standalone?: boolean }).standalone === true ||
        top.matchMedia("(display-mode: standalone)").matches ||
        top.matchMedia("(display-mode: fullscreen)").matches;
      if (standalone || window.localStorage.getItem(HOME_HINT_KEY) === "1") return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHomeHint(phoneBrowserOf(navigator.userAgent, navigator.maxTouchPoints));
    } catch {
      // Storage or the top window can't be read: no hint.
    }
  }, []);
  const putHomeHintAway = () => {
    setHomeHint(null);
    try {
      window.localStorage.setItem(HOME_HINT_KEY, "1");
    } catch {
      // Storage is off: it stays away for the visit.
    }
  };
  // The quote's short view (smaller, group totals only), so the picture spreads out; kept on this device like the open state.
  const [quoteShort, setQuoteShort] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (window.localStorage.getItem("renuabl.design.quote-short") === "1") setQuoteShort(true);
    } catch {
      // Storage is off: the full quote shows.
    }
  }, []);
  // While a walkthrough records (walkthrough-recorder.tsx), the quote's costs and margin are put away: the recording
  // goes to the customer.
  const [presenting, setPresenting] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setPresenting(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(PRESENTING_EVENT, on);
    return () => window.removeEventListener(PRESENTING_EVENT, on);
  }, []);
  const [recordOpen, setRecordOpen] = useState(false);
  // Record pressed on a roof with no deal: Create deal opens first, and the recorder once the deal is made.
  const recordWanted = useRef(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (props.jobId && recordWanted.current) setRecordOpen(true);
    recordWanted.current = false;
  }, [props.jobId]);
  const startRecording = () => {
    if (props.jobId) return setRecordOpen(true);
    if (props.onNeedDeal) {
      recordWanted.current = true;
      props.onNeedDeal();
    }
  };
  const shown: SideView | null = side === "quote" && (costsHidden || presenting) ? "designer" : side;
  const shortQuote = (next: boolean) => {
    setQuoteShort(next);
    try {
      window.localStorage.setItem("renuabl.design.quote-short", next ? "1" : "0");
    } catch {
      // Nothing to do: it still changes for this visit.
    }
  };
  // The column beside the picture lies over it (8 Nov 2026, Martin: the picture as large as the first fold allows, the
  // column revealed by hovering the handle on the right edge), out only while looked at or worked in.
  const [peek, setPeek] = useState(false);
  const peekTimer = useRef<number | null>(null);
  const holdPeek = () => {
    if (peekTimer.current) window.clearTimeout(peekTimer.current);
    peekTimer.current = null;
  };
  const sideNow = useRef({ side, peek });
  useEffect(() => {
    sideNow.current = { side, peek };
  });
  const showSide = (view: SideView) => {
    holdPeek();
    setPeek(true);
    setSide(view);
    try {
      window.localStorage.setItem(SIDE_KEY, view);
    } catch {
      // Nothing to do: it still opens and closes for this visit.
    }
  };
  useEffect(() => {
    const open = (v: unknown, toggle: boolean) => {
      if (v !== "quote" && v !== "designer" && v !== "proposal") return;
      if (toggle && sideNow.current.peek && sideNow.current.side === v) return setPeek(false);
      setSide(v);
      setPeek(true);
    };
    open(new URLSearchParams(window.location.search).get("side"), false);
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const asked = (e.data as { renuablDesign?: { side?: unknown; save?: unknown; record?: unknown } } | null)?.renuablDesign;
      // The Record round in the grey beside the pop-up (design-drawer.tsx) opens the walkthrough recorder.
      if (asked?.record === true) setRecordOpen(true);
      // The window round it asks for a save before it shows the proposal (design-drawer.tsx, `saveThen`).
      if (asked?.save === true) window.dispatchEvent(new Event("renuabl:design-save"));
      open(asked?.side, true);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  // "Design it for me": working, or the three designs it made and what to know about them.
  const [mine, setMine] = useState<"idle" | "busy" | SelfDesignResult>("idle");
  // Whether "Design it for me" is saying what it will do, before it does it.
  const [mineIntro, setMineIntro] = useState(false);
  // Whether that card is open: it folds to a chip once a design is picked, so the roof has the room.
  const [mineOpen, setMineOpen] = useState(true);
  /** Takes up a tool, leaving behind anything half-drawn with the last one. */
  const pickTool = (t: Tool) => {
    setTool(t);
    // Taking up another tool folds the shade card to its widget, so the work shows (19 Nov 2026, Martin).
    if (t !== "select") setShadeOpen(false);
    setToolMenu(null);
    setFanOpen(false);
    setTracing([]);
    setRuling(null);
    setArrayHint(null);
    setOnPanel(false);
  };
  // The view as kept is always the photo's own shape. In the pop-up, widened past that shape (21 Nov 2026, Martin:
  // widening "only widens the grey padding area surrounding the map. i wanted it all to expand together"), the picture
  // takes the whole width and shows a band of the photo across it: the kept view's width, cut to the picture's shape.
  const [keptView, setView] = useState(OPENED);
  const [across, setAcross] = useState<number | null>(null);
  const acrossNow = useRef<number | null>(null);
  useEffect(() => {
    acrossNow.current = across;
  }, [across]);
  const view = useMemo(() => shownView(keptView, across), [keptView, across]);
  // How many whole pictures the map reaches past the roof's own each way, and how wide a view may zoom out to.
  const reach = props.around ? 1 : 0;
  const widest = ROOF_IMAGE.width * (1 + 2 * reach);
  const reachNow = useRef(reach);
  reachNow.current = reach;
  const [selected, setSelected] = useState<string | null>(first.faces[0]?.id ?? null);
  const [picks, setPicks] = useState<Pick[]>([]);
  // Drawing mode (the photo put away and the roof drawn plainly) has no button now; the code stays for later.
  const [drawn] = useState(false);
  // The Drawn view (10 Nov 2026, Martin): the roof as an illustration in place of the photo, its surroundings a dim
  // ghost of it, panels drawn as panels and the kit on a wall of its own. Made in the browser from what is already
  // loaded (illustrated-roof.tsx). The choice is kept on the device.
  // Taken out of the tools (25 Nov 2026, Martin: "it serves no use"): the photo always shows, whatever a device kept.
  const illustrated = false;
  const ghost = useRoofGhost(props.image, illustrated, ROOF_IMAGE.width, ROOF_IMAGE.height);
  // The roof's faces from Google's roof model, for the drawing: null until asked for, "none" when there is no data.
  const [modelFaces, setModelFaces] = useState<DrawnFace[] | "none" | null>(null);
  // The drawing view has no button now (8 Nov 2026, Martin: no use to him); it stays off, whatever a device kept.
  useEffect(() => {
    // The first time the drawing is asked for on a roof, Google's roof model is fetched once (the server keeps it).
    // The Drawn view asks for it only while no face is traced: traced faces are the roof.
    if (!(drawn || (illustrated && faces.length === 0)) || modelFaces !== null) return;
    let gone = false;
    void loadRoofModel(spot.lat, spot.lng).then((model) => {
      if (gone) return;
      const found = model ? facesFromModel(model, spot) : [];
      setModelFaces(found.length ? found : "none");
    });
    return () => {
      gone = true;
    };
    // The roof is the same for the life of this designer: its place never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn, illustrated, faces.length, modelFaces]);
  // The ground around the roof for the drawing (lawn, trees, paving), painted from the photo's own colours: a small
  // picture made in the browser from the photo already loaded, so it costs nothing and is there at once.
  const [ground, setGround] = useState<string | null>(null);
  const photo = props.image;
  useEffect(() => {
    if (!drawn || !photo) return;
    let gone = false;
    const img = new window.Image();
    img.onload = () => {
      if (gone) return;
      try {
        // A third of the picture's size is plenty: the result is plain shapes, and it is tidied in a blink.
        const w = Math.round(ROOF_IMAGE.width / 3);
        const h = Math.round(ROOF_IMAGE.height / 3);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const cells = new Array<Ground>(w * h);
        for (let i = 0; i < w * h; i++) cells[i] = groundOf(data.data[i * 4], data.data[i * 4 + 1], data.data[i * 4 + 2]);
        const tidy = tidyGround(cells, w, h);
        for (let i = 0; i < w * h; i++) {
          const [r, g, b] = GROUND_COLOURS[tidy[i]];
          data.data[i * 4] = r;
          data.data[i * 4 + 1] = g;
          data.data[i * 4 + 2] = b;
          data.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(data, 0, 0);
        setGround(canvas.toDataURL("image/png"));
      } catch {
        // The photo can't be read here: the drawing keeps its plain ground.
      }
    };
    img.src = photo;
    return () => {
      gone = true;
    };
  }, [drawn, photo]);
  // The better ground, from Google's heights, building outline and photo together (the server makes it once for a
  // roof and keeps it): buildings, trees, lawn and paving told apart properly. Until it arrives, or where there is
  // no data for the place, the ground read from the photo's colours stands in.
  const measuredUrl = `/api/design/roof/ground?lat=${spot.lat}&lng=${spot.lng}`;
  const [measured, setMeasured] = useState<"asking" | "there" | "none">("asking");
  useEffect(() => {
    if (!drawn || measured !== "asking") return;
    let gone = false;
    const img = new window.Image();
    img.onload = () => !gone && setMeasured("there");
    img.onerror = () => !gone && setMeasured("none");
    img.src = measuredUrl;
    return () => {
      gone = true;
    };
  }, [drawn, measured, measuredUrl]);
  // The heights of everything around the roof: asked for the first time the shade analysis is wanted.
  // Nearmap's heights go with Nearmap's picture (9 Nov 2026, Martin): kept by which were asked for, so switching the
  // picture asks for the other's.
  const heightsFrom = props.nearmapPicture ? "nearmap" : "google";
  const [terrainBy, setTerrainBy] = useState<{ asked: string; t: Heights | "none" } | null>(null);
  const terrain = terrainBy?.asked === heightsFrom ? terrainBy.t : null;
  const setTerrain = (t: Heights | "none") => setTerrainBy({ asked: heightsFrom, t });
  /** The capture's day in words when the heights in use are Nearmap's. */
  const nearmapHeights =
    terrain && terrain !== "none" && terrain.from === "nearmap"
      ? terrain.captured
        ? new Date(`${terrain.captured}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })
        : "Nearmap"
      : null;
  const [shadeOn, setShadeOn] = useState(false);
  // The shade on the design as it stands: each panel's access to the sun by its key, and the design's as a whole.
  const [shade, setShade] = useState<{ report: ShadeReport; keys: string[] } | null>(null);
  // Each design's latest reading, kept to go with its quote on the next save (19 Nov 2026, Martin: shade on the proposal).
  // Apart from the quotes, so a reading never marks the design changed; a design changed since shows none at publish.
  const [shadeKept, setShadeKept] = useState<Record<number, DesignShade>>(() =>
    Object.fromEntries(props.extras.quotes.flatMap((q, i) => (q.shade ? [[i, q.shade]] : []))),
  );
  // The heights are read once there are panels on the roof, so shaded panels show as they are laid (10 Nov 2026,
  // Martin), not only once the shade view is opened.
  const anyPanels = loose.length > 0 || faces.length > 0;
  useEffect(() => {
    if (!(shadeOn || anyPanels) || terrain !== null) return;
    let gone = false;
    void loadTerrain(spot.lat, spot.lng, { nearmap: props.nearmapPicture }).then((found) => !gone && setTerrain(found ?? "none"));
    return () => {
      gone = true;
    };
    // The roof's place never changes for the life of this designer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shadeOn, anyPanels, terrain]);
  // The shade card is open to read, or folded to its widget (19 Nov 2026, Martin: it persisted as a large card and kept
  // its figures on the panels while stringing): folded, the panels keep only their tint, and stringing hides that too.
  const [shadeOpen, setShadeOpen] = useState(true);
  const toggleShade = () => {
    setShadeOn(!shadeOn);
    setShadeOpen(true);
    setArraysOpen(false);
  };
  // The arrays on the design, listed (and each marked with its size on the picture) while this is open.
  const [arraysOpen, setArraysOpen] = useState(false);
  // The pointer is over a panel while adding panels: the arrow takes over there, so the panel can be picked and moved.
  const [onPanel, setOnPanel] = useState(false);
  // The array under the pointer, with the spot of the small round that picks all of it.
  const [arrayHint, setArrayHint] = useState<{ picks: Pick[]; keys: string[]; at: Point; box: [number, number, number, number] } | null>(
    null,
  );
  const [wiring, setWiring] = useState<string | null>(first.strings?.[0]?.id ?? null);
  const [labelKind, setLabelKind] = useState<LabelKind>("Inverter");
  const [labelText, setLabelText] = useState("");
  // The corners of a face being traced, before it is closed.
  const [tracing, setTracing] = useState<Point[]>([]);
  // The box being dragged out to pick several things.
  const [band, setBand] = useState<{ a: Point; b: Point } | null>(null);
  // The outline of the panel the "place a panel" tool would put down.
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  // A row of panels being dragged out with Add a panel: Sol counts it as it grows (16 Nov 2026, Martin).
  const [laying, setLaying] = useState(false);
  // Which way a picked group's turn handle points, in degrees from straight up: it follows the pointer while the group is spun.
  const [spinAt, setSpinAt] = useState(0);
  // The discussion: saved the moment something is said, apart from the drawing.
  const [comments, setComments] = useState<DesignComment[]>(props.set.comments);
  // The bubble that is open: one already there, or a spot waiting for its first words.
  const [thread, setThread] = useState<{ id: string } | { at: Point } | null>(null);
  const [words, setWords] = useState("");
  const [talking, setTalking] = useState<"idle" | "sending" | { error: string }>("idle");

  const say = (op: Record<string, unknown>) => {
    const next = applyCommentOp(comments, op, "You", new Date().toISOString().slice(0, 16), newId("c"));
    if (!next) return setTalking({ error: "That couldn't be saved." });
    setComments(next);
    setWords("");
    setTalking("idle");
    setSaved("changed");
    // A new bubble opens as itself; one that has been removed closes.
    if (op.do === "add") setThread(next.length ? { id: next[next.length - 1].id } : null);
    if (op.do === "remove") setThread(null);
  };
  // Opened on a draft from an earlier visit, the work is there but not yet saved.
  // Opened on a draft: there is work to save. (Designs brought into line with the primary's home as the roof opens are
  // not: the proposal does the same with what is saved, so nothing waits on a save; 8 Nov 2026, Martin.)
  const [saved, setSaved] = useState<"saved" | "saving" | "changed" | { error: string }>(props.draftAt ? "changed" : "saved");
  // The draft this designer opened on (when), shown until it is saved or thrown away; and whether the work as it stands is kept as one.
  const [resumed, setResumed] = useState<string | null>(props.draftAt ?? null);
  const [drafted, setDrafted] = useState(Boolean(props.draftAt));
  // Work not kept anywhere yet: what leaving should ask about. Work kept as a draft opens again where it was left.
  const unkept = (saved === "changed" || typeof saved === "object") && !(drafted && props.onDraft);
  const { onUnsaved } = props;
  useEffect(() => onUnsaved?.(saved === "saving" || unkept), [onUnsaved, saved, unkept]);
  const svg = useRef<SVGSVGElement>(null);
  // The whole picture in the first fold (1 Nov 2026, Martin: its foot was cut off): measured from where the figures
  // strip starts on the page to the foot of the window, since the bar above it changes height with what it holds.
  // The strip may arrive after the designer mounts, so it is watched from its own ref.
  const [fitPx, setFitPx] = useState<number | null>(null);
  const footRoomNow = useRef(props.footRoom);
  // The first fold from the top of the figures strip, which the column beside the picture keeps within.
  const [foldPx, setFoldPx] = useState<number | null>(null);
  // On a phone, in the pop-up (18 Nov 2026, Martin: every control lay on a picture 220 px wide): the picture runs the
  // screen's width and the controls stand in a band above it and a band below, not on it. `stage` is those bands.
  const [stage, setStage] = useState<{
    top: number;
    pt: number;
    pb: number;
    photoH: number;
    across: number;
    bleed: number;
    /** From the picture's foot to the foot of the screen: Sol's box fills it (22 Nov 2026, Martin). */
    rest: number;
    // How much taller the picture stands while Sol's box is folded (the room the box gave up), 0 while it is open.
    drop: number;
  } | null>(null);
  // Sol's box folded on a phone: the picture grows down into its room (22 Nov 2026, Martin: "minimize down so that there
  // is more of the map"), read by the measure below.
  const solFoldedNow = useRef(false);
  // How tall the dock under the picture wants to be (its contents), null for to the foot of the screen.
  const dockWantNow = useRef<number | null>(null);
  const [sideways, setSideways] = useState(false);
  const tightNow = useRef(props.tight);
  useEffect(() => {
    // Whether this is the pop-up is known a moment after the page: measured again then.
    tightNow.current = props.tight;
    window.dispatchEvent(new Event("resize"));
  }, [props.tight]);
  const stripBox = useCallback((strip: HTMLElement | null) => {
    if (!strip) return;
    const measure = () => {
      const box = strip.getBoundingClientRect();
      const top = box.top + window.scrollY;
      // Sideways the picture runs to the foot of the screen: what stands under it (the address) is a scroll away.
      const turned = Boolean(tightNow.current) && isSideways();
      setSideways(turned);
      const room = window.innerHeight - top - box.height - (turned ? 8 : 8 + 16 + (footRoomNow.current ?? 0));
      // (A frame not yet shown has no width: that isn't a phone.)
      if (tightNow.current && window.innerWidth > 0 && window.innerWidth < PHONE_BELOW) {
        // Full bleed (21 Nov 2026, Martin): the picture runs the screen's whole width, past the column's own margins.
        const column = strip.parentElement?.getBoundingClientRect();
        const bleed = column ? Math.max(0, Math.round(column.left)) : 0;
        const across = window.innerWidth;
        // As tall as the screen allows under the kit's half and over the toolbar, Ask Sol and the rail: never shorter
        // than the photo's own shape, never taller than PHONE_TALLEST times its width.
        const shortest = Math.round((across * ROOF_IMAGE.height) / ROOF_IMAGE.width);
        const photoH = Math.round(
          Math.min(across * PHONE_TALLEST, Math.max(shortest, room - PHONE_BANDS.above - PHONE_BANDS.below - PHONE_BANDS.rail)),
        );
        const stripH = Math.round(box.height);
        const restOpen = Math.max(PHONE_BANDS.below, Math.round(window.innerHeight - box.top - box.height - PHONE_BANDS.above - photoH));
        // Folded, the strip sits at the foot of the screen and the picture takes the rest of the box's room.
        // The dock under the picture is only as tall as what it holds (26 Nov 2026, Martin): the picture takes the rest.
        const want = solFoldedNow.current ? PHONE_FOLDED_BAND : dockWantNow.current;
        const drop = want !== null ? Math.max(0, restOpen - want) : 0;
        // A dock taller than the room under the picture takes it from the picture, never below 80% of the photo's own
        // shape (26 Nov 2026, Martin: the controller's turn thumbs ran below the screen).
        const cut = want !== null && want > restOpen ? Math.min(want - restOpen, Math.max(0, photoH - Math.round(shortest * 0.8))) : 0;
        const pb = (drop || cut) && want !== null ? (cut ? restOpen + cut : want) : PHONE_BANDS.below;
        const rest = restOpen - drop + cut;
        const tall = photoH + drop - cut;
        setStage((was) =>
          was &&
          was.photoH === tall &&
          was.pb === pb &&
          was.top === stripH &&
          was.across === across &&
          was.bleed === bleed &&
          was.rest === rest &&
          was.drop === drop
            ? was
            : { top: stripH, pt: PHONE_BANDS.above, pb, photoH: tall, across, bleed, rest, drop },
        );
      } else setStage(null);
      setFitPx(Math.max(360, Math.round(room * (ROOF_IMAGE.width / ROOF_IMAGE.height))));
      setFoldPx(Math.max(320, Math.round(window.innerHeight - top - 16)));
    };
    // Measured at once too: a tab in the background gets no resize callbacks until it is shown.
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(strip);
    watch.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const phone = Boolean(props.tight && stage);
  // Sol holds the tools on a phone, upright or turned sideways (22 Nov 2026, Martin): his tray and his card for what is picked.
  const solHolds = Boolean(props.tight && (phone || sideways));
  // On a phone held upright the quote is a sheet over the whole screen, minimised back to the design (22 Nov 2026, Martin).
  const quoteSheet = phone && shown === "quote";
  // The pop-up on a computer (22 Nov 2026, Martin: the phone's foot row on the desktop designer, with Sol's tray and his
  // replies at the foot): Select and Add a panel, Sol with his +, the hand and Erase along the picture's foot.
  const deskFoot = Boolean(props.tight && !solHolds);
  // In the pop-up the picture takes the window's whole width, its height the first fold's (21 Nov 2026, Martin: widening
  // the window should widen the map, not the grey round it); `across` is then its width to height.
  const fills = Boolean(props.tight && !phone && fitPx);
  const fit = phone ? "100%" : fills ? "none" : fitPx ? `${fitPx}px` : FIT;
  const picBox = useRef<HTMLDivElement | null>(null);
  // The inverter list opens at its top, Sol's suggestion first (21 Nov 2026, Martin: it opened scrolled down to the
  // search box). The search is focused without scrolling to it, sits in its place near the top, and once scrolled past
  // stays pinned to the menu's foot, so it is always to hand.
  const kitMenu = useRef<HTMLDivElement | null>(null);
  const kitSearchSpot = useRef<HTMLDivElement | null>(null);
  const [searchDown, setSearchDown] = useState(false);
  const kitScrolled = () => {
    const box = kitMenu.current;
    const spot = kitSearchSpot.current;
    if (box && spot) setSearchDown(box.scrollTop > spot.offsetTop + spot.offsetHeight);
  };
  const focusQuietly = useCallback((el: HTMLInputElement | null) => el?.focus({ preventScroll: true }), []);
  // The same search in the panel, inverter and battery lists (21 Nov 2026, Martin: "do the same for the battery and panel
  // lists"): its place in the list, and the bar it moves to at the menu's foot once scrolled past.
  const searchBox = (placeholder: string) => (
    <input
      ref={focusQuietly}
      value={seek}
      onChange={(e) => setSeek(e.target.value)}
      placeholder={placeholder}
      className="block min-h-10 w-full rounded-md border border-line bg-surface px-3 text-sm outline-none focus:border-forest"
    />
  );
  const kitSearchHere = (placeholder: string) => (
    <div ref={kitSearchSpot} className="min-h-10">
      {!searchDown && searchBox(placeholder)}
    </div>
  );
  const kitSearchFoot = (placeholder: string) =>
    searchDown && (
      <div
        className={clsx(
          "sticky mt-2 border-t border-line p-2",
          kitSheet ? "bg-[#2b2e33] -mx-3 bottom-0 pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "-bottom-2 -mx-2 -mb-2 bg-surface",
        )}
      >
        {searchBox(placeholder)}
      </div>
    );
  // On a phone held upright (22 Nov 2026, Martin: the inverter list was covered by the rounds along the picture's foot;
  // "allow it to take over the page as much as possible"), each kit list is a sheet over the whole screen, headed by a
  // way back to the roof, like the designs menu. The white cross in the top right is the window's, so the back is left.
  const kitSheet = props.tight && phone;
  const kitMenuClass = (usual: string) =>
    kitSheet ? "fixed inset-0 z-[90] space-y-1 overflow-y-auto bg-[#2b2e33] px-3 pb-[env(safe-area-inset-bottom)] text-ink" : usual;
  const kitMenuStyle: React.CSSProperties | undefined = kitSheet ? { zoom: 1.15 } : undefined;
  const kitSheetHead = (title: string) =>
    kitSheet && (
      <div className="sticky top-0 z-10 -mx-3 mb-1 flex items-center gap-2 border-b border-line bg-[#2b2e33] pb-2 pl-2 pr-16 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => openMenu(false)}
          aria-label="Back to the roof"
          title="Back to the roof"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-white/15"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p className="text-base font-semibold">{title}</p>
      </div>
    );
  const seeks = (text: string) =>
    seek
      .toLowerCase()
      .split(/\s+/)
      .every((word) => text.toLowerCase().includes(word));
  // A phone upright: the picture as tall as the stage says, so a narrower band of the photo, larger.
  const phoneAcross = phone && stage && stage.photoH > 0 ? Math.round((stage.across / stage.photoH) * 1000) / 1000 : null;
  useEffect(() => {
    if (!phoneAcross) return;
    const was = acrossNow.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAcross(phoneAcross);
    // The picture grown or shrunk under the dock (26 Nov 2026, Martin: the dock as tall as what it holds): the same
    // scale and the same top edge, so the roof stays where it was under the finger and more or less shows below.
    if (was && was !== phoneAcross)
      setView((kept) => {
        const h = Math.min(ROOF_IMAGE.height * 1.5, kept.h * (was / phoneAcross));
        const w = (h * ROOF_IMAGE.width) / ROOF_IMAGE.height;
        return { x: kept.x + (kept.w - w) / 2, y: kept.y, w, h };
      });
  }, [phoneAcross]);
  // Zoom mode on a phone (21 Nov 2026, Martin: a magnifier that, tapped, lets the picture be pinched in and out): while it
  // is on, a layer over the picture takes the fingers, so no tool acts. Two fingers pinch about where they are; one moves.
  const [zooming, setZooming] = useState(false);
  // The loupe (26 Nov 2026, Martin: "as I press my thumb onto the map I can't see where I'm laying them"): while a finger
  // works on the picture, a magnified circle of what is under it shows in a corner it isn't in. `at` is the point in
  // the picture's units, `left` puts it in the top left when the finger is in the top right, `per` is units a pixel.
  const [loupe, setLoupe] = useState<{ at: Point; left: boolean; per: number } | null>(null);
  const artId = `roof-art-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // Sol holds the tools on a phone upright (sol-tray.tsx): his tray, and the roof pitch marks shown only when asked for.
  const [solTray, setSolTray] = useState(false);
  // Sol's box under the picture on a phone, folded to a strip (22 Nov 2026, Martin: "minimize down to a height where I
  // can still see the sol icon, pointer, eraser etc"); a new step or suggestion opens it again.
  const [solFolded, setSolFolded] = useState(false);
  // How tall Sol's words and the controller's contents are, for the dock's height (26 Nov 2026, Martin).
  const [solWords, setSolWords] = useState<number | null>(null);
  const [ctrlH, setCtrlH] = useState<number | null>(null);
  const [ctrlFolded, setCtrlFolded] = useState(false);
  // The steering wheel round picked panels on a phone (26 Nov 2026, Martin): where a thumb on its rim was last, in degrees,
  // and the part of a degree not yet turned.
  const wheelDrag = useRef<{ cx: number; cy: number; last: number; owed: number } | null>(null);
  // How far the box has been slid up over the picture to show more words (22 Nov 2026, Martin: "slide it up higher").
  const [solLift, setSolLift] = useState(0);
  const [solDragging, setSolDragging] = useState(false);
  const solDrag = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  // The box sizes itself to what Sol says (24 Nov 2026, Martin: "the sol chat window should auto self adjust according
  // to the amount of room for the text"): it rises over the picture as far as its words need, until slid by hand.
  const [solUnder, setSolUnder] = useState<HTMLElement | null>(null);
  const [solNeeds, setSolNeeds] = useState(0);
  const [solLiftByHand, setSolLiftByHand] = useState(false);
  // On a phone, the panel round's card at the foot of the map: portrait, landscape or follow the roof.
  const [panelCard, setPanelCard] = useState(false);
  const [phonePitch, setPhonePitch] = useState(false);
  const pinch = useRef<{
    at: Map<number, { x: number; y: number }>;
    from: { kept: typeof WHOLE; shown: typeof WHOLE; pts: { x: number; y: number }[] } | null;
  }>({ at: new Map(), from: null });
  const pinchFrom = (box: DOMRect) => {
    const pts = [...pinch.current.at.values()].map((pt) => ({ x: (pt.x - box.left) / box.width, y: (pt.y - box.top) / box.height }));
    pinch.current.from = pts.length ? { kept: keptView, shown: shownView(keptView, across), pts } : null;
  };
  const onPinchDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pinch.current.at.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pinchFrom(e.currentTarget.getBoundingClientRect());
  };
  const onPinchUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pinch.current.at.delete(e.pointerId);
    pinchFrom(e.currentTarget.getBoundingClientRect());
  };
  const onPinchMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pinch.current;
    if (!p.at.has(e.pointerId) || !p.from) return;
    p.at.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const box = e.currentTarget.getBoundingClientRect();
    const now = [...p.at.values()].map((pt) => ({ x: (pt.x - box.left) / box.width, y: (pt.y - box.top) / box.height }));
    const { kept, shown, pts } = p.from;
    if (now.length !== pts.length) return;
    const mid = (list: { x: number; y: number }[]) => ({
      x: list.reduce((n, q) => n + q.x, 0) / list.length,
      y: list.reduce((n, q) => n + q.y, 0) / list.length,
    });
    const gap = (list: { x: number; y: number }[]) =>
      list.length < 2 ? 1 : Math.hypot((list[0].x - list[1].x) * box.width, (list[0].y - list[1].y) * box.height);
    const m0 = mid(pts);
    const m1 = mid(now);
    const w = Math.min(widest, Math.max(PINCH_MIN_W, kept.w * (gap(pts) / Math.max(1, gap(now)))));
    const cut = shownView({ x: 0, y: 0, w, h: (w * ROOF_IMAGE.height) / ROOF_IMAGE.width }, across);
    // The spot of the photo under the fingers' middle stays under it.
    const spotX = shown.x + m0.x * shown.w;
    const spotY = shown.y + m0.y * shown.h;
    const next = keptFor({ x: spotX - m1.x * cut.w, y: spotY - m1.y * cut.h, w: cut.w, h: cut.h }, w, across);
    setView({ ...next, x: within(next.x, next.w, ROOF_IMAGE.width, reach), y: within(next.y, next.h, ROOF_IMAGE.height, reach) });
  };
  // One zoom press closer the first time the designer is a phone's, from where it opened.
  const phoneZoomed = useRef(false);
  useEffect(() => {
    if (!phone || phoneZoomed.current) return;
    phoneZoomed.current = true;
    setView((v) => {
      const w = v.w / PHONE_ZOOM;
      const h = v.h / PHONE_ZOOM;
      return { x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h };
    });
  }, [phone]);
  useEffect(() => {
    const el = picBox.current;
    if (phoneAcross) return;
    if (!fills || !el || !fitPx) {
      setAcross(null);
      return;
    }
    const tall = (fitPx * ROOF_IMAGE.height) / ROOF_IMAGE.width;
    const measure = () => setAcross(el.clientWidth > 0 ? Math.round((el.clientWidth / tall) * 1000) / 1000 : null);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [fills, fitPx, phoneAcross]);
  // Sol's cards stand over the foot of the picture on a phone upright, above his round, so the band below never grows.
  const phoneBelow = stage ? stage.pb : 0;
  // The dial for what is picked, on a phone upright: about three fifths of the picture's height, its middle the picture's.
  const dialFit =
    phone && stage ? { scale: Math.min(0.7, (stage.photoH * 0.6) / (25 * 16)), top: `${stage.pt + stage.photoH / 2}px` } : null;
  /** A place down the picture, as a share of its height: on a phone the picture starts under the band above it. */
  const picY = (percent: number) =>
    props.tight && stage ? `calc(${stage.pt}px + ${((percent * stage.photoH) / 100).toFixed(1)}px)` : `${percent}%`;
  // A press that may turn into a drag: of what is picked, of a box to pick with, or of the picture itself.
  const press = useRef<
    | { mode: "move"; at: Point; picks: Pick[]; starts: Record<string, Point & { angle?: number }> | null; others?: LoosePanel[] }
    | { mode: "band"; at: Point; face: string | null; add: boolean; moved: boolean }
    | { mode: "pan"; x: number; y: number; from: typeof WHOLE }
    | { mode: "turn"; id: string; centre: Point }
    | { mode: "array"; anchor: LoosePanel; free?: boolean; pivot?: PivotState | null; touch?: boolean; replaces?: string }
    | {
        mode: "grow";
        side: GrowSide;
        from: Point;
        base: LoosePanel[];
        frame: ArrayFrame;
        seed: string;
        /** Every panel this drag has had on the roof: the group as picked up and any it has added. */
        ids: Set<string>;
        n: number;
        /** Whether the pointer has gone anywhere since the press: a press alone adds one. */
        dragged?: boolean;
      }
    | { mode: "wire"; id: string; first: string; had: boolean; dragged: boolean }
    | { mode: "battery"; dx: number; dy: number }
    | { mode: "msb"; dx: number; dy: number }
    | { mode: "bend"; n: number; bend: number }
    | { mode: "charger"; dx: number; dy: number }
    | { mode: "inverter"; n: number; dx: number; dy: number }
    | { mode: "erase"; faceGone?: boolean }
    | { mode: "spin"; centre: Point; from: number; starts: Record<string, LoosePanel> }
    | null
  >(null);

  // Undo and redo. The drawing (faces, panels, strings, labels) is remembered each time it changes: once for
  // a click, and once for a whole drag however far it went. Comments aren't part of it: they are saved as posted.
  const drawing = useMemo(
    () => ({ faces, loose, strings, labels, panel, fitted, rules, battery, charger }),
    [faces, loose, strings, labels, panel, fitted, rules, battery, charger],
  );
  const history = useRef({
    past: [] as (typeof drawing)[],
    future: [] as (typeof drawing)[],
    last: drawing,
    restoring: false,
    // A thumb's double tap takes its first tap's turn back: the history goes back to how it stood before that tap.
    takeBack: null as { len: number } | null,
  });
  // Where the history stood as a thumb on Sol's controller was pressed, for a double tap to go back to.
  const thumbMark = useRef<{ len: number } | null>(null);
  // How many steps can be undone, and how many there were when the panels now picked were picked: once a change is made
  // with them picked, Undo comes into sight on Sol's controller (22 Nov 2026, Martin: "it's easy to make a mistake").
  const [pastLen, setPastLen] = useState(0);
  const [pickBase, setPickBase] = useState<number | null>(null);
  if (picks.length && (pickBase === null || pastLen < pickBase)) setPickBase(pastLen);
  if (!picks.length && pickBase !== null) setPickBase(null);
  const changedSincePicked = pickBase !== null && pastLen > pickBase;
  // Undo in sight after a change on a computer's pop-up, beside where it was made (25 Nov 2026, Martin: "upon moving a
  // panel, deleting anything… the undo button should appear (like mobile)… convenient… relative to the change").
  const lastPress = useRef<{ x: number; y: number; at: number } | null>(null);
  const lastTouch = useRef(0);
  const seenPast = useRef(0);
  const [undoAt, setUndoAt] = useState<{ x: number; y: number; n: number } | null>(null);
  useEffect(() => {
    const touched = () => {
      lastTouch.current = Date.now();
    };
    window.addEventListener("pointerdown", touched, true);
    window.addEventListener("keydown", touched, true);
    return () => {
      window.removeEventListener("pointerdown", touched, true);
      window.removeEventListener("keydown", touched, true);
    };
  }, []);
  useEffect(() => {
    const was = seenPast.current;
    seenPast.current = pastLen;
    if (pastLen === was) return;
    if (pastLen < was) {
      // An undo: keep it in sight while there is more to undo.
      setUndoAt((u) => (u && pastLen > 0 ? { ...u, n: Date.now() } : null));
      return;
    }
    // Only a change a person just made (not a design opening): something pressed or typed a moment ago.
    if (Date.now() - lastTouch.current > 2500) return;
    const p = lastPress.current;
    const near = p && Date.now() - p.at < 2500 ? p : { x: 50, y: 74 };
    setUndoAt({ x: near.x, y: near.y, n: Date.now() });
  }, [pastLen]);
  useEffect(() => {
    if (!undoAt) return;
    const t = window.setTimeout(() => setUndoAt(null), 9000);
    return () => window.clearTimeout(t);
  }, [undoAt]);
  // Bumped when a drag ends, so the drawing is looked at again once the pointer has let go.
  const [settled, setSettled] = useState(0);
  // A slider being dragged changes the drawing at every notch: it is one step too.
  const sliding = useRef(false);
  const slides = {
    onPointerDown: () => {
      sliding.current = true;
    },
    onPointerUp: () => {
      sliding.current = false;
      setSettled((n) => n + 1);
    },
    onPointerCancel: () => {
      sliding.current = false;
      setSettled((n) => n + 1);
    },
  };
  useEffect(() => {
    const h = history.current;
    if (h.last === drawing) return;
    if (h.takeBack) {
      // The double tap's turn back: as if the first tap had never been made (whether or not it was recorded yet).
      h.past.length = Math.min(h.past.length, h.takeBack.len);
      h.takeBack = null;
      h.future = [];
      h.last = drawing;
      setPastLen(h.past.length);
      return;
    }
    if (h.restoring) {
      // This change is an undo or redo itself: it is where we are now, not a new step.
      h.restoring = false;
      h.last = drawing;
      return;
    }
    // Mid-drag, every movement changes the drawing: wait for the drag to end, and remember where it began.
    if (press.current || sliding.current) return;
    h.past.push(h.last);
    if (h.past.length > 100) h.past.shift();
    h.future = [];
    h.last = drawing;
    setPastLen(h.past.length);
  }, [drawing, settled]);

  const restore = (to: typeof drawing) => {
    history.current.restoring = true;
    setFaces(to.faces);
    setLoose(to.loose);
    setStrings(to.strings);
    setLabels(to.labels);
    setPanel(to.panel);
    setFitted(to.fitted);
    setRules(to.rules);
    setBattery(to.battery);
    setCharger(to.charger);
    setRuling(null);
    setPicks([]);
    setGhosts([]);
    setSaved("changed");
  };
  const undo = () => {
    const h = history.current;
    const back = h.past.pop();
    if (!back) return;
    h.future.push(h.last);
    setPastLen(h.past.length);
    restore(back);
  };
  // Undo from Sol's controller keeps what is still there picked, so the next try is one tap away.
  const undoKeepingPicks = () => {
    const was = picks;
    const back = history.current.past.at(-1);
    undo();
    if (!back) return;
    setPicks(
      was.filter((k) =>
        k.kind === "loose" ? back.loose.some((l) => l.id === k.id) : k.kind === "label" ? back.labels.some((l) => l.id === k.id) : false,
      ),
    );
  };
  const redo = () => {
    const h = history.current;
    const forward = h.future.pop();
    if (!forward) return;
    h.past.push(h.last);
    setPastLen(h.past.length);
    restore(forward);
  };

  const scale = metresPerPixel(spot.lat);
  // Line weights and sizes are in picture pixels, so they are thinned as the view is drawn in closer.
  const u = view.w / ROOF_IMAGE.width;
  // The kit on the roof (inverter, battery, switchboard, EV charger) is drawn smaller, in proportion to the house.
  const ku = u * KIT_SIZE;
  const px = (p: Point) => [ROOF_IMAGE.width / 2 + p.x / scale, ROOF_IMAGE.height / 2 + p.y / scale] as const;
  const path = (points: readonly Point[]) => points.map((p) => px(p).join(",")).join(" ");
  // What the Drawn view draws as the roof: the faces traced here (exact), else Google's faces for the home. With
  // neither there is nothing to draw, and the photo stays.
  const artFaces = useMemo<ArtFace[]>(() => {
    if (!illustrated) return [];
    const at = (p: Point) => [ROOF_IMAGE.width / 2 + p.x / scale, ROOF_IMAGE.height / 2 + p.y / scale] as const;
    if (faces.length) return faces.map((f) => ({ id: f.id, points: f.points.map(at), azimuth: faceFacing(f), pitch: f.tilt ?? TILT.roof }));
    return Array.isArray(modelFaces)
      ? modelFaces.map((f, i) => ({ id: `model${i}`, points: f.points.map(at), azimuth: f.azimuth, pitch: f.pitch }))
      : [];
  }, [illustrated, faces, modelFaces, scale]);
  const art = illustrated && artFaces.length > 0;
  const wallKit = useMemo(
    () => ({
      inverters: fitted.map((f) => ({ name: f.name, kw: f.kw })),
      battery: battery ? { name: battery.name, kwh: battery.kwh, qty: battery.qty, backup: heldModulesOf({ battery }) > 0 } : null,
      charger: charger ? { name: charger.name, kw: charger.kw } : null,
      switchboard: msb !== null,
    }),
    [fitted, battery, charger, msb],
  );
  const design = useMemo(() => ({ faces, loose, panel }), [faces, loose, panel]);
  // The panel this design is drawn with: its size on the roof and its output.
  const size = useMemo(() => panelOf({ panel }), [panel]);
  const chosen = panel?.sku ?? props.catalogue[0]?.sku ?? "";
  const chosenPanel = props.catalogue.find((p) => p.sku === chosen);

  /** The design being worked on, as it would be saved. */
  const working = (): RoofDesign => ({
    ...spot,
    faces,
    loose,
    strings,
    labels,
    ...(panel ? { panel } : {}),
    ...(fitted.length ? { inverters: fitted } : {}),
    ...(rules.length ? { guides: rules } : {}),
    ...(msb ? { switchboard: msb } : {}),
    ...(battery ? { battery } : {}),
    ...(charger ? { charger } : {}),
    ...(designLabel.trim() ? { label: designLabel.trim().slice(0, 40) } : {}),
    // What the open design is for, kept as it is worked on: its goal, and whether it is offered or recommended.
    ...(designs[active]?.goal ? { goal: designs[active].goal } : {}),
    ...(designs[active]?.offer ? { offer: true as const } : {}),
    ...(designs[active]?.recommended ? { recommended: true as const } : {}),
  });
  /**
   * Offered to the customer beside the primary, or not; and the one recommended among those offered (one at most).
   * As Primero's (1 Nov 2026): the next proposal published carries them as options, up to five with the primary.
   */
  const [lineupFull, setLineupFull] = useState(false);
  const setOnProposal = (index: number, on: boolean) => {
    const next = withOnProposal({ designs: everyDesign(), primary }, index, on);
    setLineupFull(next === null);
    if (!next) return;
    setDesigns(next);
    setSaved("changed");
  };
  const recommend = (index: number) => {
    setDesigns(withRecommended({ designs: everyDesign(), primary }, index));
    setSaved("changed");
  };
  /** Another design leads, keeping what is on the proposal. */
  const makeLeading = (index: number) => {
    setLineupFull(false);
    setDesigns(withLeading({ designs: everyDesign(), primary }, index));
    setPrimary(index);
    changed();
  };
  /** Every design, with the one being worked on as it stands now. */
  const everyDesign = () => designs.map((d, i) => (i === active ? working() : d));
  // Which designs go on the next proposal, and which is recommended (22 Nov 2026).
  const lineup = proposalLineup({ designs: everyDesign(), primary });
  /** Puts a list of designs in place and opens one of them. Undo starts afresh: it doesn't reach across designs. */
  const show = (list: RoofDesign[], index: number) => {
    const next = list[index];
    history.current.past = [];
    history.current.future = [];
    history.current.restoring = true;
    setDesigns(list);
    setActive(index);
    // Fresh lists, so the drawing is seen to have changed even when the design opened is a copy of the last.
    setFaces([...next.faces]);
    setLoose([...(next.loose ?? [])]);
    setStrings(next.strings ?? []);
    setLabels(next.labels ?? []);
    setPanel(next.panel);
    setFitted(next.inverters ?? []);
    setRules(next.guides ?? []);
    setMsb(next.switchboard ?? null);
    setBattery(next.battery);
    setCharger(next.charger);
    setRuling(null);
    setHover(null);
    setDesignLabel(next.label ?? "");
    setSelected(next.faces[0]?.id ?? null);
    setWiring(next.strings?.[0]?.id ?? null);
    setPicks([]);
    setTracing([]);
    setGhosts([]);
    setDoomed(null);
    openMenu(false);
  };
  const setBill = (next: typeof bill) => {
    billTouched.current = true;
    setBillFields(next);
    setSaved("changed");
  };
  // Bumped when Sol's question fills the existing system in, so the card beside the picture starts again from it.
  const [existingRev, setExistingRev] = useState(0);
  // The quote's postcode is the roof's own: the one in the address searched for. One typed before that rule stays only where the address has none.
  const stored = quotes[active] ?? defaultQuote(props.postcode);
  const quoteNow = props.postcode ? { ...stored, form: { ...stored.form, postcode: props.postcode } } : stored;
  // The system the home already has (27 Nov 2026, Martin; `existing-system.ts`): the home's, the same on every design.
  // A design keeps it unless it takes it off; kept, what it makes is counted in the yield, the bill and the battery.
  const existingNow = quoteNow.form.existing ?? null;
  const existingKept = Boolean(existingNow) && !quoteNow.existingOut;
  const existingThere = useMemo(
    () => (existingKept ? existingForFinance(existingNow, props.yieldPerKwDay) : null),
    [existingKept, existingNow, props.yieldPerKwDay],
  );
  const existingDailyKwh = existingKept && existingNow && existingNow.kw > 0 ? existingDaily(existingNow, props.yieldPerKwDay) : null;
  // Inverters on the design that can't go on the home's supply: a three-phase one on a single-phase home (`supply-match.ts`).
  const clashNow = supplyClashes(
    fitted.map((f) => props.inverters.find((i) => i.sku === f.sku) ?? { name: f.name }),
    quoteNow.form.phase,
  );
  const everyQuote = () =>
    designs.map((_, i) => {
      const q = quotes[i] ?? defaultQuote(props.postcode);
      return shadeKept[i] ? { ...q, shade: shadeKept[i] } : q;
    });
  // The home's roofs and their pitches (3 Nov 2026: a house and a garage at different angles): roof 1 is the home's own
  // (flat when the roof is set flat), the rest from `pitches`. New panels and traced faces start at the one in use.
  const roofPitches = [quoteNow.form.roof === "flat" ? 0 : (quoteNow.form.pitch ?? TILT.roof), ...(quoteNow.form.pitches ?? [])];
  const [activeRoof, setActiveRoof] = useState(0);
  const roofInUse = Math.min(activeRoof, roofPitches.length - 1);
  const homePitch = roofPitches[roofInUse];
  // With more than one roof, panels and faces are edged in their roof's colour.
  const severalRoofs = roofPitches.length > 1;
  const roofTag = roofInUse ? { roof: roofInUse } : {};
  const roofEdge = (item: { roof?: number }) => ROOF_COLOURS[roofOf(item) % ROOF_COLOURS.length];
  const [pitchOpen, setPitchOpen] = useState(false);
  // The pitch read from Nearmap's heights (`readRoofPitch`): what it said, for the roof it was read on.
  const spotKey = `${spot.lat},${spot.lng}`;
  const [pitchNote, setPitchNote] = useState<{ words: string; at: string } | null>(null);
  const [pitchGuess, setPitchGuess] = useState<{ read: PitchReading; words: string; at: string } | null>(null);
  const [pitchReading, setPitchReading] = useState(false);
  // Why the pitch couldn't be read when the roof opened, shown on the card that asks for it (12 Nov 2026, Martin: it
  // stayed at 22° with no word).
  const [pitchMiss, setPitchMiss] = useState<{ words: string; at: string } | null>(null);
  const setQuote = (next: QuoteFields) => {
    setQuotes(
      sharedHome(
        designs.map((_, i) => (i === active ? next : (quotes[i] ?? defaultQuote(props.postcode)))),
        active,
      ),
    );
    setSaved("changed");
  };
  /** The home's existing system set (null: none), and whether this design takes it off. */
  const setExisting = (existing: ExistingSystem | null, out = Boolean(quoteNow.existingOut)) => {
    const form = { ...quoteNow.form };
    if (existing) form.existing = existing;
    else delete form.existing;
    const next: QuoteFields = { ...quoteNow, form };
    if (out) next.existingOut = true;
    else delete next.existingOut;
    setQuote(next);
  };
  const addDesign = (copy: boolean) => {
    const list = everyDesign();
    if (list.length >= MAX_DESIGNS) return;
    const made: RoofDesign = copy
      ? { ...working(), label: undefined }
      : // A new design is clean (10 Nov 2026, Martin: the inverter carried over): no panels, no panel or inverter chosen,
        // no battery, strings, marks or traced roof faces (12 Nov 2026, Martin: "i dont want roof tracing"). Only the home
        // itself (its roof, storeys and phase) is shared, as for every design.
        { ...spot, faces: [], loose: [] };
    // A copy takes its quote's settings and hand changes with it; a new design starts with the same home and no changes.
    setQuotes([...everyQuote(), copy ? quoteNow : { form: quoteNow.form, edits: {} }]);
    if (!copy && !costsHidden) {
      setGuideAnswered((list) => list.filter((id) => id === "home" || id === "flat"));
      setGuideOn(true);
    }
    show([...list, made], list.length);
    setSaved("changed");
  };
  const removeDesign = (index: number) => {
    const list = everyDesign().filter((_, i) => i !== index);
    if (list.length) setQuotes(everyQuote().filter((_, i) => i !== index));
    if (!list.length) return;
    // Deleting the primary leaves the first design as the primary.
    setPrimary(index === primary ? 0 : index < primary ? primary - 1 : primary);
    if (index === active) show(list, Math.min(index, list.length - 1));
    else {
      setDesigns(list);
      setActive(index < active ? active - 1 : active);
      setDoomed(null);
    }
    setSaved("changed");
  };
  // The inverters, and each string checked against the input it is on.
  const fittedItems = fitted.map((spec) => props.inverters.find((i) => i.sku === spec.sku));
  const fittedKw = Math.round(fitted.reduce((n, i) => n + i.kw, 0) * 100) / 100;
  const inputsOf = (n: number) => fittedItems[n]?.electrical?.mppts.length ?? 4;
  const onInput = (n: number, index: number) => strings.filter((x) => (x.inverter ?? 0) === n && (x.mppt ?? 0) === index).length;
  const checks = strings.map((x) =>
    checkString({
      panels: x.panels.length,
      panel: chosenPanel?.electrical,
      inverter: fittedItems[x.inverter ?? 0]?.electrical,
      inverterChosen: Boolean(fitted[x.inverter ?? 0]),
      panelName: panel?.name ?? chosenPanel?.name,
      mppt: x.mppt ?? 0,
      sharing: onInput(x.inverter ?? 0, x.mppt ?? 0),
      mixed: stringIsMixed(design, x),
    }),
  );
  /** Where a new string goes: the first input, on the first inverter, with a connector to spare. */
  const freeInput = (): { inverter?: number; mppt: number } => {
    for (let n = 0; n < fittedItems.length; n++) {
      const free = fittedItems[n]?.electrical?.mppts.findIndex((m, index) => onInput(n, index) < m.strings) ?? -1;
      if (free >= 0) return { ...(n > 0 ? { inverter: n } : {}), mppt: free };
    }
    return { mppt: 0 };
  };
  /** The inverters that would suit the panels on the design, worked out by rule (`inverter-suggest.ts`). */

  /** Puts a suggestion on the design in place of whatever inverters were there. Strings on an inverter that is gone go back to the first. */
  const takeSuggestion = (to: InverterSuggestion) => {
    if (clashesWithSupply(to.inverter, quoteNow.form.phase)) {
      setPhaseAsk({ inverter: to.inverter, count: to.count });
      return;
    }
    setPhaseAsk(null);
    setFitted(
      Array.from({ length: to.count }, (_, n) => ({
        sku: to.inverter.sku,
        name: to.inverter.name,
        kw: to.inverter.kw,
        // Where the one it replaces stood, or a place of its own in view.
        x: fitted[n]?.x ?? cm((view.x + view.w * (0.8 - n * 0.06) - ROOF_IMAGE.width / 2) * scale),
        y: fitted[n]?.y ?? cm((view.y + view.h * 0.36 - ROOF_IMAGE.height / 2) * scale),
      })),
    );
    setStrings(strings.map((x) => ((x.inverter ?? 0) < to.count ? x : { id: x.id, panels: x.panels, mppt: 0 })));
    setSuggesting(false);
    openMenu(false);
    setSaved("changed");
  };
  /** The battery: another product from the catalogue (keeping how many, and where it stands), or more or fewer of it. */
  const chooseBattery = (to: CatalogueBattery) => {
    setBattery({
      sku: to.sku,
      name: to.name,
      kwh: to.kwh,
      qty: battery?.qty ?? 1,
      ...(battery?.backup ? { backup: true, ...(battery.reserve ? { reserve: true } : {}) } : {}),
      // A new battery stands low on the right of what is in view, clear of the roof as a rule, to be dragged to its wall.
      x: battery?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
      y: battery?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
    });
    openMenu(false);
    setSeek("");
    setSaved("changed");
  };
  const batteryKwh = battery ? Math.round(battery.kwh * battery.qty * 10) / 10 : 0;
  // The battery is drawn as tall as its modules stack; an inverter is one box.
  const batteryLayers = battery ? Math.min(battery.qty, 8) : 0;
  /** The inverter or the battery standing at a point on the drawing, if one is. */
  const kitAt = (p: Point): "battery" | number | null => {
    const n = fitted.findIndex((spec, i) => {
      const at = inverterSpot(spec, i, spot.lat);
      return Math.abs(p.x - at.x) < 13 * ku * scale && Math.abs(p.y - at.y) < 17 * ku * scale;
    });
    if (n >= 0) return n;
    if (battery && Math.abs(p.x - battery.x) < 16 * ku * scale && Math.abs(p.y - battery.y) < ((batteryLayers * 8) / 2 + 12) * ku * scale)
      return "battery";
    return null;
  };
  /** Whether the main switchboard's mark is at a point on the drawing. */
  const msbAt = (p: Point) => msb !== null && Math.abs(p.x - msb.x) < 13 * ku * scale && Math.abs(p.y - msb.y) < 16 * ku * scale;
  /** Whether the EV charger's mark is at a point on the drawing. */
  const chargerAt = (p: Point) =>
    charger !== undefined && Math.abs(p.x - charger.x) < 11 * ku * scale && Math.abs(p.y - charger.y) < 14 * ku * scale;
  /** An EV charger from the lists: put on the drawing low on the right of what is in view (to be dragged to its wall), or swapped for another in place. */
  const chooseCharger = (to: CatalogueCharger) => {
    setCharger({
      sku: to.sku,
      name: to.name,
      kw: to.kw,
      x: charger?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
      y: charger?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
    });
    openMenu(false);
    changed();
  };
  /** The main switchboard: put on the drawing (low on the left of what is in view, to be dragged to its wall), or taken off. */
  const toggleMsb = () => {
    setMsb(
      msb
        ? null
        : {
            x: cm((view.x + view.w * 0.2 - ROOF_IMAGE.width / 2) * scale),
            y: cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
          },
    );
    changed();
  };
  const addInverter = (to: CatalogueInverter) => {
    if (fitted.length >= MAX_INVERTERS) return;
    if (clashesWithSupply(to, quoteNow.form.phase)) {
      setPhaseAsk({ inverter: to, count: 1 });
      return;
    }
    setPhaseAsk(null);
    setFitted([
      ...fitted,
      {
        sku: to.sku,
        name: to.name,
        kw: to.kw,
        // It stands on the drawing at once, to the right of what is in view, to be dragged to its wall.
        x: cm((view.x + view.w * (0.8 - fitted.length * 0.06) - ROOF_IMAGE.width / 2) * scale),
        y: cm((view.y + view.h * 0.36 - ROOF_IMAGE.height / 2) * scale),
      },
    ]);
    openMenu(false);
    setSeek("");
    setSaved("changed");
  };
  /** Takes an inverter off the design. Its strings go to the first input of the first inverter, to be placed again. */
  const removeInverter = (n: number) => {
    setFitted(fitted.filter((_, i) => i !== n));
    setStrings(
      strings.map((x) => {
        const on = x.inverter ?? 0;
        if (on === n) return { id: x.id, panels: x.panels, mppt: 0 };
        return on > n ? { ...x, inverter: on - 1 > 0 ? on - 1 : undefined } : x;
      }),
    );
    setSaved("changed");
  };

  /** Takes the picked kit off the design: an inverter (its strings wait to be placed again), the battery, the MSB or the charger. */
  const removeKit = (which: NonNullable<typeof kitPick>) => {
    setKitPick(null);
    setKit(null);
    if (typeof which === "number") return removeInverter(which);
    if (which === "battery") setBattery(undefined);
    else if (which === "msb") setMsb(null);
    else setCharger(undefined);
    changed();
  };

  /** Another panel from the catalogue. One of another size lays every face's rows out afresh. */
  const choosePanel = (sku: string) => {
    const to = props.catalogue.find((p) => p.sku === sku);
    if (!to) return;
    const resized = to.long !== size.long || to.short !== size.short;
    setPanel({ sku: to.sku, name: to.name, watts: to.watts, long: to.long, short: to.short });
    if (resized) {
      setFaces(faces.map((f) => ({ ...f, off: [] })));
      setStrings(strings.map((x) => ({ ...x, panels: x.panels.filter((k) => !k.startsWith("g:")) })).filter((x) => x.panels.length));
      setPicks([]);
    }
    setSaved("changed");
  };
  const summary = useMemo(() => designSummary(design, props.yieldPerKwDay), [design, props.yieldPerKwDay]);
  const year = useMemo(() => monthlyProduction(design, props.yieldPerKwDay), [design, props.yieldPerKwDay]);
  const centres = useMemo(() => Object.fromEntries(designPanels(design).map((p) => [p.key, middle(p.corners)])), [design]);
  const face = faces.find((f) => f.id === selected) ?? null;
  const isPicked = (pick: Pick) => picks.some((p) => same(p, pick));
  const panelPicks = picks.filter((p) => p.kind !== "label");
  const changed = () => setSaved("changed");
  // Where the open comment's bubble is, as a share of the picture on screen, so its box can open beside it.
  const threadAt = thread ? ("at" in thread ? thread.at : comments.find((c) => c.id === thread.id)) : null;
  const threadSpot = threadAt
    ? {
        left: ((ROOF_IMAGE.width / 2 + threadAt.x / scale - view.x) / view.w) * 100,
        top: ((ROOF_IMAGE.height / 2 + threadAt.y / scale - view.y) / view.h) * 100,
      }
    : null;

  const update = (id: string, patch: Partial<Face>) => {
    setFaces(faces.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    changed();
  };

  /** Where on the roof the pointer is, in metres. */
  const pointAt = (e: { clientX: number; clientY: number }): Point | null => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const x = view.x + ((e.clientX - box.left) / box.width) * view.w;
    const y = view.y + ((e.clientY - box.top) / box.height) * view.h;
    return { x: cm((x - ROOF_IMAGE.width / 2) * scale), y: cm((y - ROOF_IMAGE.height / 2) * scale) };
  };

  // Ctrl (or ⌘) with the mouse wheel, or a trackpad pinch (which the browser sends as a wheel with Ctrl), zooms in and
  // out about the pointer, so the spot under it stays put. The wheel alone scrolls the page (1 Nov 2026, Martin, as
  // Primero's: scrolling the page kept zooming the picture), and says how to zoom.
  const [wheelHint, setWheelHint] = useState(false);
  const wheelHintOff = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) {
        setWheelHint(true);
        if (wheelHintOff.current) clearTimeout(wheelHintOff.current);
        wheelHintOff.current = setTimeout(() => setWheelHint(false), 1400);
        return;
      }
      e.preventDefault();
      const box = el.getBoundingClientRect();
      const fx = (e.clientX - box.left) / box.width;
      const fy = (e.clientY - box.top) / box.height;
      setView((v) => {
        const w = Math.min(ROOF_IMAGE.width * (1 + 2 * reachNow.current), Math.max(40, v.w * (e.deltaY > 0 ? 1.15 : 1 / 1.15)));
        const h = (w * ROOF_IMAGE.height) / ROOF_IMAGE.width;
        // The spot under the pointer stays put, read on the picture as shown (a band of the photo when widened).
        const was = shownView(v, acrossNow.current);
        const cut = shownView({ x: 0, y: 0, w, h }, acrossNow.current);
        const kept = keptFor(
          { x: was.x + fx * was.w - fx * cut.w, y: was.y + fy * was.h - fy * cut.h, w: cut.w, h: cut.h },
          w,
          acrossNow.current,
        );
        return {
          x: within(kept.x, w, ROOF_IMAGE.width, reachNow.current),
          y: within(kept.y, h, ROOF_IMAGE.height, reachNow.current),
          w,
          h,
        };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (wheelHintOff.current) clearTimeout(wheelHintOff.current);
    };
  }, []);

  /** A picked panel as one placed by hand would be: where its middle is and how it is turned, whichever kind it is. */
  const standing = (pick: Pick): LoosePanel | null => {
    if (pick.kind === "loose") return loose.find((p) => p.id === pick.id) ?? null;
    if (pick.kind !== "grid") return null;
    const from = faces.find((f) => f.id === pick.face);
    const place = from && panelPlaces(from, size).find((p) => p.index === pick.index);
    return from && place && !from.off.includes(pick.index) ? freed(from, place, "x") : null;
  };

  /**
   * The panel the "place a panel" tool would put down at a point. Over a panel already there, it is the next
   * one along: beside it on the side the pointer is nearest, at the same angle, a panel's gap away. Anywhere
   * else it is a panel under the pointer, turned the way the face under it runs.
   */
  const ghostAt = (p: Point): Ghost | null => {
    const hit = hitAt(p);
    const base = hit && !hit.empty && hit.pick.kind !== "label" ? standing(hit.pick) : null;
    if (!base) {
      // In the open, next to a panel: the outline takes the place the pointer is in, beside, above, below or at a
      // corner of the nearest panel, laid the way that panel is. Further off, it is a panel under the pointer.
      // Each panel steps by its own size seen from above (`planSize`: shorter down a slope).
      const stepsOf = (panel: LoosePanel) => {
        const plan = planSize(panel, size);
        return { stepX: plan.w + size.gap, stepY: plan.h + size.gap };
      };
      let beside: { from: LoosePanel; i: number; j: number; away: number } | null = null;
      const standingNow = [
        ...loose,
        ...faces.flatMap((f) =>
          panelPlaces(f, size)
            .filter((place) => !f.off.includes(place.index))
            .map((place) => freed(f, place, "x")),
        ),
      ];
      for (const from of standingNow) {
        // Only beside panels laid the way chosen; a different way is placed freely and clicks flush when drawn.
        if (addLandscape !== null && Boolean(from.across) !== addLandscape) continue;
        const { stepX, stepY } = stepsOf(from);
        const away = Math.hypot(p.x - from.x, p.y - from.y);
        if (away > stepY * 1.6 || (beside && away >= beside.away)) continue;
        const t = (from.angle * Math.PI) / 180;
        const i = Math.round(((p.x - from.x) * Math.cos(t) + (p.y - from.y) * Math.sin(t)) / stepX);
        const j = Math.round((-(p.x - from.x) * Math.sin(t) + (p.y - from.y) * Math.cos(t)) / stepY);
        if ((i || j) && Math.abs(i) <= 1 && Math.abs(j) <= 1) beside = { from, i, j, away };
      }
      // Laid the other way from the panel near it (as Primero's): it clicks flush against it like a magnet, beside it or a
      // row on, facing the same way, with the edge they share lit (`flushSpots`).
      const turned = addLandscape !== null ? flushGhostAt(p, standingNow, addLandscape, size) : null;
      if (turned && (!beside || turned.away < beside.away)) return { ...turned.ghost, join: turned.join };
      if (beside) {
        const { stepX, stepY } = stepsOf(beside.from);
        const t = (beside.from.angle * Math.PI) / 180;
        const x = cm(beside.from.x + beside.i * stepX * Math.cos(t) - beside.j * stepY * Math.sin(t));
        const y = cm(beside.from.y + beside.i * stepX * Math.sin(t) + beside.j * stepY * Math.cos(t));
        if (!standingNow.some((other) => Math.hypot(other.x - x, other.y - y) < 0.4)) return { ...beside.from, id: "ghost", x, y };
      }
      const on = [...faces].reverse().find((f) => inside(p, f.points));
      const open: LoosePanel = on
        ? { ...freed(on, { index: 0, corners: [p, p, p, p] }, "ghost"), x: p.x, y: p.y }
        : { id: "ghost", x: p.x, y: p.y, angle: 0, tilt: homePitch, ...roofTag };
      return addLandscape === null ? open : laidAs(open, addLandscape);
    }
    const a = (base.angle * Math.PI) / 180;
    // The pointer in the panel's own frame: across its short side (lx) and along its long side (ly).
    const dx = p.x - base.x;
    const dy = p.y - base.y;
    const lx = dx * Math.cos(a) + dy * Math.sin(a);
    const ly = -dx * Math.sin(a) + dy * Math.cos(a);
    const plan = planSize(base, size);
    const across = Math.abs(lx) / (plan.w / 2) > Math.abs(ly) / (plan.h / 2);
    const ox = across ? Math.sign(lx || 1) * (plan.w + size.gap) : 0;
    const oy = across ? 0 : Math.sign(ly || 1) * (plan.h + size.gap);
    const next = {
      ...base,
      id: "ghost",
      x: cm(base.x + ox * Math.cos(a) - oy * Math.sin(a)),
      y: cm(base.y + ox * Math.sin(a) + oy * Math.cos(a)),
      angle: base.angle,
    };
    // Nothing is offered where a panel already stands.
    const taken = designPanels(design).some(
      (panel) => Math.hypot(middle(panel.corners).x - next.x, middle(panel.corners).y - next.y) < 0.4,
    );
    return taken ? null : next;
  };

  /**
   * With Select, the panel that would go next beside a panel when the pointer comes just past one of its edges (8 Nov 2026,
   * Martin: adjusting panels, he had to go back to Add a panel for one more; the outline should show itself at an edge
   * where he is likely to want one). Only in the band half a panel deep along a side, never at a corner, never where a
   * panel already stands; the nearest panel's edge wins. A press places it (dragging pulls out a row, as Add a panel does).
   */
  const edgeGhostAt = (p: Point): Ghost | null => {
    const standingNow = [
      ...loose,
      ...faces.flatMap((f) =>
        panelPlaces(f, size)
          .filter((place) => !f.off.includes(place.index))
          .map((place) => freed(f, place, "x")),
      ),
    ];
    const taken = designPanels(design).map((panel) => middle(panel.corners));
    let best: { ghost: Ghost; out: number } | null = null;
    for (const from of standingNow) {
      const plan = planSize(from, size);
      const a = (from.angle * Math.PI) / 180;
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      if (Math.hypot(dx, dy) > plan.h * 1.2 + plan.w) continue;
      const lx = dx * Math.cos(a) + dy * Math.sin(a);
      const ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const pastX = Math.abs(lx) - plan.w / 2;
      const pastY = Math.abs(ly) - plan.h / 2;
      // Past a side and still alongside it: beside it across, or a row on along.
      const across = pastX > 0 && pastX <= plan.w / 2 && pastY <= 0;
      const along = pastY > 0 && pastY <= plan.h / 2 && pastX <= 0;
      if (!across && !along) continue;
      const out = across ? pastX : pastY;
      if (best && out >= best.out) continue;
      const ox = across ? Math.sign(lx) * (plan.w + size.gap) : 0;
      const oy = along ? Math.sign(ly) * (plan.h + size.gap) : 0;
      const x = cm(from.x + ox * Math.cos(a) - oy * Math.sin(a));
      const y = cm(from.y + ox * Math.sin(a) + oy * Math.cos(a));
      if (taken.some((c) => Math.hypot(c.x - x, c.y - y) < 0.4)) continue;
      best = { ghost: { ...from, id: "ghost", x, y }, out };
    }
    return best?.ghost ?? null;
  };

  /**
   * The panels a drag would place: from the first one, out to the pointer, in one line (21 Nov 2026, Martin: a drag
   * does one thing; rows are added from the array's handles afterwards). `across` keeps the line along the panel's row;
   * otherwise it runs whichever way the pointer has gone further, across or along. Everything is in the first panel's
   * own frame, so a turned panel makes a turned line. Places where a panel already stands are left out.
   */
  const arrayFrom = (anchor: LoosePanel, p: Point, only: "across" | "either" = "either"): LoosePanel[] => {
    const a = (anchor.angle * Math.PI) / 180;
    const dx = p.x - anchor.x;
    const dy = p.y - anchor.y;
    const plan = planSize(anchor, size);
    const stepX = plan.w + size.gap;
    const stepY = plan.h + size.gap;
    // How many panels the pointer is away from the first, across and along, in that panel's frame.
    const lx = dx * Math.cos(a) + dy * Math.sin(a);
    const ly = -dx * Math.sin(a) + dy * Math.cos(a);
    const sideways = only === "across" || Math.abs(lx) >= Math.abs(ly);
    const across = sideways ? Math.max(-40, Math.min(40, Math.round(lx / stepX))) : 0;
    const along = sideways ? 0 : Math.max(-20, Math.min(20, Math.round(ly / stepY)));
    const standingNow = designPanels(design).map((panel) => middle(panel.corners));
    const out: LoosePanel[] = [];
    for (let j = 0; j <= Math.abs(along); j++) {
      for (let i = 0; i <= Math.abs(across); i++) {
        const ox = i * Math.sign(across) * stepX;
        const oy = j * Math.sign(along) * stepY;
        const x = cm(anchor.x + ox * Math.cos(a) - oy * Math.sin(a));
        const y = cm(anchor.y + ox * Math.sin(a) + oy * Math.cos(a));
        if (standingNow.some((c) => Math.hypot(c.x - x, c.y - y) < 0.4)) continue;
        out.push({ ...anchor, id: `ghost${i}x${j}`, x, y });
      }
    }
    return out;
  };

  // With exactly one panel picked, the select tool shows a grip to drag it by and a handle to turn it with.
  const handles = tool === "select" || tool === "panel";
  const gripPanel = handles && panelPicks.length === 1 && picks.length === 1 ? standing(panelPicks[0]) : null;
  const grip = gripPanel
    ? {
        panel: gripPanel,
        turn: {
          x: gripPanel.x + (size.long / 2 + 10 * u * scale) * Math.sin((gripPanel.angle * Math.PI) / 180),
          y: gripPanel.y - (size.long / 2 + 10 * u * scale) * Math.cos((gripPanel.angle * Math.PI) / 180),
        },
      }
    : null;

  // Several panels picked: one large handle to spin the whole group about its middle. It sits just off the group's
  // edge on the side it points to (not out at the distance of the furthest corner, which left it a long way from a
  // wide array).
  const spinGroup = (() => {
    if (!handles || panelPicks.length < 2) return null;
    const all = panelPicks.map(standing).filter((p): p is LoosePanel => p !== null);
    if (all.length < 2) return null;
    const centre = middle(all);
    const a = (spinAt * Math.PI) / 180;
    const reach =
      Math.max(...all.map((p) => (p.x - centre.x) * Math.sin(a) - (p.y - centre.y) * Math.cos(a))) + size.long / 2 + 12 * u * scale;
    return { centre, turn: { x: centre.x + reach * Math.sin(a), y: centre.y - reach * Math.cos(a) } };
  })();
  // Panels picked that lie on one grid have a + handle on each side: dragged out it adds a row or column there,
  // dragged in it takes them away (`array-grow.ts`). A handle that would sit on a turn handle slides along its side.
  const growGroup =
    handles && panelPicks.length > 0 && panelPicks.length === picks.length && panelPicks.every((x) => x.kind === "loose")
      ? loose.filter((panel) => panelPicks.some((x) => x.kind === "loose" && x.id === panel.id))
      : [];
  const growFrame = growGroup.length ? arrayFrame(growGroup, size) : null;
  const growSpots = growFrame
    ? growHandles(growFrame, 9 * u * scale).map((handle) => {
        const turn = grip?.turn ?? spinGroup?.turn;
        if (!turn || Math.hypot(handle.at.x - turn.x, handle.at.y - turn.y) > 16 * u * scale) return handle;
        const t = (growFrame.angle * Math.PI) / 180;
        const slide = 20 * u * scale;
        const along =
          handle.side === "top" || handle.side === "bottom" ? { x: Math.cos(t), y: Math.sin(t) } : { x: -Math.sin(t), y: Math.cos(t) };
        return { ...handle, at: { x: handle.at.x + along.x * slide, y: handle.at.y + along.y * slide } };
      })
    : [];
  const growAt = (p: Point) => growSpots.find((handle) => Math.hypot(p.x - handle.at.x, p.y - handle.at.y) < 7 * u * scale) ?? null;

  /** The direction of a point from a centre, in degrees clockwise from straight up. */
  const bearing = (p: Point, centre: Point) => (Math.atan2(p.x - centre.x, -(p.y - centre.y)) * 180) / Math.PI;

  // Zoom works on the kept view (the photo's own shape), never the band shown: on a phone held upright the band is
  // narrower than the kept view, so sizing from it made Zoom out zoom in (24 Nov 2026, Martin).
  const zoom = (factor: number) => {
    const w = Math.min(widest, Math.max(40, keptView.w * factor));
    const h = (w * ROOF_IMAGE.height) / ROOF_IMAGE.width;
    const cx = keptView.x + keptView.w / 2;
    const cy = keptView.y + keptView.h / 2;
    setView({
      x: within(cx - w / 2, w, ROOF_IMAGE.width, reach),
      y: within(cy - h / 2, h, ROOF_IMAGE.height, reach),
      w,
      h,
    });
  };

  const finish = (points: Point[]) => {
    setTracing([]);
    if (points.length < 3) return;
    const id = newId("f");
    const made: Face = {
      id,
      points,
      angle: 0,
      landscape: false,
      setback: 0.3,
      facing: "N",
      tilt: homePitch,
      off: [],
      plan: true,
      ...roofTag,
    };
    setFaces([...faces, { ...made, angle: angleOfLongestEdge(made) }]);
    changed();
    setSelected(id);
    setPicks([]);
    setTool("select");
    setPitchDue((due) => [...due, id]);
    void readSlope(id, points, false);
    if (props.nearmapPicture) tips.nudge("face-traced");
  };

  /**
   * Which way a face slopes and how steeply, read from the heights (Nearmap's while its picture is in use, else
   * Google's; else Google's roof model), and the face's rows
   * laid to it: along the gutter, looking down the slope, at the roof's pitch (`face-aspect.ts`). A face just
   * traced takes it only while nobody has turned its rows, picked a direction or set a pitch in the meantime;
   * asked for again (`again`), it always does.
   */
  const readSlope = async (id: string, points: Point[], again: boolean) => {
    setSlopes((s) => ({ ...s, [id]: "busy" }));
    const [heights, model] = await Promise.all([
      loadTerrain(spot.lat, spot.lng, { nearmap: props.nearmapPicture }),
      loadRoofModel(spot.lat, spot.lng),
    ]);
    if (heights && !(terrain && terrain !== "none")) setTerrain(heights);
    const read = readAspect({ points, terrain: heights, model, centre: spot });
    setSlopes((s) => ({ ...s, [id]: read ?? "none" }));
    if (!read) return;
    const sits = faceFromAspect({ points }, read.aspect);
    setFaces((list) =>
      list.map((f) => {
        if (f.id !== id) return f;
        const untouched = f.angle === angleOfLongestEdge(f) && f.facing === "N" && (f.tilt ?? TILT.roof) === TILT.roof;
        return again || untouched ? { ...f, ...sits, off: [] } : f;
      }),
    );
    changed();
  };

  /**
   * The picked panels, all as panels placed by hand: any that were in a row are taken out of it, where they
   * stand. Returns the new faces and panels, the ids of the picked ones, and the new names of any that were
   * renamed (a string must keep hold of a panel that has come out of its row).
   */
  const byHand = (chosen: Pick[]) => {
    let nextFaces = faces;
    const nextLoose = [...loose];
    const ids: string[] = [];
    const renamed: Record<string, string> = {};
    for (const pick of chosen) {
      if (pick.kind === "label") continue;
      if (pick.kind === "loose") {
        ids.push(pick.id);
        continue;
      }
      const from = nextFaces.find((f) => f.id === pick.face);
      const place = from && panelPlaces(from, size).find((p) => p.index === pick.index);
      if (!from || !place || from.off.includes(pick.index)) continue;
      const panel = freed(from, place, newId("p"));
      nextFaces = nextFaces.map((f) => (f.id === from.id ? { ...f, off: [...f.off, pick.index] } : f));
      nextLoose.push(panel);
      ids.push(panel.id);
      renamed[keyOf(pick)] = `l:${panel.id}`;
    }
    const nextStrings = Object.keys(renamed).length
      ? strings.map((s) => ({ ...s, panels: s.panels.map((k) => renamed[k] ?? k) }))
      : strings;
    return { faces: nextFaces, loose: nextLoose, strings: nextStrings, ids };
  };

  /** Every panel standing on the roof as one placed by hand (a face's own ones freed where they stand), for snapping to. */
  const standingAll = (onFaces: Face[], placed: LoosePanel[]): LoosePanel[] => [
    ...placed,
    ...onFaces.flatMap((f) =>
      panelPlaces(f, size)
        .filter((place) => !f.off.includes(place.index))
        .map((place) => freed(f, place, `g${f.id}${place.index}`)),
    ),
  ];

  /** Turns the picked panels together, about the middle of the group. */
  const turn = (degrees: number, on: Pick[] = panelPicks) => {
    if (!on.length) return;
    const next = byHand(on);
    const group = next.loose.filter((p) => next.ids.includes(p.id));
    const centre = middle(group);
    const a = (degrees * Math.PI) / 180;
    setFaces(next.faces);
    setStrings(next.strings);
    setLoose(
      next.loose.map((p) => {
        if (!next.ids.includes(p.id)) return p;
        const dx = p.x - centre.x;
        const dy = p.y - centre.y;
        return {
          ...p,
          x: cm(centre.x + dx * Math.cos(a) - dy * Math.sin(a)),
          y: cm(centre.y + dx * Math.sin(a) + dy * Math.cos(a)),
          angle: full(p.angle + degrees),
        };
      }),
    );
    setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...picks.filter((p) => p.kind === "label")]);
    changed();
  };

  /**
   * Turns the picked panels onto their side, or back upright when every one already is, and lays them again tidily:
   * the same rows and counts, the gutter row's edge kept, each row centred where it was (`reorient`). Strings keep
   * their panels.
   */
  const turnLandscape = (landscape: boolean, on: Pick[] = panelPicks) => {
    if (!on.length) return;
    const next = byHand(on);
    const group = next.loose.filter((p) => next.ids.includes(p.id));
    const turned = new Map(reorient(group, size, landscape).map((p) => [p.id, p]));
    setFaces(next.faces);
    setStrings(next.strings);
    setLoose(next.loose.map((p) => turned.get(p.id) ?? p));
    setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...picks.filter((p) => p.kind === "label")]);
    changed();
  };

  /** Changes each picked panel where it stands (its tilt). One in a row comes out of the row. */
  const amend = (change: (panel: LoosePanel) => LoosePanel, on: Pick[] = panelPicks) => {
    if (!on.length) return;
    const next = byHand(on);
    setFaces(next.faces);
    setStrings(next.strings);
    setLoose(next.loose.map((p) => (next.ids.includes(p.id) ? change(p) : p)));
    setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...picks.filter((p) => p.kind === "label")]);
    changed();
  };

  // Copy and paste (Ctrl+C, Ctrl+X, Ctrl+V): the picked panels as they stand, and where the pointer is on the picture.
  const copied = useRef<{ panels: LoosePanel[]; centre: Point; pointer: Point | null } | null>(null);
  const pointer = useRef<Point | null>(null);
  const copyPicked = () => {
    const panels = panelPicks.map(standing).filter((p): p is LoosePanel => p !== null);
    if (!panels.length) return false;
    copied.current = { panels, centre: middle(panels), pointer: pointer.current };
    return true;
  };
  /**
   * Puts down a copy of what was copied, picked and ready to drag or turn: under the pointer when it has moved
   * since the copy or the last paste, otherwise a panel's width down and across from the last one, so pasting
   * again and again without moving the mouse steps the copies out rather than stacking them.
   */
  const paste = () => {
    const clip = copied.current;
    if (!clip) return;
    const at = pointer.current;
    const moved = at && (!clip.pointer || Math.hypot(at.x - clip.pointer.x, at.y - clip.pointer.y) > 0.2);
    const step = size.short + size.gap;
    const to = moved && at ? at : { x: clip.centre.x + step, y: clip.centre.y + step };
    const placed = clip.panels.map((p) => ({ ...p, id: newId("p"), x: cm(p.x - clip.centre.x + to.x), y: cm(p.y - clip.centre.y + to.y) }));
    // The next paste is measured from this one.
    copied.current = { panels: placed, centre: to, pointer: at };
    setLoose([...loose, ...placed]);
    setPicks(placed.map((p): Pick => ({ kind: "loose", id: p.id })));
    setGhosts([]);
    changed();
  };

  /** Takes panels and labels off the design: a panel in a row leaves its place empty, and comes off any string. */
  const removePicks = (gone: Pick[]) => {
    const keys = new Set(gone.map(keyOf));
    setFaces(
      faces.map((f) => {
        const out = gone.filter((p) => p.kind === "grid" && p.face === f.id).map((p) => (p as { index: number }).index);
        return out.length ? { ...f, off: [...new Set([...f.off, ...out])] } : f;
      }),
    );
    setLoose(loose.filter((p) => !keys.has(`l:${p.id}`)));
    setLabels(labels.filter((l) => !keys.has(`n:${l.id}`)));
    setStrings(strings.map((s) => ({ ...s, panels: s.panels.filter((k) => !keys.has(k)) })).filter((s) => s.panels.length));
    setPicks([]);
    changed();
  };
  const removePicked = () => removePicks(picks);
  /** The eraser: whatever is under the point goes. A panel or a label first; failing that, a guide line close by. */
  /**
   * Traced faces taken off every other design on the roof too (12 Nov 2026, Martin: "the roof tracing is persisting";
   * a face is the roof's, copied onto each design made from it, so taking it off one left it on the rest to come back
   * when they opened). Matched by id or by the same corners; their places on strings go with them, panels laid loose stay.
   */
  const dropFacesElsewhere = (gone: readonly Face[]) => {
    if (!gone.length) return;
    const ids = new Set(gone.map((f) => f.id));
    const shapes = new Set(gone.map((f) => JSON.stringify(f.points)));
    const matches = (f: Face) => ids.has(f.id) || shapes.has(JSON.stringify(f.points));
    setDesigns((list) =>
      list.map((d, i) => {
        if (i === active || !d.faces.some(matches)) return d;
        const lost = d.faces.filter(matches).map((f) => `g:${f.id}:`);
        return {
          ...d,
          faces: d.faces.filter((f) => !matches(f)),
          strings: (d.strings ?? [])
            .map((st) => ({ ...st, panels: st.panels.filter((k) => !lost.some((p) => k.startsWith(p))) }))
            .filter((st) => st.panels.length),
        };
      }),
    );
  };
  /** A traced roof face taken away, with its row panels and their places on strings (8 Nov 2026, Martin: no way to untrace). */
  const removeFace = (id: string) => {
    dropFacesElsewhere(faces.filter((f) => f.id === id));
    setFaces((all) => all.filter((f) => f.id !== id));
    setStrings((all) =>
      all.map((s) => ({ ...s, panels: s.panels.filter((k) => !k.startsWith(`g:${id}:`)) })).filter((s) => s.panels.length),
    );
    setSelected(null);
    setPicks([]);
    changed();
  };
  const eraseAt = (p: Point) => {
    if (msbAt(p)) {
      setMsb(null);
      return changed();
    }
    if (chargerAt(p)) {
      setCharger(undefined);
      return changed();
    }
    const hit = hitAt(p);
    if (hit && !hit.empty) return removePicks([hit.pick]);
    const line = rules.find((g) => {
      const dx = g.b.x - g.a.x;
      const dy = g.b.y - g.a.y;
      const t = Math.max(0, Math.min(1, ((p.x - g.a.x) * dx + (p.y - g.a.y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(p.x - (g.a.x + t * dx), p.y - (g.a.y + t * dy)) < 4 * u * scale;
    });
    if (line) {
      setRules(rules.filter((g) => g !== line));
      return changed();
    }
    const on = [...faces].reverse().find((f) => inside(p, f.points));
    if (on && press.current?.mode === "erase" && !press.current.faceGone) {
      press.current.faceGone = true;
      removeFace(on.id);
    }
  };

  // Speed (2 Nov 2026, Martin: "it feels fast"): a key for each tool, the arrows nudge what is picked (5 cm, or 50 cm
  // with Shift), Ctrl+A picks every panel, and ? shows them all.
  const [keysOpen, setKeysOpen] = useState(false);
  const nudge = (dx: number, dy: number, on: Pick[] = panelPicks) => {
    if (!on.length) return;
    const next = byHand(on);
    setFaces(next.faces);
    setStrings(next.strings);
    setLoose(next.loose.map((p) => (next.ids.includes(p.id) ? { ...p, x: cm(p.x + dx), y: cm(p.y + dy) } : p)));
    setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...picks.filter((p) => p.kind === "label")]);
    changed();
  };
  /** Every panel on the design, as picks. */
  const everyPanel = (): Pick[] => [
    ...loose.map((p): Pick => ({ kind: "loose", id: p.id })),
    ...faces.flatMap((fc) =>
      panelPlaces(fc, size)
        .filter((pl) => !fc.off.includes(pl.index))
        .map((pl): Pick => ({ kind: "grid", face: fc.id, index: pl.index })),
    ),
  ];
  const pickEveryPanel = () => setPicks(everyPanel());
  // The keyboard: Delete or Backspace takes out whatever is picked, and Escape picks nothing. Not while typing in a box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el &&
        (el.tagName === "TEXTAREA" ||
          el.isContentEditable ||
          (el.tagName === "INPUT" && !["range", "checkbox", "radio", "button", "submit"].includes((el as HTMLInputElement).type)));
      // An open comment with nothing being typed into it: Delete removes it.
      if (e.key === "Delete" && thread && "id" in thread && !words && talking !== "sending") {
        e.preventDefault();
        void say({ do: "remove", id: thread.id });
        return;
      }
      if (typing) return;
      const command = e.ctrlKey || e.metaKey;
      if (command && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (command && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (command && ["c", "x"].includes(e.key.toLowerCase())) {
        // Not while words on the page are selected: that copy is the browser's.
        if (window.getSelection()?.toString() || !copyPicked()) return;
        e.preventDefault();
        if (e.key.toLowerCase() === "x") removePicked();
      } else if (command && e.key.toLowerCase() === "v") {
        if (!copied.current) return;
        e.preventDefault();
        paste();
      } else if (command && e.key.toLowerCase() === "a") {
        e.preventDefault();
        pickTool("select");
        pickEveryPanel();
      } else if (e.key.startsWith("Arrow") && panelPicks.length && !command) {
        e.preventDefault();
        const step = e.shiftKey ? 0.5 : 0.05;
        nudge(
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0,
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0,
        );
      } else if (!command && !e.altKey && TOOL_KEYS[e.key.toLowerCase()]) {
        e.preventDefault();
        const to = TOOL_KEYS[e.key.toLowerCase()];
        if (to === "panel") {
          pickTool("panel");
          setFanOpen(true);
        } else pickTool(to);
      } else if (!command && e.key === "?") {
        e.preventDefault();
        setKeysOpen(!keysOpen);
      } else if (!command && e.key.toLowerCase() === "q" && !costsHidden) {
        showSide("quote");
      } else if (!command && e.key.toLowerCase() === "d") {
        showSide("designer");
      } else if ((e.key === "Delete" || e.key === "Backspace") && kitPick !== null && tool === "select") {
        e.preventDefault();
        removeKit(kitPick);
      } else if ((e.key === "Delete" || e.key === "Backspace") && picks.length) {
        e.preventDefault();
        removePicked();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected && faces.some((f) => f.id === selected)) {
        e.preventDefault();
        removeFace(selected);
      } else if (e.key === "Escape") {
        setKeysOpen(false);
        setKitPick(null);
        setPicks([]);
        setTracing([]);
        setThread(null);
        openMenu(false);
        setRuling(null);
        setChecking(null);
        setFanOpen(false);
        setPeek(false);
        if (tool === "string") setTool("select");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** What is under a point: a label first, then a panel placed by hand, then one in a row. */
  const hitAt = (p: Point): { pick: Pick; face: string | null; empty?: boolean } | null => {
    const label = [...labels].reverse().find((l) => Math.hypot(l.x - p.x, l.y - p.y) < 9 * u * scale);
    if (label) return { pick: { kind: "label", id: label.id }, face: null };
    const hand = [...loose].reverse().find((panel) => inside(p, [...looseCorners(panel, size)]));
    if (hand) return { pick: { kind: "loose", id: hand.id }, face: null };
    for (const f of [...faces].reverse()) {
      if (!inside(p, f.points)) continue;
      const place = panelPlaces(f, size).find((panel) => inside(p, [...panel.corners]));
      if (place) return { pick: { kind: "grid", face: f.id, index: place.index }, face: f.id, empty: f.off.includes(place.index) };
    }
    return null;
  };

  /**
   * The array a panel belongs to: it and every panel that touches it, or as good as (`ARRAY_GAP`), and so on outwards.
   * With where the small round that picks them all goes (just off the array's top right corner) and the box they fill.
   */
  const placedPanels = () => [
    ...loose.map((panel) => ({ pick: { kind: "loose", id: panel.id } as Pick, corners: looseCorners(panel, size) })),
    ...faces.flatMap((f) =>
      panelPlaces(f, size)
        .filter((place) => !f.off.includes(place.index))
        .map((place) => ({ pick: { kind: "grid", face: f.id, index: place.index } as Pick, corners: place.corners })),
    ),
  ];
  /** The straight line of joined panels a panel sits in: its column or its row, the longer (`lineOf`). */
  const lineOfPick = (start: Pick): Pick[] | null => {
    const all = placedPanels();
    const first = all.findIndex((x) => same(x.pick, start));
    if (first < 0) return null;
    const line = lineOf(
      all.map((x) => x.corners),
      first,
      ARRAY_GAP,
    );
    return line ? line.map((i) => all[i].pick) : null;
  };
  const arrayOf = (start: Pick): NonNullable<typeof arrayHint> | null => {
    const all = placedPanels();
    const first = all.findIndex((x) => same(x.pick, start));
    if (first < 0) return null;
    const inGroup = new Set([first]);
    const queue = [first];
    while (queue.length) {
      const i = queue.pop()!;
      for (let j = 0; j < all.length; j++)
        if (!inGroup.has(j) && panelGap(all[i].corners, all[j].corners) <= ARRAY_GAP) {
          inGroup.add(j);
          queue.push(j);
        }
    }
    if (inGroup.size < 2) return null;
    const group = [...inGroup].map((i) => all[i]);
    const xs = group.flatMap((g) => g.corners.map((c) => c.x));
    const ys = group.flatMap((g) => g.corners.map((c) => c.y));
    const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return {
      picks: group.map((g) => g.pick),
      keys: group.map((g) => keyOf(g.pick)),
      // Just off the array's own top right panel corner (Martin: off the box round a turned array, it sat well away from it).
      at: (() => {
        const corner = group.flatMap((g) => g.corners).reduce((best, c) => (c.x - c.y > best.x - best.y ? c : best));
        return { x: corner.x + 4 * u * scale, y: corner.y - 4 * u * scale };
      })(),
      box,
    };
  };
  /** Whether a press here is on the small round that picks the whole array. */
  const onArrayHint = (p: Point) => arrayHint !== null && Math.hypot(p.x - arrayHint.at.x, p.y - arrayHint.at.y) < 8 * u * scale;

  // Where the loupe goes for a finger at this pointer event, or null when it isn't a finger or nothing is held.
  const loupeFor = (e: React.PointerEvent): typeof loupe => {
    if (e.pointerType !== "touch" || !press.current || press.current.mode === "pan") return null;
    const box = svg.current?.getBoundingClientRect();
    if (!box || !box.width) return null;
    const fx = (e.clientX - box.left) / box.width;
    const fy = (e.clientY - box.top) / box.height;
    // In the picture's own units (its viewBox), not metres: the loupe draws the picture itself, magnified.
    const at = { x: view.x + fx * view.w, y: view.y + fy * view.h };
    return { at, left: fx > 0.5 && fy < 0.5, per: view.w / box.width };
  };
  const onPointerDown = (e: React.PointerEvent) => {
    // The right button opens the tool menu (onContextMenu); it presses nothing.
    if (e.button === 2) return;
    setToolMenu(null);
    // A press puts the string check away: it would sit over what is being dragged.
    setHover(null);
    // Working on the picture takes the keyboard with it: a slider or button used a moment ago lets go of it.
    const focused = document.activeElement as HTMLElement | null;
    if (focused && focused !== document.body && focused.tagName !== "TEXTAREA") focused.blur();
    const p = pointAt(e);
    if (!p) return;
    if (tool === "pan") {
      svg.current?.setPointerCapture(e.pointerId);
      press.current = { mode: "pan", x: e.clientX, y: e.clientY, from: keptView };
      return;
    }
    // A speech bubble opens its thread, whichever tool is on. The bubble is drawn up and to the right of the spot
    // it is pinned to, so the click is tested against the bubble itself as well as its point.
    const bubble = [...comments]
      .reverse()
      .find(
        (c) =>
          Math.hypot(c.x - p.x, c.y - p.y) < 5 * u * scale ||
          (Math.abs(p.x - (c.x + 3.5 * u * scale)) < 11 * u * scale && Math.abs(p.y - (c.y - 12 * u * scale)) < 9 * u * scale),
      );
    if (bubble && tool !== "trace") {
      setWords("");
      setTalking("idle");
      setPicks([]);
      return setThread({ id: bubble.id });
    }
    if ((tool === "select" || tool === "panel") && arrayHint && onArrayHint(p)) {
      // The small round beside an array: every panel in it is picked, with the arrow, ready to move or turn together.
      setPicks(arrayHint.picks);
      setArrayHint(null);
      setGhosts([]);
      setOnPanel(false);
      return setTool("select");
    }
    // A press anywhere else puts down the kit picked; pressing kit picks it (its bar shows over it) as well as dragging it.
    setKitPick(null);
    if (tool === "select" && runs.length) {
      // The gold line to the switchboard (26 Nov 2026, Martin: "pull the gold line to change its route"): a press on
      // it puts a bend in there and drags it; a press on a bend drags it; a double click on a bend takes it away.
      const reach = 7 * u * scale;
      for (const run of runs) {
        const hit = hitRun(run, p, reach);
        if (!hit) continue;
        const route = fitted[run.index]?.route ?? [];
        if (hit.kind === "bend" && e.detail >= 2) {
          setFitted((list) =>
            list.map((spec, i) => (i === run.index ? { ...spec, route: (spec.route ?? []).filter((_, k) => k !== hit.bend) } : spec)),
          );
          changed();
          return;
        }
        svg.current?.setPointerCapture(e.pointerId);
        setPicks([]);
        setKitPick(run.index);
        const bend = hit.kind === "bend" ? hit.bend : hit.insertAt;
        if (hit.kind === "line") {
          const next = [...route.slice(0, bend), { x: cm(p.x), y: cm(p.y) }, ...route.slice(bend)];
          setFitted((list) => list.map((spec, i) => (i === run.index ? { ...spec, route: next } : spec)));
          changed();
        }
        press.current = { mode: "bend", n: run.index, bend };
        return;
      }
    }
    if (tool === "select" && msb && msbAt(p)) {
      // The main switchboard: press it and drag it to the wall it is on.
      svg.current?.setPointerCapture(e.pointerId);
      setPicks([]);
      setKitPick("msb");
      press.current = { mode: "msb", dx: p.x - msb.x, dy: p.y - msb.y };
      return;
    }
    if (tool === "select" && charger && chargerAt(p)) {
      // The EV charger: press it and drag it to the wall it will be mounted on.
      svg.current?.setPointerCapture(e.pointerId);
      setPicks([]);
      setKitPick("charger");
      press.current = { mode: "charger", dx: p.x - charger.x, dy: p.y - charger.y };
      return;
    }
    const grabbed = tool === "select" ? kitAt(p) : null;
    if (grabbed !== null) {
      // The battery or an inverter: press it and drag it to the wall it will go on.
      svg.current?.setPointerCapture(e.pointerId);
      setPicks([]);
      setKit(null);
      setKitPick(grabbed);
      const at = grabbed === "battery" ? (battery as DesignBattery) : inverterSpot(fitted[grabbed], grabbed, spot.lat);
      press.current =
        grabbed === "battery"
          ? { mode: "battery", dx: p.x - at.x, dy: p.y - at.y }
          : { mode: "inverter", n: grabbed, dx: p.x - at.x, dy: p.y - at.y };
      return;
    }
    const growing = growFrame ? growAt(p) : null;
    if (growing && growFrame) {
      // A + handle on the picked array's side: dragging it adds rows or columns there, or takes them away.
      svg.current?.setPointerCapture(e.pointerId);
      setGhosts([]);
      press.current = {
        mode: "grow",
        side: growing.side,
        from: p,
        base: growGroup,
        frame: growFrame,
        seed: newId("p"),
        ids: new Set(growGroup.map((panel) => panel.id)),
        n: 0,
      };
      return;
    }
    if (spinGroup && Math.hypot(p.x - spinGroup.turn.x, p.y - spinGroup.turn.y) < 10 * u * scale) {
      // The group's turn handle: every picked panel swings round the middle of the group as the pointer goes round it.
      // Any that were in a row come out of it first.
      svg.current?.setPointerCapture(e.pointerId);
      const next = byHand(panelPicks);
      setFaces(next.faces);
      setLoose(next.loose);
      setStrings(next.strings);
      setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...picks.filter((x) => x.kind === "label")]);
      setGhosts([]);
      press.current = {
        mode: "spin",
        centre: spinGroup.centre,
        from: bearing(p, spinGroup.centre),
        starts: Object.fromEntries(next.loose.filter((x) => next.ids.includes(x.id)).map((x) => [x.id, x])),
      };
      return;
    }
    if (tool === "panel" && grip && Math.hypot(p.x - grip.turn.x, p.y - grip.turn.y) < 8 * u * scale) {
      // The single panel's turn handle, while still adding panels.
      const pick = panelPicks[0];
      if (pick.kind === "loose") {
        svg.current?.setPointerCapture(e.pointerId);
        setGhosts([]);
        press.current = { mode: "turn", id: pick.id, centre: { x: grip.panel.x, y: grip.panel.y } };
        return;
      }
    }
    if (tool === "rule") {
      // A click on a guide line that is there takes it away; otherwise the first click starts one and the second ends it.
      const near = (g: GuideLine) => {
        const dx = g.b.x - g.a.x;
        const dy = g.b.y - g.a.y;
        const t = Math.max(0, Math.min(1, ((p.x - g.a.x) * dx + (p.y - g.a.y) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(p.x - (g.a.x + t * dx), p.y - (g.a.y + t * dy)) < 4 * u * scale;
      };
      const there = ruling ? undefined : rules.find(near);
      if (there) {
        setRules(rules.filter((g) => g !== there));
        return changed();
      }
      if (!ruling) return setRuling({ a: p, b: p });
      if (Math.hypot(p.x - ruling.a.x, p.y - ruling.a.y) >= 0.2) {
        setRules([...rules, { id: newId("r"), a: ruling.a, b: p }]);
        changed();
      }
      return setRuling(null);
    }
    if (tool === "trace") {
      // Clicking back on the first corner closes the face.
      const [fx, fy] = tracing[0] ? px(tracing[0]) : [0, 0];
      const [cx, cy] = px(p);
      if (tracing.length >= 3 && Math.hypot(cx - fx, cy - fy) < 8 * u) return finish(tracing);
      return setTracing([...tracing, p]);
    }
    // Adding panels, a press on a panel that is there is the arrow's: it picks the panel and drags it, as Select would.
    const onOne = tool === "panel" ? hitAt(p) : null;
    // With a finger, a panel standing on its own is the start of a row (25 Nov 2026, Martin, from his iPhone: it "isn't
    // allowing to pivot as you add panels like in desktop"): with no hover there is no outline to press, so a panel is
    // tapped down first and the row dragged out of it after; that drag pivots and adds as one from the open does. It is
    // taken up and laid again with the row, so off any string it was on it must not be.
    const loneByFinger =
      e.pointerType === "touch" && onOne && !onOne.empty && onOne.pick.kind === "loose" && !arrayOf(onOne.pick)
        ? loose.find((x) => onOne.pick.kind === "loose" && x.id === onOne.pick.id && !strings.some((st) => st.panels.includes(`l:${x.id}`)))
        : undefined;
    if (tool === "panel" && loneByFinger) {
      svg.current?.setPointerCapture(e.pointerId);
      setLoose(loose.filter((x) => x.id !== loneByFinger.id));
      setPicks([]);
      press.current = {
        mode: "array",
        anchor: { ...loneByFinger, id: "ghost" },
        free: true,
        pivot: null,
        touch: true,
        replaces: loneByFinger.id,
      };
      setLaying(true);
      return setGhosts([{ ...loneByFinger, id: "ghost" }]);
    }
    if (tool === "panel" && !(onOne && !onOne.empty && onOne.pick.kind !== "label")) {
      // The press starts where the outline was: beside the panel under the pointer, or under the pointer itself. Letting go
      // places it; dragging first pulls it out into a row, and up or down into more rows (see `arrayFrom`).
      const shown = ghostAt(p);
      if (!shown) return;
      svg.current?.setPointerCapture(e.pointerId);
      // Put down in the open (not beside a panel), pulled sideways it adds panels and pulled any other way it pivots
      // (`pivotDrag`); on a traced face it starts out facing the way the face runs. Beside a panel it only adds.
      const free = shown.x === p.x && shown.y === p.y;
      press.current = { mode: "array", anchor: shown, free, pivot: null, touch: e.pointerType === "touch" };
      setLaying(true);
      return setGhosts([shown]);
    }
    if (tool === "label") {
      const label: DesignLabel = {
        id: newId("n"),
        x: p.x,
        y: p.y,
        kind: labelKind,
        text: labelKind === "Note" ? labelText.trim().slice(0, 80) : "",
      };
      setLabels([...labels, label]);
      setPicks([{ kind: "label", id: label.id }]);
      setTool("select");
      return changed();
    }
    if (tool === "comment") {
      setWords("");
      setTalking("idle");
      return setThread({ at: p });
    }
    if (tool === "erase") {
      // A click erases what is under it; holding and dragging goes on erasing, and the whole drag is one step to undo.
      svg.current?.setPointerCapture(e.pointerId);
      press.current = { mode: "erase" };
      return eraseAt(p);
    }
    const hit = hitAt(p);
    if (tool === "string") {
      // A click off the panels is done stringing: the strings box closes and Select is back.
      if (!hit || hit.empty) return pickTool("select");
      if (hit.pick.kind === "label") return;
      const key = keyOf(hit.pick);
      const id = wiring && strings.some((s) => s.id === wiring) ? wiring : newId("s");
      const others = strings.map((s) => (s.id === id ? s : { ...s, panels: s.panels.filter((k) => k !== key) }));
      const mine: PanelString = others.find((s) => s.id === id) ?? { id, panels: [], ...freeInput() };
      // A panel not yet on this string joins it at once. One already on it comes off when the press ends as a plain
      // click; if the press turns into a drag, it is where the drag carries on from.
      const had = mine.panels.includes(key);
      const panels = had ? mine.panels : [...mine.panels, key];
      setStrings([...others.filter((s) => s.id !== id && s.panels.length), { ...mine, panels }].sort((a, b) => a.id.localeCompare(b.id)));
      setWiring(id);
      svg.current?.setPointerCapture(e.pointerId);
      press.current = { mode: "wire", id, first: key, had, dragged: false };
      return changed();
    }
    // The select tool.
    svg.current?.setPointerCapture(e.pointerId);
    if (grip && Math.hypot(p.x - grip.turn.x, p.y - grip.turn.y) < 8 * u * scale) {
      // The turn handle: the panel follows the pointer round its middle. One in a row comes out of the row first.
      const pick = panelPicks[0];
      let id = pick.kind === "loose" ? pick.id : null;
      if (pick.kind === "grid") {
        const next = byHand([pick]);
        setFaces(next.faces);
        setLoose(next.loose);
        setStrings(next.strings);
        id = next.ids[0] ?? null;
        if (id) setPicks([{ kind: "loose", id }]);
      }
      if (id) press.current = { mode: "turn", id, centre: { x: grip.panel.x, y: grip.panel.y } };
      return;
    }
    // Just past a panel's edge, the next panel's outline is showing: a press puts it down (a drag pulls out a row).
    const edge = !hit || hit.empty ? edgeGhostAt(p) : null;
    if (edge) {
      press.current = { mode: "array", anchor: edge };
      return setGhosts([edge]);
    }
    if (hit?.empty) {
      // An empty place in a row is empty roof: a click there picks the face, as a click beside the panels would.
      setSelected(hit.face);
      setPicks([]);
      return;
    }
    if (hit) {
      if (hit.face) setSelected(hit.face);
      if (e.shiftKey) return setPicks(isPicked(hit.pick) ? picks.filter((x) => !same(x, hit.pick)) : [...picks, hit.pick]);
      // Pressing something picked keeps the whole group, ready to drag; pressing anything else picks just that.
      const group = isPicked(hit.pick) ? picks : [hit.pick];
      setPicks(group);
      press.current = { mode: "move", at: p, picks: group, starts: null };
      return;
    }
    const on = [...faces].reverse().find((f) => inside(p, f.points));
    press.current = { mode: "band", at: p, face: on?.id ?? null, add: e.shiftKey, moved: false };
  };

  /** The picked array grown (or cut back) to `n` rows or columns on the side whose + is held. */
  const growTo = (held: Extract<NonNullable<typeof press.current>, { mode: "grow" }>, n: number) => {
    if (n === held.n) return;
    held.n = n;
    const was = held.ids;
    // Never onto a panel that stands outside the group.
    const others = standingAll(
      faces,
      loose.filter((panel) => !was.has(panel.id)),
    );
    const next = growArray(held.base, held.frame, held.side, n, held.seed).filter(
      (panel) => was.has(panel.id) || !others.some((o) => Math.hypot(o.x - panel.x, o.y - panel.y) < 0.4),
    );
    held.ids = new Set([...was, ...next.map((panel) => panel.id)]);
    const mine = held.ids;
    setLoose((all) => [...all.filter((panel) => !mine.has(panel.id)), ...next]);
    setPicks(next.map((panel): Pick => ({ kind: "loose", id: panel.id })));
    changed();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    pointer.current = pointAt(e);
    const held = press.current;
    if (!held) {
      const under = pointer.current ? hitAt(pointer.current) : null;
      const key = under && !under.empty && under.pick.kind !== "label" ? keyOf(under.pick) : null;
      const over = key ? (strings.find((x) => x.panels.includes(key))?.id ?? null) : null;
      if (over !== hover) setHover(over);
      if (tool === "select" || tool === "panel") {
        // Over a panel in an array, a small round appears beside the array to pick all of it. It stays while the pointer
        // is on the array or on its way to the round, and isn't offered for an array that is already all picked.
        const at = pointer.current;
        if (key && under && !arrayHint?.keys.includes(key)) {
          const found = arrayOf(under.pick);
          setArrayHint(found && !found.picks.every(isPicked) ? found : null);
        } else if (!key && arrayHint && at) {
          const reach = 16 * u * scale;
          const [x1, y1, x2, y2] = arrayHint.box;
          if (at.x < x1 - reach || at.x > x2 + reach || at.y < y1 - reach || at.y > y2 + reach) setArrayHint(null);
        }
        if ((tool === "panel" && key !== null) !== onPanel) setOnPanel(tool === "panel" && key !== null);
      } else if (arrayHint) setArrayHint(null);
      const on = pointer.current && tool === "select" ? kitAt(pointer.current) : null;
      if (on !== kit) setKit(on);
      // A guide line being drawn reaches to the pointer.
      if (tool === "rule" && ruling && pointer.current) setRuling({ a: ruling.a, b: pointer.current });
      // Placing panels: the outline of the one a click would put down follows the pointer.
      if (tool === "panel") {
        // Over a panel that is there (or the round beside its array) the arrow has taken over: no outline.
        const p = pointAt(e);
        const next = p && !key && !onArrayHint(p) && !growAt(p) ? ghostAt(p) : null;
        setGhosts(next ? [next] : []);
      }
      // Selecting, the next panel shows itself just past a panel's edge (not over a panel, the round, the kit or a handle).
      if (tool === "select") {
        const p = pointer.current;
        const handle =
          p &&
          ((grip && Math.hypot(p.x - grip.turn.x, p.y - grip.turn.y) < 8 * u * scale) ||
            (spinGroup && Math.hypot(p.x - spinGroup.turn.x, p.y - spinGroup.turn.y) < 10 * u * scale) ||
            growAt(p) !== null);
        // Over empty roof, or an empty place in a traced face's rows (8 Nov 2026: inside a face it never showed).
        const next = p && (!under || under.empty) && !on && !handle && !onArrayHint(p) ? edgeGhostAt(p) : null;
        if (next || ghosts.length) setGhosts(next ? [next] : []);
      }
      return;
    }
    if (held.mode === "array") {
      const p = pointAt(e);
      if (!p) return;
      // The row being drawn clicks into place against the panels or roof edge near it (`placeShift`); Alt places it freely.
      let anchor = held.anchor;
      if (held.free) {
        // Pulled sideways, the way the panel faces, it adds panels as it lies; pulled any other way it pivots to the pointer.
        const turned = pivotDrag(
          anchor,
          p,
          planSize(anchor, size).w + size.gap,
          held.pivot ?? null,
          e.altKey ? [] : squareAngles,
          held.touch ? TOUCH_PIVOT : undefined,
        );
        held.pivot = turned.state;
        anchor = { ...anchor, angle: turned.angle };
      }
      const drawn = arrayFrom(anchor, p, held.free ? "across" : "either");
      const shift = e.altKey ? null : placeShift(drawn, standingAll(faces, loose), faces, rules, size);
      let shown = shift ? drawn.map((g) => ({ ...g, x: cm(g.x + shift.x), y: cm(g.y + shift.y) })) : drawn;
      // Squared to the roof edge it is near as it is drawn, so letting go changes nothing (it used to turn on release).
      const settle = !e.altKey && shown.length && !joinedToOthers(shown) ? settleToEdges(shown, roofEdges, size) : null;
      if (settle) shown = applySettle(shown, settle);
      setGhosts(shown);
      return;
    }
    if (held.mode === "grow") {
      const p = pointAt(e);
      if (!p) return;
      if (Math.hypot(p.x - held.from.x, p.y - held.from.y) >= 4 * u * scale) held.dragged = true;
      return growTo(held, growCount(held.frame, held.side, held.from, p));
    }
    if (held.mode === "bend") {
      const p = pointAt(e);
      if (!p) return;
      setFitted((list) =>
        list.map((spec, i) =>
          i === held.n ? { ...spec, route: (spec.route ?? []).map((q, k) => (k === held.bend ? { x: cm(p.x), y: cm(p.y) } : q)) } : spec,
        ),
      );
      return changed();
    }
    if (held.mode === "msb") {
      const p = pointAt(e);
      if (!p) return;
      setMsb({ x: cm(p.x - held.dx), y: cm(p.y - held.dy) });
      return changed();
    }
    if (held.mode === "battery") {
      const p = pointAt(e);
      if (!p) return;
      setBattery((b) => (b ? { ...b, x: cm(p.x - held.dx), y: cm(p.y - held.dy) } : b));
      return changed();
    }
    if (held.mode === "charger") {
      const p = pointAt(e);
      if (!p) return;
      setCharger((c) => (c ? { ...c, x: cm(p.x - held.dx), y: cm(p.y - held.dy) } : c));
      return changed();
    }
    if (held.mode === "erase") {
      if (pointer.current) eraseAt(pointer.current);
      return;
    }
    if (held.mode === "inverter") {
      const p = pointAt(e);
      if (!p) return;
      setFitted((list) => list.map((spec, i) => (i === held.n ? { ...spec, x: cm(p.x - held.dx), y: cm(p.y - held.dy) } : spec)));
      return changed();
    }
    if (held.mode === "wire") {
      // Each panel the pointer comes onto joins the end of the string, leaving any other string it was on: the
      // path of the drag is the path of the wiring, round corners and from row to row.
      const p = pointAt(e);
      const under = p ? hitAt(p) : null;
      if (!under || under.empty || under.pick.kind === "label") return;
      const key = keyOf(under.pick);
      if (key !== held.first) held.dragged = true;
      // Worked out from the strings as they stand when this is applied, not as they were when the page last drew: the
      // pointer can cross two panels between one drawing and the next.
      setStrings((all) => {
        const mine = all.find((x) => x.id === held.id);
        if (!mine || mine.panels.includes(key)) return all;
        return all
          .map((x) => (x.id === held.id ? { ...x, panels: [...x.panels, key] } : { ...x, panels: x.panels.filter((k) => k !== key) }))
          .filter((x) => x.panels.length);
      });
      return changed();
    }
    if (held.mode === "spin") {
      const p = pointAt(e);
      if (!p) return;
      const now = bearing(p, held.centre);
      const by = now - held.from;
      const a = (by * Math.PI) / 180;
      setLoose((all) =>
        all.map((panel) => {
          const start = held.starts[panel.id];
          if (!start) return panel;
          const dx = start.x - held.centre.x;
          const dy = start.y - held.centre.y;
          return {
            ...panel,
            x: cm(held.centre.x + dx * Math.cos(a) - dy * Math.sin(a)),
            y: cm(held.centre.y + dx * Math.sin(a) + dy * Math.cos(a)),
            angle: full(Math.round(start.angle + by)),
          };
        }),
      );
      setSpinAt(now);
      return changed();
    }
    if (held.mode === "turn") {
      const p = pointAt(e);
      if (!p) return;
      // The handle sits beyond the panel's top edge, so the panel's long side points at the pointer.
      const angle = full(Math.round((Math.atan2(p.x - held.centre.x, -(p.y - held.centre.y)) * 180) / Math.PI));
      setLoose((all) => all.map((panel) => (panel.id === held.id ? { ...panel, angle } : panel)));
      return changed();
    }
    if (held.mode === "pan") {
      const box = svg.current?.getBoundingClientRect();
      if (!box) return;
      const dx = ((e.clientX - held.x) / box.width) * held.from.w;
      // Both by the width: widened, the picture shows less of the photo's height than it is tall.
      const dy = ((e.clientY - held.y) / box.width) * held.from.w;
      return setView({
        ...held.from,
        x: within(held.from.x - dx, held.from.w, ROOF_IMAGE.width, reach),
        y: within(held.from.y - dy, held.from.h, ROOF_IMAGE.height, reach),
      });
    }
    const p = pointAt(e);
    if (!p) return;
    // A press only becomes a drag once it has gone a little way: a click shouldn't nudge anything.
    const far = Math.hypot(p.x - held.at.x, p.y - held.at.y) >= 4 * u * scale;
    if (held.mode === "band") {
      if (!held.moved && !far) return;
      held.moved = true;
      return setBand({ a: held.at, b: p });
    }
    if (!held.starts) {
      if (!far) return;
      // The drag begins: every picked panel becomes one placed by hand, and where each thing started is remembered.
      const next = byHand(held.picks);
      const labelIds = held.picks.filter((x) => x.kind === "label").map((x) => (x as { id: string }).id);
      held.starts = Object.fromEntries([
        ...next.loose.filter((x) => next.ids.includes(x.id)).map((x) => [`l:${x.id}`, { x: x.x, y: x.y, angle: x.angle }]),
        ...labels.filter((l) => labelIds.includes(l.id)).map((l) => [`n:${l.id}`, { x: l.x, y: l.y }]),
      ]);
      setFaces(next.faces);
      setLoose(next.loose);
      setStrings(next.strings);
      setPicks([...next.ids.map((id): Pick => ({ kind: "loose", id })), ...labelIds.map((id): Pick => ({ kind: "label", id }))]);
      // What stays put, for the moved panels to click against.
      held.others = standingAll(
        next.faces,
        next.loose.filter((x) => !next.ids.includes(x.id)),
      );
    }
    const starts = held.starts ?? {};
    let dx = p.x - held.at.x;
    let dy = p.y - held.at.y;
    // Moved panels click into place against the panels or roof edge they come near (`placeShift`); Alt moves them freely.
    const going = loose
      .filter((panel) => starts[`l:${panel.id}`])
      .map((panel) => {
        const start = starts[`l:${panel.id}`];
        // Each move starts from the angle the panel had when picked up, so a turn shown near an edge is undone on leaving it.
        return { ...panel, x: start.x + dx, y: start.y + dy, angle: start.angle ?? panel.angle };
      });
    const shift = e.altKey || !going.length ? null : placeShift(going, held.others ?? [], faces, rules, size);
    if (shift) {
      dx += shift.x;
      dy += shift.y;
    }
    const moved = <T extends { id: string; x: number; y: number }>(prefix: string, item: T): T => {
      const start = starts[`${prefix}:${item.id}`];
      return start ? { ...item, x: cm(start.x + dx), y: cm(start.y + dy) } : item;
    };
    // Squared to the roof edge they are near while still held, so letting go changes nothing (21 Nov 2026, Martin:
    // "releasing the mouse clicker can force a slight pivot leaving the array crooked").
    let placedNow = going.map((panel) => ({ ...panel, x: cm(panel.x + (shift?.x ?? 0)), y: cm(panel.y + (shift?.y ?? 0)) }));
    const settle = !e.altKey && placedNow.length && !joinedToOthers(placedNow) ? settleToEdges(placedNow, roofEdges, size) : null;
    if (settle) placedNow = applySettle(placedNow, settle);
    const now = new Map(placedNow.map((panel) => [panel.id, panel]));
    setLoose((all) => all.map((panel) => now.get(panel.id) ?? panel));
    setLabels((all) => all.map((label) => moved("n", label)));
    changed();
  };

  // The edges panels settle against when let go (as Primero's, `settleToEdges`): every traced face's sides and every
  // guide line, each at the wind clearance (or the face's own setback when larger).
  const wind = clearanceFor(MOUNT_STANDOFF);
  const roofEdges: RoofEdge[] = [
    ...faces.flatMap((face) =>
      face.points.map((a, i) => ({
        a,
        b: face.points[(i + 1) % face.points.length],
        setback: Math.max(face.setback, wind),
        face: face.points,
        rows: face.angle,
      })),
    ),
    ...rules.map((g) => ({ a: g.a, b: g.b, setback: wind })),
  ];
  // What a row dragged out in the open clicks square to: the panels standing, each traced face's rows and sides, each guide line.
  const squareAngles = [
    ...standingAll(faces, loose).map((panel) => panel.angle),
    ...roofEdges.flatMap((edge) => [
      (Math.atan2(edge.b.y - edge.a.y, edge.b.x - edge.a.x) * 180) / Math.PI,
      ...(edge.rows === undefined ? [] : [edge.rows]),
    ]),
  ];
  /** Whether any of these panels sits against a panel outside them: a group joined to others stays where it joined. */
  const joinedToOthers = (group: readonly LoosePanel[]) => {
    const ids = new Set(group.map((p) => p.id));
    const others = [
      ...loose.filter((o) => !ids.has(o.id)),
      ...faces.flatMap((fc) =>
        panelPlaces(fc, size)
          .filter((pl) => !fc.off.includes(pl.index))
          .map((pl) => freed(fc, pl, "x")),
      ),
    ];
    return group.some((p) => others.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < size.long + 0.1));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const held = press.current;
    press.current = null;
    setLaying(false);
    svg.current?.releasePointerCapture(e.pointerId);
    // The drag is over: whatever it changed becomes one step to undo.
    setSettled((n) => n + 1);
    if (held?.mode === "spin") return setSpinAt(0);
    if (held?.mode === "grow") {
      // A plain press on a + (21 Nov 2026, Martin: "the + icons… dont do anything"): one more row or column there.
      if (!held.dragged) return growTo(held, 1);
      // Panels taken away come off any string they were on.
      const here = new Set(loose.map((panel) => `l:${panel.id}`));
      if (strings.some((x) => x.panels.some((k) => k.startsWith("l:") && !here.has(k))))
        setStrings(
          strings.map((x) => ({ ...x, panels: x.panels.filter((k) => !k.startsWith("l:") || here.has(k)) })).filter((x) => x.panels.length),
        );
      return;
    }
    if (held?.mode === "wire") {
      if (held.dragged) tips.nudge("strung-by-hand");
      // A plain click on a panel that was already on the string takes it off.
      if (held.had && !held.dragged)
        setStrings(
          strings
            .map((x) => (x.id === held.id ? { ...x, panels: x.panels.filter((k) => k !== held.first) } : x))
            .filter((x) => x.panels.length),
        );
      return;
    }
    if (held?.mode === "array") {
      // Everything outlined is placed, and picked, so the whole array can be nudged or turned straight away.
      let placed = ghosts.map((g) => ({ ...bare(g), id: newId("p") }));
      if (placed.length) {
        // Laid in the open, it settles square against the roof's edges; one joined onto other panels stays where it joined.
        const settle = !e.altKey && !joinedToOthers(placed) ? settleToEdges(placed, roofEdges, size) : null;
        if (settle) placed = applySettle(placed, settle);
        setLoose([...loose, ...placed]);
        setPicks(placed.map((g): Pick => ({ kind: "loose", id: g.id })));
        changed();
        // Add a panel stays on, to go on adding (3 Nov 2026, Martin: "I still want to be able to add panels"); the
        // array just laid stays picked, with its tilt offered, and the arrow over a panel still picks and moves it.
        if (placed.length > 1) setTiltPop(placed.map((g) => g.id));
        else tips.nudge("one-panel-added");
      }
      return setGhosts([]);
    }
    if (held?.mode === "move" && held.starts && Object.keys(held.starts).length === 1) tips.nudge("one-panel-moved");
    if (held?.mode === "move" && held.starts && !e.altKey) {
      // Panels moved by hand settle square against the nearest roof edge or guide line, unless they joined other panels.
      const starts = held.starts;
      const group = loose.filter((p) => starts[`l:${p.id}`]);
      if (group.length && joinedToOthers(group)) {
        // Joined to other panels, each faces the way the panel it joined does (as Primero's: one array, one direction).
        const ids = new Set(group.map((p) => p.id));
        const others = [
          ...loose.filter((o) => !ids.has(o.id)),
          ...faces.flatMap((fc) =>
            panelPlaces(fc, size)
              .filter((pl) => !fc.off.includes(pl.index))
              .map((pl) => freed(fc, pl, "x")),
          ),
        ];
        const turnedTo = new Map(
          group.map((p) => {
            const near = others
              .map((o) => ({ o, d: Math.hypot(o.x - p.x, o.y - p.y) }))
              .filter((n) => n.d < size.long + 0.1)
              .sort((x, y) => x.d - y.d)[0]?.o;
            const like = near ? facingLike(p, panelFacing(near)) : null;
            return [p.id, like ? { ...p, angle: like.angle, across: like.across || undefined } : p];
          }),
        );
        setLoose(loose.map((p) => turnedTo.get(p.id) ?? p));
        return;
      }
      const settle = group.length ? settleToEdges(group, roofEdges, size) : null;
      if (settle) {
        const moved = new Map(applySettle(group, settle).map((p) => [p.id, p]));
        setLoose(loose.map((p) => moved.get(p.id) ?? p));
      }
      return;
    }
    if (held?.mode !== "band") return;
    if (!held.moved || !band) {
      // A plain click off everything: the face under it is the one to work on, and nothing is picked.
      setSelected(held.face);
      if (!held.add) setPicks([]);
      return setBand(null);
    }
    // Everything whose middle is inside the box is picked.
    const [x1, x2] = [Math.min(band.a.x, band.b.x), Math.max(band.a.x, band.b.x)];
    const [y1, y2] = [Math.min(band.a.y, band.b.y), Math.max(band.a.y, band.b.y)];
    const within = (c: Point) => c.x >= x1 && c.x <= x2 && c.y >= y1 && c.y <= y2;
    const caught: Pick[] = [
      ...faces.flatMap((f) =>
        panelPlaces(f, size)
          .filter((place) => !f.off.includes(place.index) && within(middle(place.corners)))
          .map((place): Pick => ({ kind: "grid", face: f.id, index: place.index })),
      ),
      ...loose.filter(within).map((panel): Pick => ({ kind: "loose", id: panel.id })),
      ...labels.filter(within).map((label): Pick => ({ kind: "label", id: label.id })),
    ];
    setPicks(held.add ? [...picks, ...caught.filter((c) => !isPicked(c))] : caught);
    setBand(null);
  };

  const [publishing, setPublishing] = useState(false);
  /** Publish: the design is saved, then its proposal is made from it (`onPublish`), and any problem with either is said. */
  const publish = async (note = "") => {
    // Never a proposal with a three-phase inverter on a single-phase home (21 Nov 2026, Martin).
    if (clashNow.length) {
      setSent({
        ok: false,
        message: `Not published: ${clashNow.join(", ")} is a three-phase inverter on a single-phase home. Choose a single-phase inverter, or set the home to three phase if it is.`,
      });
      return;
    }
    setPublishing(true);
    setSent(null);
    const kept = await save();
    if (kept && props.onPublish) {
      const problem = await props.onPublish();
      if (problem) {
        setSaved({ error: problem });
        setSent({ ok: false, message: problem });
      }
      // The note goes with the proposal only once the proposal is out; it is kept in the job's conversation and on the record.
      else if (note.trim() && props.onNote) {
        const told = await props.onNote(note.trim());
        setSent(told);
        if (told.ok) {
          setNote("");
          setSending(false);
        }
      } else setSending(false);
    }
    setPublishing(false);
  };
  /** Publish design, with a note: the box beneath the button for a roof opened from a deal. */
  const [sending, setSending] = useState(false);
  const [noDealOpen, setNoDealOpen] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<{ ok: boolean; message: string } | null>(null);
  // Ctrl+S (or Cmd+S) saves, from anywhere in the designer, even while typing in the quote (8 Nov 2026, Martin).
  const saveNow = useRef<() => Promise<boolean>>(async () => false);
  const savedRef = useRef<"saved" | { error: string } | null>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      void saveNow.current();
    };
    const asked = () => void saveNow.current();
    window.addEventListener("keydown", key);
    window.addEventListener("renuabl:design-save", asked);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("renuabl:design-save", asked);
    };
  }, []);
  const save = async () => {
    setSaved("saving");
    // The price after STCs goes with it only when the primary design is the one open: that is the one a job is quoted on.
    const problem = await props.onSave(
      { designs: everyDesign(), primary, comments },
      { bill, quotes: everyQuote() },
      active === primary ? net : null,
    );
    setSaved(problem ? { error: problem } : "saved");
    savedRef.current = problem ? { error: problem } : "saved";
    // Saved: the draft is gone (the store throws it away), and the next is drawn over this save.
    if (!problem) {
      setResumed(null);
      draftSent.current = "";
    }
    return !problem;
  };

  // **Drafts** (5 Nov 2026, Martin, as Primero's: interrupted half way, it should open where it was left). Once the work
  // has stood still across one tick, it is kept as a draft apart from the saved roof (`onDraft`); whatever wasn't kept
  // yet goes as the page closes. Nobody else sees a draft: Publish is what saves.
  useEffect(() => {
    saveNow.current = save;
  });
  const draftSent = useRef("");
  const draftTick = useRef("");
  const workNow = () => ({
    set: { designs: everyDesign(), primary, comments } as DesignSet,
    extras: { bill, quotes: everyQuote() } as DesignExtras,
  });
  const latestWork = useRef(workNow);
  useEffect(() => {
    latestWork.current = workNow;
  });
  const { onDraft } = props;
  useEffect(() => {
    if (saved !== "changed" || !onDraft) return;
    const tick = window.setInterval(() => {
      const work = latestWork.current();
      const now = JSON.stringify(work);
      if (now === draftSent.current) return;
      setDrafted(false);
      if (now === draftTick.current)
        void onDraft(work.set, work.extras, false).then((problem) => {
          if (problem) return;
          draftSent.current = now;
          setDrafted(true);
        });
      draftTick.current = now;
    }, DRAFT_WAIT_MS);
    return () => window.clearInterval(tick);
  }, [saved, onDraft]);
  useEffect(() => {
    if (!onDraft) return;
    const flush = () => {
      if (saved !== "changed") return;
      const work = latestWork.current();
      if (JSON.stringify(work) !== draftSent.current) void onDraft(work.set, work.extras, true);
    };
    const hidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [saved, onDraft]);
  // Leaving with work that isn't kept anywhere asks first; work kept as a draft opens again where it was left.
  useEffect(() => {
    if (!unkept) return;
    const asking = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", asking);
    return () => window.removeEventListener("beforeunload", asking);
  }, [unkept]);

  const button =
    "inline-flex min-h-10 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium hover:border-forest disabled:bg-surface-2 disabled:text-muted disabled:hover:border-line";
  const label = "text-[10px] font-medium uppercase tracking-[0.18em] text-muted";
  const stringOf = (key: string) => strings.findIndex((s) => s.panels.includes(key));
  /** Every panel on the design as it stands on the roof: where, its tilt and the way it faces. For the shade analysis. */
  // Every panel standing, for the shade (worked out whether or not the shade view is open, so shaded panels show as laid).
  const standingPanels = anyPanels
    ? [
        ...loose.map((panel) => ({
          key: keyOf({ kind: "loose", id: panel.id }),
          x: panel.x,
          y: panel.y,
          tilt: panel.tilt ?? TILT.roof,
          facing: panelFacing(panel),
          corners: looseCorners(panel, size),
        })),
        ...faces.flatMap((face) =>
          panelPlaces(face, size)
            .filter((place) => !face.off.includes(place.index))
            .map((place) => ({
              key: keyOf({ kind: "grid", face: face.id, index: place.index }),
              ...middle(place.corners),
              tilt: face.tilt ?? TILT.roof,
              facing: faceFacing(face),
              corners: place.corners,
            })),
        ),
      ]
    : [];
  // The design on Nearmap's angled photos (26 Nov 2026, Martin): every panel standing, at the roof's heights.
  const sideDesign: SideDesign = { panels: standingPanels, terrain, lat: spot.lat };
  // The shade is worked out again a moment after the panels stop changing, not on every movement of a drag.
  const shadeKey =
    terrain && terrain !== "none" && standingPanels.length
      ? standingPanels.map((p) => `${p.key}:${p.x},${p.y},${p.tilt},${p.facing}`).join("|")
      : null;
  useEffect(() => {
    if (shadeKey === null || !terrain || terrain === "none") return;
    const timer = window.setTimeout(() => {
      const report = shadeReport(terrain, standingPanels, spot.lat);
      const keys = standingPanels.map((p) => p.key);
      setShade({ report, keys });
      setShadeKept((kept) => ({ ...kept, [active]: shadeFromReport(report, keys, terrain.from, terrain.captured) }));
    }, 150);
    return () => window.clearTimeout(timer);
    // `shadeKey` stands for the panels: it changes exactly when any of them does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shadeKey, terrain]);
  const shadeNow = shadeOn && shadeOpen && tool !== "string" && shadeKey !== null ? shade : null;
  // With the shade card closed or folded, the shaded panels only, tinted more the more shaded (`shadeHint`), no figures;
  // none while stringing, so the strings' colours show.
  // Shade on, open or folded to the widget: every panel in its colour with its figure (19 Nov 2026, Martin: "i still want
  // it to do that… i just want it to be replaced at stringing by the stringing colors").
  const shadePanels = shadeOn && tool !== "string" && shadeKey !== null ? shade : null;
  const shadeHints = !shadePanels && tool !== "string" && shadeKey !== null ? shade : null;
  // The folded widget's reading: the design's own, whether or not its figures are on the panels.
  const shadeFolded = shadeOn && !shadeNow && shadeKey !== null ? shade : null;
  /**
   * The design's arrays, largest first, for the list that the arrays button opens: groups of panels that touch, or as
   * good as (`ARRAY_GAP`, the same rule the quote counts arrays by), each with the way most of its panels face, their
   * tilt, how many, their kilowatts, the strings that run through it, and where its size is written on the picture.
   */
  const arrayList = (() => {
    if (!arraysOpen) return [];
    const all = [
      ...loose.map((panel) => ({
        key: keyOf({ kind: "loose", id: panel.id }),
        corners: looseCorners(panel, size),
        facing: panelFacing(panel),
        tilt: panel.tilt ?? TILT.roof,
      })),
      ...faces.flatMap((face) =>
        panelPlaces(face, size)
          .filter((place) => !face.off.includes(place.index))
          .map((place) => ({
            key: keyOf({ kind: "grid", face: face.id, index: place.index }),
            corners: place.corners,
            facing: faceFacing(face),
            tilt: face.tilt ?? TILT.roof,
          })),
      ),
    ];
    const group = all.map((_, i) => i);
    const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) if (panelGap(all[i].corners, all[j].corners) <= ARRAY_GAP) group[find(i)] = find(j);
    const sets = new Map<number, typeof all>();
    all.forEach((panel, i) => sets.set(find(i), [...(sets.get(find(i)) ?? []), panel]));
    /** The value most of them share. */
    const most = (values: number[]) => {
      const counts = new Map<number, number>();
      for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    };
    return [...sets.values()]
      .map((panels) => {
        const xs = panels.flatMap((p) => p.corners.map((c) => c.x));
        const ys = panels.flatMap((p) => p.corners.map((c) => c.y));
        return {
          panels: panels.length,
          kw: Math.round(panels.length * size.watts) / 1000,
          facing: most(panels.map((p) => Math.round(p.facing))),
          tilt: most(panels.map((p) => p.tilt)),
          strings: [...new Set(panels.map((p) => stringOf(p.key)).filter((n) => n >= 0))].sort((a, b) => a - b),
          at: { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.min(...ys) },
        };
      })
      .sort((a, b) => b.panels - a.panels);
  })();
  // The picked panels' tilt and direction, when they all share one.
  const pickedPanels = panelPicks.map(standing).filter((p): p is LoosePanel => p !== null);
  const shared = (of: (p: LoosePanel) => number) =>
    pickedPanels.length && pickedPanels.every((p) => of(p) === of(pickedPanels[0])) ? of(pickedPanels[0]) : null;
  const pickedTilt = shared((p) => p.tilt ?? TILT.roof);
  const pickedFacing = shared(panelFacing);
  // What the design does to the customer's bill, once their bill is typed in.
  // With no panels yet the bill still counts (3 Nov 2026, Martin: the red box stayed after the bill was typed in): the
  // home's use and bill show, and the saving is nothing until panels go on.
  const finance = designFinance(
    {
      interval: bill.interval,
      amount: Number(bill.amount) || 0,
      supplyPerDay: Number(bill.supplyPerDay) || 0,
      rate: Number(bill.rate) || 0,
      feedIn: Number(bill.feedIn) || 0,
    },
    year,
    // A module held back for blackouts doesn't carry the evenings.
    shiftingKwhOf({ battery }),
    props.workspace.settings.bill.selfUseShare,
    existingThere,
  );
  // What is made each month with the existing panels that stay: what a battery has to fill from.
  const yearAll = existingThere ? year.map((k, m) => k + existingThere.monthlyKwh[m]) : year;
  const dollars = (n: number) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-AU");
  // The system as the quote reads it. Worked out in the domain (systemSpecOf), so a published proposal reads the design the same way.
  const firstListed = props.catalogue[0];
  const spec: SystemSpec = useMemo(
    () => systemSpecOf({ ...design, inverters: fitted, battery }, firstListed),
    [design, fitted, battery, firstListed],
  );
  // Panels beyond 133% of the inverters: a warning over the picture, unless a battery is on the design.
  const oversize = arrayOversize(summary.kw, fittedKw, Boolean(battery));
  // Ready to install (1 Nov 2026, Martin): every check the design must clear before site, in one light in the bar.
  const ready = (() => {
    const costing = costSystem(spec, quoteNow.form, props.workspace);
    const strung = new Set(strings.flatMap((x) => x.panels));
    const keys = Object.keys(centres);
    const clearance = clearanceFor(MOUNT_STANDOFF);
    // Panels placed by hand on a traced face, checked against its edges at the wind clearance (or its own setback).
    const tooClose = faces.length
      ? loose.filter((panel) => {
          const on = faces.find((fc) => inside({ x: panel.x, y: panel.y }, fc.points));
          if (!on) return false;
          const margin = Math.max(on.setback, clearance) - 0.01;
          return looseCorners(panel, size).some((c) => !clearOf(c, on.points, margin));
        }).length
      : null;
    return readiness({
      panels: summary.panels,
      inverters: fitted.length,
      strings: checks.map((c) => c.verdict),
      unstrung: strings.length ? keys.filter((k) => !strung.has(k)).length : 0,
      ratio: oversize ? { percent: oversize.percent, limit: oversize.limit, over: oversize.over } : null,
      tooClose,
      pitchSet: Boolean(quoteNow.form.pitchSet),
      undecided: costsHidden ? [] : undecidedLines(costing.lines, quoteNow.edits).map((l) => l.label),
      missing: costsHidden ? 0 : editedLines(costing.lines, quoteNow.edits).filter((l) => l.missing).length,
      solarVic: { on: Boolean(quoteNow.form.solarVicRebate), bar: solarVicBar(quoteNow.form, summary.panels, props.rates) },
      phase: quoteNow.form.phase,
      inverterKw: fittedKw,
      supplyClash: clashNow,
      existing: existingKept && existingNow ? { kw: existingNow.kw, inverterKw: existingNow.inverterKw ?? 0 } : null,
      battery: Boolean(battery),
    });
  })();
  const light = readinessLight(ready);
  /**
   * The Ready to install moment (26 Nov 2026, Martin: "a message like this appearing when a design is complete",
   * `ReadyMoment`): shown when the open design's light turns green while it is being worked on, once a design a visit,
   * never for a design that opened ready or on switching to another design.
   */
  const [readyWas, setReadyWas] = useState({ active, ready: light.ready });
  const [readyMoment, setReadyMoment] = useState(false);
  const [readySaid, setReadySaid] = useState<number[]>([]);
  if (readyWas.active !== active || readyWas.ready !== light.ready) {
    setReadyWas({ active, ready: light.ready });
    if (readyWas.active === active && light.ready && !readySaid.includes(active)) {
      setReadyMoment(true);
      setReadySaid([...readySaid, active]);
    } else if (readyMoment) setReadyMoment(false);
  }
  const endReadyMoment = useCallback(() => setReadyMoment(false), []);
  /**
   * How the roof was when opened (20 Nov 2026, Martin, `openedAs`): a finished design keeps Sol quiet until he's asked or
   * something on it needs doing again; one left part way opens on "Here's where we left off" over its next question.
   */
  const [opened] = useState(() => openedAs({ panels: summary.panels, battery: Boolean(battery), ready: light.ready }));
  const [solAsked, setSolAsked] = useState(false);
  /**
   * The greeting on the dock (25 Nov 2026, Martin: opening a finished design he needed a few seconds to take in that it
   * was finished): "Design complete · Proposal signed", or what is missing, until the design is first changed. Only
   * for a roof that opened with panels on it (one Design it for me fills by itself keeps Sol's opening instead).
   */
  // It stays until the design is changed (26 Nov 2026, Martin, from his iPhone: it was gone before he saw it, since the
  // first touch anywhere, a scroll or a pinch, put it away): the first step that can be undone ends it for the visit.
  // A change only counts once a person has pressed or typed, so one the roof makes by itself as it opens doesn't end it.
  const [greetOn, setGreetOn] = useState(() => summary.panels > 0);
  const [greetTouched, setGreetTouched] = useState(false);
  const [greetBase, setGreetBase] = useState(0);
  useEffect(() => {
    if (!greetOn || greetTouched) return;
    const touched = () => setGreetTouched(true);
    window.addEventListener("pointerdown", touched, true);
    window.addEventListener("keydown", touched, true);
    return () => {
      window.removeEventListener("pointerdown", touched, true);
      window.removeEventListener("keydown", touched, true);
    };
  }, [greetOn, greetTouched]);
  if (greetOn && !greetTouched && greetBase !== pastLen) setGreetBase(pastLen);
  if (greetOn && greetTouched && pastLen > greetBase) setGreetOn(false);
  const greeting = greetOn
    ? designGreeting({
        panels: summary.panels,
        items: ready,
        ready: light.ready,
        proposal: props.proposalGlance,
        onDeal: props.proposalGlance !== null || Boolean(props.proposalHref),
      })
    : null;
  const greetingNote = greeting && (
    <div role="status" className="pointer-events-none flex max-w-full flex-col items-center gap-0.5 text-center">
      <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
        <span aria-hidden className={clsx("size-2 rounded-full", greeting.tone === "done" ? "bg-[#4ade80]" : "bg-sun-line")} />
        {greeting.title}
      </span>
      <span className="text-[12px] leading-snug text-white/75">{greeting.line}</span>
    </div>
  );
  const [resumeSaid, setResumeSaid] = useState(false);
  const solQuiet = opened === "done" && light.ready && !solAsked;
  const resumeLine =
    opened === "partway" && !resumeSaid
      ? leftOffWords({ panels: summary.panels, kw: summary.kw, batteryKwh: battery ? battery.kwh * battery.qty : null })
      : null;
  /**
   * Sol beside the design (10 Nov 2026, Martin: options as you design, and the questions the quote needs answered):
   * worked out by rule from the design as it stands (`sol-nudges.ts`), shown one at a time over Ask Sol.
   */
  const [nudgesAside, setNudgesAside] = useState<string[]>([]);
  // The two versions Sol's guide made (19 Nov 2026, Martin: the quote's questions then ask whether a cost goes in v2
  // alone, "one version thats bare, and one version that has all the extras"): v1 the design worked on, v2 its copy.
  const [versions, setVersions] = useState<{ v1: number; v2: number } | null>(null);
  const versionsLive = versions && versions.v1 < designs.length && versions.v2 < designs.length && versions.v1 !== versions.v2;
  const [backupAnswered, setBackupAnswered] = useState(false);
  // The deal's network and its pre-approval, for Sol's card over the single-phase size (19 Nov 2026, Martin).
  const dealNetwork = useDealNetwork(props.jobId);
  // The answers given on Sol's cards, last last, so Back can take one back and ask it again (19 Nov 2026, Martin: "i want
  // to be able to move back to the previous sol question incase ive changed my mind on an answer").
  const [nudgeDone, setNudgeDone] = useState<{ id: string; line?: string }[]>([]);
  const [nudgeFocus, setNudgeFocus] = useState<{ id: string; at: number } | null>(null);
  const nudges = (() => {
    const strung = new Set(strings.flatMap((x) => x.panels));
    const keys = Object.keys(centres);
    // Panels losing more than SHADE_LOSS, by key (the report is in the order of `shade.keys`).
    const shadedKeys = new Set(
      shade
        ? shade.keys.filter((_, i) => {
            const a = shade.report.panels[i]?.access;
            return typeof a === "number" && a < 1 - SHADE_LOSS;
          })
        : [],
    );
    const fill = battery
      ? batteryFill({
          solarDayKwh: (Number(summary.kwhPerDay) || 0) + (existingDailyKwh ?? 0),
          homeDayKwh: finance?.dailyKwh ?? null,
          batteryKwh: battery.kwh * battery.qty,
          backupKwh: heldModulesOf({ battery }) * battery.kwh,
        })
      : null;
    return nudgesFor({
      panels: summary.panels,
      kw: summary.kw,
      inverterKw: fittedKw,
      inverters: fitted.length,
      unstrung: fitted.length ? keys.filter((k) => !strung.has(k)).length : 0,
      oversize: oversize ? { percent: oversize.percent, limit: oversize.limit, over: oversize.over } : null,
      battery: battery ? { kwh: battery.kwh * battery.qty, ...(battery.backup !== undefined ? { backup: battery.backup } : {}) } : null,
      fill,
      panelDayKwh: summary.panels ? (Number(summary.kwhPerDay) || 0) / summary.panels : 0,
      homeDayKwh: finance?.dailyKwh ?? null,
      onDeal: Boolean(props.jobId),
      phase: quoteNow.form.phase === "three" ? "three" : "single",
      shaded: shadedKeys.size,
      shadedStrings: strings
        .map((x, i) => ({
          letter: String.fromCharCode(65 + i),
          shaded: x.panels.filter((k) => shadedKeys.has(k)).length,
          others: x.panels.filter((k) => !shadedKeys.has(k)).length,
        }))
        .filter((x) => x.shaded > 0),
      undecided: costsHidden
        ? []
        : undecidedLines(costSystem(spec, quoteNow.form, props.workspace).lines, quoteNow.edits).map((l) => l.label),
      backupAnswered,
      costsHidden,
      ...(dealNetwork.network ? { network: dealNetwork.network } : {}),
      ...(versionsLive ? { versions: true } : {}),
    }).filter((n) => !nudgesAside.includes(n.id));
  })();
  const [readyOpen, setReadyOpen] = useState(false);
  const goTo = (where: ReadinessItem["goTo"]) => {
    setReadyOpen(false);
    if (where === "strings") pickTool("string");
    else if (where === "trace") pickTool("trace");
    else if (where === "quote") showSide("quote");
    else if (where === "kit") openMenu("inverters");
    else if (where === "pitch") setPitchOpen(true);
  };
  /**
   * Live co-design (2 Nov 2026, Martin): a private link the customer opens on their phone during the call, showing the
   * designs as they are drawn, with the live figures, to switch between and choose (domain/design/live.ts). Only what
   * the customer may see goes: never a cost, margin or product code, and no price for a member who can't see costs.
   */
  const [live, setLive] = useState<LiveStatus | null>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  const [liveCopied, setLiveCopied] = useState(false);
  const [liveProblem, setLiveProblem] = useState<string | null>(null);
  const liveSnapshot = (): LiveSnapshot => {
    const billNow = {
      interval: bill.interval,
      amount: Number(bill.amount) || 0,
      supplyPerDay: Number(bill.supplyPerDay) || 0,
      rate: Number(bill.rate) || 0,
      feedIn: Number(bill.feedIn) || 0,
    };
    const postcode = /^\d{4}$/.test(quoteNow.form.postcode) ? quoteNow.form.postcode : null;
    return {
      active,
      designs: everyDesign().map((d, i) => {
        const sum = designSummary(d, props.yieldPerKwDay);
        const costing = costSystem(systemSpecOf(d, firstListed), quoteNow.form, props.workspace);
        const stc = stcValue(
          costing,
          postcode,
          stcPricingDate(props.workspace.settings.stcFrom, todayInMarket()),
          props.rates,
          props.workspace.settings.stcPrice,
        );
        // The open design's price is the quote's own (with its hand changes); the others as the quote would make them.
        const youPay =
          costsHidden || costing.missing > 0 || sum.panels === 0
            ? null
            : i === active && net !== null
              ? net
              : Math.max(0, Math.round(costing.priceIncGst - stc));
        const thereFor = quotes[i]?.existingOut ? null : existingForFinance(existingNow, props.yieldPerKwDay);
        const f =
          sum.panels > 0 || (thereFor && shiftingKwhOf(d) > 0)
            ? designFinance(
                billNow,
                monthlyProduction(d, props.yieldPerKwDay),
                shiftingKwhOf(d),
                props.workspace.settings.bill.selfUseShare,
                thereFor,
              )
            : null;
        return {
          at: i,
          name: liveName(d, i),
          kw: sum.kw,
          panels: sum.panels,
          panelName: d.panel?.name ?? firstListed?.name ?? "",
          batteryKwh: d.battery ? Math.round(d.battery.kwh * d.battery.qty * 10) / 10 : 0,
          youPay,
          billNow: f?.billNow ?? null,
          billAfter: f?.billAfter ?? null,
          saving: f?.saving ?? null,
          payback: f && youPay !== null && f.saving > 0 ? Math.round((youPay / f.saving) * 10) / 10 : null,
          outlines: designPanels(d)
            .slice(0, LIVE_LIMITS.panels)
            .map((p) => p.corners.map((c) => [...px(c)].map((v) => Math.round(v * 10) / 10) as [number, number])),
        };
      }),
    };
  };
  // Worked out only while a link is open; sent once it has stood still for a moment.
  const liveKey = live ? JSON.stringify(liveSnapshot()) : "";
  const liveToken = live?.token ?? null;
  useEffect(() => {
    if (!liveToken || !liveKey) return;
    const timer = window.setTimeout(() => void pushLiveSnapshot(liveToken, JSON.parse(liveKey) as LiveSnapshot), 500);
    return () => window.clearTimeout(timer);
  }, [liveToken, liveKey]);
  // Whether the customer is watching, and what they chose.
  useEffect(() => {
    if (!liveToken) return;
    const timer = window.setInterval(() => {
      void liveStatusOf(liveToken).then((res) => {
        if (res.ok) setLive(res.status);
        // Only a link that has really ended stops it: a moment offline or a busy server keeps it going (3 Nov 2026).
        else if (res.gone) setLive(null);
      });
    }, LIVE_POLL_MS);
    return () => window.clearInterval(timer);
  }, [liveToken]);
  const shareLive = async () => {
    setLiveOpen(true);
    setLiveProblem(null);
    if (live) return;
    const res = await startLiveLink({ lat: spot.lat, lng: spot.lng, jobId: props.jobId ?? null });
    if (res.ok) setLive(res.status);
    else setLiveProblem(res.message);
  };
  const copyLive = async () => {
    if (!live) return;
    try {
      await navigator.clipboard.writeText(liveLink(live.token));
      setLiveCopied(true);
      window.setTimeout(() => setLiveCopied(false), 2000);
    } catch {
      setLiveProblem("Copy the link from the box.");
    }
  };
  const stopLive = async () => {
    if (live) await endLiveLink(live.token);
    setLive(null);
    setLiveOpen(false);
  };
  const liveChoice = live?.choice ?? null;
  const liveName = (d: RoofDesign | undefined, i: number) => d?.label || (d?.goal ? SELF_DESIGN_LABELS[d.goal] : `Option ${i + 1}`);
  const liveWords = live
    ? liveStatusWords(
        {
          seenAt: live.seenAt,
          choice: liveChoice,
          // Named as the customer sees it (the snapshot's own naming), the open design as it stands.
          choiceName: liveChoice === null ? null : liveName(everyDesign()[liveChoice], liveChoice),
        },
        new Date(),
      )
    : null;
  // A string that has been started and has no panel yet.
  const startedString = tool === "string" && wiring !== null && !strings.some((x) => x.id === wiring);
  /**
   * Google's roof model, put where it belongs on the picture: lined up with today's photo (`loadModelFit`), or, when
   * Google's own photo of the roof doesn't match today's (often a roof that has changed since), not used at all.
   */
  const googleModelInPlace = async (): Promise<{ model: RoofModel; offset?: { x: number; y: number } } | { note: string }> => {
    const [info, fit] = await Promise.all([loadRoofInfo(spot.lat, spot.lng), loadModelFit(spot.lat, spot.lng)]);
    if (!info.model) return { note: "There's no roof data for this address to work from. Trace the roof faces, then ask again." };
    if (fit.kind === "mismatch")
      return { note: mismatchNote(info.imageryDate, props.nearmapPicture ? (props.nearmapCaptured ?? null) : undefined) };
    // On Nearmap's picture, taken straight down like the photo Google measured its model on, no shift is needed: the
    // shift is for Google's satellite picture, which leans. VERIFY on a real Nearmap roof.
    if (props.nearmapPicture) return { model: info.model };
    return { model: info.model, ...(fit.kind === "aligned" ? { offset: modelOffset(fit.shift, spot.lat) } : {}) };
  };
  /**
   * Nearmap's roof outline in the capture on the picture, put down as a traced face (5 Nov 2026, Martin): for a roof
   * Google's data is older than. Its pitch is the roof's set one; its slope isn't read from Google's heights, which are
   * of the old roof. Answers the face, or why there is none.
   */
  const nearmapFace = async (): Promise<{ face: Face; captured: string | null } | { note: string }> => {
    const got = await loadNearmapOutline(spot.lat, spot.lng);
    if (!got.ok) return { note: got.message };
    if (!got.points) return { note: "Nearmap drew no roof at this address in that capture. Trace the roof faces, then ask again." };
    const made: Face = {
      id: newId("f"),
      points: got.points,
      angle: 0,
      landscape: false,
      setback: 0.3,
      facing: "N",
      tilt: homePitch,
      off: [],
      plan: true,
    };
    return { face: { ...made, angle: angleOfLongestEdge(made) }, captured: got.captured };
  };
  // A face saved from Nearmap's outline while faces kept only 16 corners closed straight across the roof (8 Nov 2026,
  // 2 Hanwell Court): mended from the outline kept with the capture (no new Nearmap call), on each design as it opens.
  const keptOutline = useRef<Promise<Point[] | null> | null>(null);
  useEffect(() => {
    if (!props.nearmapPicture || !faces.some((f) => f.points.length === OLD_FACE_CORNERS)) return;
    keptOutline.current ??= loadNearmapOutline(spot.lat, spot.lng).then((got) => (got.ok ? got.points : null));
    let gone = false;
    void keptOutline.current.then((outline) => {
      if (gone || !outline) return;
      let mended = false;
      setFaces((list) =>
        list.map((f) => {
          const points = mendCutOutline(f.points, outline);
          if (!points) return f;
          mended = true;
          // A face laid by hand (its grid switched off) stays so in its new shape, every place off, not a few at random.
          const byHand = f.off.length > panelPlaces(f, size).length / 2;
          const reshaped = { ...f, points };
          return byHand ? { ...reshaped, off: panelPlaces(reshaped, size).map((p) => p.index) } : reshaped;
        }),
      );
      if (mended) changed();
    });
    return () => {
      gone = true;
    };
    // Looked at once each design opens; the faces themselves are read when the outline arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, props.nearmapPicture]);
  /**
   * The roof's pitch read from Nearmap's heights (10 Nov 2026, Martin: measured, not guessed): the home's faces found
   * in the heights inside its outline, and the pitch most of the roof is at (`roof-pitch.ts`). Nothing is put on the
   * design by this: it only answers the pitch, or why there is none.
   */
  const readRoofPitch = async (): Promise<{ read: PitchReading; words: string } | { note: string }> => {
    if (!props.nearmapPicture) return { note: "Only a Nearmap picture has the heights to read the pitch from: switch to Nearmap first." };
    const [outline, heights] = await Promise.all([nearmapFace(), loadTerrain(spot.lat, spot.lng, { nearmap: true })]);
    if (!heights || heights.from !== "nearmap") return { note: "Nearmap has no height data at this address yet. Set the pitch by hand." };
    // Without Nearmap's outline of the home, the heights in a square round the address (12 Nov 2026, Martin: the
    // pitch stayed at 22° on a Nearmap roof): the pitch most of it is at is still the home's, to check.
    const half = PITCH_SQUARE_M / 2 / scale;
    const [cx, cy] = [ROOF_IMAGE.width / 2, ROOF_IMAGE.height / 2];
    const area =
      "note" in outline
        ? [
            { x: cx - half, y: cy - half },
            { x: cx + half, y: cy - half },
            { x: cx + half, y: cy + half },
            { x: cx - half, y: cy + half },
          ]
        : outline.face.points;
    const read = pitchOfRoof(facesFromHeights(area, heights).map((f) => ({ pitch: f.aspect.pitch, areaM2: f.areaM2 })));
    if (!read) return { note: PITCH_NOT_READ };
    const day = heights.captured
      ? new Date(`${heights.captured}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })
      : null;
    return { read, words: pitchReadWords(read, "note" in outline ? "Nearmap's heights round the address" : "Nearmap's heights", day) };
  };
  /** The reading put on the home: its pitch, or flat. As it is now, whenever the answer comes back. */
  const applyPitch = useRef<(read: PitchReading, only: "unset" | "always") => boolean>(() => false);
  useEffect(() => {
    applyPitch.current = (read, only) => {
      if (only === "unset" && quoteNow.form.pitchSet) return false;
      const roof = read.flat ? "flat" : quoteNow.form.roof === "flat" ? "tile" : quoteNow.form.roof;
      setQuote({ ...quoteNow, form: { ...quoteNow.form, ...(read.flat ? {} : { pitch: read.pitch }), roof, pitchSet: true } });
      return true;
    };
  });
  /** Pressed on the pitch's pad: read it now, and set it whatever stood there. */
  const readPitchNow = async () => {
    if (pitchReading) return;
    setPitchReading(true);
    const got = await readRoofPitch();
    setPitchReading(false);
    if ("note" in got) return setPitchNote({ words: got.note, at: spotKey });
    applyPitch.current(got.read, "always");
    setPitchNote({ words: got.words, at: spotKey });
  };
  // A roof opened on a Nearmap picture with no pitch set yet has it read once (never over one a person set): set when
  // most of the roof agrees, else offered on the card that asks for it.
  const pitchTried = useRef("");
  const pitchUnset = !quoteNow.form.pitchSet;
  useEffect(() => {
    if (!props.nearmapPicture || !pitchUnset || pitchTried.current === spotKey) return;
    pitchTried.current = spotKey;
    let gone = false;
    setPitchReading(true);
    void readRoofPitch().then((got) => {
      if (gone) return;
      setPitchReading(false);
      if ("note" in got) return setPitchMiss({ words: `I couldn't read the pitch: ${got.note}`, at: spotKey });
      if (got.read.sure) {
        if (applyPitch.current(got.read, "unset")) setPitchNote({ words: got.words, at: spotKey });
      } else setPitchGuess({ read: got.read, words: got.words, at: spotKey });
    });
    return () => {
      gone = true;
    };
    // Asked once a roof: what it reads is the roof's, whichever design is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.nearmapPicture, pitchUnset, spotKey]);
  /**
   * "Design it for me": the roof designs itself for three outcomes, the fastest payback, the best return and the most
   * independence (`self-design.ts`), from the traced faces (else Google's roof model), the customer's bill and the
   * business's prices. They replace the roof's designs (asked first), each with its goal, the best return the primary.
   */
  /**
   * What is already on the roof in the picture in use (existing panels, vents, skylights: `roof-check.ts`), asked once
   * a roof and picture before anything is laid by rule, so nothing goes over them (9 Nov 2026, Martin: Design it for me
   * laid panels over a home's existing ones). Null when it can't be had: then it designs as before.
   */
  const [roofCheckNow, setRoofCheckNow] = useState<RoofCheck | null>(null);
  /** The person said the roof has no panels on it: what the check took for them is dropped, not kept clear of. */
  const noSolarRef = useRef(false);
  const checkRoof = async (): Promise<RoofCheck | null> => {
    const picture = props.nearmapPicture ? `nearmap ${props.nearmapCaptured ?? ""}` : "google";
    const check = await Promise.race([
      loadRoofCheck(spot.lat, spot.lng, picture),
      new Promise<null>((done) => window.setTimeout(() => done(null), 45_000)),
    ]);
    // Told there aren't any (26 Nov 2026, Martin: the check took a pergola for panels), it stays out for the visit.
    const kept = check && noSolarRef.current ? { ...check, things: withoutExisting(check.things) } : check;
    setRoofCheckNow(kept);
    return kept;
  };
  /**
   * The panels already on the roof are being replaced (9 Nov 2026, Martin: nothing let him disregard them): then panels
   * laid by rule may go where they are. Asked by the button beside what Sol says, or in words ("ignore the existing
   * panels"); for this visit.
   */
  const replacingRef = useRef(false);
  const [replacing, setReplacing] = useState(false);
  // A design that takes the existing system off replaces its panels; one that keeps a known system works round them.
  const outNow = Boolean(quoteNow.existingOut);
  const existingKnown = Boolean(existingNow);
  useEffect(() => {
    if (outNow === replacingRef.current || !(outNow || existingKnown)) return;
    replacingRef.current = outNow;
    setReplacing(outNow);
  }, [outNow, existingKnown, active]);
  /** What is kept clear of: everything found, less the existing panels while they are being replaced. */
  const inUse = (check: RoofCheck | null): RoofCheck | null =>
    check && replacingRef.current ? { ...check, things: withoutExisting(check.things) } : check;
  /** What was kept clear of, said with a design laid by rule. */
  const checkNotes = (found: RoofCheck | null) => {
    const check = inUse(found);
    return check
      ? [
          ...(found && hasSolar(found.things) ? [replacingRef.current ? REPLACING_NOTE : HAS_SOLAR_NOTE] : []),
          ...[keptClearWords(check.things), notRoofWords(check.notRoof)].filter((w): w is string => !!w),
        ]
      : [];
  };
  /** The last thing laid by rule, so changing the existing panels' answer lays it again. */
  const lastLay = useRef<{ kind: "fill"; kw: number; facing?: Way; also?: Way } | { kind: "mine"; goal: DesignGoal } | null>(null);
  /**
   * Shared across two faces (10 Nov 2026, Martin: "sol placed all panels on the west, he should ask me if I want to
   * split some panels over to the east"): when one face holds the whole system and another nearly as sunny looks
   * another way, Sol offers the split (`splitOffer`, the second face's way in words); on yes, Design it for me lays
   * about half on each, for this visit.
   */
  const splitRef = useRef(false);
  // Sol's answer in the command bar (declared here: Design it for me, below, asks with it).
  const [commandReply, setCommandReply] = useState<string | null>(null);
  /** Whether Sol has asked about the panels already on the roof this visit, and his question is waiting for an answer. */
  const existingAsked = useRef(false);
  const [existingQ, setExistingQ] = useState(false);
  /** The panels are staying and nothing is known of them yet: Sol asks what is there (27 Nov 2026, Martin). */
  const [existingAsk, setExistingAsk] = useState(false);
  const askExisting = () => {
    setExistingQ(true);
    setCommandReply(EXISTING_QUESTION);
  };
  const [splitOffer, setSplitOffer] = useState<string | null>(null);
  const [splitting, setSplitting] = useState(false);
  const designForMe = async (auto = false, goal: DesignGoal = "return") => {
    setMineIntro(false);
    setMine("busy");
    if (!auto) lastLay.current = { kind: "mine", goal };
    const found = await checkRoof();
    // Panels on the roof already: Sol asks first whether they are being replaced or added to (10 Nov 2026, Martin).
    if (found && hasSolar(found.things) && !existingAsked.current) {
      setMine("idle");
      return askExisting();
    }
    const check = inUse(found);
    const avoid = check && avoidFor(check).length ? avoidFor(check) : undefined;
    let model: RoofModel | null = null;
    let modelOffsetM: { x: number; y: number } | undefined;
    const fromFaces = faces;
    const notes: string[] = [];
    if (!faces.length) {
      const found = await googleModelInPlace();
      // Opened by itself with nothing to design from (Google's roof data missing or older than the photo): it says
      // nothing (3 Nov 2026, Martin: "we don't need the Google pop up"); pressed by a person, it says why.
      if ("note" in found && auto) return setMine("idle");
      if ("note" in found)
        return setMine({ options: [], notes: [`${found.note} Trace the roof's faces (T), then ask again.`], from: null });
      model = found.model;
      modelOffsetM = found.offset;
    }
    const amount = Number(bill.amount) || 0;
    const rate = Number(bill.rate) || 0;
    const result = selfDesign({
      centre: spot,
      faces: fromFaces,
      split: splitRef.current,
      model,
      ...(modelOffsetM ? { modelOffset: modelOffsetM } : {}),
      ...(avoid ? { avoid } : {}),
      panel:
        panel ??
        (chosenPanel
          ? { sku: chosenPanel.sku, name: chosenPanel.name, watts: chosenPanel.watts, long: chosenPanel.long, short: chosenPanel.short }
          : undefined),
      panelElectrical: chosenPanel?.electrical,
      firstListed,
      inverters: props.inverters,
      batteries: props.batteries,
      bill:
        amount > 0 && rate > 0
          ? { interval: bill.interval, amount, rate, supplyPerDay: Number(bill.supplyPerDay) || 0, feedIn: Number(bill.feedIn) || 0 }
          : null,
      selfUseShare: props.workspace.settings.bill.selfUseShare,
      yieldPerKwDay: props.yieldPerKwDay,
      existing: replacingRef.current ? null : existingForFinance(existingNow, props.yieldPerKwDay),
      form: quoteNow.form,
      workspace: props.workspace,
      rates: props.rates,
      date: stcPricingDate(props.workspace.settings.stcFrom, todayInMarket()),
      newId,
    });
    if (auto && !result.options.length) return setMine("idle");
    // Made by itself as the roof opened: said so on the card, to be checked against the photo.
    setMine(
      auto
        ? { ...result, notes: [AUTO_DESIGNED, ...notes, ...checkNotes(found), ...result.notes] }
        : { ...result, notes: [...notes, ...checkNotes(found), ...result.notes] },
    );
    setMineOpen(true);
    if (!result.options.length) return;
    const list = result.options.map((o) => o.design);
    const lead = Math.max(
      0,
      result.options.findIndex((o) => o.key === goal),
    );
    setQuotes(
      list.map(() => withHomeOf(quoteNow, { form: quoteNow.form, edits: {}, ...(replacingRef.current ? { existingOut: true } : {}) })),
    );
    setPrimary(lead);
    show(list, lead);
    setSaved("changed");
    // Everything on one face, and another as sunny looking another way: Sol offers to split it.
    const way = fromFaces.length ? splitPartner(fromFaces, size, list[lead].loose?.length ?? 0, avoid) : null;
    setSplitOffer(
      splitRef.current || way === null
        ? null
        : (["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(way / 45) % 8] ?? null),
    );
    madeFor.current = { bill: billKey, designs: designsKey(list) };
    setBillMoved(false);
  };
  /**
   * The three designs follow the bill (3 Nov 2026, Martin: "as I increase the bill amount, the 3x recommended system
   * types need to adjust"): what they were made for, so a new bill makes them again a moment after typing stops, while
   * nobody has changed them by hand; once someone has, Redesign for this bill is offered instead of writing over them.
   */
  const madeFor = useRef<{ bill: string; designs: string } | null>(null);
  const [billMoved, setBillMoved] = useState(false);
  /** The designs changed by hand stay as they are for this bill. */
  const keepMyDesigns = () => {
    setBillMoved(false);
    if (madeFor.current) madeFor.current = { ...madeFor.current, bill: billKey };
  };
  const billKey = JSON.stringify([bill.interval, bill.amount, bill.rate, bill.supplyPerDay, bill.feedIn, bill.usage ?? ""]);
  const designsKey = (list: RoofDesign[]) =>
    JSON.stringify(
      list.map((d) => [
        (d.loose ?? []).map((p) => [p.x, p.y, p.angle, p.tilt ?? null]),
        d.faces.length,
        (d.inverters ?? []).map((i) => i.sku),
        d.battery ? [d.battery.sku, d.battery.qty] : null,
      ]),
    );
  useEffect(() => {
    const made = madeFor.current;
    if (!made || made.bill === billKey || costsHidden) return;
    const t = window.setTimeout(() => {
      if (designsKey(everyDesign()) === made.designs) void designForMe(false);
      else setBillMoved(true);
    }, 1200);
    return () => window.clearTimeout(t);
    // Only when the bill changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billKey]);
  /**
   * Sol speaks first as a blank roof opens (9 Nov 2026, Martin: "Sol should immediately be proactive and ask what you
   * want to achieve, or tell you he's read the customer's consumption from the notes and recommends solar + battery,
   * the size and why"; it replaced the roof designing itself unasked, 1 Nov 2026). With the home's use in the bill box,
   * or found in the deal's file, he recommends a system and says why (`openingAdvice`); without it he asks what it
   * should achieve. Nothing is laid until a press. Once, only when nothing is drawn on any of the roof's designs, and
   * only for someone who sees costs (the designs are priced).
   */
  const autoDesigned = useRef(false);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const firstName = props.customerName?.trim().split(/\s+/)[0];
  /**
   * Sol leads the design (11 Nov 2026, Martin; `sol-guide.ts`): on a design with nothing on it yet, one card at a time
   * over Ask Sol asks the next thing (the home, the size from the bill, the panel, placing, the inverter, strings, the
   * battery, backup), each answered with a press, and a no goes on to the next. It takes the place of the opening.
   */
  const [guideOn, setGuideOn] = useState(
    () => !costsHidden && props.set.designs.every((d) => !(d.loose ?? []).length && !(d.inverters ?? []).length),
  );
  const [guideAnswered, setGuideAnswered] = useState<GuideStepId[]>([]);
  const [guideTarget, setGuideTarget] = useState<GuideTarget | null>(null);
  const [guideFlat, setGuideFlat] = useState<{ kliplok: boolean; tilt: number | null }>({ kliplok: true, tilt: null });
  const answerGuide = (id: GuideStepId) => setGuideAnswered((list) => (list.includes(id) ? list : [...list, id]));
  /**
   * Which house is the right one (18 Nov 2026, Martin, as Primero's designer): the lot the address is registered to on
   * Victoria's land register, asked for as a blank roof opens with Sol leading. While Sol asks "Is this the home?" it is
   * outlined in gold with everything off it dimmed; any answer takes the outline away.
   */
  const [lot, setLot] = useState<PropertyLot | null>(null);
  /** The register didn't answer (down, slow, outside Victoria): Sol still asks, on the picture alone. */
  const [lotMissedAt, setLotMissedAt] = useState<string | null>(null);
  const lotKey = `${props.address}|${spot.lat},${spot.lng}`;
  const lotMissing = lotMissedAt === lotKey;
  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ address: props.address, lat: String(spot.lat), lng: String(spot.lng) });
    fetch(`/api/design/roof/lot?${q}`)
      .then((r) => (r.ok ? (r.json() as Promise<PropertyLot>) : null))
      .then((found) => {
        if (!live) return;
        if (!found?.nearby) return setLotMissedAt(lotKey);
        setLot(found);
        const doubt = registerWarning(found, props.address);
        if (doubt) props.onAddressDoubt?.(doubt);
      })
      .catch(() => live && setLotMissedAt(lotKey));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a roof
  }, [props.address, spot.lat, spot.lng]);
  const adviceFrom = (fields: typeof bill, found: string[]): Opening | null => {
    const daily = dailyFromBillFields(fields);
    const size = daily ? quickSize({ kwhPerDay: daily }) : null;
    return size ? { kind: "advice", advice: openingAdvice(size), found, ...(firstName ? { customer: firstName } : {}) } : null;
  };
  useEffect(() => {
    if (autoDesigned.current || costsHidden) return;
    if (guideOn) {
      autoDesigned.current = true;
      if (!adviceFrom(bill, []) && props.jobId) {
        const t = window.setTimeout(() => void askSol(), 400);
        return () => window.clearTimeout(t);
      }
      return;
    }
    if (!props.set.designs.every((d) => !d.faces.length && !(d.loose ?? []).length)) return;
    const t = window.setTimeout(() => {
      autoDesigned.current = true;
      const who = firstName ? { customer: firstName } : {};
      const known = adviceFrom(bill, []);
      if (known) return setOpening(known);
      if (!props.jobId) return setOpening({ kind: "ask", ...who });
      setOpening({ kind: "looking", ...who });
      void askSol().then((got) => {
        const advice = got ? adviceFrom(got.fields, got.notes) : null;
        setOpening((now) =>
          now?.kind !== "looking"
            ? now
            : (advice ?? {
                kind: "ask",
                ...who,
                note: "I couldn't find what the home uses in the notes: add the bill for a recommendation.",
              }),
        );
      });
    }, 400);
    return () => window.clearTimeout(t);
    // Once, as the roof opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** A press on Sol's opening: the three designs made, the one asked for in front. */
  const designForGoal = (goal: DesignGoal) => {
    setOpening(null);
    void designForMe(false, goal);
  };
  const suggestions = suggesting
    ? suggestInverters({
        arrayKw: summary.kw,
        inverters: props.inverters,
        panel: chosenPanel?.electrical,
        strings: strings.map((x) => x.panels.length),
      })
    : [];
  // The batteries that work with the inverters on the design (10 Nov 2026, Martin: a Sigenergy controller was offered a
  // Sungrow battery): the same maker as a hybrid, or AC coupled. The rest are a press away.
  const [allBatteries, setAllBatteries] = useState(false);
  const fittedInverters = fitted.map((f, n) => ({
    name: f.name,
    ...(fittedItems[n]?.hybrid !== undefined ? { hybrid: fittedItems[n]?.hybrid } : {}),
  }));
  const batteriesThatFit = props.batteries.filter((b) => batteryFits(b, fittedInverters));
  const batteriesShown = allBatteries ? props.batteries : batteriesThatFit;
  // How much storage the home needs, by rule (`battery-suggest.ts`): from what the panels make each month and, with the bill in, the home's evenings.
  const batteryIdea =
    menu === "batteries" && (summary.panels > 0 || Boolean(existingThere))
      ? suggestBatteries({
          batteries: props.batteries,
          inverters: fitted.map((f, n) => ({
            name: f.name,
            ...(fittedItems[n]?.hybrid !== undefined ? { hybrid: fittedItems[n]?.hybrid } : {}),
          })),
          monthlyKwh: yearAll,
          dailyKwh: finance?.dailyKwh ?? null,
          selfUseShare: props.workspace.settings.bill.selfUseShare,
          eveningShare: DAY.eveningShare,
        })
      : null;
  /** What a press on one of Sol's suggestions or questions does (`SolNudges`). */
  /**
   * On from the quote to the proposal (15 Nov 2026, Martin): saved first (the proposal reads the saved design), then the
   * deal's proposal opens in the same window, or on its own page; a site with no deal shows why there is none yet.
   */
  const SAVING_FOR_PROPOSAL = "Saving the design…";
  // Why Proceed to proposal didn't go on, said under it (18 Nov 2026, Martin: "the proceed to proposal button isnt
  // working": a save refused, or no deal to put it on, showed nowhere he could see).
  const [proceedSaid, setProceedSaid] = useState<string | null>(null);
  const toProposal = async () => {
    if (proceedSaid === SAVING_FOR_PROPOSAL) return;
    setProceedSaid(null);
    if (!props.jobId) {
      if (props.onNeedDeal) return props.onNeedDeal();
      setProceedSaid("This roof isn't on a deal yet, so there's no proposal to open. Put it on a deal first.");
      return showSide("proposal");
    }
    setProceedSaid(SAVING_FOR_PROPOSAL);
    // Whatever goes wrong in saving is said here, never left at "Saving the design…" (23 Nov 2026, Martin).
    let kept: boolean;
    try {
      kept = await saveNow.current();
    } catch (e) {
      console.error("saving before the proposal failed", e);
      return setProceedSaid(
        `The design couldn't be saved, so the proposal can't open yet${e instanceof Error && e.message ? `: ${e.message}` : "."} Try again.`,
      );
    }
    if (!kept) {
      const why = typeof savedRef.current === "object" && savedRef.current ? savedRef.current.error : null;
      return setProceedSaid(
        why
          ? `The design couldn't be saved, so the proposal can't open yet: ${why}`
          : "The design couldn't be saved. Try again in a moment.",
      );
    }
    const proposal = `/design/deals/${encodeURIComponent(props.jobId)}/proposal`;
    if (window.parent === window) {
      setProceedSaid(null);
      return router.push(proposal);
    }
    // In the pop-up: the window round it opens the proposal, told which deal (it may not know it). Should nothing come
    // of it, the proposal opens in this window instead, never a press that does nothing (3 Dec 2026, Martin).
    setProceedSaid("Opening the proposal…");
    window.parent.postMessage({ renuablDesign: { proposal: props.jobId } }, window.location.origin);
    window.setTimeout(() => router.push(proposal), 2500);
  };
  const actOnNudge = (nudge: Nudge, action: NudgeAction, count?: number) => {
    setResumeSaid(true);
    const aside = () => setNudgesAside((list) => [...list, nudge.id]);
    if (/^(backup-|line-)/.test(action.act))
      setNudgeDone((list) => [...list, { id: nudge.id, ...(action.line ? { line: action.line } : {}) }]);
    switch (action.act) {
      case "suggest-inverter":
        openMenu("inverters");
        setSuggesting(true);
        return;
      case "find-usage":
        openMenu("bill");
        void askSol();
        return;
      case "open-bill":
        return openMenu("bill");
      case "string":
        // The strings box open first, so what came of it (strung, or why not and Find its datasheet) is on screen.
        pickTool("string");
        stringForMe();
        return;
      case "battery-menu":
        return openMenu("batteries");
      case "add-panels":
        return pickTool("panel");
      case "show-shade":
        setShadeOn(true);
        setShadeOpen(true);
        return aside();
      case "backup-yes":
        setBattery((b) => (b ? { ...b, backup: true } : b));
        setBackupAnswered(true);
        return changed();
      case "backup-no":
        // Kept on the battery, so the question isn't asked again the next time the roof is opened (20 Nov 2026, Martin).
        setBattery((b) => (b ? { ...b, backup: false } : b));
        setBackupAnswered(true);
        return changed();
      case "backup-both":
        setBackupAnswered(true);
        twoOptions(
          (d) => ({ ...d, ...(d.battery ? { battery: { ...d.battery, backup: false } } : {}), label: d.label ?? "Without backup" }),
          (d) => ({ ...d, ...(d.battery ? { battery: { ...d.battery, backup: true } } : {}), label: "With blackout backup" }),
        );
        return;
      case "finalise":
        if (quoteShort) shortQuote(false);
        return showSide("quote");
      case "request-preapproval":
        // Filed in Pre-approvals on the deal; the card then says it is requested (19 Nov 2026, Martin).
        void dealNetwork.request(summary.kw).then((why) => why && console.warn(`Pre-approval request not raised: ${why}`));
        return;
      case "open-preapprovals":
        // Shown underneath when the designer is the pop-up over a page, else gone to.
        if (window.parent !== window) goUnderneath(PRE_APPROVALS_HREF);
        else router.push(PRE_APPROVALS_HREF);
        return;
      case "ok":
        return aside();
      case "line-v2": {
        // In v2 alone, left out of v1: each decided for its own design, so neither is handed to the other.
        const line = costSystem(spec, quoteNow.form, props.workspace).lines.find((l) => l.label === action.line);
        if (!line || !versions) return aside();
        const key = lineKey(line);
        const list = everyQuote();
        const decide = (i: number, edit: LineEdit) => {
          if (list[i]) list[i] = { ...list[i], edits: { ...list[i].edits, [key]: edit } };
        };
        decide(versions.v2, { on: true, own: true, ...(count && count > 1 ? { qty: count } : {}) });
        decide(versions.v1, { removed: true, own: true });
        setQuotes(list);
        setSaved("changed");
        return;
      }
      case "line-on":
      case "line-off": {
        const line = costSystem(spec, quoteNow.form, props.workspace).lines.find((l) => l.label === action.line);
        if (!line) return aside();
        setQuote({
          ...quoteNow,
          edits: {
            ...quoteNow.edits,
            [lineKey(line)]: action.act === "line-on" ? { on: true, ...(count && count > 1 ? { qty: count } : {}) } : { removed: true },
          },
        });
        return;
      }
    }
  };
  /** Back on Sol's card: the last answer taken back, and its question asked again. */
  const nudgeBack = () => {
    const last = nudgeDone.at(-1);
    if (!last) return;
    setNudgeDone((list) => list.slice(0, -1));
    if (last.line) {
      const line = costSystem(spec, quoteNow.form, props.workspace).lines.find((l) => l.label === last.line);
      if (line) {
        // A cost decided for v2 alone is taken back from both versions.
        const key = lineKey(line);
        const list = everyQuote().map((q, i) => {
          if (i !== active && !q.edits[key]?.own) return q;
          const edits = { ...q.edits };
          delete edits[key];
          return { ...q, edits };
        });
        setQuotes(sharedHome(list, active));
        setSaved("changed");
      }
    } else {
      setBackupAnswered(false);
      setBattery((b) => {
        if (!b) return b;
        const next = { ...b };
        delete next.backup;
        return next;
      });
      changed();
    }
    setNudgesAside((list) => list.filter((id) => id !== last.id));
    setNudgeFocus({ id: last.id, at: Date.now() });
  };
  /**
   * A product's datasheet found online, then the panels strung by themselves once its figures are in (18 Nov 2026,
   * Martin: it found the sheet, then still said it wasn't on file until String automatically was pressed again; in a
   * demo that reads as a failure). If the next product is short of figures too, its sheet is looked for in turn.
   */
  const sheetFlow = useRef<{ step: "idle" | "restring" | "chain"; tries: number }>({ step: "idle", tries: 0 });
  // One search a product at a time: the one started in the background below and the one stringing asks for are the
  // same, so pressing String them while it runs waits for it rather than starting again. One that failed is let go,
  // so a press can try once more.
  const sheetSearches = useRef(new Map<string, Promise<{ ok: boolean; message: string }>>());
  const lookUpSheet = (missing: { kind: "panel" | "inverter"; sku: string; name: string }) => {
    const running = sheetSearches.current.get(missing.sku);
    if (running) return running;
    const search = (props.onFindSheet ? props.onFindSheet(missing) : Promise.resolve({ ok: false, message: "" }))
      .catch(() => ({ ok: false, message: "Its datasheet couldn't be looked for just now. Try again in a moment." }))
      .then((res) => {
        if (!res.ok) sheetSearches.current.delete(missing.sku);
        return res;
      });
    sheetSearches.current.set(missing.sku, search);
    return search;
  };
  const findSheet = async (missing: { kind: "panel" | "inverter"; sku: string; name: string }) => {
    if (!props.onFindSheet) return;
    setFindingSheet(true);
    setAutoNote({
      ok: false,
      note: `The ${missing.kind}'s figures aren't on file (${missing.name}), so I'm finding its datasheet online.`,
      missing,
    });
    const res = await lookUpSheet(missing);
    setFindingSheet(false);
    if (!res.ok) {
      sheetFlow.current = { step: "idle", tries: 0 };
      return setAutoNote({ ok: false, note: res.message, missing });
    }
    sheetFlow.current = { step: "restring", tries: sheetFlow.current.tries + 1 };
    setAutoNote({ ok: true, note: `${res.message.replace(/s*Press String automatically again.?$/, "")} Stringing the panels now…` });
  };
  /** Strings the panels by rule (`auto-string.ts`) in place of the strings drawn, and says what it did. */
  const stringForMe = () => {
    const done = autoStringDesign(
      design,
      fittedItems.map((i) => ({ electrical: i?.electrical, name: i?.name })),
      chosenPanel?.electrical,
      chosenPanel?.name,
    );
    // What stopped it, when a product's figures aren't on file: the panel first, then the first inverter without them.
    const lacking = !done.ok
      ? chosenPanel && !chosenPanel.electrical
        ? { kind: "panel" as const, sku: chosenPanel.sku, name: chosenPanel.name }
        : fittedItems.find((i) => i && !i.electrical)
      : undefined;
    const missing =
      lacking && "kind" in lacking ? lacking : lacking ? { kind: "inverter" as const, sku: lacking.sku, name: lacking.name } : undefined;
    setAutoNote({ ok: done.ok, note: done.note, ...(missing ? { missing } : {}), ...(done.why?.length ? { why: done.why } : {}) });
    if (!done.strings.length) return;
    setStrings(done.strings);
    setWiring(null);
    changed();
  };
  // A product on the design with no figures has its datasheet looked for as soon as there are panels to string, quietly
  // and while anything else goes on (18 Nov 2026, Martin: the search began only after String them failed a second
  // time; "it could be searching for it whilst the questions are being answered"). Once a product, never on its own
  // again; the figures reach the lists by themselves, so String them then strings at once.
  const sheetsAhead = useRef(new Set<string>());
  const lackingSheets = summary.panels
    ? [
        ...(chosenPanel && !chosenPanel.electrical ? [{ kind: "panel" as const, sku: chosenPanel.sku, name: chosenPanel.name }] : []),
        ...fittedItems.flatMap((i) => (i && !i.electrical ? [{ kind: "inverter" as const, sku: i.sku, name: i.name }] : [])),
      ]
    : [];
  const lackingKey = lackingSheets.map((s) => s.sku).join("|");
  useEffect(() => {
    if (!props.onFindSheet) return;
    for (const sheet of lackingSheets) {
      if (sheetsAhead.current.has(sheet.sku)) continue;
      sheetsAhead.current.add(sheet.sku);
      void lookUpSheet(sheet);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each product found short of figures
  }, [lackingKey]);
  // The figures found have reached the lists: string the panels now (or after a short wait, should they not change).
  const sheetFigures = `${chosenPanel?.electrical ? 1 : 0}|${fittedItems.map((i) => (i?.electrical ? 1 : 0)).join("")}`;
  useEffect(() => {
    if (sheetFlow.current.step !== "restring") return;
    const go = () => {
      if (sheetFlow.current.step !== "restring") return;
      sheetFlow.current = { ...sheetFlow.current, step: "chain" };
      stringForMe();
    };
    const t = window.setTimeout(go, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when the figures change, with the design as it is then
  }, [sheetFigures, autoNote]);
  // A product short of figures stops the stringing: its sheet is looked for at once, with no button to press (18 Nov 2026,
  // Martin: "rather than asking me whether to find it, he just goes ahead and starts"), then the next one in turn, at
  // most three in a row. A product whose sheet couldn't be found isn't tried again by itself (its button stays).
  const sheetsTried = useRef(new Set<string>());
  useEffect(() => {
    if (findingSheet || sheetFlow.current.step === "restring") return;
    const missing = autoNote?.missing;
    if (missing && props.onFindSheet && !sheetsTried.current.has(missing.sku) && sheetFlow.current.tries < 3) {
      sheetsTried.current.add(missing.sku);
      return void findSheet(missing);
    }
    sheetFlow.current = { step: "idle", tries: 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the note stringing leaves
  }, [autoNote]);
  // The guide's facts: what the design and the bill say now.
  const guideSuggested = (() => {
    const daily = dailyFromBillFields(bill);
    const size = daily ? quickSize({ kwhPerDay: daily }) : null;
    if (!size) return null;
    const battery = size.withBattery.eveningKwh >= EVENING_WORTH_STORING;
    const amount = Number(bill.amount) || 0;
    const per = { monthly: "a month", bimonthly: "every two months", quarterly: "a quarter", annual: "a year" }[bill.interval];
    return {
      kw: battery ? size.withBattery.kw : size.solar.kw,
      kwh: battery ? size.withBattery.batteryKwh : 0,
      spend: amount > 0 ? `$${amount.toLocaleString("en-AU")} ${per}` : null,
    };
  })();
  const guideFacts: GuideFacts = {
    // Always asked first (21 Nov 2026, Martin: a new site opened on "First, the home." when the register didn't answer).
    ...(props.address.trim() ? { lot: true } : {}),
    roof: quoteNow.form.roof,
    suggested: guideSuggested,
    target: guideTarget,
    panels: summary.panels,
    kw: summary.kw,
    inverters: fitted.length,
    unstrung: fitted.length ? Object.keys(centres).filter((k) => !strings.some((x) => x.panels.includes(k))).length : 0,
    ...(autoNote?.why?.length ? { leftWhy: autoNote.why } : {}),
    ...(roofCheckNow && hasSolar(roofCheckNow.things) ? { existingSolar: true } : {}),
    battery: battery ? { kwh: battery.kwh * battery.qty, ...(battery.backup ? { backup: true } : {}) } : null,
  };
  const guideNow = guideOn ? guideStep(guideAnswered, guideFacts) : null;
  const guideActive = guideOn && guiding(guideAnswered, guideFacts);
  // While panels go down (a row being dragged out, or Sol counting down to a size) the figures above the picture light up
  // and the system's size counts the row as it grows (19 Nov 2026, Martin: draw attention to the size as it is laid).
  const layingNow = laying ? ghosts.length : 0;
  const growing = layingNow > 0 || (guideOn && guideAnswered.includes("place") && !guideAnswered.includes("reached"));
  const liveKw = layingNow ? ((summary.panels + layingNow) * panelOf(design).watts) / 1000 : summary.kw;
  const livePanels = summary.panels + layingNow;
  // While Sol leads, look at the roof once for what is on it already, so he can ask about panels there before any are
  // laid (12 Nov 2026, Martin: nothing asked whether to replace the existing panels or work around them).
  const guideChecked = useRef("");
  useEffect(() => {
    if (!guideActive || roofCheckNow || guideChecked.current === spotKey) return;
    guideChecked.current = spotKey;
    void checkRoof();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a roof while Sol leads
  }, [guideActive, roofCheckNow, spotKey]);
  // What Sol would choose at the inverter and battery steps.
  const guideInverter =
    guideNow === "inverter" && summary.panels > 0
      ? (() => {
          const list = suggestInverters({ arrayKw: summary.kw, inverters: props.inverters, panel: chosenPanel?.electrical, strings: [] });
          const hybrid = (guideTarget?.kwh ?? 0) > 0;
          return list.find((x) => /hybrid/i.test(x.kind) === hybrid) ?? list[0] ?? null;
        })()
      : null;
  const batteryFor = (want: number) =>
    guideNow === "battery" && want > 0
      ? (() => {
          const idea = suggestBatteries({
            batteries: batteriesThatFit.length ? batteriesThatFit : props.batteries,
            inverters: fittedInverters,
            monthlyKwh: yearAll,
            dailyKwh: finance?.dailyKwh ?? null,
            selfUseShare: props.workspace.settings.bill.selfUseShare,
            eveningShare: DAY.eveningShare,
          });
          // Sol's first choice of battery, stacked to the size aimed for (12 Nov 2026: his suggestions are sized to the
          // whole roof, so two versions came out the same).
          const pick = idea.suggestions[0];
          return pick ? { ...pick, qty: Math.max(1, Math.ceil(want / pick.battery.kwh - 0.01)) } : null;
        })()
      : null;
  const guideBattery = batteryFor(guideTarget?.kwh ?? 0);
  // The bigger battery for the three free hours, when both versions were asked for (12 Nov 2026, Martin).
  const guideFreeBattery = batteryFor(guideTarget?.freeKwh ?? 0);
  const batteryNameOf = (b: typeof guideBattery) => (b ? `${b.qty > 1 ? `${b.qty} × ` : ""}${b.battery.name}` : null);
  // The panel Sol offers: the person's own favourite first, else the one on the design, else the first on the lists.
  const guidePanel = favourites.sorted("panels", props.catalogue)[0] ?? chosenPanel ?? null;
  /** Lay panels by hand towards a size: the guide counts down as they go down (Sol's "I'll show you where"). */
  const placeTo = (kw: number) => {
    setOpening(null);
    setGuideTarget({ kw: Math.round(kw * 10) / 10, kwh: 0 });
    setGuideAnswered((list) => [...new Set([...list, "home", "flat", "target", "existing", "panel", "place"] as GuideStepId[])]);
    setGuideOn(true);
    pickTool("panel");
  };
  /**
   * A second option on the proposal (19 Nov 2026, Martin: "sometimes i would like a second quote with a slight variation
   * - example one quote with battery and one without. one with battery black out back up and one without"): this design
   * made one way, a copy beside it the other, offered with it so the customer sees both prices.
   */
  const twoOptions = (mine: (d: RoofDesign) => RoofDesign, other: (d: RoofDesign) => RoofDesign) => {
    if (everyDesign().length >= MAX_DESIGNS) return false;
    const base = working();
    const copy: RoofDesign = { ...other(base), offer: true };
    delete copy.goal;
    delete copy.recommended;
    setQuotes([...everyQuote(), quoteNow]);
    const list = everyDesign();
    show([...list.map((d, i) => (i === active ? mine(base) : d)), copy], active);
    setVersions({ v1: active, v2: list.length });
    setSaved("changed");
    return true;
  };
  /** Back on Sol's lead: the last step answered is asked again. */
  const guideBack = () => setGuideAnswered((list) => list.slice(0, -1));
  const guideHandlers = {
    onHouse: (answer: "yes" | "self" | "search" | NearbyHome) => {
      if (answer === "search") return props.onSearchAddress?.();
      if (typeof answer === "object")
        return props.onPickAddress?.({
          line: answer.line,
          suburb: answer.suburb,
          state: "VIC",
          postcode: answer.postcode,
          lat: answer.lat,
          lng: answer.lng,
        });
      answerGuide("house");
    },
    onHome: (home: { phase: "single" | "three"; storeys: "single" | "double"; roof: "tile" | "tin" | "flat" }) => {
      setQuote({ ...quoteNow, form: { ...quoteNow.form, ...home } });
      answerGuide("home");
    },
    onFlat: (answer: { kliplok: boolean; tilt: number | null }) => {
      setGuideFlat(answer);
      answerGuide("flat");
    },
    onTarget: (target: GuideTarget | null) => {
      setGuideTarget(target);
      answerGuide("target");
    },
    onFind: () => void askSol(),
    // The panels already on the roof (12 Nov 2026, Martin): replaced, so new ones may go where they are, or worked round.
    onExisting: (replace: boolean | "none", details?: ExistingSystem | null) => {
      existingAsked.current = true;
      if (replace === "none") {
        noSolarRef.current = true;
        replacingRef.current = false;
        setReplacing(false);
        setRoofCheckNow((c) => (c ? { ...c, things: withoutExisting(c.things) } : c));
      } else {
        replacingRef.current = replace;
        setReplacing(replace);
        // Staying, what Sol was told is there is kept for the home; replaced, this design takes it off.
        setExisting(details ?? existingNow, replace);
        if (details) setExistingRev((n) => n + 1);
      }
      answerGuide("existing");
    },
    // The panel chosen, the pointer lays panels straight away (12 Nov 2026, Martin: no tray; Sol counts down to the
    // target as they go down). Choosing another panel opens the list first, then the place step starts placing.
    onPanel: (use: boolean) => {
      if (use && guidePanel && guidePanel.sku !== chosenPanel?.sku) choosePanel(guidePanel.sku);
      answerGuide("panel");
      if (!use) return openMenu("panels");
      answerGuide("place");
      pickTool("panel");
    },
    onPlace: () => {
      answerGuide("place");
      pickTool("panel");
    },
    onReached: (done: boolean) => {
      answerGuide("reached");
      if (!done) return pickTool("panel");
      pickTool("select");
      // No Kliplok on a flat roof: its line taken off the quote now the panels are down.
      if (quoteNow.form.roof === "flat" && !guideFlat.kliplok) {
        const line = costSystem(spec, quoteNow.form, props.workspace).lines.find((l) => /^Kliplok/i.test(l.label));
        if (line) setQuote({ ...quoteNow, edits: { ...quoteNow.edits, [lineKey(line)]: { removed: true } } });
      }
    },
    onShade: (yes: boolean) => {
      answerGuide("shade");
      if (yes) {
        setShadeOn(true);
        setArraysOpen(false);
      }
    },
    onInverter: (use: boolean | "choose") => {
      answerGuide("inverter");
      if (use === true && guideInverter) takeSuggestion(guideInverter);
      // The list, with the suggestions folded behind their button (19 Nov 2026, Martin: "i should click on it to see the options").
      if (use === "choose") openMenu("inverters");
    },
    onString: (yes: boolean) => {
      answerGuide("string");
      if (yes) stringForMe();
      else pickTool("string");
    },
    // Panels Sol's stringing left (12 Nov 2026, Martin: it left four and said nothing).
    onUnstrung: (what: "inverter" | "remove" | "hand" | "leave") => {
      if (what === "inverter") {
        // Asked again once another inverter is chosen: "Ready for me to string them?"
        setGuideAnswered((list) => list.filter((id) => id !== "string" && id !== "unstrung"));
        setAutoNote(null);
        openMenu("inverters");
        return;
      }
      answerGuide("unstrung");
      if (what === "hand") pickTool("string");
      if (what === "remove") {
        const left = new Set(Object.keys(centres).filter((k) => !strings.some((x) => x.panels.includes(k))));
        removePicks(everyPanel().filter((pk) => left.has(keyOf(pk))));
      }
    },
    onBattery: (add: boolean | "choose" | "both" | "pair") => {
      answerGuide("battery");
      // With and without a battery, as two options (19 Nov 2026, Martin).
      if (add === "pair" && guideBattery) {
        const b: DesignBattery = {
          sku: guideBattery.battery.sku,
          name: guideBattery.battery.name,
          kwh: guideBattery.battery.kwh,
          qty: guideBattery.qty,
          x: battery?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
          y: battery?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
        };
        twoOptions(
          (d) => ({ ...d, battery: b, label: d.label ?? "With a battery" }),
          (d) => {
            const next = { ...d, label: "Without a battery" };
            delete next.battery;
            return next;
          },
        );
        return;
      }
      if (add === "pair") add = true;
      // Both versions: this design takes the battery the panels fill, and a copy beside it the bigger one for the free
      // hours, offered on the proposal with it, so the customer sees both prices.
      if (add === "both" && guideBattery && guideFreeBattery && everyDesign().length < MAX_DESIGNS) {
        const at = (b: NonNullable<typeof guideBattery>): DesignBattery => ({
          sku: b.battery.sku,
          name: b.battery.name,
          kwh: b.battery.kwh,
          qty: b.qty,
          x: battery?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
          y: battery?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
        });
        const base = working();
        const mine: RoofDesign = { ...base, battery: at(guideBattery), label: base.label ?? "Battery from the panels" };
        const copy: RoofDesign = { ...base, battery: at(guideFreeBattery), label: `With the ${FREE_HOURS} free hours`, offer: true };
        delete copy.goal;
        delete copy.recommended;
        setQuotes([...everyQuote(), quoteNow]);
        const list = everyDesign();
        show([...list.map((d, i) => (i === active ? mine : d)), copy], active);
        setVersions({ v1: active, v2: list.length });
        setSaved("changed");
        return;
      }
      if (add === "both") add = true;
      if (add === true && guideBattery) {
        chooseBattery(guideBattery.battery);
        setBattery((b) => (b ? { ...b, qty: guideBattery.qty } : b));
      }
      if (add === "choose") openMenu("batteries");
    },
    onBackup: (yes: boolean | "both") => {
      answerGuide("backup");
      setBackupAnswered(true);
      if (yes === "both") {
        twoOptions(
          (d) => ({ ...d, ...(d.battery ? { battery: { ...d.battery, backup: false } } : {}), label: d.label ?? "Without backup" }),
          (d) => ({ ...d, ...(d.battery ? { battery: { ...d.battery, backup: true } } : {}), label: "With blackout backup" }),
        );
        return;
      }
      if (yes) {
        setBattery((b) => (b ? { ...b, backup: true } : b));
        changed();
      }
    },
    onStop: () => setGuideOn(false),
  };
  /**
   * Start again (12 Nov 2026, Martin: a reset under the design's name, asked first): the open design back to
   * nothing (no panels, inverter, battery, strings, marks, traced roof faces or hand changes to its quote; 12 Nov
   * 2026, Martin: the roof tracing persisted, and he doesn't want it), and Sol leading it from the start.
   */
  const [resetAsk, setResetAsk] = useState(false);
  const resetDesign = () => {
    const list = everyDesign();
    // The faces traced on this design come off the others too (dropFacesElsewhere), so they don't come back.
    const gone = list[active].faces;
    const ids = new Set(gone.map((f) => f.id));
    const shapes = new Set(gone.map((f) => JSON.stringify(f.points)));
    list.forEach((d, i) => {
      if (i === active) return;
      const lost = d.faces.filter((f) => ids.has(f.id) || shapes.has(JSON.stringify(f.points))).map((f) => `g:${f.id}:`);
      if (!lost.length) return;
      list[i] = {
        ...d,
        faces: d.faces.filter((f) => !ids.has(f.id) && !shapes.has(JSON.stringify(f.points))),
        strings: (d.strings ?? [])
          .map((st) => ({ ...st, panels: st.panels.filter((k) => !lost.some((p) => k.startsWith(p))) }))
          .filter((st) => st.panels.length),
      };
    });
    list[active] = {
      ...spot,
      faces: [],
      loose: [],
    };
    setQuotes(everyQuote().map((q, i) => (i === active ? { form: q.form, edits: {} } : q)));
    show(list, active);
    setSaved("changed");
    setGuideAnswered([]);
    setGuideTarget(null);
    setGuideOn(!costsHidden);
    setResetAsk(false);
  };
  // Sol drives the designer (1 Nov 2026, Martin): a request typed or spoken in the command bar, read at once when it is
  // a common one (`parseCommand`), else read by Sol against the design described in words (`/api/design/command`),
  // and carried out here as one change that undoes like any other.
  const [commandOpen, setCommandOpen] = useState(false);
  // Asking Sol is the prompt a finished design waits for: his cards come back once it has been opened.
  if (commandOpen && !solAsked) setSolAsked(true);
  const [commandText, setCommandText] = useState("");
  const [commandBusy, setCommandBusy] = useState(false);
  // Sol's thinking stays a moment once he has answered, to take off (sol-thinking.tsx).
  const commandShown = useSolLaunch(commandBusy);
  // What was just asked, shown with Sol thinking until he answers (9 Nov 2026, Martin: pressing Enter gave no sign he had it).
  const [asked, setAsked] = useState<string | null>(null);
  // Sol's question with options, when a request could mean different things; the request of the one chosen is run.
  const [choices, setChoices] = useState<{ question: string; options: Choice[] } | null>(null);
  const [otherText, setOtherText] = useState("");
  /** The design (by index) Sol has been asked to delete, waiting for the person's Yes (9 Nov 2026, Martin). */
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  // Sol's answer belongs to the design it was about (10 Nov 2026, Martin: a new design showed the last design's
  // chat). The design a reply came on is noted as it arrives (a command that opens another design, such as Design it
  // for me or a delete, sets both together, so its reply belongs to the design it opened); turning to another design
  // by hand puts away that reply, his question with options and a delete waiting for Yes. Not while he is working.
  const replyOn = useRef(active);
  useEffect(() => {
    if (commandReply || choices || confirmDelete !== null) replyOn.current = active;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a reply arrives, not when the design changes
  }, [commandReply, choices, confirmDelete]);
  useEffect(() => {
    if (commandBusy || replyOn.current === active) return;
    replyOn.current = active;
    setCommandReply(null);
    setChoices(null);
    setConfirmDelete(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the open design changes
  }, [active]);
  const commandBox = useRef<HTMLInputElement>(null);
  // "Did you know?" (10 Nov 2026, Martin: pointers for new users, a lightbulb to switch them off): each tip answers
  // what was just done, and its "Show me" does it.
  const tips = useDesignTips({
    busy: () => press.current !== null,
    onAct: (act) => {
      if (act === "pick-all") {
        pickTool("select");
        pickEveryPanel();
      } else if (act === "design-for-me") void designForMe(false);
      else stringForMe();
    },
  });
  /**
   * In the pop-up, Sol's panel put away (10 Nov 2026, Martin: it blocked the map and couldn't be closed, and pressing
   * Sol again started from scratch). Closing it only hides it: his last answer, the question and anything he offered
   * stay, and pressing Ask Sol brings the same panel back. A new answer brings it back by itself.
   */
  const [awayFrom, setAwayFrom] = useState<readonly unknown[] | null>(null);
  const solAway = awayFrom !== null && awayFrom[0] === commandReply && awayFrom[1] === commandBusy && awayFrom[2] === opening;
  const solPanel = useRef<HTMLDivElement | null>(null);
  // On a computer his chat box sits in the tray under him (30 Nov 2026, Martin): its size on screen, so the tray grows to
  // hold it and its outline is drawn out of his round and round the box.
  const [chatSize, setChatSize] = useState<{ w: number; h: number } | null>(null);
  const chatSeen = useRef<ResizeObserver | null>(null);
  const chatBoxRef = useCallback((el: HTMLDivElement | null) => {
    chatSeen.current?.disconnect();
    chatSeen.current = null;
    solPanel.current = el;
    if (!el) {
      setChatSize(null);
      return;
    }
    const read = () =>
      setChatSize((was) =>
        was && was.w === el.offsetWidth && was.h === el.offsetHeight ? was : { w: el.offsetWidth, h: el.offsetHeight },
      );
    read();
    chatSeen.current = new ResizeObserver(read);
    chatSeen.current.observe(el);
  }, []);
  const solPill = useRef<HTMLButtonElement>(null);
  const putSolAway = () => {
    setAwayFrom([commandReply, commandBusy, opening]);
    setCommandOpen(false);
    setCalcOpen(false);
  };
  /** The answer: replacing or adding to them, then what was asked laid again. */
  const answerExistingQ = (replace: boolean) => {
    existingAsked.current = true;
    setExistingQ(false);
    // Staying, with nothing known of them: ask what is there, so it can be counted.
    setExistingAsk(!replace && !existingNow);
    void answerExisting(replace);
  };
  // A press anywhere outside the panel (on the map, say) puts it away, as its cross does.
  useEffect(() => {
    if (!props.tight || solAway) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (solPanel.current?.contains(t) || solPill.current?.contains(t)) return;
      putSolAway();
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  });
  const letterOf = (i: number) => String.fromCharCode(65 + i);
  const designInWords = () =>
    [
      `Address: ${props.address}`,
      `Panels: ${summary.panels} × ${panel?.name ?? chosenPanel?.name ?? "panel"} (${summary.kw.toFixed(2)} kW), ${faces.length} traced roof faces${faces.length ? ` facing ${faces.map((fc) => compass(faceFacing(fc))).join(", ")}` : ""}.`,
      `Inverters: ${fitted.map((x) => `${x.name} (${x.kw} kW)`).join(", ") || "none"}. Battery: ${battery ? `${battery.qty} × ${battery.name} (${batteryKwh} kWh)` : "none"}.`,
      `Home: ${quoteNow.form.roof} roof, ${quoteNow.form.storeys} storey, ${quoteNow.form.phase} phase, pitch ${homePitch}°.`,
      strings.length
        ? `Strings: ${strings.map((x, i) => `${letterOf(i)} (${x.panels.length} panels): ${checks[i]?.words ?? ""}`).join(" | ")}`
        : "No strings yet.",
      `Ready to install: ${ready.map((r) => `${r.label} ${r.state}: ${r.words}`).join(" | ")}`,
      existingNow
        ? `Existing system on the home: ${existingLine(existingNow)}. This design ${quoteNow.existingOut ? "removes it" : "keeps it, and what it makes is counted"}.`
        : "No existing system recorded for the home.",
      finance
        ? `Bill: about ${finance.dailyKwh} kWh a day; bill ${finance.billNow} → ${finance.billAfter} a year; saving ${finance.saving}.`
        : "No bill entered.",
      `Panels on the lists: ${props.catalogue
        .slice(0, 30)
        .map((p) => p.name)
        .join("; ")}`,
      `Inverters on the lists: ${props.inverters
        .slice(0, 40)
        .map((x) => x.name)
        .join("; ")}`,
      `Batteries on the lists: ${props.batteries
        .slice(0, 30)
        .map((x) => x.name)
        .join("; ")}`,
    ].join("\n");
  /** The design with its prices (only for someone who sees costs), for the designer's Ask Sol (9 Nov 2026, Martin). */
  const designForSol = () => {
    const costing = costSystem(spec, quoteNow.form, props.workspace);
    const priced = (list: readonly { name: string; sku: string }[]) =>
      list.map((x) => ({ name: x.name, cost: listed(props.workspace, x.sku)?.cost ?? null }));
    return [
      designInWords(),
      pricesInWords({
        costsHidden,
        lines: costing.lines,
        priceIncGst: costing.priceIncGst,
        afterStcs: net,
        saving: finance?.saving ?? null,
        panels: priced(props.catalogue),
        inverters: priced(props.inverters),
        batteries: priced(props.batteries),
      }),
    ].join("\n");
  };
  // What Sol's side panel sees of this page (page-context.ts): the open design in words, which of the roof's designs it
  // is, the customer, and its price only for someone who may see it.
  usePageAbout(
    "Design tool",
    [
      `Design open: ${designs[active]?.label || `Design ${active + 1}`} (${active + 1} of ${designs.length}${
        designs.length > 1
          ? `; the others: ${designs
              .map((d, i) => d.label || `Design ${i + 1}`)
              .filter((_, i) => i !== active)
              .join(", ")}`
          : ""
      })${props.customerName ? ` for ${props.customerName}` : ""}.`,
      designInWords(),
      ...(net != null && !costsHidden ? [`Price after STCs (the quote's own): $${Math.round(net).toLocaleString("en-AU")} inc GST.`] : []),
    ].join("\n"),
  );
  /** Fills the roof to about so many kW: on the traced faces (those looking the way asked), else Google's roof model. */
  const fillTo = async (kw: number, facing?: Way, also?: Way): Promise<{ words: string; laid: number }> => {
    const watts = panelOf(design).watts || 475;
    const n = Math.max(1, Math.ceil((kw * 1000) / watts));
    lastLay.current = { kind: "fill", kw, ...(facing ? { facing } : {}), ...(facing && also ? { also } : {}) };
    const seen = await checkRoof();
    if (seen && hasSolar(seen.things) && !existingAsked.current) {
      askExisting();
      return { words: EXISTING_QUESTION, laid: 0 };
    }
    const check = inUse(seen);
    const avoid = check && avoidFor(check).length ? avoidFor(check) : undefined;
    const clear = [
      seen && hasSolar(seen.things) && replacingRef.current ? REPLACING_NOTE : null,
      check ? keptClearWords(check.things) : null,
      check ? notRoofWords(check.notRoof) : null,
    ]
      .filter(Boolean)
      .join(" ");
    const roofFaces = faces;
    if (roofFaces.length && facing && also && also !== facing) {
      // Two ways asked for (10 Nov 2026, Martin: "a 10 kW east west system"): about half on the faces looking each
      // way, the first way taking any the second can't hold.
      const name = (w: Way) => ({ N: "north", E: "east", S: "south", W: "west" })[w];
      const wayA = roofFaces.filter((fc) => facesWay(facing, faceFacing(fc)));
      const wayB = roofFaces.filter((fc) => facesWay(also, faceFacing(fc)));
      const missing = [...(wayA.length ? [] : [facing]), ...(wayB.length ? [] : [also])];
      if (missing.length) return { words: `No roof face looks ${missing.map(name).join(" or ")}.`, laid: 0 };
      const lay = (list: Face[], k: number) => (k > 0 ? packFaces(list, size, k, () => newId("p"), avoid).loose : []);
      let first = lay(wayA, Math.ceil(n / 2));
      const second = lay(wayB, n - first.length);
      if (first.length + second.length < n) first = lay(wayA, n - second.length);
      const used = new Set([...wayA, ...wayB].map((fc) => fc.id));
      setFaces(roofFaces.map((fc) => (used.has(fc.id) ? { ...fc, off: panelPlaces(fc, size).map((pl) => pl.index) } : fc)));
      setLoose([...first, ...second]);
      setStrings([]);
      changed();
      const laid = first.length + second.length;
      return {
        words: `${laid} panels, ${((laid * watts) / 1000).toFixed(2)} kW${laid < n ? ": only that many fit" : ""}: ${first.length} on the ${name(facing)}, ${second.length} on the ${name(also)}. Strings cleared: string them again.${clear ? ` ${clear}` : ""}`,
        laid,
      };
    }
    if (roofFaces.length) {
      const chosen = facing ? roofFaces.filter((fc) => facesWay(facing, faceFacing(fc))) : roofFaces;
      if (!chosen.length)
        return { words: `No traced roof face looks ${{ N: "north", E: "east", S: "south", W: "west" }[facing!]}.`, laid: 0 };
      const packed = packFaces(chosen, size, n, () => newId("p"), avoid);
      const ids = new Set(chosen.map((fc) => fc.id));
      setFaces(roofFaces.map((fc) => (ids.has(fc.id) ? (packed.faces.find((x) => x.id === fc.id) ?? fc) : fc)));
      setLoose(packed.loose);
      setStrings([]);
      changed();
      return {
        words: `${packed.loose.length} panels, ${((packed.loose.length * watts) / 1000).toFixed(2)} kW${packed.loose.length < n ? `: only that many fit` : ""}. Strings cleared: string them again.${clear ? ` ${clear}` : ""}`,
        laid: packed.loose.length,
      };
    }
    const found = await googleModelInPlace();
    if ("note" in found) return { words: `${found.note} Trace the roof's faces (T), then ask again.`, laid: 0 };
    let laid = suggestPanels(found.model, spot, n, size, () => newId("p"), found.offset, avoid);
    if (facing) laid = laid.filter((p) => facesWay(facing, panelFacing(p)));
    if (!laid.length) return { words: "Nothing fits that way round on Google's roof data: trace the roof faces and ask again.", laid: 0 };
    setLoose(laid);
    setStrings([]);
    changed();
    return {
      words: `${laid.length} panels, ${((laid.length * watts) / 1000).toFixed(2)} kW from Google's roof data${laid.length < n ? ": only that many fit" : ""}. Check it against the photo.${clear ? ` ${clear}` : ""}`,
      laid: laid.length,
    };
  };
  // A whole system asked for at once ("load 8 kW of panels, an inverter and a battery", 3 Nov 2026, Martin): the panels go
  // down first, then on the next render, with the design's kW and output known, the inverter and the battery are chosen:
  // by name when named, else by the same rules as "Suggest one" and "Recommended for this home".
  // From the calculator, the battery's size wanted (kWh, stacked to it) and whether a module is held for blackouts.
  const systemAsk = useRef<{ inverter?: string; battery?: string; batteryKwh?: number; backup?: boolean } | null>(null);
  const [systemTick, setSystemTick] = useState(0);
  // What the inverter and battery step chose, said after the panels' line (it lands after the reply is set).
  const [systemWords, setSystemWords] = useState("");
  useEffect(() => {
    const ask = systemAsk.current;
    if (!ask || !summary.panels) return;
    systemAsk.current = null;
    const words: string[] = [];
    const wantsBattery = ask.battery !== undefined;
    let inverter: { item: CatalogueInverter; count: number } | null = null;
    if (ask.inverter !== undefined) {
      if (ask.inverter) {
        const named = pickByQuery(props.inverters, ask.inverter);
        inverter = named ? { item: named, count: 1 } : null;
        if (!named) words.push(`no inverter on your lists matches “${ask.inverter}”`);
      } else {
        const ideas = suggestInverters({ arrayKw: summary.kw, inverters: props.inverters, panel: chosenPanel?.electrical, strings: [] });
        const phase = quoteNow.form.phase === "three" ? "Three" : "Single";
        const idea =
          ideas.find((s) => s.kind.startsWith(phase) && /hybrid/i.test(s.kind) === wantsBattery) ??
          ideas.find((s) => s.kind.startsWith(phase)) ??
          ideas[0];
        inverter = idea ? { item: idea.inverter, count: idea.count } : null;
        if (!idea) words.push("no inverter on your lists suits these panels");
      }
      if (inverter) {
        const { item, count } = inverter;
        setFitted(
          Array.from({ length: count }, (_, n) => ({
            sku: item.sku,
            name: item.name,
            kw: item.kw,
            x: fitted[n]?.x ?? cm((view.x + view.w * (0.8 - n * 0.06) - ROOF_IMAGE.width / 2) * scale),
            y: fitted[n]?.y ?? cm((view.y + view.h * 0.36 - ROOF_IMAGE.height / 2) * scale),
          })),
        );
        words.push(`${count > 1 ? `${count} × ` : ""}${item.name}`);
      }
    }
    if (wantsBattery) {
      let pick: { battery: CatalogueBattery; qty: number } | null = null;
      // A maker or model named narrows the choice; either way it is stacked to what the home needs.
      const pool = ask.battery ? allByQuery(props.batteries, ask.battery) : props.batteries;
      if (!pool.length) words.push(`no battery on your lists matches “${ask.battery}”`);
      else {
        const onDesign = inverter
          ? [{ name: inverter.item.name, ...(inverter.item.hybrid !== undefined ? { hybrid: inverter.item.hybrid } : {}) }]
          : fitted.map((x, n) => ({
              name: x.name,
              ...(fittedItems[n]?.hybrid !== undefined ? { hybrid: fittedItems[n]?.hybrid } : {}),
            }));
        const idea = suggestBatteries({
          batteries: pool,
          inverters: onDesign,
          monthlyKwh: yearAll,
          dailyKwh: finance?.dailyKwh ?? null,
          selfUseShare: props.workspace.settings.bill.selfUseShare,
          eveningShare: DAY.eveningShare,
        }).suggestions[0];
        pick = idea ? { battery: idea.battery, qty: idea.qty } : null;
        // A size asked for (the calculator): the same battery, stacked to it.
        if (pick && ask.batteryKwh && pick.battery.kwh > 0)
          pick = { ...pick, qty: Math.max(1, Math.round(ask.batteryKwh / pick.battery.kwh)) };
        if (!idea) words.push("no battery on your lists suits this home");
      }
      if (pick) {
        setBattery({
          sku: pick.battery.sku,
          name: pick.battery.name,
          kwh: pick.battery.kwh,
          qty: pick.qty,
          ...(ask.backup ? { backup: true, ...(pick.qty > 1 ? { reserve: true } : {}) } : {}),
          x: battery?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
          y: battery?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
        });
        words.push(
          `${pick.qty > 1 ? `${pick.qty} × ` : ""}${pick.battery.name} (${Math.round(pick.battery.kwh * pick.qty * 10) / 10} kWh)`,
        );
        if (ask.backup) words.push(pick.qty > 1 ? "blackout backup, one module kept for it" : "blackout backup");
      }
    }
    changed();
    setSystemWords(words.length ? `${words.join(" · ")}.` : "");
    // Only when a whole system has just had its panels laid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systemTick]);
  // Every box over the designer closes on a press anywhere outside it (8 Nov 2026, Martin), as well as by its cross.
  // A box and the button that opens it carry `data-popup`; the strings box also stays while stringing on the roof.
  const anyBox =
    commandOpen ||
    choices !== null ||
    confirmDelete !== null ||
    sending ||
    noDealOpen ||
    readyOpen ||
    liveOpen ||
    keysOpen ||
    mineIntro ||
    arraysOpen ||
    // Sol's opening while he isn't still looking, and his calculator.
    (opening !== null && opening.kind !== "looking") ||
    calcOpen ||
    tool === "string";
  useEffect(() => {
    if (!anyBox) return;
    const away = (e: PointerEvent) => {
      const at = e.target as Element | null;
      if (!at || at.closest("[data-popup]")) return;
      const onRoof = Boolean(svg.current?.contains(at));
      setCommandOpen(false);
      setChoices(null);
      setConfirmDelete(null);
      setSending(false);
      setNoDealOpen(false);
      setReadyOpen(false);
      setLiveOpen(false);
      setKeysOpen(false);
      setMineIntro(false);
      setArraysOpen(false);
      if (opening?.kind !== "looking") setOpening(null);
      setCalcOpen(false);
      // Stringing goes on while the roof is pressed (a press off the panels there puts it down already).
      if (tool === "string" && !onRoof) pickTool("select");
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  });
  // Rows asked for with a size: once the panels for that size are down, they are put in the rows (and turned, if asked).
  const rowsNext = useRef<{ rows: number; landscape?: boolean } | null>(null);
  useEffect(() => {
    const want = rowsNext.current;
    if (!want || !loose.length) return;
    rowsNext.current = null;
    const group = loose.map((p) => (want.landscape === undefined ? p : laidAs(p, want.landscape)));
    setLoose(inRows(group, size, want.rows));
    if (want.landscape !== undefined) setAddLandscape(want.landscape);
  }, [loose, size]);
  /** The existing panels being replaced (or kept clear of again), and what was last laid by rule laid again for it. */
  const existingPanels = async (replace: boolean): Promise<string> => {
    replacingRef.current = replace;
    setReplacing(replace);
    setExisting(existingNow, replace);
    const said = replace
      ? "The existing panels are being replaced: new panels may go where they are."
      : "Keeping clear of the existing panels again.";
    const last = lastLay.current;
    if (!last) return `${said} Lay the panels and I'll use it.`;
    if (last.kind === "mine") {
      await designForMe(false, last.goal);
      return said;
    }
    return `${said} ${(await fillTo(last.kw, last.facing, last.also)).words}`;
  };
  /** The split chip's answer: the panels shared across two faces, or back on one, laid again by Design it for me. */
  const answerSplit = async (on: boolean) => {
    if (commandBusy) return;
    const word = splitOffer;
    splitRef.current = on;
    setSplitting(on);
    setCommandBusy(true);
    setAsked(on ? `Split some to the ${word ?? "other"} face.` : "Keep them on one face.");
    setCommandReply(null);
    setSystemWords("");
    try {
      const last = lastLay.current;
      await designForMe(false, last?.kind === "mine" ? last.goal : "return");
      setCommandReply(
        on ? `Shared across two faces: about half on the ${word ?? "other"} face.` : "Back on one face, the sunniest that holds them all.",
      );
    } finally {
      setCommandBusy(false);
      setAsked(null);
    }
  };
  const answerExisting = async (replace: boolean) => {
    if (commandBusy) return;
    setCommandBusy(true);
    setAsked(replace ? "The existing panels are being replaced." : "Keep clear of the existing panels.");
    setCommandReply(null);
    setSystemWords("");
    try {
      setCommandReply(await existingPanels(replace));
    } finally {
      setCommandBusy(false);
      setAsked(null);
    }
  };
  const runCommand = async (command: DesignCommand): Promise<string> => {
    switch (command.do) {
      case "replaceExisting":
        return existingPanels(true);
      case "keepExisting":
        return existingPanels(false);
      case "targetKw":
        if (!command.facing && summary.panels > 0 && Math.abs(summary.kw - command.kw) <= Math.max(0.5, command.kw * 0.05))
          return `The panels already make ${summary.kw.toFixed(2)} kW: left as they are.`;
        return (await fillTo(command.kw, command.facing, command.also)).words;
      case "system": {
        // The panels already make about that size, and no direction was asked for: they stay as they are, and only the
        // inverter and battery follow (8 Nov 2026, Martin: adding a battery re-laid his panels).
        const keep = !command.facing && summary.panels > 0 && Math.abs(summary.kw - command.kw) <= Math.max(0.5, command.kw * 0.05);
        const done = keep
          ? { words: `Panels kept as they are (${summary.kw.toFixed(2)} kW).`, laid: summary.panels }
          : await fillTo(command.kw, command.facing, command.also);
        if (!done.laid) return done.words;
        systemAsk.current = {
          ...(command.inverter !== undefined ? { inverter: command.inverter } : {}),
          ...(command.battery !== undefined ? { battery: command.battery } : {}),
        };
        setSystemTick((n) => n + 1);
        return done.words.replace(" Strings cleared: string them again.", "");
      }
      case "battery": {
        // No product named: the inverter's own maker by rule; a maker or model named: that one. Either way stacked to
        // what the home needs (`suggestBatteries`), not one module (8 Nov 2026, Martin: a Sigenergy controller on the
        // design, "add the storage it needs").
        const pool = command.query ? allByQuery(props.batteries, command.query) : props.batteries;
        if (!pool.length)
          return command.query ? `No battery on your lists matches “${command.query}”.` : "There are no batteries on your price lists.";
        const idea =
          summary.panels > 0
            ? suggestBatteries({
                batteries: pool,
                inverters: fitted.map((f, n) => ({
                  name: f.name,
                  ...(fittedItems[n]?.hybrid !== undefined ? { hybrid: fittedItems[n]?.hybrid } : {}),
                })),
                monthlyKwh: yearAll,
                dailyKwh: finance?.dailyKwh ?? null,
                selfUseShare: props.workspace.settings.bill.selfUseShare,
                eveningShare: DAY.eveningShare,
              })
            : null;
        const pick = idea?.suggestions[0];
        if (!pick) {
          const to = pickByQuery(pool, command.query) ?? pool[0];
          chooseBattery(to);
          return `Battery: ${to.name}.${summary.panels ? "" : " Lay the panels and I can size it to the home."}`;
        }
        setBattery({
          sku: pick.battery.sku,
          name: pick.battery.name,
          kwh: pick.battery.kwh,
          qty: pick.qty,
          ...(battery?.backup ? { backup: true, ...(battery.reserve ? { reserve: true } : {}) } : {}),
          x: battery?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
          y: battery?.y ?? cm((view.y + view.h * 0.62 - ROOF_IMAGE.height / 2) * scale),
        });
        changed();
        const total = Math.round(pick.battery.kwh * pick.qty * 10) / 10;
        return `Battery: ${pick.qty > 1 ? `${pick.qty} × ` : ""}${pick.battery.name}, ${total} kWh. ${idea?.note ?? ""}`.trim();
      }
      case "noBattery":
        setBattery(undefined);
        changed();
        return "Battery taken off.";
      case "inverter": {
        const to = pickByQuery(props.inverters, command.query);
        if (!to) return `No inverter on your lists matches “${command.query}”.`;
        if (clashesWithSupply(to, quoteNow.form.phase)) return clashRefusal(to.name);
        setFitted([
          {
            sku: to.sku,
            name: to.name,
            kw: to.kw,
            x: fitted[0]?.x ?? cm((view.x + view.w * 0.8 - ROOF_IMAGE.width / 2) * scale),
            y: fitted[0]?.y ?? cm((view.y + view.h * 0.36 - ROOF_IMAGE.height / 2) * scale),
          },
        ]);
        setStrings(strings.map((x) => ({ id: x.id, panels: x.panels, mppt: 0 })));
        changed();
        return `Inverter: ${to.name}.`;
      }
      case "panel": {
        const to = pickByQuery(props.catalogue, command.query);
        if (!to) return `No panel on your lists matches “${command.query}”.`;
        choosePanel(to.sku);
        return `Panel: ${to.name}.`;
      }
      case "explainString": {
        const i = command.letter.charCodeAt(0) - 65;
        const x = strings[i];
        if (!x) return `There's no string ${command.letter}.`;
        pickTool("string");
        setChecking(x.id);
        return `String ${command.letter}: ${checks[i]?.words ?? "no check yet."}`;
      }
      case "stringAuto":
        stringForMe();
        return "Strung by rule: see the note on the picture.";
      case "designForMe":
        void designForMe();
        return "Making the three designs.";
      case "pitch":
        setQuote({ ...quoteNow, form: { ...quoteNow.form, pitch: command.degrees, pitchSet: true } });
        return `Roof pitch ${command.degrees}°.`;
      case "flat":
        setQuote({ ...quoteNow, form: { ...quoteNow.form, roof: "flat", pitchSet: true } });
        return "A flat roof: new panels lie flat.";
      case "phase":
        setQuote({ ...quoteNow, form: { ...quoteNow.form, phase: command.phase } });
        return `${command.phase === "three" ? "Three" : "Single"}-phase power.`;
      case "storeys":
        setQuote({ ...quoteNow, form: { ...quoteNow.form, storeys: command.storeys } });
        return `${command.storeys === "double" ? "Double" : "Single"} storey.`;
      case "tilt": {
        const on = panelPicks.length ? panelPicks : everyPanel();
        if (!on.length) return "There are no panels to tilt yet.";
        amend((p) => ({ ...p, tilt: Math.min(TILT.max, command.degrees) }), on);
        return `Tilted ${panelPicks.length ? "the picked" : "all"} ${on.length} panels to ${Math.min(TILT.max, command.degrees)}°.`;
      }
      case "orient": {
        const on = panelPicks.length ? panelPicks : everyPanel();
        setAddLandscape(command.landscape);
        if (!on.length) return `New panels go down ${command.landscape ? "landscape" : "portrait"}.`;
        turnLandscape(command.landscape, on);
        return `${panelPicks.length ? "The picked" : "All"} ${on.length} panels laid ${command.landscape ? "landscape" : "portrait"}, rows kept. Check the strings.`;
      }
      case "rotate": {
        const on = panelPicks.length ? panelPicks : everyPanel();
        if (!on.length) return "There are no panels to turn yet.";
        turn(command.degrees, on);
        return `${panelPicks.length ? "The picked" : "All"} panels turned ${command.degrees > 0 ? "+" : ""}${command.degrees}°.`;
      }
      case "rows": {
        // A size asked for too ("10 kW in two rows"): that size laid first by the rules, then, once they are down, put in
        // the rows (`rowsNext`, below).
        if (command.kw) {
          rowsNext.current = { rows: command.rows, landscape: command.landscape };
          const done = await fillTo(command.kw, command.facing);
          if (!done.laid) {
            rowsNext.current = null;
            return done.words;
          }
          return `${done.laid} panels, ${((done.laid * (panelOf(design).watts || 475)) / 1000).toFixed(2)} kW, in ${Math.min(command.rows, done.laid)} rows${command.landscape === undefined ? "" : command.landscape ? ", landscape" : ", portrait"}. Drag them into place if they need it, and string them.`;
        }
        const on = panelPicks.length ? panelPicks : everyPanel();
        if (!on.length) return "There are no panels to lay in rows yet: ask for a size too (“10 kW in two rows”).";
        const next = byHand(on);
        const group = next.loose
          .filter((p) => next.ids.includes(p.id))
          .map((p) => (command.landscape === undefined ? p : laidAs(p, command.landscape)));
        const laid = new Map(inRows(group, size, command.rows).map((p) => [p.id, p]));
        if (command.landscape !== undefined) setAddLandscape(command.landscape);
        setFaces(next.faces);
        setStrings(next.strings);
        setLoose(next.loose.map((p) => laid.get(p.id) ?? p));
        setPicks(next.ids.map((id): Pick => ({ kind: "loose", id })));
        changed();
        return `${on.length} panels in ${Math.min(command.rows, on.length)} ${command.rows === 1 ? "row" : "rows"}${command.landscape === undefined ? "" : command.landscape ? ", landscape" : ", portrait"}, where they stood. Drag them into place if they need it, and check the strings.`;
      }
      case "removePanels": {
        const on = panelPicks.length ? panelPicks : everyPanel();
        if (!on.length) return "There are no panels on this design.";
        removePicks(on);
        return `${panelPicks.length ? "The picked" : "All"} ${on.length} panels taken off. Ctrl+Z puts them back.`;
      }
      case "deleteDesign": {
        // Asked first, never done straight away: the card below waits for a Yes (9 Nov 2026, Martin).
        const count = everyDesign().length;
        const n = command.which ?? active + 1;
        if (n < 1 || n > count) return `There's no Design ${n}: this roof has ${count === 1 ? "one design" : `${count} designs`}.`;
        if (count <= 1) return "This is the only design on the roof, so it can't be deleted. I can take its panels off instead.";
        setConfirmDelete(n - 1);
        return "";
      }
      case "relay": {
        if (!summary.panels) return "There are no panels to lay again yet.";
        return (await fillTo(summary.kw)).words;
      }
      case "move": {
        const on = panelPicks.length ? panelPicks : everyPanel();
        if (!on.length) return "There are no panels to move yet.";
        nudge(command.east, command.south, on);
        const way = [
          command.south ? `${Math.abs(command.south)} m ${command.south > 0 ? "south" : "north"}` : "",
          command.east ? `${Math.abs(command.east)} m ${command.east > 0 ? "east" : "west"}` : "",
        ]
          .filter(Boolean)
          .join(" and ");
        return `${panelPicks.length ? "The picked" : "All"} panels moved ${way}.`;
      }
      case "undo":
        undo();
        return "Undone.";
      case "redo":
        redo();
        return "Redone.";
      case "choose":
        setChoices({ question: command.question, options: command.options });
        setOtherText("");
        return "";
      case "answer":
        return command.words;
    }
  };
  /**
   * The calculator's Design this: that much solar laid on the roof, then the inverter and a battery of about the size
   * worked out (with the module held for blackouts), as Ask Sol's "load 8 kW PV + a battery" does.
   */
  const designFromCalc = async (size: KwSize, choice: BatteryChoice, phase: "single" | "three") => {
    setCalcOpen(false);
    setOpening(null);
    setCommandBusy(true);
    try {
      if (phase !== quoteNow.form.phase) await runCommand({ do: "phase", phase });
      if (choice === "none" && battery) await runCommand({ do: "noBattery" });
      const done = await fillTo(size.kw);
      if (done.laid) {
        systemAsk.current = {
          inverter: "",
          ...(choice !== "none"
            ? { battery: "", ...(size.batteryKwh ? { batteryKwh: size.batteryKwh } : {}), backup: choice === "backup" }
            : {}),
        };
        setSystemTick((n) => n + 1);
      }
      setCommandReply(done.words.replace(" Strings cleared: string them again.", ""));
    } finally {
      setCommandBusy(false);
    }
  };

  const deleteConfirmed = () => {
    const i = confirmDelete;
    setConfirmDelete(null);
    if (i === null || i >= everyDesign().length || everyDesign().length <= 1) return;
    removeDesign(i);
    setCommandReply(`Design ${i + 1} deleted. Save to keep it that way.`);
  };
  const cancelDelete = () => {
    setConfirmDelete(null);
    setCommandReply("Nothing deleted: the design is as it was.");
  };
  const sendCommand = async (raw: string) => {
    const text = raw.trim();
    if (!text || commandBusy) return;
    // A Yes or a No typed to the delete question answers it.
    const answer = confirmDelete !== null ? confirmWord(text) : null;
    if (answer) {
      if (answer === "yes") deleteConfirmed();
      else cancelDelete();
      setCommandText("");
      setCommandOpen(false);
      return;
    }
    // "Design this with me, step by step" (the example Tab takes): Sol leads the design from its first question (the
    // home), keeping what is on the design and what has been answered once there are panels.
    if (asksForGuide(text) && !costsHidden) {
      if (!summary.panels) {
        setGuideAnswered([]);
        setGuideTarget(null);
      }
      setGuideOn(true);
      setCommandText("");
      setCommandReply(null);
      setCommandOpen(false);
      return;
    }
    setCommandBusy(true);
    setAsked(text);
    setCommandText("");
    setCommandReply(null);
    setChoices(null);
    setConfirmDelete(null);
    setSystemWords("");
    try {
      const quick = parseCommand(text);
      if (quick) setCommandReply((await runCommand(quick)) || null);
      else {
        const res = await fetch("/api/design/command", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, design: designForSol() }),
        });
        const j = (await res.json().catch(() => ({}))) as { ok?: boolean; command?: DesignCommand; message?: string };
        setCommandReply((j.ok && j.command ? await runCommand(j.command) : (j.message ?? "Sol couldn't read that.")) || null);
      }
      setCommandText("");
      // The box goes once he has acted (8 Nov 2026, Martin): his words stay at the foot of the picture for a while.
      setCommandOpen(false);
    } finally {
      setCommandBusy(false);
      setAsked(null);
    }
  };
  useEffect(() => {
    if (!choices) return;
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= choices.options.length) {
        e.preventDefault();
        void sendCommand(choices.options[n - 1].request);
      } else if (e.key === "Escape") setChoices(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  // In the pop-up the box stays under Sol's reply: the cursor goes back into it, ready for the next thing.
  useEffect(() => {
    if (props.tight && commandReply) commandBox.current?.focus();
  }, [props.tight, commandReply]);
  useEffect(() => {
    if (!commandReply || commandOpen || props.tight) return;
    const t = window.setTimeout(() => setCommandReply(null), 9000);
    return () => window.clearTimeout(t);
  }, [commandReply, commandOpen, props.tight]);
  // "/" opens the command bar, as on the design home; Escape closes it.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      setAwayFrom(null);
      setCommandOpen(true);
      requestAnimationFrame(() => commandBox.current?.focus());
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  // Lining panels up with the roof: while panels are being added, or are picked, every traced face's outline is
  // lit in gold, and the face they stand on shows how far they are from each of its edges.
  const guide = tool === "panel" || tool === "rule" || pickedPanels.length > 0;
  /**
   * How far the panels are from what is around them: **four distances, square to the panels** (off each side of
   * the group, in the panels' own directions), each to the first traced roof edge or guide line that way. The
   * gutter, the ridge and the two ends, which is what a layout is measured from: not a line to every edge of the
   * face, which on a roof with many edges crossed and overlapped.
   */
  const measures = (() => {
    const group = pickedPanels.length ? pickedPanels : tool === "panel" ? ghosts : [];
    if (!group.length) return [];
    const edges = [...faces.flatMap((face) => face.points.map((a, i) => ({ a, b: face.points[(i + 1) % face.points.length] }))), ...rules];
    if (!edges.length) return [];
    const corners = group.flatMap((p) => [...looseCorners(p, size)]);
    // The panels' own frame: along their long edge, and across it.
    const turned = (group[0].angle * Math.PI) / 180;
    const along = { x: Math.sin(turned), y: -Math.cos(turned) };
    const across = { x: Math.cos(turned), y: Math.sin(turned) };
    const spread = (axis: Point) => {
      const at = corners.map((c) => c.x * axis.x + c.y * axis.y);
      return { least: Math.min(...at), most: Math.max(...at) };
    };
    const [l, w] = [spread(along), spread(across)];
    const midL = (l.least + l.most) / 2;
    const midW = (w.least + w.most) / 2;
    const place = (onAlong: number, onAcross: number): Point => ({
      x: onAlong * along.x + onAcross * across.x,
      y: onAlong * along.y + onAcross * across.y,
    });
    const rays = [
      { from: place(l.most, midW), way: along },
      { from: place(l.least, midW), way: { x: -along.x, y: -along.y } },
      { from: place(midL, w.most), way: across },
      { from: place(midL, w.least), way: { x: -across.x, y: -across.y } },
    ];
    return rays.flatMap(({ from, way }) => {
      let gap = Infinity;
      for (const { a, b } of edges) {
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const cross = way.x * ey - way.y * ex;
        if (Math.abs(cross) < 1e-9) continue;
        const t = ((a.x - from.x) * ey - (a.y - from.y) * ex) / cross;
        const on = ((a.x - from.x) * way.y - (a.y - from.y) * way.x) / cross;
        if (t >= 0 && t < gap && on >= 0 && on <= 1) gap = t;
      }
      return gap < 60 ? [{ gap, from, to: { x: from.x + way.x * gap, y: from.y + way.y * gap }, way }] : [];
    });
  })();
  /**
   * The mark in the middle of a panel: an arrow pointing the way it faces (down its slope), or a ring when it
   * lies flat and faces nowhere.
   */
  const aspect = (centre: Point, facing: number, tilt: number, colour: string, weight = 0.8) => {
    const [cx, cy] = px(centre);
    if (tilt === 0)
      return <circle cx={cx} cy={cy} r={0.16 / scale} fill="none" stroke={colour} strokeWidth={weight * u} pointerEvents="none" />;
    const a = (facing * Math.PI) / 180;
    const reach = 0.36 / scale;
    const [tx, ty] = [cx + Math.sin(a) * reach, cy - Math.cos(a) * reach];
    const barb = (off: number) => `${tx - (Math.sin(a + off) * 0.22) / scale},${ty + (Math.cos(a + off) * 0.22) / scale}`;
    return (
      <path
        d={`M${cx - Math.sin(a) * reach},${cy + Math.cos(a) * reach} L${tx},${ty} M${barb(0.55)} L${tx},${ty} L${barb(-0.55)}`}
        fill="none"
        stroke={colour}
        strokeWidth={weight * u}
        strokeLinecap="round"
        strokeLinejoin="round"
        pointerEvents="none"
      />
    );
  };

  // On a phone, upright or sideways (21 Nov 2026, Martin: it covered the picture and showed one design at a time), the menu
  // is drawn smaller and wider, within the picture's height, so several designs and more of each show.
  const compactMenu = props.tight && (phone || sideways);
  // On a phone held upright (21 Nov 2026, Martin: "the design page should overlay everything like a popup screen"), it
  // is a sheet over the whole screen with its own close, its type a little smaller (0.85 of full size).
  const sheetMenu = props.tight && phone;
  const designsMenu = (
    <div
      {...(sheetMenu
        ? { role: "dialog", "aria-label": "Designs" }
        : compactMenu
          ? // Its height in an inline style: a class naming the picture's height is drawn back up by globals.css.
            { style: { maxHeight: "calc(var(--pic-h, 60vh) / 0.78 - 6rem)" } }
          : { "data-opened": true })}
      className={clsx(
        "overflow-y-auto text-ink",
        sheetMenu
          ? "fixed inset-0 z-[90] space-y-3 bg-[#2b2e33] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] [zoom:1.25]"
          : "absolute z-40 rounded-lg border border-line bg-surface shadow-lift",
        !sheetMenu && (compactMenu ? "space-y-2 p-2" : "space-y-3 p-3"),
        !sheetMenu && (compactMenu ? "w-[44rem] max-w-[calc((100vw-2.5rem)/0.78)] [zoom:1.15]" : "max-h-[70vh] w-[24rem] max-w-[85vw]"),
        !sheetMenu && (props.tight ? "right-0 top-full mt-2" : "left-0 top-full mt-2"),
      )}
    >
      {sheetMenu && (
        // Back to the roof on the left: the white cross in the top right corner is the window's, closing the designer.
        <div className="sticky -top-3 z-10 -mx-4 flex items-center gap-2 border-b border-line bg-[#2b2e33] py-2 pl-2 pr-16">
          <button
            type="button"
            onClick={() => openMenu(false)}
            aria-label="Back to the roof"
            title="Back to the roof"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-white/15"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <p className="flex items-center gap-2 text-base font-semibold">
            <Layers className="size-4" aria-hidden />
            Designs
            <span className="text-sm font-normal tabular-nums text-muted">
              {designs.length} of {MAX_DESIGNS}
            </span>
          </p>
        </div>
      )}
      {props.tight && !props.sitesOnly && (
        <div className={clsx("flex flex-wrap items-center gap-2 border-b border-line", compactMenu ? "pb-2" : "pb-3")}>
          {props.noDeal ? (
            <button
              type="button"
              onClick={() => {
                openMenu(false);
                if (saved === "changed") void save();
                setNoDealOpen(true);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-surface-2 px-4 text-sm font-medium text-ink-2 ring-1 ring-line hover:text-ink"
            >
              <Send className="size-4" aria-hidden /> Publish · put it on a deal first
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void publish()}
                disabled={saved === "saving" || publishing}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-ink hover:bg-forest disabled:bg-surface-2 disabled:text-muted"
              >
                <Send className="size-4" aria-hidden /> {publishing ? "Publishing…" : "Publish design"}
              </button>
              {props.onNote && (
                <button
                  type="button"
                  onClick={() => {
                    openMenu(false);
                    setSending(true);
                  }}
                  className="text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
                >
                  With a note to {props.customerName ?? "the customer"}
                </button>
              )}
              {props.proposalHref && (
                <Link
                  href={props.proposalHref}
                  onClick={() => {
                    openMenu(false);
                    if (saved === "changed") void save();
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-surface-2 px-4 text-sm font-medium text-ink ring-1 ring-line hover:bg-canvas"
                >
                  <FileText className="size-4" aria-hidden /> View proposal
                </Link>
              )}
            </>
          )}
          {sent && !sending && (
            <p className={clsx("w-full text-xs", sent.ok ? "text-positive" : "text-warning")} role="status">
              {sent.message}
            </p>
          )}
        </div>
      )}
      {designs.length > 1 && (
        <p className="rounded-md bg-sun-line/10 px-3 py-2 text-xs font-medium text-ink" role="status">
          {lineupWords(lineup)}
        </p>
      )}
      {lineupFull && <p className="text-xs text-warning">A proposal holds {MAX_PROPOSAL_OPTIONS} designs at most.</p>}
      <ul className="space-y-1.5">
        {everyDesign().map((d, i) => {
          const sum = designSummary(d);
          return (
            <li
              key={i}
              className={clsx(
                "rounded-md border",
                i === active ? "border-forest" : "border-line",
                lineup.on.includes(i) && designs.length > 1 && "border-l-4 !border-l-sun-line",
              )}
            >
              <div className="flex items-center gap-1 p-1">
                <button
                  onClick={() => (i === active ? openMenu(false) : show(everyDesign(), i))}
                  className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-left hover:bg-canvas"
                >
                  <span className="block truncate text-sm font-semibold">
                    Design {i + 1}
                    {d.label ? <span className="font-normal text-ink-2"> · {d.label}</span> : null}
                  </span>
                  <span className="block truncate text-xs tabular-nums text-muted">
                    {sum.panels} panels · {sum.kw.toFixed(2)} kW · {d.panel?.name ?? props.catalogue[0]?.name ?? "Panel"}
                  </span>
                  {/* The rest of the kit, so designs can be told apart without opening each. */}
                  <span className="block truncate text-xs text-muted">
                    {[
                      d.inverters?.length ? d.inverters.map((v) => v.name).join(" + ") : "No inverter",
                      d.battery
                        ? `${(d.battery.kwh * d.battery.qty).toFixed(1)} kWh battery${d.battery.backup ? " with backup" : ""}`
                        : "No battery",
                      ...(d.charger ? [`${d.charger.kw} kW EV charger`] : []),
                    ].join(" · ")}
                  </span>
                </button>
                <button
                  onClick={() => makeLeading(i)}
                  disabled={i === primary}
                  title={i === primary ? "The leading design: the quote this roof opens on" : "Make this the leading design"}
                  aria-label={i === primary ? `Design ${i + 1} is the leading design` : `Make design ${i + 1} the leading design`}
                  className="flex size-9 items-center justify-center rounded-lg hover:bg-canvas"
                >
                  <Star className={clsx("size-4", i === primary ? "fill-sun-line text-sun-line" : "text-muted")} aria-hidden />
                </button>
                {designs.length > 1 && (
                  <button
                    onClick={() => setDoomed(doomed === i ? null : i)}
                    title="Delete this design"
                    aria-label={`Delete design ${i + 1}`}
                    className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
              </div>
              {/* Where it stands on the proposal, in words (22 Nov 2026, Martin: which is the leading quote, which are on the
                  proposal, which is recommended). */}
              {designs.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-2 py-1.5">
                  {i === primary ? (
                    <span className="inline-flex h-7 items-center gap-1 rounded-full bg-sun-line/15 px-2.5 text-[11px] font-semibold text-sun-line">
                      <Star className="size-3 fill-current" aria-hidden /> Leading quote · always on the proposal
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOnProposal(i, !lineup.on.includes(i))}
                      aria-pressed={lineup.on.includes(i)}
                      title={lineup.on.includes(i) ? "Take it off the proposal" : "Offer it on the proposal as an option"}
                      className={clsx(
                        "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold",
                        lineup.on.includes(i) ? "bg-sun-line text-white" : "text-muted ring-1 ring-line hover:text-ink",
                      )}
                    >
                      {lineup.on.includes(i) ? (
                        <>
                          <Check className="size-3" aria-hidden /> On the proposal
                        </>
                      ) : (
                        <>
                          <Plus className="size-3" aria-hidden /> Add to the proposal
                        </>
                      )}
                    </button>
                  )}
                  {lineup.on.length > 1 && lineup.on.includes(i) && (
                    <button
                      type="button"
                      onClick={() => recommend(i)}
                      disabled={lineup.recommended === i}
                      aria-pressed={lineup.recommended === i}
                      title={lineup.recommended === i ? "Recommended to the customer" : "Recommend this one to the customer"}
                      className={clsx(
                        "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold",
                        lineup.recommended === i ? "bg-ink text-canvas" : "text-muted ring-1 ring-line hover:text-ink",
                      )}
                    >
                      <ThumbsUp className={clsx("size-3", lineup.recommended === i && "fill-current")} aria-hidden />
                      {lineup.recommended === i ? "Recommended" : "Recommend"}
                    </button>
                  )}
                </div>
              )}
              {/* The open design names itself inside its own card (10 Nov 2026, Martin: the label box outside it read as apart). */}
              {i === active && (
                <label className="flex items-center gap-2 border-t border-line px-3 py-1.5">
                  <span className="shrink-0 text-xs text-muted">Label</span>
                  <input
                    value={designLabel}
                    onChange={(e) => {
                      setDesignLabel(e.target.value);
                      changed();
                    }}
                    maxLength={40}
                    placeholder="e.g. All on the north face"
                    aria-label={`A label for design ${i + 1}`}
                    className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
                  />
                </label>
              )}
              {doomed === i && (
                <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-sm">
                  <span>Delete design {i + 1}? It can&apos;t be undone.</span>
                  <button className="font-semibold text-danger" onClick={() => removeDesign(i)}>
                    Delete
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          className="inline-flex min-h-10 items-center rounded-md bg-sun-line px-4 text-sm font-semibold text-white hover:brightness-110 disabled:bg-surface-2 disabled:text-muted"
          disabled={designs.length >= MAX_DESIGNS}
          onClick={() => addDesign(false)}
        >
          <Plus className="mr-1.5 size-4" aria-hidden /> New design
        </button>
        <button className={button} disabled={designs.length >= MAX_DESIGNS} onClick={() => addDesign(true)}>
          <Copy className="mr-1.5 size-4" aria-hidden /> Copy this one
        </button>
        <span className={clsx("self-center text-xs tabular-nums text-muted", sheetMenu && "hidden")}>
          {designs.length} of {MAX_DESIGNS}
        </span>
      </div>
      <p className={clsx("text-xs text-muted", compactMenu && !sheetMenu && "hidden")}>
        The starred design is the leading quote: the one this roof opens on, always on the proposal. Add up to {MAX_PROPOSAL_OPTIONS - 1}{" "}
        more as options, and one of them is recommended to the customer.
      </p>
    </div>
  );

  // Publish design (8 Nov 2026, Martin: in the pop-up, the picture's top right corner): the same control in either place.
  // Start this design again: its round, and the question asked first.
  const resetRound = (
    <button
      type="button"
      onClick={() => setResetAsk(!resetAsk)}
      aria-expanded={resetAsk}
      aria-label="Start this design again"
      title="Start this design again"
      className={clsx(
        phone || sideways ? "size-8 ring-[3px]" : "size-10 ring-[5px]",
        "flex items-center justify-center rounded-full bg-white shadow-lift ring-primary transition duration-200 ease-out hover:text-sun-line starting:-translate-y-3 starting:scale-50 starting:opacity-0 motion-reduce:transition-none",
        resetAsk ? "text-sun-line" : "text-muted",
      )}
    >
      <RotateCcw className="size-[18px]" aria-hidden />
    </button>
  );
  const resetQuestion = resetAsk && (
    <div
      role="alertdialog"
      aria-label="Start again"
      className="w-64 rounded-xl bg-primary/95 p-3 text-[13px] text-white shadow-lift ring-1 ring-white/10 backdrop-blur-md"
    >
      <p className="font-medium">Reset to default and start again?</p>
      <p className="mt-1 text-white/70">
        Design {active + 1}&apos;s panels, inverter, battery, strings and traced roof faces are taken off.
      </p>
      <div className="mt-2.5 flex gap-1.5">
        <button
          type="button"
          onClick={resetDesign}
          className="rounded-full bg-sun-line px-3 py-1 text-[12.5px] font-medium text-white hover:brightness-110"
        >
          Yes, start again
        </button>
        <button
          type="button"
          onClick={() => setResetAsk(false)}
          className="rounded-full px-3 py-1 text-[12.5px] font-medium text-white/80 ring-1 ring-white/20 hover:bg-white/10"
        >
          Cancel
        </button>
      </div>
    </div>
  );
  const publishControl =
    props.sitesOnly && !props.tight ? null : (
      <div className="relative" data-popup data-menu-host>
        {props.tight && (phone || sideways) ? (
          // On a phone upright (21 Nov 2026, Martin): icons only in the picture's top right corner, level with the kit and
          // its height: start again, then the designs' round, a little larger, with the open design's number under its mark.
          // The designs' round larger, start again half set into it underneath, as on a computer (22 Nov 2026, Martin).
          <div className="relative flex h-[3.75rem] items-center">
            <button
              type="button"
              onClick={() => openMenu(menu === "designs" ? false : "designs")}
              aria-expanded={menu === "designs"}
              aria-haspopup="true"
              aria-label={`Design ${active + 1} of ${designs.length}: every design on this roof, a new one, a copy, and Publish`}
              title="Every design on this roof: a new one, a copy, and Publish"
              className="flex size-[3.75rem] flex-col items-center justify-center rounded-full bg-primary pb-1.5 text-primary-ink shadow-lift tabular-nums hover:bg-forest"
            >
              <Layers className="size-[22px]" aria-hidden />
              <span className="text-[12px] font-semibold leading-none">
                {active + 1}
                {designs.length > 1 ? `/${designs.length}` : ""}
              </span>
            </button>
            {menu !== "designs" && <div className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-[45%]">{resetRound}</div>}
          </div>
        ) : props.tight ? (
          // In the pop-up the corner is the roof's designs (10 Nov 2026, Martin: there was no plain way to start a second
          // design): the one open, the others either side, and the menu of them all with New design and Publish.
          <div className="flex h-10 items-center rounded-md bg-primary text-primary-ink shadow-lift">
            {designs.length > 1 && (
              <button
                type="button"
                onClick={() => show(everyDesign(), (active - 1 + designs.length) % designs.length)}
                aria-label="The design before"
                className="flex h-10 w-8 items-center justify-center rounded-l-md text-primary-ink/70 hover:bg-white/10 hover:text-primary-ink"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              onClick={() => openMenu(menu === "designs" ? false : "designs")}
              aria-expanded={menu === "designs"}
              aria-haspopup="true"
              title="Every design on this roof: a new one, a copy, and Publish"
              className={clsx(
                "flex h-10 items-center gap-2 text-sm font-medium tabular-nums hover:bg-white/10",
                designs.length > 1 ? "px-2" : "rounded-md px-4",
              )}
            >
              <Layers className="size-4" aria-hidden />
              {/* Sideways the word gives way to the kit beside it: the layers mark says what it is. */}
              <span>
                <span className={clsx(sideways && "sr-only")}>Design </span>
                {active + 1}
                {designs.length > 1 ? ` of ${designs.length}` : ""}
              </span>
              {designs.length > 1 && active === primary && <Star className="size-3 fill-sun-line text-sun-line" aria-label="primary" />}
              <ChevronDown className="size-4 opacity-70" aria-hidden />
            </button>
            {designs.length > 1 && (
              <button
                type="button"
                onClick={() => show(everyDesign(), (active + 1) % designs.length)}
                aria-label="The next design"
                className="flex h-10 w-8 items-center justify-center rounded-r-md text-primary-ink/70 hover:bg-white/10 hover:text-primary-ink"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
        ) : props.noDeal ? (
          // No deal, no customer to send a proposal to: Publish says so, and opens the way to put the design on a deal.
          <button
            type="button"
            onClick={() => {
              if (!noDealOpen && saved === "changed") void save();
              setNoDealOpen(!noDealOpen);
            }}
            aria-expanded={noDealOpen}
            title="Publish: put it on a deal first"
            className={clsx(
              "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-surface-2 text-sm font-medium text-ink-2 ring-1 ring-line hover:text-ink",
              "h-10 rounded-md px-4",
            )}
          >
            <Send className="size-4" aria-hidden /> <span>Publish · put it on a deal first</span>
          </button>
        ) : (
          <button
            onClick={() => (props.onNote ? setSending(!sending) : void publish())}
            aria-expanded={props.onNote ? sending : undefined}
            disabled={saved === "saving" || publishing}
            title="Publish design: saves it and brings the customer's proposal up to date"
            className={clsx(
              "inline-flex items-center justify-center gap-2 bg-primary text-sm font-medium text-primary-ink hover:bg-forest disabled:bg-surface-2 disabled:text-muted",
              "h-10 rounded-md px-5",
            )}
          >
            <Send className="size-4" aria-hidden /> <span>{publishing ? "Publishing…" : "Publish design"}</span>
          </button>
        )}
        {noDealOpen && props.noDeal && (
          <div
            className={clsx(
              "absolute z-50 w-[min(24rem,calc(100vw-2rem))] rounded-lg bg-surface p-4 shadow-[var(--shadow-lift)] ring-1 ring-line",
              "right-0 top-12",
            )}
          >
            <button
              type="button"
              onClick={() => setNoDealOpen(false)}
              aria-label="Close"
              className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
            {props.noDeal}
          </div>
        )}
        {/* Start again, a round growing out of the design's pill like a bubble from a bubble (12 Nov 2026, Martin: it
            was missed), in white so it stands apart from the graphite, asked first. On a phone upright it stands beside
            the designs' round instead, and its question opens under them. */}
        {props.tight && !phone && !sideways && menu !== "designs" && (
          <div className="absolute right-3 top-[2.15rem] flex flex-col items-end gap-1.5">
            {resetRound}
            {resetQuestion}
          </div>
        )}
        {props.tight && (phone || sideways) && menu !== "designs" && resetAsk && (
          <div className="absolute right-0 top-full mt-6">{resetQuestion}</div>
        )}
        {props.tight && menu === "designs" && designsMenu}
        {sending && props.onNote && (
          <div
            className={clsx(
              "absolute z-50 w-[min(24rem,calc(100vw-2rem))] rounded-lg bg-surface p-4 shadow-[var(--shadow-lift)] ring-1 ring-line",
              "right-0 top-12",
            )}
          >
            <button
              type="button"
              onClick={() => setSending(false)}
              aria-label="Close"
              className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
            <p className="pr-8 text-sm font-medium text-ink">Send the proposal{props.customerName ? ` to ${props.customerName}` : ""}</p>
            <p className="mt-0.5 text-xs text-muted">
              Your note goes in their chat on the proposal, and by email when replies are emailed. It is kept on the deal.
            </p>
            <textarea
              autoFocus
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void publish(note);
              }}
              placeholder="Hi, here's your design with the battery we spoke about. Any questions, just reply on the proposal."
              className="mt-3 block min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-forest"
            />
            {sent && (
              <p
                className={clsx(
                  "mt-2 rounded-md px-2.5 py-2 text-xs",
                  sent.ok ? "bg-positive-soft text-positive" : "bg-warning-soft text-warning",
                )}
                role="status"
              >
                {sent.message}
              </p>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" className={button} onClick={() => void publish()} disabled={publishing}>
                Publish only
              </button>
              <button
                type="button"
                onClick={() => void publish(note)}
                disabled={publishing || !note.trim()}
                className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-ink hover:bg-forest disabled:bg-surface-2 disabled:text-muted"
              >
                <Send className="size-4" aria-hidden /> {publishing ? "Sending…" : "Publish and send"}
              </button>
            </div>
          </div>
        )}
      </div>
    );

  // Boxes from the knife's rows open in its card, in place of the rows (8 Nov 2026, Martin: they lay over the other column).
  const readyBox = (
    <div
      className={clsx(
        props.tight
          ? "w-[24rem] max-w-full"
          : "absolute z-50 w-[24rem] max-w-[85vw] rounded-lg bg-surface p-3 shadow-lift ring-1 ring-line",
        props.tight ? "rounded-none bg-transparent p-1 shadow-none ring-0" : "right-0 top-full mt-2",
      )}
    >
      {!props.tight && (
        <button
          type="button"
          onClick={() => setReadyOpen(false)}
          aria-label="Close"
          className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
      {/* In the pop-up the knife's card already heads it (30 Nov 2026, Martin: the heading showed twice). */}
      {!props.tight && <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Ready to install</p>}
      <ul className="mt-2 space-y-1.5">
        {ready.map((item) => (
          <li key={item.id} className="flex items-start gap-2 text-[13px]">
            <span
              className={clsx(
                "mt-1 size-2 shrink-0 rounded-full",
                item.state === "pass" ? "bg-positive" : item.state === "fix" ? "bg-danger" : "bg-sun-line",
              )}
              aria-label={item.state === "pass" ? "Passes" : item.state === "fix" ? "To fix" : "To check"}
            />
            <span className="min-w-0 flex-1">
              <span className="font-medium text-ink">{item.label}</span>{" "}
              <span className={item.state === "pass" ? "text-muted" : "text-ink-2"}>{item.words}</span>
            </span>
            {item.goTo && item.state !== "pass" && (
              <button
                type="button"
                onClick={() => goTo(item.goTo)}
                className="shrink-0 text-xs font-semibold text-ink underline underline-offset-2"
              >
                Fix
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[11px] leading-snug text-muted">
        A guide, not a site inspection: the installer&apos;s own design check and the network&apos;s approval still apply.
      </p>
    </div>
  );
  const liveBox = (
    <div
      className={clsx(
        props.tight
          ? "w-[24rem] max-w-full"
          : "absolute z-50 w-[min(24rem,calc(100vw-2rem))] rounded-lg bg-surface p-4 shadow-[var(--shadow-lift)] ring-1 ring-line",
        props.tight ? "rounded-none bg-transparent p-1 shadow-none ring-0" : "right-0 top-12",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink">Design it live with the customer</p>
        <button type="button" onClick={() => setLiveOpen(false)} aria-label="Close" className="text-muted hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-0.5 text-xs text-muted">
        Send them this link during the call. They see every design on this roof as you draw it, with the price after STCs and the saving,
        can switch between them, and tell you which they&apos;d like. Nothing else of yours is shown. It closes after a few hours, or when
        you end it.
      </p>
      {live ? (
        <>
          <div className="mt-3 flex gap-2">
            <input
              readOnly
              value={liveLink(live.token)}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-md bg-surface-2 px-2.5 py-2 text-xs text-ink ring-1 ring-line"
              aria-label="The customer's live link"
            />
            <button
              type="button"
              onClick={() => void copyLive()}
              className="rounded-md bg-primary px-3 text-xs font-medium text-primary-ink hover:bg-forest"
            >
              {liveCopied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-ink">
            <span className={clsx("size-2 rounded-full", live.seenAt ? "bg-positive" : "bg-line")} aria-hidden />
            {liveWords}
          </p>
          {costsHidden && <p className="mt-1 text-xs text-muted">Prices aren&apos;t shown: you don&apos;t see costs on this account.</p>}
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={() => void stopLive()} className="text-xs text-ink-2 underline-offset-2 hover:underline">
              End the live link
            </button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-2">{liveProblem ?? "Opening a link…"}</p>
      )}
      {live && liveProblem && <p className="mt-2 text-xs text-danger">{liveProblem}</p>}
    </div>
  );

  // Sol's step and suggestions, when shown.
  // On a phone held upright the strings take Sol's place under the picture while stringing (22 Nov 2026).
  const stringsUnder = solHolds && !sideways && tool === "string";
  const guideShown =
    guideActive &&
    !menu &&
    !stringsUnder &&
    !((solHolds && picks.length > 0) || solTray) &&
    !(props.tight && !solAway && (commandReply || commandBusy));
  const nudgeShown =
    !guideActive &&
    !solQuiet &&
    !stringsUnder &&
    !((solHolds && picks.length > 0) || solTray) &&
    nudges.length > 0 &&
    !menu &&
    !opening &&
    !calcOpen &&
    !(props.tight && !solAway && (commandOpen || commandReply || commandBusy)) &&
    !(!props.tight && commandOpen);
  // On a phone upright, what Sol says and his controller for what is picked are moulded round him under the picture, not
  // over it (22 Nov 2026, Martin: "the objective is not to overlay the map"): he rises to sit on the picture's foot,
  // in a notch of the plate under it.
  const foot = stage ? stage.pt + stage.photoH : null;
  const underUp = solHolds && !sideways && foot !== null && !solTray;
  const deckUp = underUp && (picks.length > 0 || guideShown || nudgeShown || stringsUnder);
  // The panel counter in the dock, only while Add a panel is in hand (26 Nov 2026, Martin): the panels and kW, and
  // with Sol's target how many are still to go.
  const panelCount =
    tool === "panel" ? <PanelCounter {...panelCounter(summary.panels, laying ? ghosts.length : 0, size.watts, guideTarget)} /> : null;
  const solSaying = guideShown ? `g:${guideNow}` : nudgeShown ? `n:${nudges[0]?.id ?? ""}` : "";
  const [solSaid, setSolSaid] = useState(solSaying);
  if (solSaid !== solSaying) {
    setSolSaid(solSaying);
    if (solSaying) setSolFolded(false);
  }
  const foldable = underUp && (guideShown || nudgeShown);
  // Folded, the picture grows down into the box's room: measured again whenever that changes.
  const growDown = foldable && solFolded;
  useEffect(() => {
    if (solFoldedNow.current === growDown) return;
    solFoldedNow.current = growDown;
    window.dispatchEvent(new Event("resize"));
  }, [growDown]);
  // The box's top edge: the picture's foot, or higher once slid up. Sol and the foot row stand on it.
  const liftMost = stage ? Math.round(stage.photoH * 0.6) : 0;
  // How much taller than its usual room the box's words are: measured from the words themselves, not the box, so a box
  // already risen doesn't hold itself up.
  const restRoom = (stage?.rest ?? 156) - 8;
  useEffect(() => {
    const box = solUnder?.querySelector<HTMLElement>("[data-popup]");
    if (!box) return;
    const measure = () => {
      const kids = Array.from(box.children) as HTMLElement[];
      if (!kids.length) return;
      // The words' own height, wherever centring puts them in the box.
      const top = Math.min(...kids.map((k) => k.getBoundingClientRect().top));
      const bottom = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
      const style = getComputedStyle(box);
      const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const words = Math.ceil(bottom - top + pad);
      setSolWords(words);
      setSolNeeds(Math.max(0, words - restRoom));
    };
    measure();
    const seen = new ResizeObserver(measure);
    Array.from(box.children).forEach((k) => seen.observe(k));
    const changed = new MutationObserver(measure);
    changed.observe(box, { childList: true, subtree: true, characterData: true });
    return () => {
      seen.disconnect();
      changed.disconnect();
    };
  }, [solUnder, restRoom, solSaying]);
  const lift = foldable && !solFolded ? Math.min(solLiftByHand ? solLift : solNeeds, liftMost) : 0;
  const deckTop = foot === null ? null : foot - lift;
  // The dock is as tall as what it holds, the picture taking the rest (26 Nov 2026, Martin: "The dock height should auto
  // adjust relative to the information it's showing… It should [not] remain open to its largest unnecessarily").
  const dockWantNext = !underUp
    ? null
    : stringsUnder
      ? null
      : picks.length > 0
        ? ctrlH
        : guideShown || nudgeShown
          ? solWords === null
            ? null
            : Math.max(PHONE_BANDS.below, solWords + 8)
          : PHONE_BANDS.below;
  useEffect(() => {
    if (dockWantNow.current === dockWantNext) return;
    dockWantNow.current = dockWantNext;
    window.dispatchEvent(new Event("resize"));
  }, [dockWantNext]);
  const restFolded = 48;
  // A slim grab bar on the box's top edge, at its left (Sol sits in the notch in its middle): pressed, it folds or opens the box; dragged, it slides the box up or down (down
  // past its usual height folds it, up from folded opens it).
  const foldButton = foldable ? (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const from = solFolded ? -(stage?.drop ?? (stage?.rest ?? 156) - 8 - restFolded) : lift;
        solDrag.current = { y: e.clientY, from, moved: false };
      }}
      onPointerMove={(e) => {
        const d = solDrag.current;
        if (!d) return;
        const dy = d.y - e.clientY;
        if (!d.moved && Math.abs(dy) < 6) return;
        if (!d.moved) setSolDragging(true);
        d.moved = true;
        const v = d.from + dy;
        if (v < -40) {
          setSolFolded(true);
          setSolLift(0);
          setSolLiftByHand(true);
        } else {
          setSolFolded(false);
          setSolLift(Math.max(0, Math.min(liftMost, Math.round(v))));
          setSolLiftByHand(true);
        }
      }}
      onPointerUp={() => {
        const d = solDrag.current;
        solDrag.current = null;
        setSolDragging(false);
        if (d && !d.moved) setSolFolded((f) => !f);
      }}
      onPointerCancel={() => {
        solDrag.current = null;
        setSolDragging(false);
      }}
      aria-expanded={!solFolded}
      aria-label={solFolded ? "Open Sol's box" : "Fold Sol's box away"}
      title={solFolded ? "Open Sol's box, or drag it up" : "Fold Sol's box away, or drag it up to read more"}
      className="group pointer-events-auto absolute left-3 top-0 z-10 flex h-4 w-14 touch-none items-center justify-center"
    >
      <span className="h-1 w-8 rounded-full bg-white/35 transition-colors group-hover:bg-white/70" aria-hidden />
    </button>
  ) : null;
  // Sideways, Sol's step and suggestions are a plate along the foot moulded round him, as under the picture upright
  // (22 Nov 2026, Martin: the same places as upright), with Sol and the rounds beside him on its top edge.
  // On the desktop pop-up too: Sol's step and suggestions form along the foot round him (22 Nov 2026, Martin: "sols
  // replies should form in the bottom half like on mobile").
  // On a computer, Sol's chat box is in the tray under him (30 Nov 2026, Martin: "make sols chat box sit under the sol icon
  // in the dock"); his step then stands over the tray, not in it.
  const chatDeck = deskFoot && !solAway && Boolean(commandOpen || commandReply || commandBusy || opening || calcOpen);
  const chatRise = chatDeck && chatSize ? chatSize.h + 8 : 0;
  const sideDeck = ((solHolds && sideways && picks.length === 0) || deskFoot) && !solTray && (guideShown || nudgeShown) && !chatDeck;
  const sideDeckUp = sideDeck && sideDeckH > 0;
  const trayH = chatRise ? DESK_TRAY + chatRise : sideDeckUp ? Math.max(DESK_TRAY, sideDeckH) : DESK_TRAY;
  // How far the tray's top row has risen while Sol's card fills the tray: the foot row, Sol, and the tray's own ends
  // (zoom and the tips' bulb on the left, Roof, Sides and the picture's switch on the right) rise together.
  const trayRise = !deskFoot ? 0 : chatRise ? chatRise : sideDeckUp ? Math.max(0, sideDeckH - DESK_SOL_MIDDLE) : 0;
  const trayRow: React.CSSProperties | undefined = trayRise ? { transform: `translateY(${-trayRise}px)` } : undefined;
  // On a phone, the whole array(s) of what is picked, when that is more than is picked: Sol's controller offers them all
  // (22 Nov 2026, Martin: "when I select a single panel… select the whole array").
  const wholeArray = (() => {
    if (!solHolds || solTray || !picks.length || picks.length > 400) return null;
    const keys = new Set<string>();
    const all: Pick[] = [];
    for (const pick of picks) {
      if (keys.has(keyOf(pick))) continue;
      const found = arrayOf(pick);
      for (const one of found?.picks ?? [pick]) {
        const key = keyOf(one);
        if (keys.has(key)) continue;
        keys.add(key);
        all.push(one);
      }
    }
    return all.length > picks.length ? all : null;
  })();
  // The line (column or row) each picked panel sits in, when that is more than is picked and less than the whole array
  // (24 Nov 2026, Martin: the column a panel is in "without selecting the row of panels above it").
  const wholeLine = (() => {
    if (!wholeArray || picks.length > 40) return null;
    const keys = new Set<string>();
    const all: Pick[] = [];
    for (const pick of picks)
      for (const one of lineOfPick(pick) ?? [pick]) {
        const key = keyOf(one);
        if (keys.has(key)) continue;
        keys.add(key);
        all.push(one);
      }
    return all.length > picks.length && all.length < wholeArray.length ? all : null;
  })();
  // Which way new panels go down, opened from the foot's Add a panel round (phone and computer alike).
  const panelWayCard = (
    <div
      className="mb-2 w-56 rounded-2xl bg-[#26282c] p-1.5 text-white shadow-lift ring-1 ring-white/10"
      role="radiogroup"
      aria-label="New panels"
    >
      <span className="grid grid-cols-2 gap-1.5">
        {([false, true] as const).map((land) => (
          <button
            key={String(land)}
            type="button"
            role="radio"
            aria-checked={addLandscape === land}
            onClick={() => {
              setAddLandscape(land);
              setPanelCard(false);
            }}
            className={clsx(
              "flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold",
              addLandscape === land ? "bg-white text-[#1d1d1f]" : "bg-white/10 text-white/80 hover:bg-white/15",
            )}
          >
            <PanelDrawing landscape={land} size={24} />
            {land ? "Landscape" : "Portrait"}
          </button>
        ))}
      </span>
      <button
        type="button"
        role="radio"
        aria-checked={addLandscape === null}
        onClick={() => {
          setAddLandscape(null);
          setPanelCard(false);
        }}
        className={clsx(
          "mt-1.5 w-full rounded-xl px-2 py-1.5 text-[11px] font-medium",
          addLandscape === null ? "bg-sun-line text-white" : "text-white/60 hover:text-white",
        )}
      >
        Follow the roof face
      </button>
    </div>
  );
  return (
    <div data-design-popup className={clsx(props.tight && "relative p-2")}>
      {props.tight && (
        <SolTray
          open={solTray}
          onClose={() => setSolTray(false)}
          onAsk={() => {
            setAwayFrom(null);
            setCommandOpen(true);
            requestAnimationFrame(() => commandBox.current?.focus());
          }}
          tool={tool}
          onTool={(t) => {
            setPhonePitch(false);
            pickTool(t);
          }}
          drawn={illustrated}
          zooming={zooming}
          {...(solHolds ? { onPitch: () => setPhonePitch((v) => !v) } : {})}
          pitchShown={phonePitch}
          pitchWords={quoteNow.form.roof === "flat" ? "Pitch: flat" : `Pitch ${quoteNow.form.pitch ?? TILT.roof}°`}
          {...(costsHidden ? {} : { onDesignForMe: () => setMineIntro(true) })}
          onUndo={undo}
          onRedo={redo}
          {...(costsHidden ? {} : { onCalc: () => setCalcOpen(true), calcOn: calcOpen })}
          msb={{ on: msb !== null, icon: <SwitchboardGlyph />, onClick: toggleMsb }}
          {...(props.sidesReady && solHolds ? { sides: <SideViewsButton lat={spot.lat} lng={spot.lng} tray design={sideDesign} /> } : {})}
          {...(props.pictureMenu && solHolds ? { pictureMenu: props.pictureMenu } : {})}
          footRoom={solHolds ? 78 : 0}
        />
      )}
      {/* The bar that stays at the top of the page, in two rows so nothing is squashed: the wordmark, the address search
          and the address being designed; then which design this is and its quote on the left, and publishing it and
          its proposal on the right. A firmer line under it sets it off from the work below. */}
      <header
        className={clsx(
          // On a computer's pop-up its card opens over the tray's rounds (30 Nov 2026, Martin: three rounds lay on the checks).
          deskFoot ? "z-[60] text-ink" : "z-40 text-ink",
          // In the pop-up (8 Nov 2026, Martin: no menu bar, the map taller and wider; the buttons can run down one side):
          // a rail of rounds down the left, beside the picture, each saying what it is on hover.
          // On a phone the rail lies across the foot, under Ask Sol: a toolbar in reach of a thumb.
          props.tight
            ? solHolds
              ? clsx("absolute inset-x-3 flex h-12 flex-row items-center", !solTray && "hidden")
              : clsx("absolute inset-y-2 left-2 flex w-11 flex-col items-center justify-center", sideways && "designer-compact-rail")
            : "relative rounded-lg bg-surface px-4 shadow-[var(--shadow-soft)] ring-1 ring-line",
        )}
        // On a phone upright the row is drawn smaller (21 Nov 2026, Martin: every button smaller); its top in its own zoomed units.
        style={
          solHolds
            ? // On a phone the designer's own row sits at the foot of Sol's tray, shown only while the tray is up.
              {
                position: "fixed",
                top: "auto",
                bottom: 14 / PHONE_RAIL_ZOOM,
                zIndex: 96,
                zoom: PHONE_RAIL_ZOOM,
                // Within the tray's width when the phone is sideways (the tray is 52rem at most, centred).
                maxWidth: `calc((52rem - 1.5rem) / ${PHONE_RAIL_ZOOM})`,
                marginInline: "auto",
              }
            : undefined
        }
      >
        <BarRow
          row={solHolds}
          quick={
            props.tight ? (
              <>
                <Leg
                  label="String panels (S)"
                  on={tool === "string"}
                  light={summary.panels ? lightOf(ready, ["strings", "unstrung", "ratio"]) : null}
                  onClick={() => pickTool(tool === "string" ? "select" : "string")}
                >
                  <Cable className="size-5" aria-hidden />
                </Leg>
                <Leg
                  label="Shade analysis"
                  on={shadeOn}
                  light={shadeKey !== null ? shadeLight(shade?.report ?? null) : null}
                  onClick={toggleShade}
                >
                  <SunMedium className="size-5" aria-hidden />
                </Leg>
              </>
            ) : undefined
          }
          tools={
            props.tight ? (
              <>
                {!costsHidden && (
                  <Leg label="Design it for me" on={mineIntro || mine === "busy"} onClick={() => setMineIntro(!mineIntro)}>
                    <WandSparkles className={clsx("size-5", mine === "busy" && "animate-pulse")} aria-hidden />
                  </Leg>
                )}
                <Leg label="Trace a roof face (T)" on={tool === "trace"} onClick={() => pickTool(tool === "trace" ? "select" : "trace")}>
                  <PenTool className="size-5" aria-hidden />
                </Leg>
                <Leg label="Guide line (G)" on={tool === "rule"} onClick={() => pickTool(tool === "rule" ? "select" : "rule")}>
                  <Ruler className="size-5" aria-hidden />
                </Leg>
                <Leg label="Comment (C)" on={tool === "comment"} onClick={() => pickTool(tool === "comment" ? "select" : "comment")}>
                  <MessageCircle className="size-5" aria-hidden />
                </Leg>
                <Leg label="Add a label (L)" on={tool === "label"} onClick={() => pickTool(tool === "label" ? "select" : "label")}>
                  <Tag className="size-5" aria-hidden />
                </Leg>
                <Leg label="Undo (Ctrl+Z)" onClick={undo}>
                  <Undo2 className="size-5" aria-hidden />
                </Leg>
                <Leg label="Redo (Ctrl+Shift+Z)" onClick={redo}>
                  <Redo2 className="size-5" aria-hidden />
                </Leg>
                <Leg label="Whole picture" onClick={() => setView(WHOLE)}>
                  <Maximize className="size-5" aria-hidden />
                </Leg>
              </>
            ) : undefined
          }
          tight={props.tight}
          hold={readyOpen || (menu === "designs" && !props.tight) || liveOpen || ((sending || noDealOpen) && !props.tight)}
          panel={
            props.tight && readyOpen
              ? { title: "Ready to install", body: readyBox, back: () => setReadyOpen(false) }
              : props.tight && liveOpen
                ? { title: "Share live", body: liveBox, back: () => setLiveOpen(false) }
                : undefined
          }
          unsaved={saved !== "saved" && saved !== "saving"}
          waiting={props.waiting ?? 0}
        >
          {props.bar}
          {!props.tight && (
            <dl
              className={clsx(
                "min-w-0 flex-1 basis-56 items-center gap-x-6 overflow-hidden border-line lg:border-l lg:pl-5",
                props.tight ? "sr-only" : "flex",
              )}
            >
              <div className="min-w-0 flex-1">
                <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Address</dt>
                <dd className="truncate text-sm">
                  <h1>{props.address}</h1>
                </dd>
              </div>
            </dl>
          )}
          <span className={clsx("whitespace-nowrap text-xs text-muted", props.tight && "hidden")} role="status">
            {saved === "saved"
              ? (props.savedLabel ?? "Saved")
              : saved === "saving"
                ? "Saving…"
                : saved === "changed"
                  ? drafted && props.onDraft
                    ? "Kept as a draft, not published"
                    : "Not saved yet"
                  : saved.error}
          </span>
          {/* Save, without publishing (8 Nov 2026, Martin: there was no way but Publish); Ctrl+S does the same. */}
          <button
            type="button"
            onClick={() => void save()}
            disabled={saved === "saved" || saved === "saving"}
            data-leg={saved === "saved" ? "Saved" : "Save (Ctrl+S)"}
            title="Save this roof's designs (Ctrl+S). Publishing is separate."
            className={clsx(
              "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-semibold ring-1",
              props.tight ? "size-10" : "h-9 px-3.5",
              saved === "saved" || saved === "saving"
                ? "bg-surface text-muted ring-line"
                : "bg-ink text-canvas ring-ink hover:brightness-110",
            )}
          >
            {saved === "saved" ? <Check className="size-3.5" aria-hidden /> : <Save className="size-3.5" aria-hidden />}
            <span className={clsx(props.tight && "sr-only")}>{saved === "saved" ? "Saved" : saved === "saving" ? "Saving…" : "Save"}</span>
            {!props.tight && saved !== "saved" && saved !== "saving" && (
              <kbd className="rounded border border-current/30 px-1 text-[10px] font-normal opacity-70">Ctrl S</kbd>
            )}
          </button>
          {/* Opened on an earlier visit's unsaved work: said once, with the way back to what is saved. */}
          {resumed && saved !== "saved" && (
            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-ink">
              {!props.tight && `Picked up where you left off${keptWhen(resumed) ? ` ${keptWhen(resumed)}` : ""}`}
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm("Throw away the unsaved changes and go back to the design as it was last saved?")) return;
                  props.onDiscardDraft?.();
                }}
                title="Picked up where you left off. Discard the draft and go back to what is saved"
                className={clsx(
                  props.tight
                    ? "flex size-10 items-center justify-center rounded-full bg-sun text-sun-ink ring-1 ring-sun-line/40"
                    : "tap-area rounded px-1 text-muted underline underline-offset-2 hover:text-ink",
                )}
              >
                {props.tight ? <Undo2 className="size-4" aria-label="Discard the draft" /> : "Discard"}
              </button>
            </span>
          )}
          {/* Sol drives the designer: the command bar, opened here or with "/". In the pop-up, from the foot of the picture. */}
          {!props.tight && (
            <button
              type="button"
              onClick={() => {
                setCommandOpen(!commandOpen);
                requestAnimationFrame(() => commandBox.current?.focus());
              }}
              className={clsx(
                "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-surface text-xs font-medium text-ink-2 ring-1 ring-line hover:text-ink",
                props.tight ? "size-10" : "h-9 px-3",
              )}
              title="Tell Sol what to change: “fit 8 kW on the north face”, “use the Sigenergy battery”, “why is string B failing?”"
            >
              <SolIcon className="size-4" />
              {props.tight ? <span className="sr-only">Ask Sol to change it</span> : "Ask Sol to change it"}
              {!props.tight && <kbd className="rounded border border-line px-1 text-[10px] text-muted">/</kbd>}
            </button>
          )}
          {/* Ready to install: green only when the design would pass; pressed, every check with what to fix. */}
          <div className="relative" data-menu-host data-popup>
            <button
              type="button"
              onClick={() => setReadyOpen(!readyOpen)}
              data-leg={light.ready ? "Ready to install" : `${light.fix} to fix${light.check ? `, ${light.check} to check` : ""}`}
              aria-expanded={readyOpen}
              className={clsx(
                "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-semibold ring-1",
                props.tight ? "size-10" : "h-9 px-3",
                light.ready ? "bg-positive-soft text-positive ring-positive/30" : "bg-sun text-sun-ink ring-sun-line/40",
              )}
              title={
                light.ready
                  ? "Ready to install: every check the design must clear before it goes to site"
                  : `${light.fix} to fix${light.check ? `, ${light.check} to check` : ""}: every check the design must clear before it goes to site`
              }
            >
              {props.tight ? (
                light.ready ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <span className="tabular-nums">{light.fix}</span>
                )
              ) : (
                <>
                  <span className={clsx("size-2 rounded-full", light.ready ? "bg-positive" : "bg-sun-line")} aria-hidden />
                  {light.ready ? "Ready to install" : `${light.fix} to fix`}
                  {light.check > 0 && <span className="font-normal opacity-80">· {light.check} to check</span>}
                </>
              )}
            </button>
            {readyOpen && !props.tight && readyBox}
          </div>
          {/* The open design as the primary in one press (8 Nov 2026, Martin): the one priced on the deal and sent first. */}
          {designs.length > 1 && (
            <button
              type="button"
              onClick={() => makeLeading(active)}
              disabled={active === primary}
              data-leg={active === primary ? "The leading design" : "Make it the leading design"}
              title={
                active === primary
                  ? "This is the leading design: the quote this roof opens on"
                  : "Make the open design the leading one: the quote priced on the deal and shown first"
              }
              className={clsx(
                "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap text-sm font-medium ring-1",
                props.tight ? "size-10 rounded-full" : "h-10 rounded-md px-3",
                active === primary ? "bg-sun text-sun-ink ring-sun-line/30" : "bg-surface text-ink ring-line hover:ring-ink/40",
              )}
            >
              <Star className={clsx("size-4", active === primary ? "fill-sun-line text-sun-line" : "text-muted")} aria-hidden />
              <span className={clsx(props.tight && "sr-only")}>{active === primary ? "Primary" : "Make primary"}</span>
            </button>
          )}
          {/* Which of the roof's designs is open: here in the bar, off the picture. */}
          <div className="relative" data-menu-host>
            <button
              onClick={() => openMenu(menu === "designs" ? false : "designs")}
              aria-expanded={menu === "designs"}
              aria-haspopup="true"
              title={`Design ${active + 1} of ${designs.length}${active === primary ? " (primary)" : ""}${designLabel.trim() ? `: ${designLabel.trim()}` : ""}`}
              aria-label={`Designs: design ${active + 1} of ${designs.length}`}
              className={clsx(
                "inline-flex items-center justify-center gap-2 whitespace-nowrap border font-medium tabular-nums",
                props.tight ? "size-10 flex-col gap-0 rounded-full text-[10px] leading-none" : "h-10 rounded-md px-3 text-sm",
                menu === "designs" ? "border-primary bg-surface-2 text-ink" : "border-line bg-surface text-ink hover:border-forest",
              )}
            >
              <Layers className={clsx(props.tight ? "size-3.5" : "size-4")} aria-hidden />
              <span>{props.tight ? `${active + 1}/${designs.length}` : `Design ${active + 1} of ${designs.length}`}</span>
              {!props.tight && active === primary && <Star className="size-3 fill-sun-line text-sun-line" aria-hidden />}
            </button>
            {menu === "designs" && !props.tight && designsMenu}
          </div>
          {!props.tight && <span className="hidden flex-1 lg:block" aria-hidden />}
          {/* Share live: the customer watches the design on their phone during the call, and says which they'd like. */}
          <div className="relative" data-popup>
            <button
              type="button"
              onClick={() => (liveOpen ? setLiveOpen(false) : void shareLive())}
              aria-expanded={liveOpen}
              title={liveWords ?? "Share live: the customer watches the design on their phone"}
              aria-label={live ? `Live with the customer: ${liveWords}` : "Share the design live with the customer"}
              className={clsx(
                "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm ring-1 transition",
                live ? "px-3.5" : "w-10",
                live ? "bg-sun-line/10 text-ink ring-sun-line" : "bg-surface text-ink-2 ring-line hover:text-ink",
              )}
            >
              <Radio className={clsx("size-4", live && "animate-pulse text-sun-line")} aria-hidden />
              {live ? (liveChoice !== null ? "Chosen" : "Live") : null}
            </button>
            {liveOpen && !props.tight && liveBox}
          </div>
          {recordOpen && props.jobId && (
            <WalkthroughRecorder
              jobId={props.jobId}
              customer={props.customerName?.trim() || "the customer"}
              onClose={() => setRecordOpen(false)}
            />
          )}
          {/* The customer's chat (as Primero's): a round that lights orange with a count while they wait, opening the Proposal view. */}
          {props.jobId && (
            <button
              type="button"
              onClick={() => showSide("proposal")}
              title={(props.waiting ?? 0) > 0 ? "The customer is waiting for a reply" : "The chat with the customer"}
              aria-label={(props.waiting ?? 0) > 0 ? `Chat: ${props.waiting} waiting` : "Chat with the customer"}
              className={clsx(
                "relative flex size-10 items-center justify-center rounded-full ring-1 transition",
                (props.waiting ?? 0) > 0 ? "bg-sun-line text-white ring-sun-line" : "bg-surface text-ink-2 ring-line hover:text-ink",
              )}
            >
              <MessageCircle className="size-[18px]" aria-hidden />
              {(props.waiting ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-5 text-white ring-2 ring-surface">
                  {props.waiting}
                </span>
              )}
            </button>
          )}
          {!props.tight && publishControl}
        </BarRow>
        {/* Record a walkthrough (16 Nov 2026, Martin: in the grey pad on the left, towards its foot, on its own). On a roof
            with no deal yet it opens Create deal first, then the recorder. */}
        {props.tight && !props.sitesOnly && (props.jobId || props.onNeedDeal) && (
          <button
            type="button"
            onClick={startRecording}
            data-popup
            title="Record a walkthrough: talk the customer through their design, with Sol's subtitles"
            aria-label="Record a walkthrough of this design for the customer"
            className={clsx(
              phone ? "ml-auto" : "absolute bottom-0 left-1/2 -translate-x-1/2",
              "flex size-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full bg-surface text-ink shadow-lift ring-1 ring-line transition hover:ring-ink/30",
            )}
          >
            <span className="size-3 rounded-full bg-[#ef4444]" aria-hidden />
            <span className="text-[9px] font-semibold uppercase tracking-wide">Rec</span>
          </button>
        )}
      </header>

      {/* Room for the window's close round on the right: sideways it shares a row with the figures only, so the figures
          keep clear of it and the picture runs to the edge. */}
      <div className={clsx("relative", props.tight ? (solHolds ? "" : "pl-[4.25rem] pr-11") : "mt-5")}>
        <div className="min-w-0">
          <div>
            {/* The figures, in a strip across the top of the picture, read left to right as one chain: what is on the roof, what it makes, what stores and runs it, and what
                  that does to this home's bill. Each has one large figure in the same place every time, with its detail under it. */}
            <section
              ref={stripBox}
              className={clsx(
                "relative mx-auto flex items-stretch rounded-lg bg-primary text-white",
                // The bill box opens from here: while it is open the strip stands over the picture's controls, Sol's round and
                // his cards (22 Nov 2026, Martin: on a phone they lay over the bill box).
                menu === "bill" ? "z-[85]" : "z-30",
                // On a phone it wraps, and keeps clear of the window's close round in the corner.
                props.tight
                  ? phone
                    ? // Full bleed across the top of the screen (21 Nov 2026, Martin), the figures in a grid of their own.
                      "flex-col !rounded-none"
                    : sideways
                      ? "designer-compact-strip mb-1.5 mr-11 flex-nowrap"
                      : "mb-1.5 flex-nowrap"
                  : "mb-2 flex-wrap",
              )}
              style={
                phone && stage
                  ? { maxWidth: "none", marginLeft: -stage.bleed, marginRight: -stage.bleed, marginTop: -PHONE_STRIP_LIFT }
                  : { maxWidth: fit }
              }
              aria-label="This design in figures"
            >
              {/* Three boxes (1 Nov 2026, Martin, as Primero's): Solar (kW and panels, with the daily yield beside them), Battery
                  (kWh and modules), then what it does for this home on white, so the money reads apart from the system. */}
              {phone ? (
                // On a phone, three figures across, each named over it with its detail under it; clear of the window's close
                // round on the right. Roomier (22 Nov 2026, Martin: "they do not need to be so skinny").
                <div
                  className={clsx(
                    "grid grid-cols-[1.25fr_1fr_1fr] gap-x-3 pb-3 pl-4 pr-16 tabular-nums leading-tight transition-colors duration-300",
                    growing ? "bg-sun-line" : "",
                  )}
                  style={{ paddingTop: "calc(0.875rem + env(safe-area-inset-top))" }}
                >
                  <div className="min-w-0" title={`${livePanels} panels of ${panelOf(design).watts} W`}>
                    <p className={clsx("text-[9px] font-medium uppercase tracking-[0.16em]", growing ? "text-white" : "text-sun-bright")}>
                      Solar
                    </p>
                    <p className="whitespace-nowrap">
                      <span className={clsx("text-[20px] font-semibold tracking-[-0.02em]", growing ? "text-white" : "text-sun-bright")}>
                        {liveKw.toFixed(2)}
                      </span>
                      <span className="ml-0.5 text-[11px] text-white/60">kW</span>
                    </p>
                    <p className="truncate text-[10.5px] text-white/60">
                      {livePanels} × {panelOf(design).watts} W
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/55"
                      title={
                        existingDailyKwh
                          ? `${summary.kwhPerDay} kWh from this design, ${existingDailyKwh} kWh from the panels already there`
                          : undefined
                      }
                    >
                      {existingDailyKwh ? "Yield · with existing" : "Daily yield"}
                    </p>
                    <p className="whitespace-nowrap">
                      <span className="text-[20px] font-semibold tracking-[-0.02em] text-white">
                        {existingDailyKwh ? Math.round((summary.kwhPerDay + existingDailyKwh) * 10) / 10 : summary.kwhPerDay}
                      </span>
                      <span className="ml-0.5 text-[11px] text-white/60">kWh</span>
                    </p>
                    <p className={clsx("truncate text-[10.5px]", oversize?.over ? "font-medium text-sun-bright" : "text-white/60")}>
                      {fitted.length ? `${fittedKw} kW${oversize ? ` · ${oversize.percent}%` : " inverter"}` : "no inverter"}
                    </p>
                  </div>
                  <div className="min-w-0" title={battery ? `${battery.qty} modules` : "No battery"}>
                    <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/55">Battery</p>
                    <p className="whitespace-nowrap">
                      <span className="text-[20px] font-semibold tracking-[-0.02em] text-white">{battery ? batteryKwh : "–"}</span>
                      {battery && <span className="ml-0.5 text-[11px] text-white/60">kWh</span>}
                    </p>
                    <p className="truncate text-[10.5px] text-white/60">
                      {battery ? `${battery.qty} ${battery.qty === 1 ? "module" : "modules"}` : "none"}
                    </p>
                  </div>
                </div>
              ) : props.tight ? (
                <div
                  className={clsx(
                    "flex items-center gap-x-4 border-r border-white/15 px-3.5 py-1.5 text-xs tabular-nums transition-colors duration-300",
                    growing ? "rounded-l-lg bg-sun-line text-white/85" : "text-white/60",
                    phone ? "flex-wrap" : "shrink-0",
                  )}
                >
                  <span className="whitespace-nowrap" title={`${livePanels} panels of ${panelOf(design).watts} W`}>
                    <b className={clsx("text-[15px] font-semibold", growing ? "text-white" : "text-sun-bright")}>{liveKw.toFixed(2)}</b> kW
                    · {livePanels} × {panelOf(design).watts} W
                  </span>
                  <span
                    className={clsx("whitespace-nowrap", oversize?.over && "text-sun-bright")}
                    title={
                      fitted.length ? `${fittedKw} kW of inverter${oversize ? `, panels ${oversize.percent}%` : ""}` : "No inverter chosen"
                    }
                  >
                    <b className="text-[15px] font-semibold text-white">{summary.kwhPerDay}</b> kWh/day
                  </span>
                  <span className="whitespace-nowrap" title={battery ? `${battery.qty} modules` : "No battery"}>
                    <b className="text-[15px] font-semibold text-white">{battery ? batteryKwh : "–"}</b>{" "}
                    {battery ? "kWh battery" : "no battery"}
                  </span>
                </div>
              ) : (
                <>
                  <div
                    className={clsx(
                      "relative flex flex-[1.2] items-center justify-around gap-6 border-r border-white/15 px-5 py-1 transition-colors duration-300",
                      growing && "rounded-l-lg bg-sun-line",
                    )}
                  >
                    <div>
                      <p className={clsx("text-[9px] font-medium uppercase tracking-[0.2em]", growing ? "text-white" : "text-sun-bright")}>
                        Solar
                      </p>
                      <p className="whitespace-nowrap leading-tight">
                        <span
                          className={clsx(
                            "text-xl font-semibold tabular-nums tracking-[-0.02em]",
                            growing ? "text-white" : "text-sun-bright",
                          )}
                        >
                          {liveKw.toFixed(2)}
                        </span>
                        <span className={clsx("ml-1 text-xs", growing ? "text-white/85" : "text-white/60")}>kW</span>
                      </p>
                      <p
                        className={clsx(
                          "whitespace-nowrap text-xs leading-tight tabular-nums",
                          growing ? "text-white/85" : "text-white/60",
                        )}
                      >
                        {livePanels} {livePanels === 1 ? "panel" : "panels"} of {panelOf(design).watts} W
                      </p>
                    </div>
                    <div>
                      <p
                        className="text-[9px] font-medium uppercase tracking-[0.2em] text-white/60"
                        title={
                          existingDailyKwh
                            ? `${summary.kwhPerDay} kWh from this design, ${existingDailyKwh} kWh from the panels already there`
                            : undefined
                        }
                      >
                        {existingDailyKwh ? "Yield · with existing" : "Daily yield"}
                      </p>
                      <p className="whitespace-nowrap leading-tight">
                        <span className="text-xl font-semibold tabular-nums tracking-[-0.02em]">
                          {existingDailyKwh ? Math.round((summary.kwhPerDay + existingDailyKwh) * 10) / 10 : summary.kwhPerDay}
                        </span>
                        <span className="ml-1 text-xs text-white/60">kWh</span>
                      </p>
                      <p
                        className={clsx(
                          "whitespace-nowrap text-xs tabular-nums",
                          oversize?.over ? "font-medium text-sun-bright" : "text-white/60",
                        )}
                      >
                        {fitted.length
                          ? `${fittedKw} kW of inverter${oversize ? ` · panels ${oversize.percent}%` : ""}`
                          : "no inverter chosen"}
                      </p>
                    </div>
                  </div>
                  <div className="relative flex flex-[0.6] flex-col justify-center border-r border-white/15 px-4 py-1">
                    <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-sun-bright">Battery</p>
                    <p className="whitespace-nowrap leading-tight">
                      <span className="text-xl font-semibold tabular-nums tracking-[-0.02em]">{battery ? batteryKwh : "–"}</span>
                      <span className="ml-1 text-xs text-white/60">{battery ? "kWh" : "no battery"}</span>
                    </p>
                    {battery && (
                      <p className="whitespace-nowrap text-xs leading-tight tabular-nums text-white/60">
                        {battery.qty} {battery.qty === 1 ? "module" : "modules"}
                      </p>
                    )}
                  </div>
                </>
              )}
              {/* What it does for this home. Until the customer's bill is in, this part asks for it; once it is, the part
                  shows what the bill works out to, and a press on it opens the bill again. */}
              <div
                className={clsx(
                  "relative flex min-w-0 flex-[2.4] items-stretch bg-surface text-ink",
                  designs.length > 1 || phone ? "" : "rounded-r-lg",
                )}
                data-menu-host
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={menu === "bill"}
                  aria-label={finance ? "What it does for this home: open the customer's bill" : "Add the customer's electricity bill"}
                  title={finance ? "Open the customer's bill" : "Add the customer's electricity bill"}
                  onClick={() => {
                    openMenu(menu === "bill" ? false : "bill");
                    if (menu !== "bill" && props.jobId && !(Number(bill.amount) > 0) && !solLooked.current) void askSol();
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    openMenu(menu === "bill" ? false : "bill");
                  }}
                  className={clsx(
                    // Clipped, so a figure that runs long never paints under the shade widget beside it.
                    "min-w-0 flex-1 cursor-pointer overflow-hidden",
                    (!shadeOn || (shadeOpen && tool !== "string")) && !phone ? "rounded-r-lg" : "",
                    phone ? "flex items-center py-2 pl-4 pr-16" : props.tight ? "flex items-center px-3 py-1" : "px-3.5 py-1.5",
                    // Red until the bill is in (as Primero's: it was easy to skip past), since saving and payback wait on it.
                    finance ? "hover:bg-surface-2" : "bg-danger/10 ring-2 ring-inset ring-danger hover:bg-danger/15",
                  )}
                >
                  <p
                    className={clsx(
                      "flex items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.2em]",
                      finance ? "text-muted" : "text-danger",
                      props.tight && "hidden",
                    )}
                  >
                    {!finance && <span className="size-1.5 animate-ping rounded-full bg-danger" aria-hidden />}
                    For this home{!finance && " · Needed"}
                  </p>
                  {finance && phone ? (
                    // On a phone, the bill, the saving and the payback as three figures across, each named over it.
                    <dl
                      className="grid w-full grid-cols-[1.25fr_1fr_1fr] gap-x-3 tabular-nums leading-tight"
                      title="What it does for this home: open the bill"
                    >
                      {(
                        [
                          [
                            <>
                              Bill <span className="max-[409px]:hidden">now → </span>after
                            </>,
                            <>
                              <span className="max-[409px]:hidden">{dollars(finance.billNow)} → </span>
                              {dollars(finance.billAfter)}
                            </>,
                            false,
                          ],
                          ["Saves a year", dollars(finance.saving), true],
                          ["Payback", net !== null && finance.saving > 0 ? `${(net / finance.saving).toFixed(1)} yrs` : "–", false],
                        ] as const
                      ).map(([name, value, gold], i) => (
                        <div key={i} className="min-w-0">
                          <dt className="truncate text-[9px] font-medium uppercase tracking-[0.16em] text-muted">{name}</dt>
                          <dd className={clsx("truncate text-[16px] font-semibold tracking-[-0.01em]", gold && "text-positive")}>
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : finance && props.tight ? (
                    <p
                      className="flex items-center gap-3 whitespace-nowrap text-xs tabular-nums text-muted"
                      title="What it does for this home: open the bill"
                    >
                      {/* Left out while the shade widget sits beside them: the pop-up's strip has no room for both
                          (the widget lay over Payback). The bill is a press away. */}
                      {!(shadeOn && !(shadeOpen && tool !== "string")) && (
                        <span>
                          Bill{" "}
                          <b className="text-[14px] font-semibold text-ink">
                            {dollars(finance.billNow)} → {dollars(finance.billAfter)}
                          </b>
                        </span>
                      )}
                      <span>
                        Saves <b className="text-[14px] font-semibold text-positive">{dollars(finance.saving)}</b>/yr
                      </span>
                      <span>
                        Payback{" "}
                        <b className="text-[14px] font-semibold text-ink">
                          {net !== null && finance.saving > 0 ? `${(net / finance.saving).toFixed(1)} yrs` : "–"}
                        </b>
                      </span>
                    </p>
                  ) : !finance && props.tight ? (
                    <p className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-danger">
                      <ReceiptText className="size-4 shrink-0" aria-hidden /> Add the customer&apos;s bill
                    </p>
                  ) : finance ? (
                    <dl className="mt-0.5 flex gap-x-4">
                      {(
                        [
                          // Left out while the shade widget sits beside them, so the pad keeps to its width.
                          ...(shadeOn && !(shadeOpen && tool !== "string")
                            ? []
                            : ([["Home uses", `${finance.dailyKwh} kWh a day`, false]] as const)),
                          ["Bill", `${dollars(finance.billNow)} → ${dollars(finance.billAfter)}`, false],
                          ["Saves a year", dollars(finance.saving), true],
                          ["Payback", net !== null && finance.saving > 0 ? `${(net / finance.saving).toFixed(1)} yrs` : "–", false],
                        ] as const
                      ).map(([name, value, gold]) => (
                        <div key={name}>
                          <dt className="whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.14em] text-muted">{name}</dt>
                          <dd
                            className={clsx(
                              "whitespace-nowrap text-[15px] font-semibold tabular-nums leading-tight",
                              gold && "text-positive",
                            )}
                          >
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <ReceiptText className="size-6 shrink-0 text-danger" aria-hidden />
                      <span className="text-base font-semibold leading-tight text-ink">Add the customer&apos;s bill</span>
                      <span className="text-xs text-muted">
                        {Number(bill.amount) > 0
                          ? "That bill is no more than its supply charge: check the figures."
                          : net !== null
                            ? `${dollars(net)} after STCs. Saving and payback need the bill.`
                            : "For the saving and payback."}
                      </span>
                    </p>
                  )}
                </div>
                {/* The shade folded to a widget (19 Nov 2026, Martin: "apple meets tesla"), in the white pad beside the
                    figures for this home (Martin: "the shade widget should sit in the white pad above adjacent the
                    financials"): the year's figure, a light and the months as fine bars; pressed, the card opens again with
                    the figures on the panels. */}
                {shadeOn && !(shadeOpen && tool !== "string") && (
                  <button
                    type="button"
                    onClick={() => {
                      if (tool === "string") pickTool("select");
                      setShadeOpen(true);
                    }}
                    title="Shade analysis: open it"
                    aria-label={
                      shadeFolded
                        ? `Shade analysis: ${Math.round(shadeFolded.report.access * 100)}% of the year's sun reaches the panels. Open it`
                        : "Shade analysis: open it"
                    }
                    className={clsx(
                      "flex shrink-0 items-center gap-2.5 border-l border-line pl-3 pr-3.5 text-ink hover:bg-surface-2",
                      designs.length > 1 ? "" : "rounded-r-lg",
                      props.tight ? "py-1" : "py-1.5",
                    )}
                  >
                    <span
                      className={clsx("flex items-center justify-center rounded-full", props.tight ? "size-6" : "size-8")}
                      style={{
                        boxShadow: `inset 0 0 0 1.5px ${shadeFolded ? LIGHT_COLOURS[shadeLight(shadeFolded.report) ?? "pass"] : "var(--line)"}`,
                      }}
                    >
                      <SunMedium className={props.tight ? "size-3.5" : "size-4"} aria-hidden />
                    </span>
                    <span className="flex flex-col items-start leading-none">
                      <span className={clsx("font-mono font-semibold tabular-nums", props.tight ? "text-[14px]" : "text-[16px]")}>
                        {shadeFolded ? `${Math.round(shadeFolded.report.access * 100)}%` : "--"}
                      </span>
                      <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-muted">Sun · year</span>
                    </span>
                    {shadeFolded && (
                      <span className={clsx("flex items-end gap-[2px]", props.tight ? "h-5" : "h-7")} aria-hidden>
                        {shadeFolded.report.byMonth.map((share, m) => (
                          <span
                            key={m}
                            className="w-[3px] rounded-full"
                            style={{ height: `${Math.max(12, Math.round(share * 100))}%`, background: accessColour(share) }}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                )}
                {menu === "bill" && (
                  <div
                    className={clsx(
                      "absolute top-full z-40 overflow-y-auto overscroll-contain rounded-lg border border-line bg-surface p-3 text-ink shadow-lift",
                      phone ? "inset-x-3 mt-1.5 max-h-[calc(100dvh-9rem)]" : "right-0 mt-2 max-h-[70vh] w-[22rem] max-w-[85vw]",
                    )}
                  >
                    {/* A way out (30 Nov 2026, Martin, from his iPhone: "Can't get out of the bill because there's no
                        close button"): the head stays at the top of the box as it scrolls, with Done beside it. */}
                    <div className="sticky -top-3 z-10 -mx-3 -mt-3 mb-2 flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
                      <p className={label}>The customer&apos;s electricity bill</p>
                      <button
                        type="button"
                        onClick={() => openMenu(false)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-[12px] font-semibold text-white"
                        aria-label="Close the customer's bill"
                      >
                        <X className="size-3.5" aria-hidden />
                        Done
                      </button>
                    </div>
                    {props.jobId && (
                      <button
                        type="button"
                        onClick={() => void askSol()}
                        disabled={usageRead?.busy}
                        className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-line px-3 text-sm font-medium hover:border-forest disabled:bg-surface-2 disabled:text-muted"
                      >
                        <SolIcon className="size-4" />
                        {usageRead?.busy ? "Sol is looking through their file…" : "Find it in the customer's file"}
                      </button>
                    )}
                    {/* A photo of the bill (or its PDF): read into the box, then one press sizes the system from it. */}
                    <div className="mt-2">
                      <CaptureButtons
                        onFiles={(files) => files[0] && void readBillPhoto(files[0])}
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        busy={Boolean(usageRead?.busy && usageRead.photo)}
                        photoLabel="Photo of the bill"
                        fileLabel="Bill PDF"
                        desktopLabel="Read it from the bill (photo or PDF)"
                        size="sm"
                      />
                    </div>
                    {usageRead && !usageRead.busy && (
                      <div
                        className={clsx(
                          "mt-2 rounded-md px-2.5 py-2 text-xs",
                          usageRead.error ? "bg-warning-soft text-warning" : "bg-sun text-sun-ink",
                        )}
                        role="status"
                      >
                        {usageRead.error ? (
                          <p>{usageRead.error}</p>
                        ) : (
                          <>
                            <p className="font-medium">
                              {usageRead.photo
                                ? "Read from the bill: check the figures below against it."
                                : "Sol found this in the customer's file: check it before saving."}
                            </p>
                            <ul className="mt-1 grid gap-1">
                              {usageRead.notes.map((n) => (
                                <li key={n}>{n}</li>
                              ))}
                            </ul>
                            {usageRead.photo && !costsHidden && (
                              <button
                                type="button"
                                onClick={() => void designForMe()}
                                className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-primary-ink"
                              >
                                Size the system to this bill: make the three designs
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-medium">
                      <label>
                        Billed
                        <select
                          value={bill.interval}
                          onChange={(e) => setBill(billWith(bill, { interval: e.target.value as BillInterval }))}
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest appearance-auto"
                        >
                          <option value="annual">Yearly</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="bimonthly">Every two months</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </label>
                      <label>
                        A typical bill ($)
                        <input
                          autoFocus
                          type="number"
                          min="0"
                          step="10"
                          value={bill.amount}
                          onChange={(e) => setBill(billWith(bill, { amount: e.target.value }))}
                          onBlur={() => Number(bill.amount) > 0 && tips.nudge("bill-typed")}
                          placeholder="e.g. 350"
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest"
                        />
                      </label>
                      {/* kWh as well as dollars (as Primero's): typing kWh works the dollars out from it at the rate plus the supply
                          charge, and typing dollars shows the kWh it comes to here, greyed. */}
                      <label>
                        Or usage (kWh)
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={bill.usage ?? ""}
                          onChange={(e) => setBill(billWith(bill, { usage: e.target.value }))}
                          placeholder={usageFromAmount(bill) !== null ? `about ${usageFromAmount(bill)}` : "e.g. 1500"}
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest"
                        />
                      </label>
                      <label>
                        Daily supply charge ($)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={bill.supplyPerDay}
                          onChange={(e) => setBill(billWith(bill, { supplyPerDay: e.target.value }))}
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest"
                        />
                      </label>
                      <label>
                        Rate ($ a kWh)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={bill.rate}
                          onChange={(e) => setBill(billWith(bill, { rate: e.target.value }))}
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest"
                        />
                      </label>
                      <label className="col-span-2">
                        Feed-in tariff ($ a kWh)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={bill.feedIn}
                          onChange={(e) => setBill({ ...bill, feedIn: e.target.value })}
                          className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm outline-none focus:border-forest"
                        />
                      </label>
                    </div>
                    {finance && (
                      <dl className="mt-3 grid grid-cols-3 gap-2 rounded-md bg-surface-2 p-2.5 text-xs">
                        {(
                          [
                            ["Home uses", `${finance.dailyKwh} kWh a day`],
                            ["Runs on its own", `${Math.round(finance.selfReliance * 100)}%`],
                            ["Bill a year", `${dollars(finance.billNow)} → ${dollars(finance.billAfter)}`],
                          ] as const
                        ).map(([name, value]) => (
                          <div key={name}>
                            <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">{name}</dt>
                            <dd className="mt-0.5 font-semibold tabular-nums text-ink">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <p className="mt-2 text-xs text-muted">
                      {Number(bill.amount) > 0 && !finance && summary.panels > 0
                        ? "That bill is no more than its supply charge at these prices: check the figures."
                        : finance
                          ? `About ${finance.dailyKwh} kWh a day. The bill, the saving and the payback over the picture are worked out from this.`
                          : "Typed in from their bill: the bill, the saving and the payback over the picture are worked out from it. One price at all times of day. Saved with the design."}
                    </p>
                  </div>
                )}
              </div>
            </section>
            {/* The picture's height as a variable, so the kit lists that open on it scroll inside it, clear of the tools at its foot.
                Everything floating on it is dark glass (glass-dark, 10 Nov 2026, Martin). */}
            <div
              ref={picBox}
              className={clsx("glass-dark relative mx-auto", (sideways || phone) && "designer-compact", deskFoot && "desk-tray")}
              style={
                {
                  maxWidth: fit,
                  // What stands at the picture's foot rises above the tray, however tall Sol's card makes it.
                  ...(deskFoot ? { "--tray-h": `${trayH}px` } : {}),
                  ...(fitPx ? { "--pic-h": `${Math.round((fitPx * ROOF_IMAGE.height) / ROOF_IMAGE.width)}px` } : {}),
                  // A phone: a band above the picture and one below, where the controls stand.
                  ...(phone && stage
                    ? {
                        paddingTop: stage.pt,
                        paddingBottom: phoneBelow,
                        marginLeft: -stage.bleed,
                        marginRight: -stage.bleed,
                        maxWidth: "none",
                        marginBottom: PHONE_BANDS.rail,
                        "--pic-h": `${stage.photoH + phoneBelow}px`,
                      }
                    : {}),
                } as React.CSSProperties
              }
            >
              {/* Too many panels for the inverters: a pill on the picture, not a line above it, so the picture keeps its size
                  (8 Nov 2026, Martin); the whole of it when pointed at or focused. A battery on the design lifts the limit. */}
              {oversize?.over && (
                <div
                  tabIndex={0}
                  role="alert"
                  className={clsx(
                    "group absolute z-20 flex max-w-[min(26rem,calc(100%-1.5rem))] items-start gap-2 rounded-2xl border border-sun-line bg-sun/95 px-3 py-2 text-[13px] text-sun-ink shadow-lift backdrop-blur-md outline-none",
                    props.tight ? "right-3 top-16" : "right-3 top-[7.25rem]",
                  )}
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <strong className="font-semibold">Panels {oversize.percent}% of the inverter</strong>
                    <span className="hidden group-hover:inline group-focus:inline">
                      : {summary.kw.toFixed(2)} kW of panels on {fittedKw} kW of inverter. Without a battery the limit is {oversize.limit}%.
                      Choose a larger inverter, add one, take panels off, or add a battery.
                    </span>
                  </span>
                </div>
              )}
              {keysOpen && (
                <div
                  className={clsx(GLASS, "absolute right-3 top-[4.5rem] z-50 w-80 p-3 text-[13px]")}
                  role="dialog"
                  aria-label="Keyboard shortcuts"
                  data-popup
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Keyboard shortcuts</p>
                    <button type="button" onClick={() => setKeysOpen(false)} aria-label="Close" className="text-muted hover:text-ink">
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <dl className="mt-2 space-y-1">
                    {SHORTCUTS.map(([keys, does]) => (
                      <div key={keys} className="flex items-baseline justify-between gap-3">
                        <dt className="shrink-0 font-mono text-[11px] text-ink">{keys}</dt>
                        <dd className="text-right text-ink-2">{does}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {/* In the pop-up the box and Sol's answer are one black panel growing out of the Ask Sol pill (9 Nov 2026,
                  Martin: it should physically connect to Sol below, and stay black): its foot runs behind the pill. */}
              {props.tight && !solAway && (commandOpen || commandReply || commandBusy || opening || calcOpen) && (
                <div
                  ref={chatBoxRef}
                  // On a phone held upright his chat stands above the foot row (Select, Add a panel, Sol, the hand, Erase),
                  // drawn full size (25 Nov 2026, Martin: it opened behind them). A style of its own keeps it out of the
                  // phone's smaller drawing.
                  style={
                    underUp && stage && !sideDeckUp
                      ? { bottom: `${Math.round(stage.pb + lift + 52)}px`, paddingBottom: "0.625rem" }
                      : undefined
                  }
                  className={
                    chatDeck
                      ? // In the tray under him: a darker box of its own, its outline drawn from his round (SolBoxOutline).
                        "absolute bottom-3 left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-[22px] bg-[#17181b] text-white"
                      : "absolute bottom-[3.5rem] left-1/2 z-50 flex w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 flex-col gap-2 rounded-[28px] bg-primary px-2.5 pb-[2.6rem] pt-2.5 text-white shadow-[0_18px_50px_rgba(11,11,12,0.4)] ring-1 ring-white/10 transition duration-200 ease-out starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none"
                  }
                  data-popup
                >
                  <div
                    className={
                      chatDeck
                        ? "flex max-h-[min(22rem,calc(var(--pic-h,40rem)*0.5))] flex-col gap-2 overflow-y-auto px-2 py-1.5"
                        : "contents"
                    }
                  >
                    {calcOpen ? (
                      <SolCalculator
                        kwhPerDay={dailyFromBillFields(bill)}
                        phase={quoteNow.form.phase === "three" ? "three" : "single"}
                        {...(summary.kw > 0 ? { startKw: Math.round(summary.kw * 10) / 10 } : {})}
                        onDesign={(size, choice, phase) => void designFromCalc(size, choice, phase)}
                        onClose={() => setCalcOpen(false)}
                      />
                    ) : (
                      opening && (
                        <SolOpening
                          opening={opening}
                          onLead={(lead) => designForGoal(lead === "battery" ? "return" : "payback")}
                          onGoal={designForGoal}
                          onCalc={() => setCalcOpen(true)}
                          onPlace={() => {
                            const daily = dailyFromBillFields(bill);
                            const sized = daily ? quickSize({ kwhPerDay: daily }) : null;
                            const lead = opening.kind === "advice" ? opening.advice.lead : "battery";
                            const kw = sized ? (lead === "battery" ? sized.withBattery.kw : sized.solar.kw) : 6.6;
                            placeTo(kw);
                          }}
                          onClose={() => setOpening(null)}
                        />
                      )
                    )}
                    {commandShown.showing && asked && (
                      <div className="flex flex-col gap-2 px-2.5 pt-1.5">
                        <p className="max-w-[85%] self-end rounded-2xl bg-white/10 px-3 py-1.5 text-[13.5px] text-white/85">{asked}</p>
                        <div className="[&_.text-muted]:text-white/65">
                          <SolThinking launching={commandShown.launching} />
                        </div>
                      </div>
                    )}
                    {commandReply && (
                      <div className="flex items-start gap-2.5 px-2.5 pt-1.5" role="status">
                        <SolIcon className="mt-0.5 size-4 shrink-0 text-sun-line" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] leading-relaxed text-white/90">
                            {commandReply}
                            {systemWords && ` ${systemWords}`}
                          </p>
                          {existingAsk && !existingQ && (
                            <div className="mt-3 text-[14px] leading-relaxed text-white/90">
                              <ExistingAsk
                                existing={existingNow}
                                onDone={(details) => {
                                  setExistingAsk(false);
                                  if (!details) return;
                                  setExisting(details, false);
                                  setExistingRev((n) => n + 1);
                                }}
                              />
                            </div>
                          )}
                          {existingQ && (
                            <span className="mt-2 flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={commandBusy}
                                onClick={() => answerExistingQ(true)}
                                className="rounded-full bg-sun-line px-3 py-1 text-[12.5px] font-medium text-white hover:brightness-110"
                              >
                                Replacing them
                              </button>
                              <button
                                type="button"
                                disabled={commandBusy}
                                onClick={() => answerExistingQ(false)}
                                className="rounded-full px-3 py-1 text-[12.5px] font-medium text-white/85 ring-1 ring-white/20 hover:bg-white/10 hover:text-white"
                              >
                                Adding to them
                              </button>
                            </span>
                          )}
                          {!existingQ && roofCheckNow && hasSolar(roofCheckNow.things) && (
                            <button
                              type="button"
                              disabled={commandBusy}
                              onClick={() => void answerExisting(!replacing)}
                              className="mt-2 rounded-full px-3 py-1 text-[12.5px] font-medium text-white/85 ring-1 ring-white/20 hover:bg-white/10 hover:text-white"
                            >
                              {replacing ? "Keep clear of the existing panels" : "The existing panels are being replaced: use their roof"}
                            </button>
                          )}
                          {(splitting || splitOffer) && (
                            <button
                              type="button"
                              disabled={commandBusy}
                              onClick={() => void answerSplit(!splitting)}
                              className="mr-1.5 mt-2 rounded-full px-3 py-1 text-[12.5px] font-medium text-white/85 ring-1 ring-white/20 hover:bg-white/10 hover:text-white"
                            >
                              {splitting ? "Keep them on one face" : `Split some to the ${splitOffer}?`}
                            </button>
                          )}
                        </div>
                        {!commandOpen && (
                          <button
                            type="button"
                            onClick={putSolAway}
                            aria-label="Close"
                            className="flex size-6 shrink-0 items-center justify-center rounded-full text-white/60 hover:text-white"
                          >
                            <X className="size-3.5" aria-hidden />
                          </button>
                        )}
                      </div>
                    )}
                    {/* The box stays under his reply, so the next thing can be typed straight away (9 Nov 2026, Martin). */}
                    {(commandOpen || commandReply) && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void sendCommand(commandText);
                        }}
                        className={
                          chatDeck
                            ? clsx(
                                "flex items-center gap-2 py-0.5 pl-3 pr-0.5",
                                (commandReply || commandShown.showing || opening || calcOpen) && "border-t border-white/10 pt-2",
                              )
                            : "flex items-center gap-2 rounded-full bg-primary p-1.5 pl-3 ring-1 ring-white/15 focus-within:ring-sun-line/70"
                        }
                      >
                        <input
                          ref={commandBox}
                          value={commandText}
                          onFocus={() => setCommandOpen(true)}
                          onChange={(e) => setCommandText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") putSolAway();
                            // Tab takes the example (16 Nov 2026, Martin).
                            if (e.key === "Tab" && !e.shiftKey && !commandText.trim()) {
                              e.preventDefault();
                              setCommandText(examplePrompt(summary.panels));
                            }
                          }}
                          placeholder={`${examplePrompt(summary.panels)}  ⇥ Tab`}
                          aria-label="Tell Sol what to change in the design, or ask him about it"
                          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/45"
                        />
                        <button
                          type="button"
                          onClick={() => setCalcOpen((o) => !o)}
                          aria-label="Size a system: the calculator"
                          title="Size a system: PV kW, a battery or backup"
                          aria-pressed={calcOpen}
                          className={clsx(
                            "flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-white/10 hover:text-white",
                            calcOpen ? "text-sun-line" : "text-white/70",
                          )}
                        >
                          <Calculator className="size-4" aria-hidden />
                        </button>
                        <span className="inline-flex [&_button:hover]:bg-white/10 [&_button:hover]:text-white [&_button]:text-white/70">
                          <DictateButton
                            onWords={(words) => void sendCommand(words)}
                            onHearing={(words) => setCommandText(words)}
                            label="Say it"
                          />
                        </span>
                        <button
                          type="submit"
                          disabled={commandBusy || !commandText.trim()}
                          className="h-9 rounded-full bg-sun-line px-4 text-sm font-medium text-white disabled:bg-transparent disabled:text-white/40"
                        >
                          {commandBusy ? "…" : "Go"}
                        </button>
                        <button
                          type="button"
                          onClick={putSolAway}
                          aria-label="Close"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
              {!props.tight && (opening || calcOpen) && (
                <div
                  className="absolute left-1/2 top-[4.5rem] z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-[28px] bg-primary px-2.5 pb-3 pt-2.5 text-white shadow-[0_18px_50px_rgba(11,11,12,0.4)] ring-1 ring-white/10"
                  data-popup
                >
                  {calcOpen ? (
                    <SolCalculator
                      kwhPerDay={dailyFromBillFields(bill)}
                      phase={quoteNow.form.phase === "three" ? "three" : "single"}
                      {...(summary.kw > 0 ? { startKw: Math.round(summary.kw * 10) / 10 } : {})}
                      onDesign={(size, choice, phase) => void designFromCalc(size, choice, phase)}
                      onClose={() => setCalcOpen(false)}
                    />
                  ) : (
                    opening && (
                      <SolOpening
                        opening={opening}
                        onLead={(lead) => designForGoal(lead === "battery" ? "return" : "payback")}
                        onGoal={designForGoal}
                        onCalc={() => setCalcOpen(true)}
                        onPlace={() => {
                          const daily = dailyFromBillFields(bill);
                          const sized = daily ? quickSize({ kwhPerDay: daily }) : null;
                          const lead = opening.kind === "advice" ? opening.advice.lead : "battery";
                          const kw = sized ? (lead === "battery" ? sized.withBattery.kw : sized.solar.kw) : 6.6;
                          placeTo(kw);
                        }}
                        onClose={() => setOpening(null)}
                      />
                    )
                  )}
                </div>
              )}
              {commandOpen && !props.tight && (
                <div
                  className={clsx(
                    "absolute left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2",
                    // In the pop-up it rises from Ask Sol at the foot (8 Nov 2026, Martin), his answer above the box.
                    props.tight
                      ? "bottom-[5.75rem] flex flex-col-reverse gap-2 transition duration-200 ease-out starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none [&>p]:mt-0"
                      : "top-[4.5rem]",
                  )}
                  data-popup
                >
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendCommand(commandText);
                    }}
                    className={clsx(GLASS, "flex items-center gap-2 p-1.5 pl-3")}
                  >
                    <SolIcon className="size-5 shrink-0" />
                    <input
                      ref={commandBox}
                      value={commandText}
                      onChange={(e) => setCommandText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setCommandOpen(false);
                          setCommandReply(null);
                        }
                        if (e.key === "Tab" && !e.shiftKey && !commandText.trim()) {
                          e.preventDefault();
                          setCommandText(examplePrompt(summary.panels));
                        }
                      }}
                      placeholder={`${examplePrompt(summary.panels)}  ⇥ Tab`}
                      aria-label="Tell Sol what to change in the design"
                      className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
                    />
                    <DictateButton
                      onWords={(words) => void sendCommand(words)}
                      onHearing={(words) => setCommandText(words)}
                      label="Say it"
                    />
                    <button
                      type="submit"
                      disabled={commandBusy || !commandText.trim()}
                      className="h-9 rounded-full bg-primary px-4 text-sm font-medium text-primary-ink disabled:bg-surface-2 disabled:text-muted"
                    >
                      {commandBusy ? "…" : "Go"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandReply(null);
                      }}
                      aria-label="Close"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </form>
                  {commandShown.showing && asked && (
                    <div className={clsx(GLASS, "mt-2 flex flex-col gap-1.5 px-4 py-2.5")}>
                      <p className="text-sm text-ink-2">{asked}</p>
                      <SolThinking launching={commandShown.launching} />
                    </div>
                  )}
                  {commandReply && (
                    <div className={clsx(GLASS, "mt-2 px-4 py-2.5 text-sm text-ink")} role="status">
                      <p>
                        {commandReply}
                        {systemWords && ` ${systemWords}`}
                      </p>
                      {roofCheckNow && hasSolar(roofCheckNow.things) && (
                        <button
                          type="button"
                          disabled={commandBusy}
                          onClick={() => void answerExisting(!replacing)}
                          className="mt-2 rounded-full px-3 py-1 text-[12.5px] font-medium ring-1 ring-line hover:bg-surface-2"
                        >
                          {replacing ? "Keep clear of the existing panels" : "The existing panels are being replaced: use their roof"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
              {choices && !commandOpen && (
                <div
                  className={clsx(
                    "absolute left-1/2 z-50 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl bg-surface shadow-[0_18px_50px_rgba(11,11,12,0.25)] ring-1 ring-line",
                    props.tight ? "bottom-[5.75rem]" : "top-[4.5rem]",
                  )}
                  role="dialog"
                  aria-label={choices.question}
                  data-popup
                >
                  <div className="flex items-start gap-3 px-5 pb-3 pt-4">
                    <SolIcon className="mt-0.5 size-5 shrink-0" />
                    <p className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{choices.question}</p>
                    <button
                      type="button"
                      onClick={() => setChoices(null)}
                      aria-label="Close"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <ul className="border-t border-line">
                    {choices.options.map((o, i) => (
                      <li key={i} className="border-b border-line">
                        <button
                          type="button"
                          onClick={() => void sendCommand(o.request)}
                          disabled={commandBusy}
                          className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-surface-2 disabled:opacity-60"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-semibold tabular-nums text-ink-2">
                            {i + 1}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[15px] font-semibold text-ink">{o.label}</span>
                            {o.detail && <span className="block text-sm text-muted">{o.detail}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (otherText.trim()) void sendCommand(otherText);
                    }}
                    className="flex items-center gap-3 bg-surface-2 px-5 py-2.5"
                  >
                    <PenTool className="size-4 shrink-0 text-sun-line" aria-hidden />
                    <input
                      value={otherText}
                      onChange={(e) => setOtherText(e.target.value)}
                      placeholder="Something else"
                      aria-label="Something else"
                      className="h-9 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
                    />
                    {otherText.trim() ? (
                      <button type="submit" className="text-sm font-semibold text-ink hover:text-sun-ink">
                        Go
                      </button>
                    ) : (
                      <button type="button" onClick={() => setChoices(null)} className="text-sm font-medium text-ink-2 hover:text-ink">
                        Skip
                      </button>
                    )}
                  </form>
                </div>
              )}
              {confirmDelete !== null && !commandOpen && (
                <div
                  className={clsx(
                    "absolute left-1/2 z-50 w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl bg-primary px-5 pb-4 pt-4 text-white shadow-[0_18px_50px_rgba(11,11,12,0.4)] ring-1 ring-white/10",
                    props.tight ? "bottom-[5.75rem]" : "top-[4.5rem]",
                  )}
                  role="alertdialog"
                  aria-label="Delete this design?"
                  data-popup
                >
                  <div className="flex items-start gap-3">
                    <SolIcon className="mt-0.5 size-5 shrink-0 text-sun-line" />
                    <p className="min-w-0 flex-1 text-[15px] leading-relaxed">
                      {deleteQuestion(confirmDelete + 1, everyDesign()[confirmDelete]?.label)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={cancelDelete}
                      autoFocus
                      className="h-9 rounded-full px-4 text-sm font-medium text-white/80 ring-1 ring-white/20 hover:bg-white/10 hover:text-white"
                    >
                      No, keep it
                    </button>
                    <button
                      type="button"
                      onClick={deleteConfirmed}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-danger px-4 text-sm font-semibold text-white hover:brightness-110"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      Yes, delete Design {confirmDelete + 1}
                    </button>
                  </div>
                </div>
              )}
              {commandReply && !commandOpen && !props.tight && (
                <div
                  className={clsx(
                    GLASS,
                    "absolute bottom-24 left-1/2 z-40 flex w-[min(34rem,calc(100%-2rem))] -translate-x-1/2 items-start gap-2.5 px-4 py-2.5",
                  )}
                  role="status"
                >
                  <SolIcon className="mt-0.5 size-4 shrink-0" />
                  <p className="min-w-0 flex-1 text-sm text-ink">
                    {commandReply}
                    {systemWords && ` ${systemWords}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCommandReply(null)}
                    aria-label="Close"
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              )}
              {readyMoment && <ReadyMoment {...readyWords(ready)} onDone={endReadyMoment} />}
              {wheelHint && (
                <p
                  role="status"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/90 px-4 py-2 text-sm font-medium text-white shadow-lg"
                >
                  Hold Ctrl (⌘ on a Mac) and scroll to zoom
                </p>
              )}
              <div className={clsx("relative overflow-hidden bg-surface-2", phone ? "rounded-none" : "rounded-lg")}>
                {zooming && (
                  <div
                    className="absolute inset-0 z-[5] touch-none"
                    aria-label="Pinch to zoom, drag to move"
                    onPointerDown={onPinchDown}
                    onPointerMove={onPinchMove}
                    onPointerUp={onPinchUp}
                    onPointerCancel={onPinchUp}
                  />
                )}
                <svg
                  ref={svg}
                  viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
                  className={clsx(
                    "block w-full touch-none select-none",
                    tool === "pan" ? "cursor-grab" : tool === "select" || onPanel ? "cursor-default" : "cursor-crosshair",
                  )}
                  onContextMenu={(e) => {
                    // A right click opens the tools here, where the pointer is. On a panel not already picked it picks
                    // it, so the menu's first items turn it round.
                    e.preventDefault();
                    const at = pointAt(e);
                    const hit = at ? hitAt(at) : null;
                    if (hit && hit.pick.kind !== "label" && !hit.empty && !isPicked(hit.pick)) setPicks([hit.pick]);
                    const box = e.currentTarget.getBoundingClientRect();
                    setToolMenu({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 });
                  }}
                  onPointerDown={(e) => {
                    onPointerDown(e);
                    setLoupe(loupeFor(e));
                  }}
                  onPointerMove={(e) => {
                    onPointerMove(e);
                    if (e.pointerType === "touch") setLoupe(loupeFor(e));
                  }}
                  onPointerUp={(e) => {
                    setLoupe(null);
                    const box = e.currentTarget.getBoundingClientRect();
                    lastPress.current = {
                      x: ((e.clientX - box.left) / box.width) * 100,
                      y: ((e.clientY - box.top) / box.height) * 100,
                      at: Date.now(),
                    };
                    onPointerUp(e);
                  }}
                  onPointerCancel={(e) => {
                    setLoupe(null);
                    onPointerUp(e);
                  }}
                  onPointerLeave={() => {
                    pointer.current = null;
                    setHover(null);
                    setKit(null);
                    if (!press.current) setGhosts([]);
                  }}
                  role="img"
                  aria-label={`The roof at ${props.address} from above, with ${summary.panels} panels placed`}
                >
                  <g id={artId}>
                    {props.image && !drawn && !art && props.around && <AroundPhotos view={view} href={props.around} />}
                    {props.image && !drawn && !art && <image href={props.image} width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} />}
                    {/* The Drawn view: the roof as an illustration, its surroundings a dim ghost of the photo. */}
                    {art && !drawn && (
                      <RoofArt
                        faces={artFaces}
                        ghost={ghost}
                        width={ROOF_IMAGE.width}
                        height={ROOF_IMAGE.height}
                        u={u}
                        perMetre={1 / scale}
                      />
                    )}
                    {/* Drawing mode: plain ground, and the roof's faces drawn on it, each a grey of its own by the way it
                      faces. Google's faces (where there is roof data) go underneath; the faces traced here, which are
                      exact, go over them. */}
                    {drawn && (
                      <g pointerEvents="none">
                        <rect width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} fill="#4c6b45" />
                        {/* The ground as read from the photo: lawn, the darker green of trees, and paving (drives, paths, the
                          road), softened so it reads as plain shapes. */}
                        {measured === "there" ? (
                          <image href={measuredUrl} width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} />
                        ) : (
                          ground && (
                            <image href={ground} width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} style={{ filter: "blur(1.2px)" }} />
                          )
                        )}
                        {/* The roof being designed, always lighter than everything around it and edged in white, so it stands
                          out: the faces traced here (exact); or, until some are traced, Google's faces for the home. */}
                        {faces.length === 0 &&
                          Array.isArray(modelFaces) &&
                          modelFaces.map((face, i) => (
                            <polygon
                              key={i}
                              points={path(face.points)}
                              fill={faceShade(face.azimuth, face.pitch, OWN_ROOF_LIFT)}
                              stroke="#ffffff"
                              strokeWidth={1.2 * u}
                              strokeLinejoin="round"
                            />
                          ))}
                        {faces.map((face) => (
                          <polygon
                            key={face.id}
                            points={path(face.points)}
                            fill={faceShade(faceFacing(face), face.tilt ?? TILT.roof, OWN_ROOF_LIFT)}
                            stroke="#ffffff"
                            strokeWidth={1.4 * u}
                            strokeLinejoin="round"
                          />
                        ))}
                      </g>
                    )}
                    {/* Is this the home? The lot the address is registered to, outlined in gold with everything off it
                      dimmed and its address over it, while Sol asks (18 Nov 2026, Martin, as Primero's designer). */}
                    {lot &&
                      lot.outlines.length > 0 &&
                      guideNow === "house" &&
                      (() => {
                        const rings = lot.outlines.map((outline) => outline.map((p) => px(p)));
                        const cut = rings.map((ring) => `M${ring.map((p) => p.join(",")).join(" L")} Z`).join(" ");
                        const all = rings.flat();
                        const midX = (Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2;
                        const topY = Math.min(...all.map((p) => p[1]));
                        const held = (n: number, least: number, most: number) => Math.min(Math.max(n, least), Math.max(least, most));
                        const nameX = held(midX, view.x + 120 * u, view.x + view.w - 120 * u);
                        const nameY = held(topY - 6 * u, view.y + 70 * u, view.y + view.h - 24 * u);
                        const doubt = lotDoubt(lot);
                        return (
                          <g pointerEvents="none">
                            <path
                              d={`M${view.x - view.w},${view.y - view.h} H${view.x + 2 * view.w} V${view.y + 2 * view.h} H${view.x - view.w} Z ${cut}`}
                              fillRule="evenodd"
                              fill="#0b0c0e"
                              fillOpacity="0.55"
                            />
                            <path
                              d={cut}
                              fill="none"
                              stroke={doubt ? "#ffffff" : "#e6b84a"}
                              strokeWidth={1.8 * u}
                              strokeLinejoin="round"
                              strokeDasharray={doubt ? `${5 * u} ${3 * u}` : undefined}
                              style={{ filter: `drop-shadow(0 0 ${3 * u}px rgba(230, 184, 74, 0.9))` }}
                            />
                            {/* Where Google put the address: the middle of the picture. */}
                            <circle
                              cx={ROOF_IMAGE.width / 2}
                              cy={ROOF_IMAGE.height / 2}
                              r={5 * u}
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth={u}
                            >
                              <animate attributeName="r" values={`${3 * u};${9 * u};${3 * u}`} dur="2.4s" repeatCount="indefinite" />
                              <animate attributeName="opacity" values="1;0.2;1" dur="2.4s" repeatCount="indefinite" />
                            </circle>
                            <circle cx={ROOF_IMAGE.width / 2} cy={ROOF_IMAGE.height / 2} r={1.8 * u} fill="#ffffff" />
                            <text
                              x={nameX}
                              y={nameY}
                              textAnchor="middle"
                              fontSize={9 * u}
                              fontWeight="700"
                              fill="#e6b84a"
                              stroke="#0b0c0e"
                              strokeWidth={2.6 * u}
                              paintOrder="stroke"
                            >
                              {lot.registered ?? props.address.split(",")[0].toUpperCase()}
                            </text>
                          </g>
                        );
                      })()}
                    {faces.map((f) => {
                      const on = f.id === selected;
                      const off = new Set(f.off);
                      return (
                        <g key={f.id}>
                          <polygon
                            points={path(f.points)}
                            fill="#ffffff"
                            fillOpacity={on ? 0.08 : 0.03}
                            stroke={on ? GOLD : severalRoofs ? roofEdge(f) : "#ffffff"}
                            strokeOpacity={on ? 1 : severalRoofs ? 0.9 : 0.55}
                            strokeWidth={(on ? 1.4 : severalRoofs ? 1.3 : 1) * u}
                          />
                          {panelPlaces(f, size).map((panel) => {
                            // A place whose panel was taken out or moved away is simply empty roof: nothing is drawn there.
                            if (off.has(panel.index)) return null;
                            const pick: Pick = { kind: "grid", face: f.id, index: panel.index };
                            const lit = isPicked(pick);
                            const wired = stringOf(keyOf(pick));
                            if (art)
                              return (
                                <PanelArt
                                  key={panel.index}
                                  corners={panel.corners.map(px)}
                                  u={u}
                                  cells={summary.panels <= CELLS_UP_TO}
                                  {...(wired >= 0 ? { fill: STRING_COLOURS[wired % STRING_COLOURS.length] } : {})}
                                  {...(lit
                                    ? { edge: GOLD, edgeWidth: 1 }
                                    : severalRoofs && wired < 0
                                      ? { edge: roofEdge(f), edgeWidth: 0.8 }
                                      : {})}
                                />
                              );
                            return (
                              <g key={panel.index}>
                                <polygon
                                  points={path(panel.corners)}
                                  fill={wired >= 0 ? STRING_COLOURS[wired % STRING_COLOURS.length] : "#0d1219"}
                                  fillOpacity={wired >= 0 ? 0.72 : 0.9}
                                  stroke={
                                    lit
                                      ? GOLD
                                      : wired >= 0
                                        ? STRING_COLOURS[wired % STRING_COLOURS.length]
                                        : severalRoofs
                                          ? roofEdge(f)
                                          : "#93a0b1"
                                  }
                                  strokeWidth={(lit ? 0.9 : severalRoofs && wired < 0 ? 0.8 : 0.5) * u}
                                />
                                {aspect(
                                  middle(panel.corners),
                                  faceFacing(f),
                                  f.tilt ?? TILT.roof,
                                  wired >= 0 ? "#0b0c0e" : lit ? GOLD : "#93a0b1",
                                )}
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}
                    {/* Panels placed by hand, on top. */}
                    {loose.map((panel) => {
                      const pick: Pick = { kind: "loose", id: panel.id };
                      const lit = isPicked(pick);
                      const wired = stringOf(keyOf(pick));
                      if (art)
                        return (
                          <PanelArt
                            key={panel.id}
                            corners={looseCorners(panel, size).map(px)}
                            u={u}
                            cells={summary.panels <= CELLS_UP_TO}
                            {...(wired >= 0 ? { fill: STRING_COLOURS[wired % STRING_COLOURS.length] } : {})}
                            {...(lit
                              ? { edge: GOLD, edgeWidth: 1 }
                              : severalRoofs && wired < 0
                                ? { edge: roofEdge(panel), edgeWidth: 0.8 }
                                : {})}
                          />
                        );
                      return (
                        <g key={panel.id}>
                          <polygon
                            points={path(looseCorners(panel, size))}
                            fill={wired >= 0 ? STRING_COLOURS[wired % STRING_COLOURS.length] : "#0d1219"}
                            fillOpacity={wired >= 0 ? 0.72 : 0.9}
                            stroke={
                              lit
                                ? GOLD
                                : wired >= 0
                                  ? STRING_COLOURS[wired % STRING_COLOURS.length]
                                  : severalRoofs
                                    ? roofEdge(panel)
                                    : "#93a0b1"
                            }
                            strokeWidth={(lit ? 0.9 : severalRoofs && wired < 0 ? 0.8 : 0.5) * u}
                          />
                          {aspect(panel, panelFacing(panel), panel.tilt ?? TILT.roof, wired >= 0 ? "#0b0c0e" : lit ? GOLD : "#93a0b1")}
                        </g>
                      );
                    })}
                    {/* Guide lines, at rest: thin gold lines along the roof edges they were drawn on. */}
                    {!guide &&
                      rules.map((g) => (
                        <line
                          key={g.id}
                          x1={px(g.a)[0]}
                          y1={px(g.a)[1]}
                          x2={px(g.b)[0]}
                          y2={px(g.b)[1]}
                          stroke={GOLD}
                          strokeWidth={1.1 * u}
                          strokeLinecap="round"
                          pointerEvents="none"
                        />
                      ))}
                    {ruling && (
                      <g pointerEvents="none">
                        <line
                          x1={px(ruling.a)[0]}
                          y1={px(ruling.a)[1]}
                          x2={px(ruling.b)[0]}
                          y2={px(ruling.b)[1]}
                          stroke="#ffffff"
                          strokeWidth={1.4 * u}
                          strokeDasharray={`${4 * u} ${3 * u}`}
                        />
                        <circle cx={px(ruling.a)[0]} cy={px(ruling.a)[1]} r={3 * u} fill={GOLD} stroke="#0b0c0e" strokeWidth={u} />
                        <text
                          x={px(ruling.b)[0] + 8 * u}
                          y={px(ruling.b)[1] - 6 * u}
                          fontSize={7.5 * u}
                          fontWeight="700"
                          fill="#ffffff"
                          stroke="#0b0c0e"
                          strokeWidth={2.2 * u}
                          paintOrder="stroke"
                        >
                          {Math.hypot(ruling.b.x - ruling.a.x, ruling.b.y - ruling.a.y).toFixed(2)} m
                        </text>
                      </g>
                    )}
                    {/* The roof's outline, lit while panels are being placed or lined up, with the distance to each edge of the face they are on. */}
                    {guide && (
                      <g pointerEvents="none">
                        {rules.map((g) => (
                          <line
                            key={g.id}
                            x1={px(g.a)[0]}
                            y1={px(g.a)[1]}
                            x2={px(g.b)[0]}
                            y2={px(g.b)[1]}
                            stroke={GOLD}
                            strokeWidth={2.4 * u}
                            strokeLinecap="round"
                            style={{ filter: `drop-shadow(0 0 ${3 * u}px rgba(230, 184, 74, 0.95))` }}
                          />
                        ))}
                        {faces.map((f) => (
                          <polygon
                            key={f.id}
                            points={path(f.points)}
                            fill="none"
                            stroke={GOLD}
                            strokeWidth={2.4 * u}
                            strokeLinejoin="round"
                            style={{ filter: `drop-shadow(0 0 ${3 * u}px rgba(230, 184, 74, 0.95))` }}
                          />
                        ))}
                        {measures.map((m, i) => {
                          const [x1, y1] = px(m.from);
                          const [x2, y2] = px(m.to);
                          return (
                            <g key={i}>
                              <line
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke="#ffffff"
                                strokeWidth={0.7 * u}
                                strokeDasharray={`${2 * u} ${1.5 * u}`}
                              />
                              <text
                                x={Math.hypot(x2 - x1, y2 - y1) > 34 * u ? (x1 + x2) / 2 : x2 + m.way.x * 17 * u}
                                y={(Math.hypot(x2 - x1, y2 - y1) > 34 * u ? (y1 + y2) / 2 : y2 + m.way.y * 9 * u) + 2.5 * u}
                                textAnchor="middle"
                                fontSize={7.5 * u}
                                fontWeight="700"
                                fill="#ffffff"
                                stroke="#0b0c0e"
                                strokeWidth={2.2 * u}
                                paintOrder="stroke"
                              >
                                {m.gap.toFixed(2)} m
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    )}
                    {/* The strings: a line from panel to panel in wiring order, numbered at its first panel. */}
                    {strings.map((s, i) => {
                      const points = s.panels.map((k) => centres[k]).filter(Boolean);
                      if (!points.length) return null;
                      const colour = STRING_COLOURS[i % STRING_COLOURS.length];
                      const [sx, sy] = px(points[0]);
                      return (
                        <g key={s.id} pointerEvents="none">
                          <polyline
                            points={path(points)}
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth={(s.id === hover ? 2.2 : 1.3) * u}
                            strokeLinejoin="round"
                            opacity={s.id === wiring || s.id === hover || tool !== "string" ? 1 : 0.6}
                          />
                          {/* The Drawn view: power moving along the string, towards its first panel and the inverter. */}
                          {art && points.length > 1 && <FlowLine points={path([...points].reverse())} u={u} />}
                          {points.map((p, n) => (
                            <circle key={n} cx={px(p)[0]} cy={px(p)[1]} r={1.6 * u} fill="#ffffff" />
                          ))}
                          <circle cx={sx} cy={sy} r={5.5 * u} fill={colour} stroke="#0b0c0e" strokeWidth={0.8 * u} />
                          <text x={sx} y={sy + 2.4 * u} textAnchor="middle" fontSize={6.5 * u} fontWeight="700" fill="#0b0c0e">
                            {letter(i)}
                          </text>
                        </g>
                      );
                    })}
                    {/* Panels on a string: their arrows again, over the wiring line, so the way each faces still shows. */}
                    {strings.length > 0 && (
                      <g>
                        {faces.flatMap((f) =>
                          panelPlaces(f, size)
                            .filter((place) => !f.off.includes(place.index) && stringOf(`g:${f.id}:${place.index}`) >= 0)
                            .map((place) => (
                              <g key={`${f.id}:${place.index}`}>
                                {aspect(middle(place.corners), faceFacing(f), f.tilt ?? TILT.roof, "#0b0c0e", 1.5)}
                              </g>
                            )),
                        )}
                        {loose
                          .filter((panel) => stringOf(`l:${panel.id}`) >= 0)
                          .map((panel) => (
                            <g key={panel.id}>{aspect(panel, panelFacing(panel), panel.tilt ?? TILT.roof, "#0b0c0e", 1.5)}</g>
                          ))}
                      </g>
                    )}
                    {/* The discussion: a speech bubble at each spot, with how many things have been said. */}
                    {[
                      ...comments,
                      ...(thread && "at" in thread ? [{ id: "new", x: thread.at.x, y: thread.at.y, resolved: false, notes: [] }] : []),
                    ].map((c) => {
                      const [bx, by] = px(c);
                      const open = thread && "id" in thread ? thread.id === c.id : c.id === "new";
                      return (
                        <g key={c.id} opacity={c.resolved && !open ? 0.45 : 1}>
                          <path
                            d={`M${bx},${by} l${3 * u},${-5 * u} h${7 * u} a${3 * u},${3 * u} 0 0 0 ${3 * u},${-3 * u} v${-8 * u} a${3 * u},${3 * u} 0 0 0 ${-3 * u},${-3 * u} h${-16 * u} a${3 * u},${3 * u} 0 0 0 ${-3 * u},${3 * u} v${8 * u} a${3 * u},${3 * u} 0 0 0 ${3 * u},${3 * u} h${3 * u} z`}
                            fill={open ? "#ffffff" : GOLD}
                            stroke="#0b0c0e"
                            strokeWidth={0.9 * u}
                          />
                          <text x={bx + 2 * u} y={by - 9.5 * u} textAnchor="middle" fontSize={8 * u} fontWeight="700" fill="#0b0c0e">
                            {c.id === "new" ? "+" : c.resolved ? "✓" : c.notes.length}
                          </text>
                        </g>
                      );
                    })}
                    {/* From each placed inverter to the switchboard: a dashed line and its length (26 Nov 2026, Martin). */}
                    {runs.map((r) => {
                      const [lx, ly] = px(labelAt(r));
                      const bends = r.points.slice(1, -1);
                      return (
                        <g key={`run-${r.index}`} pointerEvents="none">
                          <title>{`${runWords(r.metres)} from the inverter to the switchboard. ${RUN_NOTE}`}</title>
                          <polyline
                            points={path(r.points)}
                            fill="none"
                            stroke={GOLD}
                            strokeWidth={1.1 * u}
                            strokeDasharray={`${3 * u} ${2 * u}`}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {bends.map((b, k) => (
                            <circle key={k} cx={px(b)[0]} cy={px(b)[1]} r={2.4 * u} fill="#0b0c0e" stroke={GOLD} strokeWidth={1 * u} />
                          ))}
                          <text
                            x={lx}
                            y={ly - 3 * u}
                            textAnchor="middle"
                            fontSize={8 * u}
                            fontWeight="700"
                            fill="#ffffff"
                            stroke="#0b0c0e"
                            strokeWidth={2.4 * u}
                            paintOrder="stroke"
                          >
                            {runWords(r.metres)}
                          </text>
                        </g>
                      );
                    })}
                    {/* The main switchboard: a board of breakers in the same line style as the inverter and battery, marked MSB. */}
                    {msb &&
                      (() => {
                        const [mx, my] = px(msb);
                        const w = 22 * ku;
                        const h = 26 * ku;
                        return (
                          <g pointerEvents="none">
                            <rect
                              x={mx - w / 2}
                              y={my - h / 2}
                              width={w}
                              height={h}
                              rx={3 * ku}
                              fill="#0b0c0e"
                              fillOpacity="0.92"
                              stroke={GOLD}
                              strokeWidth={1.1 * ku}
                            />
                            {[0, 1].map((row) =>
                              Array.from({ length: 4 }, (_, k) => (
                                <rect
                                  key={`${row}-${k}`}
                                  x={mx - w / 2 + 3.2 * ku + k * 4.2 * ku}
                                  y={my - h / 2 + 4 * ku + row * 9 * ku}
                                  width={2.6 * ku}
                                  height={6 * ku}
                                  rx={0.6 * ku}
                                  fill="none"
                                  stroke="#ffffff"
                                  strokeOpacity="0.7"
                                  strokeWidth={0.6 * ku}
                                />
                              )),
                            )}
                            <line
                              x1={mx - w / 2 + 3 * ku}
                              x2={mx + w / 2 - 3 * ku}
                              y1={my + h / 2 - 4 * ku}
                              y2={my + h / 2 - 4 * ku}
                              stroke={GOLD}
                              strokeWidth={1 * ku}
                            />
                            <text
                              x={mx}
                              y={my + h / 2 + 11 * ku}
                              textAnchor="middle"
                              fontSize={8 * ku}
                              fontWeight="700"
                              fill="#ffffff"
                              stroke="#0b0c0e"
                              strokeWidth={2.4 * ku}
                              paintOrder="stroke"
                            >
                              MSB
                            </text>
                          </g>
                        );
                      })()}
                    {/* The battery: a stack of its modules lit from the bottom up as far as the panels fill it on an average day
                      (10 Nov 2026, Martin: no line from the panels; too few panels for the home and it isn't filled). */}
                    {battery &&
                      (() => {
                        const [bx, by] = px(battery);
                        const layers = batteryLayers;
                        const w = 24 * ku;
                        const lh = 8 * ku;
                        const top = by - (layers * lh) / 2;
                        const fill = batteryFill({
                          solarDayKwh: (Number(summary.kwhPerDay) || 0) + (existingDailyKwh ?? 0),
                          homeDayKwh: finance?.dailyKwh ?? null,
                          batteryKwh: battery.kwh * battery.qty,
                          backupKwh: heldModulesOf({ battery }) * battery.kwh,
                        });
                        const share = fill?.share ?? 0;
                        // The bars lit, counted from the bottom: seven a module.
                        const lit = Math.round(share * layers * 7);
                        return (
                          <g pointerEvents="none">
                            <circle cx={bx} cy={by} r={20 * ku} fill={GOLD}>
                              <animate attributeName="r" values={`${17 * ku};${27 * ku};${17 * ku}`} dur="3s" repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0.26;0.04;0.26" dur="3s" repeatCount="indefinite" />
                            </circle>
                            <rect x={bx - 4.5 * ku} y={top - 7 * ku} width={9 * ku} height={3 * ku} rx={ku} fill={GOLD} />
                            <rect
                              x={bx - w / 2 - 3 * ku}
                              y={top - 4 * ku}
                              width={w + 6 * ku}
                              height={layers * lh + 8 * ku}
                              rx={3.5 * ku}
                              fill="#0b0c0e"
                              fillOpacity="0.92"
                              stroke={GOLD}
                              strokeWidth={1.1 * ku}
                            />
                            {Array.from({ length: layers }, (_, i) => {
                              // Counted from the bottom, so the charge climbs.
                              const y = top + (layers - 1 - i) * lh;
                              return (
                                <g key={i}>
                                  <rect
                                    x={bx - w / 2}
                                    y={y + 0.7 * ku}
                                    width={w}
                                    height={lh - 1.4 * ku}
                                    rx={1.2 * ku}
                                    fill="none"
                                    stroke="#ffffff"
                                    strokeOpacity="0.45"
                                    strokeWidth={0.5 * ku}
                                  />
                                  {Array.from({ length: 7 }, (_, k) => (
                                    <line
                                      key={k}
                                      x1={bx - w / 2 + 2.7 * ku + k * 3.1 * ku}
                                      x2={bx - w / 2 + 2.7 * ku + k * 3.1 * ku}
                                      y1={y + 1.7 * ku}
                                      y2={y + lh - 1.7 * ku}
                                      stroke={GOLD}
                                      strokeWidth={0.9 * ku}
                                      opacity={i * 7 + k < lit ? 1 : 0.15}
                                      style={{ transition: "opacity 300ms ease-out" }}
                                    />
                                  ))}
                                </g>
                              );
                            })}
                            <text
                              x={bx}
                              y={top + layers * lh + 13 * ku}
                              textAnchor="middle"
                              fontSize={8 * ku}
                              fontWeight="700"
                              fill="#ffffff"
                              stroke="#0b0c0e"
                              strokeWidth={2.4 * ku}
                              paintOrder="stroke"
                            >
                              {batteryKwh} kWh{fill && fill.share < 1 ? ` · ${Math.round(fill.share * 100)}%` : ""}
                            </text>
                          </g>
                        );
                      })()}
                    {/* The inverters: a box each, in the same line style as the battery, to be dragged to the wall it will go on. */}
                    {fitted.map((spec, n) => {
                      const [ix, iy] = px(inverterSpot(spec, n, spot.lat));
                      const w = 20 * ku;
                      const h = 28 * ku;
                      const lit = kit === n;
                      return (
                        <g key={n} pointerEvents="none">
                          <rect
                            x={ix - w / 2}
                            y={iy - h / 2}
                            width={w}
                            height={h}
                            rx={3 * ku}
                            fill="#0b0c0e"
                            fillOpacity="0.92"
                            stroke={GOLD}
                            strokeWidth={(lit ? 1.8 : 1.1) * ku}
                          />
                          <rect
                            x={ix - w / 2 + 3 * ku}
                            y={iy - h / 2 + 3.5 * ku}
                            width={w - 6 * ku}
                            height={6 * ku}
                            rx={1.2 * ku}
                            fill="none"
                            stroke="#ffffff"
                            strokeOpacity="0.6"
                            strokeWidth={0.5 * ku}
                          />
                          <path
                            d={`M${ix - w / 2 + 4.5 * ku},${iy - h / 2 + 8 * ku} q${2.7 * ku},${-0.3 * ku} ${4 * ku},${-2 * ku} t${3.6 * ku},${-1 * ku} t${3.4 * ku},${2.4 * ku}`}
                            fill="none"
                            stroke={GOLD}
                            strokeWidth={0.6 * ku}
                          />
                          {Array.from({ length: 6 }, (_, k) => (
                            <line
                              key={k}
                              x1={ix - w / 2 + 3.75 * ku + k * 2.5 * ku}
                              x2={ix - w / 2 + 3.75 * ku + k * 2.5 * ku}
                              y1={iy - h / 2 + 12.5 * ku}
                              y2={iy + h / 2 - 6 * ku}
                              stroke="#ffffff"
                              strokeOpacity="0.32"
                              strokeWidth={0.5 * ku}
                            />
                          ))}
                          <circle cx={ix} cy={iy + h / 2 - 3.2 * ku} r={1.1 * ku} fill={GOLD}>
                            <animate attributeName="opacity" values="1;0.3;1" dur="2.6s" repeatCount="indefinite" />
                          </circle>
                          <text
                            x={ix}
                            y={iy + h / 2 + 9 * ku}
                            textAnchor="middle"
                            fontSize={8 * ku}
                            fontWeight="700"
                            fill="#ffffff"
                            stroke="#0b0c0e"
                            strokeWidth={2.4 * ku}
                            paintOrder="stroke"
                          >
                            {fitted.length > 1 ? `${n + 1} · ` : ""}
                            {spec.kw} kW
                          </text>
                        </g>
                      );
                    })}
                    {/* The EV charger: a small wall box with a bolt, in the same line style as the inverter, dragged to its wall. */}
                    {charger &&
                      (() => {
                        const [cx, cy] = px(charger);
                        const w = 16 * ku;
                        const h = 20 * ku;
                        return (
                          <g pointerEvents="none">
                            <rect
                              x={cx - w / 2}
                              y={cy - h / 2}
                              width={w}
                              height={h}
                              rx={4 * ku}
                              fill="#0b0c0e"
                              fillOpacity="0.92"
                              stroke={GOLD}
                              strokeWidth={1.1 * ku}
                            />
                            <path
                              d={`M${cx + 1.4 * ku},${cy - 6 * ku} L${cx - 3.4 * ku},${cy + 0.8 * ku} H${cx} L${cx - 1.4 * ku},${cy + 6 * ku} L${cx + 3.4 * ku},${cy - 0.8 * ku} H${cx} Z`}
                              fill={GOLD}
                            />
                            <text
                              x={cx}
                              y={cy + h / 2 + 9 * ku}
                              textAnchor="middle"
                              fontSize={8 * ku}
                              fontWeight="700"
                              fill="#ffffff"
                              stroke="#0b0c0e"
                              strokeWidth={2.4 * ku}
                              paintOrder="stroke"
                            >
                              EV {charger.kw} kW
                            </text>
                          </g>
                        );
                      })()}
                    {/* What was found on the roof and kept clear of: a dashed box each, named, never picked or moved. */}
                    {roofCheckNow?.things.map((t, i) => {
                      const pts = t.box.map(px);
                      const [lx, ly] = pts[0];
                      const going = replacing && t.type === "existing panels";
                      return (
                        <g key={`found-${i}`} className={clsx("pointer-events-none", going && "opacity-45")}>
                          <polygon
                            points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
                            className="fill-warning/10 stroke-warning"
                            strokeWidth={1.2 * u}
                            strokeDasharray={`${4 * u} ${3 * u}`}
                          />
                          <text x={lx + 2 * u} y={ly - 2.5 * u} className="fill-warning" fontSize={7 * u} fontWeight={600}>
                            {going ? "Being replaced" : thingLabel(t)}
                          </text>
                        </g>
                      );
                    })}
                    {/* Labels: a pin and its name. */}
                    {labels.map((l) => {
                      const [lx, ly] = px(l);
                      const lit = isPicked({ kind: "label", id: l.id });
                      const words = l.kind === "Note" ? l.text || "Note" : l.kind;
                      const width = (words.length * 4.4 + 10) * u;
                      return (
                        <g key={l.id}>
                          <circle cx={lx} cy={ly} r={3 * u} fill={GOLD} stroke="#0b0c0e" strokeWidth={0.8 * u} />
                          <rect
                            x={lx + 5 * u}
                            y={ly - 7 * u}
                            width={width}
                            height={14 * u}
                            rx={3 * u}
                            fill="#0b0c0e"
                            stroke={lit ? "#ffffff" : GOLD}
                            strokeWidth={(lit ? 1.4 : 0.8) * u}
                          />
                          <text x={lx + 10 * u} y={ly + 2.8 * u} fontSize={8 * u} fontWeight="600" fill="#ffffff">
                            {words}
                          </text>
                        </g>
                      );
                    })}
                    {tool === "trace" && tracing.length > 0 && (
                      <g>
                        <polyline
                          points={path(tracing)}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth={1.4 * u}
                          strokeDasharray={`${4 * u} ${3 * u}`}
                        />
                        {tracing.map((p, i) => (
                          <circle
                            key={i}
                            cx={px(p)[0]}
                            cy={px(p)[1]}
                            r={(i === 0 ? 5 : 3) * u}
                            fill={i === 0 ? GOLD : "#ffffff"}
                            stroke="#0b0c0e"
                            strokeWidth={u}
                          />
                        ))}
                      </g>
                    )}
                    {/* The panel a click would place, as an outline. */}
                    {(tool === "panel" || tool === "select") &&
                      ghosts.map((ghost, i) => (
                        <g key={i} pointerEvents="none">
                          <polygon
                            points={path(looseCorners(ghost, size))}
                            fill="#ffffff"
                            fillOpacity="0.18"
                            stroke="#ffffff"
                            strokeWidth={u}
                            strokeDasharray={`${3 * u} ${2 * u}`}
                          />
                          {aspect(ghost, panelFacing(ghost), ghost.tilt ?? TILT.roof, "#ffffff")}
                          {/* The edge it shares with the panel it clicks against, lit. */}
                          {ghost.join && ghosts.length === 1 && (
                            <line
                              x1={px(ghost.join[0])[0]}
                              y1={px(ghost.join[0])[1]}
                              x2={px(ghost.join[1])[0]}
                              y2={px(ghost.join[1])[1]}
                              stroke="var(--sun-line)"
                              strokeWidth={2.5 * u}
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      ))}
                    {/* Shaded panels as they are laid, with the shade view closed: a tint, stronger the more shaded. */}
                    {shadeHints &&
                      standingPanels.map((p) => {
                        const at = shadeHints.keys.indexOf(p.key);
                        const access = at < 0 ? null : shadeHints.report.panels[at]?.access;
                        const tint = shadeHint(access);
                        if (tint === null || access === null || access === undefined) return null;
                        return (
                          <polygon
                            key={`hint-${p.key}`}
                            points={path(p.corners)}
                            fill={accessColour(access)}
                            fillOpacity={tint}
                            pointerEvents="none"
                          >
                            <title>{`About ${Math.round(access * 100)}% of the year's sun reaches it`}</title>
                          </polygon>
                        );
                      })}
                    {/* Shade analysis: each panel tinted by how open it is to the sun over a year, with the figure on it. */}
                    {shadePanels &&
                      standingPanels.map((p) => {
                        const at = shadePanels.keys.indexOf(p.key);
                        const access = at < 0 ? null : shadePanels.report.panels[at]?.access;
                        if (access === null || access === undefined) return null;
                        const [cx, cy] = px(p);
                        return (
                          <g key={p.key} pointerEvents="none">
                            <polygon
                              points={path(p.corners)}
                              fill={accessColour(access)}
                              fillOpacity="0.62"
                              stroke={accessColour(access)}
                              strokeWidth={0.8 * u}
                            />
                            <text x={cx} y={cy + 2.4 * u} fontSize={6.5 * u} fontWeight="700" fill="#0b0c0e" textAnchor="middle">
                              {Math.round(access * 100)}
                            </text>
                          </g>
                        );
                      })}
                    {/* The arrays list is open: each array carries its number and its size. */}
                    {arrayList.map((a, i) => {
                      const [x, y] = px(a.at);
                      const words = `${i + 1} · ${a.kw.toFixed(2)} kW`;
                      const w = (words.length * 4.6 + 10) * u;
                      return (
                        <g key={i} pointerEvents="none">
                          <rect
                            x={x - w / 2}
                            y={y - 17 * u}
                            width={w}
                            height={13 * u}
                            rx={6.5 * u}
                            fill="#0b0c0e"
                            stroke={GOLD}
                            strokeWidth={u}
                          />
                          <text x={x} y={y - 7.8 * u} fontSize={7.5 * u} fontWeight="600" fill="#ffffff" textAnchor="middle">
                            {words}
                          </text>
                        </g>
                      );
                    })}
                    {/* The pointer is on an array: a small round beside it picks every panel in it. */}
                    {arrayHint && (tool === "select" || tool === "panel") && !arrayHint.picks.every(isPicked) && (
                      <g className="cursor-pointer">
                        <title>{`Select all ${arrayHint.picks.length} panels in this array`}</title>
                        <circle
                          cx={px(arrayHint.at)[0]}
                          cy={px(arrayHint.at)[1]}
                          r={6.5 * u}
                          fill={GOLD}
                          stroke="#ffffff"
                          strokeWidth={1.4 * u}
                        />
                        {[
                          [-1, -1],
                          [1, -1],
                          [-1, 1],
                          [1, 1],
                        ].map(([i, j]) => (
                          <rect
                            key={`${i}${j}`}
                            x={px(arrayHint.at)[0] + i * 1.7 * u - 1.3 * u}
                            y={px(arrayHint.at)[1] + j * 1.7 * u - 1.3 * u}
                            width={2.6 * u}
                            height={2.6 * u}
                            rx={0.5 * u}
                            fill="#ffffff"
                          />
                        ))}
                      </g>
                    )}
                    {/* Several panels picked: one handle to spin them all about the middle of the group. */}
                    {spinGroup && (
                      <g pointerEvents="none">
                        <line
                          x1={px(spinGroup.centre)[0]}
                          y1={px(spinGroup.centre)[1]}
                          x2={px(spinGroup.turn)[0]}
                          y2={px(spinGroup.turn)[1]}
                          stroke="#ffffff"
                          strokeWidth={0.8 * u}
                          strokeDasharray={`${3 * u} ${2 * u}`}
                        />
                        <circle
                          cx={px(spinGroup.centre)[0]}
                          cy={px(spinGroup.centre)[1]}
                          r={2.4 * u}
                          fill="#ffffff"
                          stroke="#0b0c0e"
                          strokeWidth={u}
                        />
                        <circle
                          cx={px(spinGroup.turn)[0]}
                          cy={px(spinGroup.turn)[1]}
                          r={8.5 * u}
                          fill="#ffffff"
                          stroke={GOLD}
                          strokeWidth={1.6 * u}
                        />
                        <path
                          d={`M${px(spinGroup.turn)[0] - 4.2 * u},${px(spinGroup.turn)[1]} a${4.2 * u},${4.2 * u} 0 1 1 ${4.2 * u},${4.2 * u}`}
                          fill="none"
                          stroke="#0b0c0e"
                          strokeWidth={1.5 * u}
                          strokeLinecap="round"
                        />
                      </g>
                    )}
                    {/* A + on each side of the picked array: dragged out it adds a row or column there, dragged in it takes them away. */}
                    {growSpots.map((handle) => {
                      const [hx, hy] = px(handle.at);
                      return (
                        <g key={handle.side} style={{ cursor: "pointer" }}>
                          <title>Press to add a row of panels here. Drag out for more, or in to take them away.</title>
                          <circle cx={hx} cy={hy} r={5.5 * u} fill="#ffffff" stroke={GOLD} strokeWidth={1.3 * u} />
                          <path
                            d={`M${hx - 2.6 * u},${hy} h${5.2 * u} M${hx},${hy - 2.6 * u} v${5.2 * u}`}
                            stroke="#0b0c0e"
                            strokeWidth={1.3 * u}
                            strokeLinecap="round"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    {/* One panel picked: a grip in its middle to drag it by, and a handle above it to turn it with. */}
                    {grip && (
                      <g pointerEvents="none">
                        <line
                          x1={px(grip.panel)[0]}
                          y1={px(grip.panel)[1]}
                          x2={px(grip.turn)[0]}
                          y2={px(grip.turn)[1]}
                          stroke="#ffffff"
                          strokeWidth={0.8 * u}
                        />
                        <circle
                          cx={px(grip.turn)[0]}
                          cy={px(grip.turn)[1]}
                          r={6.5 * u}
                          fill="#ffffff"
                          stroke={GOLD}
                          strokeWidth={1.4 * u}
                        />
                        <path
                          d={`M${px(grip.turn)[0] - 3.2 * u},${px(grip.turn)[1]} a${3.2 * u},${3.2 * u} 0 1 1 ${3.2 * u},${3.2 * u}`}
                          fill="none"
                          stroke="#0b0c0e"
                          strokeWidth={1.3 * u}
                          strokeLinecap="round"
                        />
                        <circle cx={px(grip.panel)[0]} cy={px(grip.panel)[1]} r={3.2 * u} fill={GOLD} stroke="#0b0c0e" strokeWidth={u} />
                        {[0, 90, 180, 270].map((d) => (
                          <line
                            key={d}
                            x1={px(grip.panel)[0]}
                            y1={px(grip.panel)[1] - 4.5 * u}
                            x2={px(grip.panel)[0]}
                            y2={px(grip.panel)[1] - 7.5 * u}
                            stroke="#ffffff"
                            strokeWidth={1.2 * u}
                            strokeLinecap="round"
                            transform={`rotate(${d} ${px(grip.panel)[0]} ${px(grip.panel)[1]})`}
                          />
                        ))}
                      </g>
                    )}
                    {band && (
                      <rect
                        x={Math.min(px(band.a)[0], px(band.b)[0])}
                        y={Math.min(px(band.a)[1], px(band.b)[1])}
                        width={Math.abs(px(band.a)[0] - px(band.b)[0])}
                        height={Math.abs(px(band.a)[1] - px(band.b)[1])}
                        fill="#ffffff"
                        fillOpacity="0.12"
                        stroke="#ffffff"
                        strokeWidth={u}
                        strokeDasharray={`${4 * u} ${3 * u}`}
                      />
                    )}
                    {/* A scale bar: five metres on the ground, however far in the view is. */}
                    <g
                      transform={`translate(${view.x + 100 * u} ${view.y + view.h - (deskFoot ? 30 + DESK_TRAY : solHolds && !sideways ? 64 : 30) * u})`}
                    >
                      <line x1="0" x2={5 / scale} y1="0" y2="0" stroke="#ffffff" strokeWidth={2 * u} />
                      <text x={5 / scale + 5 * u} y={3.5 * u} fill="#ffffff" fontSize={10 * u}>
                        5 m
                      </text>
                    </g>
                  </g>
                  {/* A steering wheel round the panels picked, on a phone (26 Nov 2026, Martin: "a larger round icon… so I can
                      just run my thumb around the inside of it resulting in the panels turning"; the turn buttons were too small
                      with the whole roof in view): a broad rim the thumb runs round, turning them a degree at a time; inside it
                      the panels can still be pressed and dragged. One turn of the thumb is one step to undo. */}
                  {solHolds &&
                    !solTray &&
                    tool === "select" &&
                    pickedPanels.length > 0 &&
                    (() => {
                      const corners = pickedPanels.flatMap((p) => looseCorners(p, size));
                      const c = px(middle(corners));
                      // Screen pixels to the picture's units: the picture runs the screen's width on a phone.
                      const perPx = view.w / (stage?.across ?? (svg.current?.getBoundingClientRect().width || 390));
                      const reach = Math.max(...corners.map((k) => Math.hypot(px(k)[0] - c[0], px(k)[1] - c[1])));
                      const r = Math.min(Math.max(reach + 34 * perPx, 100 * perPx), 175 * perPx);
                      const band = 30 * perPx;
                      const ticks = Array.from({ length: 24 }, (_, i) => (i * 15 * Math.PI) / 180);
                      const angleAt = (e: React.PointerEvent, d: { cx: number; cy: number }) =>
                        (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180) / Math.PI;
                      return (
                        <g aria-label="Turn the panels: run a thumb round the wheel">
                          <circle
                            cx={c[0]}
                            cy={c[1]}
                            r={r}
                            fill="none"
                            stroke="#1d1f23"
                            strokeOpacity={0.4}
                            strokeWidth={band}
                            pointerEvents="none"
                          />
                          {ticks.map((t, i) => (
                            <line
                              key={i}
                              x1={c[0] + Math.sin(t) * (r - band * (i % 6 ? 0.18 : 0.32))}
                              y1={c[1] - Math.cos(t) * (r - band * (i % 6 ? 0.18 : 0.32))}
                              x2={c[0] + Math.sin(t) * (r + band * (i % 6 ? 0.18 : 0.32))}
                              y2={c[1] - Math.cos(t) * (r + band * (i % 6 ? 0.18 : 0.32))}
                              stroke="#ffffff"
                              strokeOpacity={i % 6 ? 0.45 : 0.85}
                              strokeWidth={(i % 6 ? 1.2 : 2) * perPx}
                              strokeLinecap="round"
                              pointerEvents="none"
                            />
                          ))}
                          <circle
                            cx={c[0]}
                            cy={c[1]}
                            r={r - band / 2}
                            fill="none"
                            stroke="#ff5a1f"
                            strokeOpacity={0.8}
                            strokeWidth={1.5 * perPx}
                            pointerEvents="none"
                          />
                          <circle
                            cx={c[0]}
                            cy={c[1]}
                            r={r}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={band * 1.6}
                            pointerEvents="stroke"
                            className="touch-none"
                            style={{ cursor: "grab" }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              const box = svg.current?.getBoundingClientRect();
                              if (!box) return;
                              const d = {
                                cx: box.left + ((c[0] - view.x) / view.w) * box.width,
                                cy: box.top + ((c[1] - view.y) / view.h) * box.height,
                              };
                              e.currentTarget.setPointerCapture(e.pointerId);
                              wheelDrag.current = { ...d, last: angleAt(e, d), owed: 0 };
                              sliding.current = true;
                            }}
                            onPointerMove={(e) => {
                              const d = wheelDrag.current;
                              if (!d) return;
                              e.stopPropagation();
                              const now = angleAt(e, d);
                              let by = now - d.last;
                              if (by > 180) by -= 360;
                              if (by < -180) by += 360;
                              d.last = now;
                              d.owed += by;
                              const whole = Math.trunc(d.owed);
                              if (whole) {
                                d.owed -= whole;
                                turn(whole);
                              }
                            }}
                            onPointerUp={(e) => {
                              e.stopPropagation();
                              if (!wheelDrag.current) return;
                              wheelDrag.current = null;
                              sliding.current = false;
                              setSettled((n) => n + 1);
                            }}
                            onPointerCancel={() => {
                              wheelDrag.current = null;
                              sliding.current = false;
                              setSettled((n) => n + 1);
                            }}
                          />
                        </g>
                      );
                    })()}
                </svg>
                {loupe && <Loupe artId={artId} at={loupe.at} per={loupe.per} u={u} left={loupe.left} top={phone ? 76 : 12} />}
              </div>
              {/* Zoom on a phone (22 Nov 2026, Martin: the pinch pill was hidden behind Sol, and "the zoom + and - … out of the
                  tool bar and on the right hand side … with a small magnifying glass next to it"): + and − on the map's right
                  edge, the magnifier beside them turning pinch zoom on, its pill at the picture's top where nothing covers it. */}
              {solHolds && !solTray && (
                <div
                  className="pointer-events-auto absolute right-2 z-30 flex -translate-y-1/2 items-center gap-1.5"
                  style={{ top: stage ? stage.pt + stage.photoH / 2 : "50%" }}
                >
                  <button
                    type="button"
                    onClick={() => setZooming((z) => !z)}
                    aria-pressed={zooming}
                    aria-label={zooming ? "Stop pinch zoom" : "Pinch to zoom"}
                    className={clsx(
                      "grid size-7 place-items-center rounded-full shadow-lift",
                      zooming ? "bg-sun-line text-white" : "bg-primary/85 text-primary-ink",
                    )}
                  >
                    <Search className="size-3.5" aria-hidden />
                  </button>
                  <div className="flex flex-col overflow-hidden rounded-full bg-primary/90 text-primary-ink shadow-lift">
                    <button
                      type="button"
                      aria-label="Zoom in"
                      onClick={() => zoom(1 / ZOOM_STEP)}
                      className="grid size-10 place-items-center"
                    >
                      <Plus className="size-5" aria-hidden />
                    </button>
                    <span className="mx-2.5 h-px bg-primary-ink/25" aria-hidden />
                    <button type="button" aria-label="Zoom out" onClick={() => zoom(ZOOM_STEP)} className="grid size-10 place-items-center">
                      <Minus className="size-5" aria-hidden />
                    </button>
                  </div>
                </div>
              )}
              {solHolds && zooming && (
                <div
                  className="pointer-events-auto absolute inset-x-0 z-40 flex justify-center"
                  style={{ top: (stage ? stage.pt : 0) + 64 }}
                >
                  <button
                    type="button"
                    onClick={() => setZooming(false)}
                    className="flex h-8 items-center gap-1.5 rounded-full bg-sun-line px-3.5 text-[12px] font-semibold text-white shadow-lift"
                  >
                    <Search className="size-3.5" aria-hidden />
                    Pinch to zoom · Done
                  </button>
                </div>
              )}

              {/* Which picture of the roof is under the design: Google's or a Nearmap capture (3 Nov 2026, as Primero's). */}
              {/* In the pop-up, Publish in the top right corner, and the picture's switch level with Ask Sol. */}
              {props.tight && publishControl && (
                <div
                  className={clsx(
                    "pointer-events-auto absolute",
                    // Over the roof pitch marks and the pad while its menu is open.
                    menu === "designs" ? (phone ? "z-[90]" : "z-50") : "z-30",
                    phone ? "right-3 top-[1.25rem]" : sideways ? "right-3 top-3" : "right-4 top-4",
                  )}
                >
                  {publishControl}
                </div>
              )}
              <div
                {...(deskFoot ? {} : { "data-lift": true })}
                style={deskFoot ? trayRow : undefined}
                className={clsx(
                  "pointer-events-auto absolute right-4 flex",
                  deskFoot && props.pictureMenu ? "gap-0" : "gap-2",
                  // On a computer's pop-up they stand in the graphite tray's right end, level with the foot row (22 Nov 2026,
                  // Martin: the dock should take in the other tools, not leave them floating over the roof).
                  deskFoot
                    ? "bottom-[14px] z-[56] flex-row-reverse items-center transition-transform duration-300 motion-reduce:transition-none"
                    : "z-20 flex-col items-end",
                  // On a phone it stands over Ask Sol, not beside it.
                  deskFoot ? "" : props.tight ? (phone ? "bottom-[6.25rem]" : "bottom-10") : "bottom-3",
                  // Sideways the dial for what is picked takes the foot; on a phone upright these are in the toolbar under the picture.
                  solHolds && "hidden",
                )}
              >
                <div className="flex items-center gap-2">
                  {/* Roof and Sides (10 Nov 2026, Martin: make Sides stand out; Drawn left this pair and lives in the
                      tools): the roof from above, and the house from its four sides in Nearmap's angled photos. */}
                  {/* Sideways (21 Nov 2026, Martin) they are icons, one above the other, to leave the roof in view. */}
                  <div
                    role="group"
                    aria-label="The roof from above, or the house from its sides"
                    className={clsx(
                      "flex items-center border border-line bg-surface p-1 text-[13px] font-semibold shadow-lift",
                      sideways ? "flex-col gap-1 rounded-[1.4rem]" : "rounded-full",
                      deskFoot && props.pictureMenu && "pl-4",
                    )}
                    // The G round set into the pill's left end (25 Nov 2026, Martin): a notch cut round it.
                    style={deskFoot && props.pictureMenu ? PICTURE_NOTCH : undefined}
                  >
                    <button
                      onClick={() => undefined}
                      aria-pressed={!illustrated}
                      aria-label="The roof from above"
                      title="The roof from above"
                      className={clsx(
                        "flex h-9 items-center gap-1.5 rounded-full",
                        sideways ? "w-9 justify-center" : "px-3.5",
                        !illustrated ? "bg-sun-line text-white" : "text-ink hover:bg-canvas",
                      )}
                    >
                      <House className="size-4" aria-hidden />
                      {!sideways && "Roof"}
                    </button>
                    {props.sidesReady &&
                      (sideways ? (
                        <SideViewsButton lat={spot.lat} lng={spot.lng} icon design={sideDesign} />
                      ) : (
                        <SideViewsButton lat={spot.lat} lng={spot.lng} tab design={sideDesign} />
                      ))}
                  </div>
                </div>
                {deskFoot && props.pictureMenu ? <div className="relative z-10 -mr-3.5">{props.pictureMenu}</div> : props.pictureMenu}
              </div>
              {/* Drawn, with no face traced and none from Google: there is nothing to draw the roof from yet. */}
              {illustrated && !art && modelFaces === "none" && (
                <p className="pointer-events-none absolute bottom-20 right-3 z-10 w-64 rounded-lg border border-line bg-surface/90 px-3 py-2 text-[12px] text-ink-2 shadow-lift">
                  Trace the roof&apos;s faces, or use Design it for me, and the roof is drawn from them.
                </p>
              )}
              {/* The Drawn view's wall: the inverter, battery, switchboard and EV charger standing where they go. */}
              {art && (
                <div data-lift className="absolute bottom-[5.75rem] left-[4.5rem] z-10">
                  <WallStrip kit={wallKit} panels={summary.panels} />
                </div>
              )}

              {/* The roof's pitch (1 Nov 2026, Martin, as Primero's): until a person has set it for this home, a card asks for it
                  (so a flat roof isn't left at the 22 degree start); then it is a small roof-angle mark on the left edge that opens to change it. */}
              {quoteNow.form.pitchSet && (!solHolds || phonePitch) && (
                <RoofPitches
                  {...(phone && stage ? { top: `${Math.round((stage.pt + stage.photoH / 2) / 0.68)}px` } : {})}
                  roofs={roofPitches}
                  flat={quoteNow.form.roof === "flat"}
                  active={roofInUse}
                  open={pitchOpen}
                  onOpen={setPitchOpen}
                  onActive={(i) => {
                    setActiveRoof(i);
                    setPitchOpen(false);
                    // Panels picked go to that roof's pitch.
                    if (panelPicks.length)
                      amend((panel) => {
                        const { roof: _was, ...rest } = panel;
                        return { ...rest, tilt: roofPitches[i], ...(i ? { roof: i } : {}) };
                      });
                  }}
                  onPitch={(i, pitch) =>
                    setQuote({
                      ...quoteNow,
                      form:
                        i === 0
                          ? { ...quoteNow.form, pitch, pitchSet: true }
                          : { ...quoteNow.form, pitches: roofPitches.slice(1).map((x, j) => (j === i - 1 ? pitch : x)) },
                    })
                  }
                  onAdd={() => {
                    setQuote({ ...quoteNow, form: { ...quoteNow.form, pitches: [...roofPitches.slice(1), homePitch] } });
                    setActiveRoof(roofPitches.length);
                    setPitchOpen(true);
                  }}
                  onRemove={(i) => {
                    setQuote({ ...quoteNow, form: { ...quoteNow.form, pitches: roofPitches.slice(1).filter((_, j) => j !== i - 1) } });
                    // What was on it goes back to roof 1; the roofs after it move down one.
                    setLoose((list) => list.map((panel) => roofAfterRemoving(panel, i)));
                    setFaces((list) => list.map((fc) => roofAfterRemoving(fc, i)));
                    setActiveRoof(0);
                    setPitchOpen(false);
                  }}
                  onNotFlat={() => setQuote({ ...quoteNow, form: { ...quoteNow.form, roof: "tile", pitchSet: true } })}
                  note={pitchNote?.at === spotKey ? pitchNote.words : null}
                  onNoteClose={() => setPitchNote(null)}
                  onRead={props.nearmapPicture ? () => void readPitchNow() : undefined}
                  reading={pitchReading}
                />
              )}
              {/* Sideways there is no room for both: Sol's step first, the pitch after it. */}
              {!quoteNow.form.pitchSet && !(sideways && guideActive) && (
                <PitchFirst
                  key={`${active}-${pitchGuess?.at === spotKey ? pitchGuess.read.pitch : ""}`}
                  pitch={pitchGuess?.at === spotKey && !pitchGuess.read.flat ? pitchGuess.read.pitch : (quoteNow.form.pitch ?? TILT.roof)}
                  hint={pitchGuess?.at === spotKey ? pitchGuess.words : pitchMiss?.at === spotKey ? pitchMiss.words : null}
                  reading={pitchReading}
                  flat={quoteNow.form.roof === "flat"}
                  onSet={(pitch, roof) =>
                    setQuote({ ...quoteNow, form: { ...quoteNow.form, pitch, roof: roof ?? quoteNow.form.roof, pitchSet: true } })
                  }
                />
              )}

              {/* The tools, where the right click was. */}
              {deskFoot && undoAt && pastLen > 0 && !toolMenu && (
                <button
                  key={undoAt.n}
                  type="button"
                  onClick={undo}
                  title="Undo (Ctrl+Z)"
                  className="sol-emerge pointer-events-auto absolute z-[45] flex h-9 items-center gap-1.5 rounded-full bg-[#26282c] pl-2.5 pr-3.5 text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/15 hover:bg-[#33363b]"
                  style={{
                    left: `clamp(0.75rem, calc(${undoAt.x}% + 1.75rem), calc(100% - 6.5rem))`,
                    top: `clamp(5.5rem, calc(${picY(undoAt.y)} - 3.25rem), calc(100% - ${DESK_TRAY + 64}px))`,
                  }}
                >
                  <Undo2 className="size-4 text-sun-line" aria-hidden />
                  Undo
                </button>
              )}
              {toolMenu && (
                <>
                  <div
                    className="absolute inset-0 z-40"
                    onPointerDown={() => setToolMenu(null)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setToolMenu(null);
                    }}
                  />
                  <div
                    className="absolute z-50 w-56 overflow-hidden rounded-xl bg-surface p-1 text-sm text-ink shadow-[var(--shadow-lift)] ring-1 ring-line"
                    style={{ left: `min(${toolMenu.x}%, calc(100% - 14.5rem))`, top: `min(${picY(toolMenu.y)}, calc(100% - 27rem))` }}
                    role="menu"
                    onKeyDown={(e) => e.key === "Escape" && setToolMenu(null)}
                  >
                    {/* First, with panels picked: turn them portrait or landscape. */}
                    {pickedPanels.length > 0 && (
                      <>
                        {([false, true] as const)
                          .filter((land) => !pickedPanels.every((p) => Boolean(p.across) === land))
                          .map((land) => (
                            <button
                              key={land ? "to-landscape" : "to-portrait"}
                              role="menuitem"
                              onClick={() => {
                                turnLandscape(land);
                                setToolMenu(null);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left font-semibold hover:bg-canvas"
                            >
                              <PanelGlyph across={land} />
                              {land ? "Make landscape" : "Make portrait"}
                              {pickedPanels.length > 1 && (
                                <span className="ml-auto text-xs font-normal text-muted">{pickedPanels.length}</span>
                              )}
                            </button>
                          ))}
                        <div className="mx-2 my-1 h-px bg-line" aria-hidden />
                      </>
                    )}
                    {TOOLS.filter((t) => t.tool === "select")
                      .concat(TOOLS.filter((t) => t.tool === "panel"))
                      .concat(TOOLS.filter((t) => t.tool !== "panel" && t.tool !== "select"))
                      .flatMap((def) => {
                        const Icon = def.icon;
                        const rows =
                          def.tool === "panel"
                            ? [
                                { label: "Add panels: portrait", land: false as boolean | undefined },
                                { label: "Add panels: landscape", land: true as boolean | undefined },
                              ]
                            : [{ label: def.name, land: undefined as boolean | undefined }];
                        return rows.map((row) => (
                          <button
                            key={row.label}
                            role="menuitem"
                            onClick={() => {
                              pickTool(def.tool);
                              if (row.land !== undefined) setAddLandscape(row.land);
                            }}
                            className={clsx(
                              "flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left hover:bg-canvas",
                              tool === def.tool && (row.land === undefined || row.land === addLandscape) && "bg-surface-2 font-semibold",
                            )}
                          >
                            <Icon className="size-4 shrink-0" aria-hidden />
                            {row.label}
                          </button>
                        ));
                      })}
                  </div>
                </>
              )}

              {/* The kit picked: a small bar over it saying what it is, with Remove (Delete does the same). */}
              {tool === "select" &&
                kitPick !== null &&
                (() => {
                  const inverter = typeof kitPick === "number" ? fitted[kitPick] : undefined;
                  const at =
                    kitPick === "battery"
                      ? battery
                      : kitPick === "msb"
                        ? msb
                        : kitPick === "charger"
                          ? charger
                          : inverter
                            ? inverterSpot(inverter, kitPick as number, spot.lat)
                            : null;
                  if (!at) return null;
                  const left = ((ROOF_IMAGE.width / 2 + at.x / scale - view.x) / view.w) * 100;
                  const top = ((ROOF_IMAGE.height / 2 + at.y / scale - view.y) / view.h) * 100;
                  const name =
                    kitPick === "battery"
                      ? `Battery · ${batteryKwh} kWh`
                      : kitPick === "msb"
                        ? `Main switchboard${
                            runs.length === 1
                              ? ` · ${runWords(runs[0].metres)} to the inverter`
                              : runs.length > 1
                                ? ` · ${runs.map((r) => `${runWords(r.metres)} to inverter ${r.index + 1}`).join(", ")}`
                                : fitted.length
                                  ? " · drag the inverter to its wall to measure"
                                  : ""
                          }`
                        : kitPick === "charger"
                          ? `EV charger${charger ? ` · ${charger.kw} kW` : ""}`
                          : `${fitted.length > 1 ? `Inverter ${(kitPick as number) + 1}` : "Inverter"} · ${inverter?.kw} kW${(() => {
                              const run = runs.find((r) => r.index === kitPick);
                              return run ? ` · ${runWords(run.metres)} to the MSB` : "";
                            })()}`;
                  return (
                    <div
                      className={clsx(GLASS, "absolute z-30 flex -translate-x-1/2 items-center gap-1 py-0.5 pl-3 pr-0.5")}
                      style={{
                        left: `clamp(7rem, ${left}%, calc(100% - 7rem))`,
                        top: top < 22 ? `calc(${picY(top)} + 2.75rem)` : `calc(${picY(top)} - 4.25rem)`,
                      }}
                      role="toolbar"
                      aria-label={`${name}, picked`}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <span className="whitespace-nowrap text-[12.5px] font-medium text-ink">{name}</span>
                      <button
                        type="button"
                        onClick={() => removeKit(kitPick)}
                        className="ml-1 flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-danger hover:bg-danger/10"
                        title="Take it off the design (Delete)"
                      >
                        <Trash2 className="size-4" aria-hidden />
                        Remove
                      </button>
                    </div>
                  );
                })()}

              {/* A row being dragged out: how many panels, the kW, and how many more to the target, over the row as it grows
                  (16 Nov 2026, Martin: he was counting them before letting go). */}
              {laying &&
                ghosts.length > 0 &&
                (() => {
                  const words = layingWords(ghosts.length, summary.panels, size.watts, guideTarget);
                  const cells = panelCells(summary.panels, ghosts.length, size.watts, guideTarget);
                  const lefts = ghosts.map((g) => ((ROOF_IMAGE.width / 2 + g.x / scale - view.x) / view.w) * 100);
                  const tops = ghosts.map((g) => ((ROOF_IMAGE.height / 2 + g.y / scale - view.y) / view.h) * 100);
                  const left = (Math.min(...lefts) + Math.max(...lefts)) / 2;
                  const top = Math.min(...tops);
                  const low = Math.max(...tops);
                  return (
                    <div
                      className="pointer-events-none absolute z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-primary py-1.5 pl-2 pr-3.5 text-primary-ink shadow-lift"
                      style={{
                        left: `clamp(8rem, ${left}%, calc(100% - 8rem))`,
                        top: top < 16 ? `calc(${picY(low)} + 2.5rem)` : `calc(${picY(top)} - 4rem)`,
                      }}
                      role="status"
                      aria-live="polite"
                    >
                      <SolIcon className="size-4 text-sun-line" />
                      {cells ? (
                        // Panels to go as cells, like a battery's (19 Nov 2026, Martin: the words were hard to read; the
                        // cells say how many are laid without saying it, and the words only what is left to do).
                        <>
                          <span className="flex items-center gap-[2px]" aria-hidden>
                            {cells.cells.map((c, i) => (
                              <span
                                key={i}
                                className={clsx(
                                  "h-3.5 w-[7px] rounded-[2px]",
                                  c === "laid" && "bg-sun-line",
                                  c === "laying" && "bg-white",
                                  c === "empty" && "bg-white/15 ring-1 ring-inset ring-white/25",
                                  c === "over" && "bg-danger",
                                )}
                              />
                            ))}
                            {cells.more > 0 && <span className="ml-0.5 text-[11px] font-semibold text-danger">+{cells.more}</span>}
                          </span>
                          <span
                            className={clsx(
                              "text-[13px] font-semibold tabular-nums",
                              cells.over > 0 ? "text-danger" : cells.toGo === 0 ? "text-emerald-300" : "text-white",
                            )}
                          >
                            {cellWords(cells)}
                          </span>
                        </>
                      ) : (
                        <span className="text-[13px] font-semibold tabular-nums">{words.row}</span>
                      )}
                    </div>
                  );
                })()}

              {/* The battery or the inverter under the pointer: what it is, beside it. Not over the bar of the one picked. */}
              {kit !== null &&
                kit !== kitPick &&
                (() => {
                  const at = kit === "battery" ? battery : fitted[kit] ? inverterSpot(fitted[kit], kit, spot.lat) : null;
                  if (!at) return null;
                  const left = ((ROOF_IMAGE.width / 2 + at.x / scale - view.x) / view.w) * 100;
                  const top = ((ROOF_IMAGE.height / 2 + at.y / scale - view.y) / view.h) * 100;
                  const item = kit === "battery" ? null : fittedItems[kit];
                  const e = item?.electrical;
                  const wired = kit === "battery" ? [] : strings.filter((x) => (x.inverter ?? 0) === kit);
                  const lines: [string, string][] =
                    kit === "battery" && battery
                      ? [
                          ["Modules", `${battery.qty} × ${battery.kwh} kWh`],
                          ["Storage", `${batteryKwh} kWh`],
                          ["Product code", battery.sku],
                        ]
                      : kit !== "battery"
                        ? [
                            ["Rated", `${fitted[kit].kw} kW`],
                            ["Product code", fitted[kit].sku],
                            [
                              "Strings on it",
                              wired.length ? `${wired.length} (${wired.reduce((n, x) => n + x.panels.length, 0)} panels)` : "none yet",
                            ],
                            ...(e
                              ? ([
                                  ["Highest DC voltage", `${e.maxVoltage} V`],
                                  ["Tracking range", `${e.mppMin} to ${e.mppMax} V`],
                                  ["Starts at", `${e.startVoltage} V`],
                                  [
                                    "Inputs (MPPT)",
                                    e.mppts.map((m) => `${m.strings} string${m.strings === 1 ? "" : "s"}, ${m.maxCurrent} A`).join(" · "),
                                  ],
                                ] as [string, string][])
                              : []),
                          ]
                        : [];
                  return (
                    <div
                      className="pointer-events-none absolute z-20 w-[19rem] max-w-[calc(100%-1rem)] rounded-lg bg-forest p-3 text-white shadow-lift ring-1 ring-white/15"
                      style={{
                        left: `clamp(0.5rem, calc(${left}% + 2.5rem), calc(100% - 19.5rem))`,
                        top: `clamp(0.5rem, calc(${picY(top)} - 3rem), calc(100% - 14rem))`,
                      }}
                      role="status"
                    >
                      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-sun-bright">
                        {kit === "battery" ? "Battery" : fitted.length > 1 ? `Inverter ${kit + 1}` : "Inverter"}
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-snug">{kit === "battery" ? battery?.name : fitted[kit]?.name}</p>
                      <dl className="mt-2 divide-y divide-white/10 border-t border-white/10 text-xs">
                        {lines.map(([name, value]) => (
                          <div key={name} className="flex justify-between gap-3 py-1.5">
                            <dt className="text-white/55">{name}</dt>
                            <dd className="text-right">{value}</dd>
                          </div>
                        ))}
                      </dl>
                      {kit !== "battery" && !e && (
                        <p className="mt-2 text-xs text-white/55">
                          This inverter&apos;s voltage and current limits aren&apos;t on file yet.
                        </p>
                      )}
                      {e && <p className="mt-2 text-[11px] text-white/45">{e.basis}</p>}
                      <p className="mt-2 text-[11px] text-white/45">Drag it to where it will go.</p>
                    </div>
                  );
                })()}

              {/* The turn buttons, small, right by the panels picked (Martin: close to the panel just laid, not at the edge). Under
                  them, or over them when they are low on the picture. */}
              {tool === "select" &&
                pickedPanels.length > 0 &&
                !solHolds &&
                (() => {
                  const corners = pickedPanels.flatMap((p) => looseCorners(p, size));
                  const xs = corners.map((c) => ((ROOF_IMAGE.width / 2 + c.x / scale - view.x) / view.w) * 100);
                  const ys = corners.map((c) => ((ROOF_IMAGE.height / 2 + c.y / scale - view.y) / view.h) * 100);
                  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
                  // Set back from the panels (8 Nov 2026, Martin: too close to where he was working), under them, or over them when low.
                  const low = Math.max(...ys) > 70;
                  // The array just laid, and only it, is picked: its tilt sits at the start of the bar.
                  const pickedIds = panelPicks.flatMap((p) => (p.kind === "loose" ? [p.id] : []));
                  const tiltOn =
                    tiltPop.length > 0 &&
                    pickedIds.length === tiltPop.length &&
                    tiltPop.every((id) => pickedIds.includes(id)) &&
                    pickedTilt !== null;
                  const half = tiltOn ? 13.5 : 7.5;
                  return (
                    <div
                      className={clsx(GLASS, "absolute z-20 flex items-center gap-0.5 p-0.5")}
                      style={{
                        left: `clamp(0.5rem, calc(${middle}% - ${half}rem), calc(100% - ${half * 2 + 0.5}rem))`,
                        top: low
                          ? `max(0.5rem, calc(${picY(Math.min(...ys))} - 6.5rem))`
                          : `min(calc(100% - 3rem), calc(${picY(Math.max(...ys))} + 4.5rem))`,
                      }}
                      role="toolbar"
                      aria-label="Turn what is picked"
                    >
                      {tiltOn && (
                        <>
                          <span className="pl-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sun-line">Tilt</span>
                          <button
                            onClick={() => amend((p) => ({ ...p, tilt: Math.max(0, (p.tilt ?? TILT.roof) - 1) }))}
                            className="flex size-7 items-center justify-center rounded-full text-sm font-semibold hover:bg-surface"
                            aria-label="Tilt down a degree"
                          >
                            −
                          </button>
                          <span className="min-w-[2.4rem] text-center text-xs font-semibold tabular-nums">{pickedTilt}°</span>
                          <button
                            onClick={() => amend((p) => ({ ...p, tilt: Math.min(TILT.max, (p.tilt ?? TILT.roof) + 1) }))}
                            className="flex size-7 items-center justify-center rounded-full text-sm font-semibold hover:bg-surface"
                            aria-label="Tilt up a degree"
                          >
                            +
                          </button>
                          <button
                            onClick={() => setTiltPop([])}
                            className="flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-[11px] font-semibold text-primary-ink"
                          >
                            <Check className="size-3.5" aria-hidden /> Keep
                          </button>
                          <span className="mx-1 h-5 w-px bg-line" aria-hidden />
                        </>
                      )}
                      {([-5, -1, 90, 1, 5] as const).map((step) => (
                        <button
                          key={step}
                          onClick={() => turn(step)}
                          title={`Turn ${Math.abs(step)}° ${step < 0 ? "anticlockwise" : "clockwise"}`}
                          aria-label={`Turn ${Math.abs(step)} degree${Math.abs(step) === 1 ? "" : "s"} ${step < 0 ? "anticlockwise" : "clockwise"}`}
                          className={clsx(
                            "flex h-7 items-center justify-center rounded-full px-2 text-[11px] font-medium tabular-nums hover:bg-surface",
                            step === 90 ? "bg-surface text-ink" : "text-ink-2",
                          )}
                        >
                          {step === 90 ? "90°" : `${step > 0 ? "+" : "−"}${Math.abs(step)}°`}
                        </button>
                      ))}
                    </div>
                  );
                })()}

              {/* The string asked about, checked against the inverter input it is on. */}
              {tool === "string" &&
                (() => {
                  const index = strings.findIndex((x) => x.id === checking);
                  const at = index >= 0 ? centres[strings[index].panels[0]] : null;
                  if (index < 0 || !at) return null;
                  const check = checks[index];
                  const string = strings[index];
                  const left = ((ROOF_IMAGE.width / 2 + at.x / scale - view.x) / view.w) * 100;
                  const top = ((ROOF_IMAGE.height / 2 + at.y / scale - view.y) / view.h) * 100;
                  return (
                    <div
                      className="absolute z-20 w-[22rem] max-w-[calc(100%-1rem)] rounded-lg bg-forest p-3 text-white shadow-lift ring-1 ring-white/15"
                      style={{
                        // Kept clear of the strings box on the right where the picture is wide enough.
                        left: `clamp(0.5rem, calc(${left}% + 2rem), calc(100% - 41.5rem))`,
                        top: `clamp(0.5rem, calc(${picY(top)} + 1.5rem), calc(100% - 15rem))`,
                      }}
                      role="status"
                    >
                      <button
                        onClick={() => setChecking(null)}
                        title="Close the check (Esc)"
                        aria-label="Close the check"
                        className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                      <p className="flex items-center gap-2 pr-8 text-sm font-semibold">
                        <span
                          className="size-3 rounded-full"
                          style={{ background: STRING_COLOURS[index % STRING_COLOURS.length] }}
                          aria-hidden
                        />
                        String {letter(index)} · {string.panels.length} panels ·
                        {fitted.length > 1 ? ` inverter ${(string.inverter ?? 0) + 1},` : ""} input {(string.mppt ?? 0) + 1}
                      </p>
                      {fitted[string.inverter ?? 0] ? (
                        <p className="mt-0.5 truncate text-xs text-white/60">{fitted[string.inverter ?? 0].name}</p>
                      ) : null}
                      {check.lines.length > 0 && (
                        <table className="mt-2 w-full text-xs">
                          <tbody>
                            {check.lines.map((line) => (
                              <tr key={line.what} className="align-top">
                                <td className="py-0.5 pr-2 text-white/70">{line.what}</td>
                                <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{line.value}</td>
                                <td className="whitespace-nowrap py-0.5 pl-2 tabular-nums text-white/60">{line.limit}</td>
                                <td
                                  className={clsx(
                                    "w-4 py-0.5 pl-2 font-bold",
                                    line.ok === false && "text-[#ff8a80]",
                                    line.ok === null && "text-sun-bright",
                                  )}
                                >
                                  {line.ok === true ? "✓" : line.ok === false ? "✕" : line.ok === null ? "!" : ""}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                      <p className={clsx("mt-2 rounded-lg px-2 py-1.5 text-xs font-medium", VERDICT[check.verdict].pad)}>
                        {VERDICT[check.verdict].mark} {check.words}
                      </p>
                      {check.basis.length > 0 && (
                        <p className="mt-1.5 text-[10px] leading-snug text-white/50">
                          Tested at {DESIGN_TEMPERATURES.cold} °C and {HOT_CELL} °C in the panel. Figures from: {check.basis.join("; ")}.
                          Check them against the datasheets before relying on this.
                        </p>
                      )}
                    </div>
                  );
                })()}

              {/* The open comment, beside its bubble: this is where it is read and written. */}
              {thread && threadSpot && (
                <div
                  className="absolute z-20 w-72 max-w-[calc(100%-1rem)] space-y-3 rounded-lg border-2 border-sun-line bg-surface p-4 shadow-lift"
                  style={{
                    left: `clamp(0.5rem, calc(${threadSpot.left}% + 1rem), calc(100% - 18.5rem))`,
                    top: `clamp(0.5rem, ${picY(threadSpot.top)}, calc(100% - 6rem))`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={label}>{"at" in thread ? "New comment" : "Comment"}</p>
                    <button
                      className="text-sm text-muted hover:text-ink"
                      onClick={() => {
                        setThread(null);
                        setWords("");
                      }}
                    >
                      Close
                    </button>
                  </div>
                  {"id" in thread &&
                    (comments.find((c) => c.id === thread.id)?.notes ?? []).map((n, i) => (
                      <div key={i} className={clsx("rounded-md px-3 py-2 text-sm", "bg-canvas")}>
                        <p className="text-[11px] text-muted">{n.at.replace("T", " ")}</p>
                        <p className="mt-0.5 whitespace-pre-wrap">{n.text}</p>
                      </div>
                    ))}
                  <textarea
                    autoFocus
                    value={words}
                    onChange={(e) => setWords(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder={"at" in thread ? "What do you want to say about this spot?" : "Reply"}
                    className="block w-full rounded-md border border-line bg-surface p-3 text-sm outline-none focus:border-forest"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={clsx(button, "!border-primary !bg-primary !text-primary-ink")}
                      disabled={!words.trim() || talking === "sending"}
                      onClick={() =>
                        void say(
                          "at" in thread
                            ? { do: "add", x: thread.at.x, y: thread.at.y, text: words }
                            : { do: "reply", id: thread.id, text: words },
                        )
                      }
                    >
                      {talking === "sending" ? "Saving…" : "at" in thread ? "Post" : "Reply"}
                    </button>
                    {"id" in thread && (
                      <>
                        <button
                          className={button}
                          disabled={talking === "sending"}
                          onClick={() =>
                            void say({ do: "resolve", id: thread.id, resolved: !comments.find((c) => c.id === thread.id)?.resolved })
                          }
                        >
                          {comments.find((c) => c.id === thread.id)?.resolved ? "Reopen" : "Resolve"}
                        </button>
                        <button
                          className={clsx(button, "text-danger")}
                          disabled={talking === "sending"}
                          onClick={() => void say({ do: "remove", id: thread.id })}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-muted" role="status">
                    {typeof talking === "object"
                      ? talking.error
                      : "Kept with the designs when you save. With the box empty, the Delete key removes the whole comment."}
                  </p>
                </div>
              )}

              {/* On the picture, half way down its right edge: the controls for whatever is picked, in a half-round. With nothing picked, the turn buttons for the rows of the face being worked on. */}
              {tool === "string" ? (
                <div
                  className={clsx(
                    "absolute overflow-y-auto rounded-lg border border-line bg-surface shadow-lift",
                    // On a phone (22 Nov 2026, Martin: "optimise the string designer… wider, text smaller"): drawn at full
                    // size (its own style keeps it out of the phone's smaller drawing) across the picture, smaller type,
                    // a string a line.
                    solHolds
                      ? clsx(
                          "z-30 space-y-1.5 p-2 text-[12px]",
                          // Upright, a plate under the picture notched round Sol, so the roof stays clear to tap.
                          sideways ? "right-2 top-2 w-[24rem] max-w-[calc(100%-1rem)]" : "inset-x-0 rounded-b-none rounded-t-[26px] !pt-8",
                        )
                      : "right-3 top-[6.75rem] z-10 max-h-[calc(100%-13rem)] w-72 space-y-2 p-3",
                  )}
                  style={
                    solHolds && !sideways && stage
                      ? { top: foot ?? 0, maxHeight: stage.rest, ...solNotch(0, 30) }
                      : solHolds
                        ? { zIndex: 30, maxHeight: `calc(100% - ${(sideDeckUp ? sideDeckH : 0) + 64}px)` }
                        : undefined
                  }
                  role="group"
                  aria-label="Strings"
                  data-popup
                >
                  <div className="flex items-start gap-2">
                    <p className={clsx(label, "flex-1", solHolds && "!text-[10px] leading-snug")}>
                      Strings
                      {solHolds
                        ? fitted.length
                          ? ` · ${fittedKw} kW inverter · ${summary.kw.toFixed(2)} kW panels`
                          : " · no inverter"
                        : fitted.length
                          ? ` · ${fitted.length > 1 ? `${fitted.length} inverters, ` : ""}${fittedKw} kW of inverter for ${summary.kw.toFixed(2)} kW of panels`
                          : " · no inverter chosen"}
                    </p>
                    {/* On a phone the two ways to start strings sit in the header, so the strings below stay in view. */}
                    {solHolds && (
                      <>
                        <button
                          type="button"
                          onClick={stringForMe}
                          disabled={summary.panels === 0}
                          title="String the panels by rule, checked against the inverter's inputs"
                          className="-mt-1 flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold text-ink ring-1 ring-sun-line disabled:opacity-50"
                        >
                          <Sparkles className="size-3.5 text-sun-ink" aria-hidden /> Auto
                        </button>
                        <button
                          type="button"
                          onClick={() => setWiring(newId("s"))}
                          disabled={startedString}
                          aria-label="New string"
                          className="-mt-1 flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold text-ink ring-1 ring-line disabled:opacity-50"
                        >
                          <Plus className="size-3.5" aria-hidden /> New
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => pickTool("select")}
                      title="Done stringing (Esc)"
                      aria-label="Close strings"
                      className="-mr-1 -mt-1 flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  {strings.length === 0 && (
                    <p className={clsx("text-muted", solHolds ? "text-[12px]" : "text-sm")}>
                      Click panels on the roof in the order they&apos;re wired.
                    </p>
                  )}
                  <ul className={solHolds ? "space-y-0.5" : "space-y-1"}>
                    {strings.map((x, i) => (
                      <li
                        key={x.id}
                        className={clsx(
                          "flex items-center gap-1 rounded-md border",
                          solHolds ? "px-1 py-0.5" : "p-1",
                          x.id === wiring ? "border-forest" : "border-line",
                        )}
                        onMouseEnter={() => setHover(x.id)}
                        onMouseLeave={() => setHover(null)}
                      >
                        <button
                          onClick={() => setWiring(x.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 text-left"
                        >
                          <span
                            className="size-3.5 shrink-0 rounded-full border border-line-strong"
                            style={{ background: STRING_COLOURS[i % STRING_COLOURS.length] }}
                            aria-hidden
                          />
                          {solHolds ? (
                            // On a phone, one line: the letter, then its panels, kW and voltage.
                            <span className="flex min-w-0 items-baseline gap-1.5">
                              <span className="text-[13px] font-semibold">{letter(i)}</span>
                              <span className="truncate text-[11px] tabular-nums text-muted">
                                {x.panels.length} panels · {((x.panels.length * size.watts) / 1000).toFixed(2)} kW
                                {checks[i].coldVoc ? ` · ${Math.round(checks[i].coldVoc ?? 0)} V` : ""}
                              </span>
                            </span>
                          ) : (
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold">String {letter(i)}</span>
                              <span className="block truncate text-xs tabular-nums text-muted">
                                {x.panels.length} panels · {((x.panels.length * size.watts) / 1000).toFixed(2)} kW
                                {checks[i].coldVoc ? ` · Voc ${Math.round(checks[i].coldVoc ?? 0)} V` : ""}
                              </span>
                            </span>
                          )}
                        </button>
                        <select
                          value={`${x.inverter ?? 0}:${x.mppt ?? 0}`}
                          onChange={(e) => {
                            const [n, input] = e.target.value.split(":").map(Number);
                            setStrings(
                              strings.map((y) =>
                                y.id === x.id ? { id: y.id, panels: y.panels, ...(n > 0 ? { inverter: n } : {}), mppt: input } : y,
                              ),
                            );
                            changed();
                          }}
                          aria-label={`The inverter input string ${letter(i)} is on`}
                          title="The inverter and the input (MPPT) this string is on"
                          className={clsx(
                            "rounded-lg border border-line bg-surface px-1 font-medium",
                            solHolds ? "h-7 max-w-[5.5rem] text-[11px]" : "h-8 max-w-[6.5rem] text-xs",
                          )}
                        >
                          {Array.from({ length: Math.max(1, fitted.length, (x.inverter ?? 0) + 1) }, (_, n) =>
                            Array.from({ length: Math.max(inputsOf(n), n === (x.inverter ?? 0) ? (x.mppt ?? 0) + 1 : 0) }, (_, input) => (
                              <option key={`${n}:${input}`} value={`${n}:${input}`}>
                                {fitted.length > 1 ? `Inv ${n + 1} · in ${input + 1}` : solHolds ? `In ${input + 1}` : `Input ${input + 1}`}
                              </option>
                            )),
                          )}
                        </select>
                        <button
                          onClick={() => setChecking(checking === x.id ? null : x.id)}
                          className={clsx(
                            "flex size-7 items-center justify-center rounded-full text-sm font-bold hover:bg-canvas",
                            checking === x.id && "bg-canvas ring-1 ring-line",
                            VERDICT[checks[i].verdict].tone,
                          )}
                          title={`${checks[i].words} (show the check)`}
                          aria-label={`${checks[i].words}. Show the check for string ${letter(i)}`}
                          aria-pressed={checking === x.id}
                        >
                          {VERDICT[checks[i].verdict].mark}
                        </button>
                        <button
                          className="px-1 text-lg leading-none text-muted hover:text-danger"
                          aria-label={`Delete string ${letter(i)}`}
                          onClick={() => {
                            setStrings(strings.filter((y) => y.id !== x.id));
                            setHover(null);
                            changed();
                          }}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  {startedString && (
                    <p
                      className={clsx(
                        "flex items-center gap-2 rounded-md border border-sun-line bg-sun px-2.5 text-sun-ink",
                        solHolds ? "py-1.5 text-[11.5px]" : "py-2 text-sm",
                      )}
                      role="status"
                    >
                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{ background: STRING_COLOURS[strings.length % STRING_COLOURS.length] }}
                        aria-hidden
                      />
                      <span>
                        <strong className="font-semibold">String {letter(strings.length)} started.</strong> Click its panels in wiring
                        order, or drag across them.
                      </span>
                    </p>
                  )}
                  {/* On a phone, String automatically and New string side by side. */}
                  <div className={solHolds ? "hidden" : "contents"}>
                    <button
                      className={clsx(
                        button,
                        "w-full justify-center !border-sun-line",
                        solHolds ? "!min-h-8 !px-2 !py-1 !text-[12px]" : "!min-h-9",
                      )}
                      onClick={stringForMe}
                      disabled={summary.panels === 0}
                      title="String the panels by rule, checked against the inverter's inputs"
                    >
                      <Sparkles className={clsx("shrink-0 text-sun-ink", solHolds ? "mr-1 size-3.5" : "mr-1.5 size-4")} aria-hidden />{" "}
                      String automatically
                    </button>
                    {solHolds && (
                      <button
                        className={clsx(button, "!min-h-8 w-full justify-center !px-2 !py-1 !text-[12px]")}
                        onClick={() => setWiring(newId("s"))}
                        disabled={startedString}
                      >
                        <Plus className="mr-1 size-3.5 shrink-0" aria-hidden /> New string
                      </button>
                    )}
                  </div>
                  {autoNote && (
                    <p
                      className={clsx(
                        "rounded-md px-2.5",
                        solHolds ? "py-1.5 text-[11px] leading-snug" : "py-2 text-xs",
                        autoNote.ok ? "bg-positive-soft text-positive" : "bg-sun text-sun-ink",
                      )}
                      role="status"
                    >
                      {autoNote.note}
                      {/* Found online by itself (3 Nov 2026): the sheet read and its figures kept, marked to check. */}
                      {autoNote.missing && props.onFindSheet && (
                        <button
                          type="button"
                          disabled={findingSheet}
                          onClick={() => void findSheet(autoNote.missing!)}
                          aria-busy={findingSheet}
                          className={clsx(
                            "relative mt-2 flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-md bg-surface px-2.5 py-1.5 font-medium text-ink ring-1 hover:bg-surface-2",
                            findingSheet ? "ring-sun-line/60" : "ring-line",
                          )}
                        >
                          {/* While it looks, a spinner and a light sweeping along the foot, so it plainly isn't stuck (Martin). */}
                          {findingSheet ? (
                            <LoaderCircle className="size-3.5 shrink-0 animate-spin text-sun-line motion-reduce:animate-none" aria-hidden />
                          ) : (
                            <Sparkles className="size-3.5 shrink-0 text-sun-ink" aria-hidden />
                          )}
                          {findingSheet ? "Looking for its datasheet… (up to a minute or two)" : "Find its datasheet online"}
                          {findingSheet && (
                            <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
                              <span className="sheet-sweep absolute inset-y-0 w-1/3 rounded-full bg-sun-line" />
                            </span>
                          )}
                        </button>
                      )}
                    </p>
                  )}
                  {/* The sheets behind the strings (8 Nov 2026, Martin: a sheet found online should be there to look at, to be sure
                      it is the right one, Australia's, while designing on its figures). */}
                  {(() => {
                    const sheets = [
                      ...(chosenPanel?.electrical
                        ? [{ kind: "panel" as const, sku: chosenPanel.sku, name: chosenPanel.name, e: chosenPanel.electrical }]
                        : []),
                      ...fittedItems.flatMap((i) =>
                        i?.electrical ? [{ kind: "inverter" as const, sku: i.sku, name: i.name, e: i.electrical }] : [],
                      ),
                    ].filter((s, n, all) => all.findIndex((x) => x.kind === s.kind && x.sku === s.sku) === n);
                    if (!sheets.length) return null;
                    return (
                      <div className={clsx("rounded-md bg-surface-2 px-2.5", solHolds ? "py-1.5 text-[11px]" : "py-2 text-xs")}>
                        <p className="font-semibold text-ink">The figures behind these strings</p>
                        <ul className="mt-1.5 space-y-1.5">
                          {sheets.map((s) => (
                            <li key={`${s.kind}:${s.sku}`}>
                              <span className="block truncate font-medium text-ink" title={s.name}>
                                {s.kind === "panel" ? "Panel" : "Inverter"} · {s.name}
                              </span>
                              {s.e.unchecked ? (
                                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span className="text-sun-ink">Not checked by your business yet</span>
                                  <a
                                    href={`/api/design/datasheets/file?kind=${s.kind}&sku=${encodeURIComponent(s.sku)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-semibold text-ink underline underline-offset-2"
                                  >
                                    Open the sheet
                                  </a>
                                  <a
                                    href={s.e.unchecked}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="text-ink-2 underline underline-offset-2"
                                    title={s.e.unchecked}
                                  >
                                    Where it came from
                                  </a>
                                  <Link href="/design/settings/datasheets" className="text-ink-2 underline underline-offset-2">
                                    Check and confirm
                                  </Link>
                                </span>
                              ) : (
                                <span className="mt-0.5 block text-muted">{s.e.basis}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
                  {!solHolds && (
                    <button
                      className={clsx(button, "!min-h-9 w-full justify-center")}
                      onClick={() => setWiring(newId("s"))}
                      disabled={startedString}
                    >
                      <Plus className="mr-1.5 size-4" aria-hidden /> New string
                    </button>
                  )}
                  <p className={clsx("text-muted", solHolds ? "text-[11px]" : "text-xs")}>
                    {summary.panels - strings.reduce((n, x) => n + x.panels.length, 0)} of {summary.panels} panels aren&apos;t on a string.
                    {!solHolds &&
                      " Tap the tick or cross beside a string for its check. String last: re-laying a face's rows renumbers its panels."}
                  </p>
                </div>
              ) : picks.length > 0 ? (
                solHolds ? null : (
                  <Dial
                    label="What is picked"
                    dark
                    small={sideways || phone}
                    {...(dialFit ? { fit: dialFit } : {})}
                    onTurn={null}
                    onClose={() => setPicks([])}
                    closeTitle="Pick none (Esc)"
                    onRemove={removePicked}
                  >
                    <p className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.12em] text-white/60">
                      {picks.length === 1 ? (picks[0].kind === "label" ? "Label" : "1 panel") : `${picks.length} picked`}
                    </p>
                    {pickedPanels.length > 0 && (
                      <>
                        {/* Portrait or landscape for the picked panels, as two small drawn panels (as Primero's). */}
                        <div className="mt-2 flex justify-end gap-1" role="radiogroup" aria-label="The picked panels' way round">
                          {([false, true] as const).map((land) => {
                            const on = pickedPanels.every((p) => Boolean(p.across) === land);
                            return (
                              <button
                                key={String(land)}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                title={land ? "Lay them landscape" : "Lay them portrait"}
                                onClick={() => turnLandscape(land)}
                                className={clsx(
                                  "flex size-9 items-center justify-center rounded-lg transition",
                                  on ? "bg-sun-line text-white" : "bg-white/10 text-white/75 hover:bg-white/20 hover:text-white",
                                )}
                              >
                                <PanelDrawing landscape={land} size={20} />
                              </button>
                            );
                          })}
                        </div>
                        <label className="mt-2 block">
                          <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-white/60">Tilt</span>
                          <span className="block text-[1.75rem] font-semibold leading-none tabular-nums text-white">
                            {pickedTilt === null ? "mixed" : `${pickedTilt}°`}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={TILT.max}
                            value={pickedTilt ?? TILT.roof}
                            onChange={(e) => amend((p) => ({ ...p, tilt: Number(e.target.value) }))}
                            {...slides}
                            className="mt-2 block w-full"
                          />
                        </label>
                        <p className="mt-2.5 text-xs leading-snug text-white/75">
                          {pickedFacing === null ? "Facing different ways" : `Facing ${compass(pickedFacing)} (${pickedFacing}°)`}
                        </p>
                        {pickedFacing !== null && pickedTilt !== null && (
                          <>
                            <p className="text-xs font-semibold leading-snug text-white">{besideFlat(pickedTilt, pickedFacing)}</p>
                            <p className="text-xs leading-snug text-white/60">
                              {bestTilt(pickedFacing) === 0 ? "Flat is best" : `${bestTilt(pickedFacing)}° is best`}
                            </p>
                          </>
                        )}
                      </>
                    )}
                  </Dial>
                )
              ) : (
                face && (
                  <Dial
                    label="Turn the rows"
                    small={sideways || phone}
                    {...(dialFit ? { fit: dialFit } : {})}
                    // The rows run the same turned half way round, so their angle stays between a quarter turn either way.
                    onTurn={(step) => {
                      const angle = ((((face.angle + step + 90) % 180) + 180) % 180) - 90;
                      // A face whose own grid is switched off (its panels laid on it as panels by hand, or by the rules)
                      // stays empty when its rows turn: switching its grid back on put a second set of panels down
                      // with every press (10 Nov 2026, Martin: +1 kept adding panels).
                      const places = panelPlaces(face, size);
                      const empty = places.length > 0 && face.off.length > places.length / 2;
                      update(face.id, { angle, off: empty ? panelPlaces({ ...face, angle }, size).map((x) => x.index) : [] });
                    }}
                    onClose={() => setSelected(null)}
                    closeTitle="Leave this roof face"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Rows</p>
                    <p className="mt-1 text-[1.75rem] font-semibold leading-none tabular-nums text-ink">{face.angle}°</p>
                    <p className="mt-2 text-xs leading-snug text-ink-2">Turn the rows on this roof face</p>
                    <button
                      type="button"
                      onClick={() => removeFace(face.id)}
                      title="Take this traced roof face away (Delete), with the panels in its rows"
                      className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-danger ring-1 ring-danger/30 hover:bg-danger/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden /> Delete this face
                    </button>
                  </Dial>
                )
              )}

              {/* The system, centred along the top of the picture, as three rounds: the panel, the largest, in the middle, with
                  the inverter and the battery as half-rounds growing out of it either side. Each opens its choices
                  beneath, centred under the three. (Which design is open is in the bar at the top of the page, and
                  the customer's bill in the figures above the picture.) */}
              <div
                className={clsx(
                  "absolute flex flex-col items-center",
                  // On a phone a little left of the middle, so it keeps clear of the two rounds in the top right corner;
                  // centred without a transform there, so a kit list can be a sheet over the whole screen (a transform
                  // would hold a fixed sheet inside the kit). Above everything on the picture while its sheet is open.
                  phone ? "designer-kit left-0 right-[2.75rem] top-[0.78rem] mx-auto w-max" : "left-1/2 top-4 -translate-x-1/2",
                  kitSheet && menu && menu !== "designs" && menu !== "bill" ? "z-[95]" : "z-20",
                )}
                role="group"
                aria-label="System"
                data-menu-host
              >
                <div className="flex items-center">
                  <div className="order-3">
                    <button
                      onClick={() => openMenu(menu === "panels" ? false : "panels")}
                      aria-expanded={menu === "panels"}
                      aria-haspopup="true"
                      title={`Panels: ${summary.panels} × ${panel?.name ?? chosenPanel?.name ?? "panel"}`}
                      aria-label="The panel this design is drawn with"
                      className={clsx(
                        "relative z-10 flex size-[4.25rem] flex-col items-center justify-center rounded-full border shadow-lift tabular-nums",
                        menu === "panels"
                          ? "border-primary bg-primary text-primary-ink"
                          : summary.panels > 0
                            ? KIT_LIT
                            : "border-line bg-surface text-ink hover:bg-canvas",
                      )}
                    >
                      {/* A solar panel, leaning as it does on a roof: frame, cells, and a stand. */}
                      <svg
                        viewBox="0 0 24 24"
                        className="size-8"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M5.2 4h13.6l2.7 12H2.5z" />
                        <path d="M3.9 10h16.2M9.4 4 8 16M14.6 4 16 16" strokeWidth="1.2" />
                        <path d="M12 16v4M8.5 20h7" strokeLinecap="round" />
                      </svg>
                      <span className="mt-0.5 text-xs font-medium leading-none">{summary.panels}</span>
                    </button>
                    {menu === "panels" && (
                      <div
                        ref={kitMenu}
                        onScroll={kitScrolled}
                        style={kitMenuStyle}
                        className={kitMenuClass(
                          "absolute left-1/2 top-full z-30 mt-2 max-h-[calc(var(--pic-h,60vh)-8.5rem)] w-[24rem] max-w-[85vw] -translate-x-1/2 overflow-y-auto shadow-lift space-y-1 rounded-lg border border-line bg-surface p-2",
                        )}
                      >
                        {kitSheetHead("Panels")}
                        <p className={clsx(label, "px-2 py-1")}>Panels to choose from</p>
                        {kitSearchHere("Search panels")}
                        {[
                          ...(panel && !chosenPanel ? [{ ...panel, sizeKnown: true, gone: true }] : []),
                          ...favourites.sorted("panels", props.catalogue).map((p) => ({ ...p, gone: false })),
                        ]
                          .filter((p) => p.gone || seeks(`${p.name} ${p.sku}`))
                          .map((p) => (
                            <div key={p.sku} className="group flex items-start gap-1">
                              <button
                                onClick={() => {
                                  if (!p.gone) choosePanel(p.sku);
                                  openMenu(false);
                                }}
                                className={clsx(
                                  "flex min-w-0 flex-1 items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-canvas",
                                  p.sku === chosen && "bg-canvas",
                                )}
                              >
                                <Check
                                  className={clsx("mt-0.5 size-4 shrink-0", p.sku === chosen ? "text-ink" : "invisible")}
                                  aria-hidden
                                />
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold">{p.name}</span>
                                  <ModelNo sku={p.sku} />
                                  <span className="block text-xs tabular-nums text-muted">
                                    {p.watts} W · {p.sizeKnown ? `${p.long} × ${p.short} m` : "size not on file"}
                                    {p.gone ? " · no longer in our range" : ""}
                                  </span>
                                </span>
                              </button>
                              {!p.gone && (
                                <FavouriteStar
                                  on={favourites.is("panels", p.sku)}
                                  onToggle={() => favourites.toggle("panels", p.sku)}
                                  name={p.name}
                                />
                              )}
                            </div>
                          ))}
                        {props.catalogue.length <= 1 && (
                          <p className="px-2 pt-1 pb-1.5 text-xs text-muted">
                            Only one panel to offer: none of your price lists has panels on it.{" "}
                            <Link href="/design/settings/price-lists" className="font-medium text-ink underline underline-offset-2">
                              Upload a price list
                            </Link>{" "}
                            to choose from your wholesaler&apos;s panels.
                          </p>
                        )}
                        {kitSearchFoot("Search panels")}
                      </div>
                    )}
                  </div>
                  {/* The EV charger (5 Nov 2026), on the outside of the battery since 25 Nov 2026 (Martin): its list is the
                    chargers on the business's own price lists; chosen, its mark goes on the picture to be dragged to its wall. */}
                  <div className="relative z-10 order-5 -ml-3">
                    <button
                      onClick={() => openMenu(menu === "chargers" ? false : "chargers")}
                      aria-expanded={menu === "chargers"}
                      aria-haspopup="true"
                      title={charger ? `EV charger: ${charger.name}` : "EV charger: add one"}
                      aria-label="The EV charger on this design"
                      className={clsx(
                        "flex size-11 items-center justify-center rounded-full border shadow-lift ring-[3px] ring-[#26282c]/70",
                        menu === "chargers"
                          ? "border-line bg-primary text-primary-ink"
                          : charger
                            ? KIT_LIT
                            : "border-line bg-surface/90 text-muted hover:bg-surface hover:text-ink",
                      )}
                    >
                      <PlugZap className="size-[22px]" aria-hidden />
                    </button>
                    {menu === "chargers" && (
                      <div
                        ref={kitMenu}
                        onScroll={kitScrolled}
                        style={kitMenuStyle}
                        className={kitMenuClass(
                          "absolute left-1/2 top-full z-30 mt-2 max-h-[calc(var(--pic-h,60vh)-8.5rem)] w-[24rem] max-w-[85vw] -translate-x-1/2 overflow-y-auto rounded-lg border border-line bg-surface p-2 shadow-lift",
                        )}
                      >
                        {kitSheetHead("EV chargers")}
                        <p className={clsx(label, "px-2 py-1")}>On this design</p>
                        {charger ? (
                          <div className="rounded-md bg-canvas px-2 py-2">
                            <div className="flex items-start gap-2">
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{charger.name}</span>
                                <ModelNo sku={charger.sku} />
                                <span className="block text-xs tabular-nums text-muted">{charger.kw} kW</span>
                              </span>
                              <button
                                className="text-sm font-medium text-danger hover:underline"
                                onClick={() => {
                                  setCharger(undefined);
                                  changed();
                                }}
                              >
                                Take it off
                              </button>
                            </div>
                            <p className="mt-1.5 text-xs text-muted">
                              It is on the picture: drag it to the wall it will be mounted on. The quote adds it and its installation.
                            </p>
                          </div>
                        ) : (
                          <p className="px-2 pb-1 text-sm text-muted">None on this design.</p>
                        )}
                        {(props.chargers ?? []).length === 0 ? (
                          <p className="mt-2 px-2 text-sm text-ink-2">
                            No EV chargers on your price lists yet. Upload a list with them in Settings, under price lists, and they show
                            here.
                          </p>
                        ) : (
                          <>
                            <p className={clsx(label, "mt-2 px-2 py-1")}>
                              {charger ? "Change it" : "Chargers to choose from"} · {(props.chargers ?? []).length} on your lists
                            </p>
                            {kitSearchHere("Search EV chargers")}
                            <div className="mt-1 space-y-0.5">
                              {favourites
                                .sorted("chargers", props.chargers ?? [])
                                .filter((c) => seeks(`${c.name} ${c.sku}`))
                                .map((c) => (
                                  <div key={c.sku} className="group flex items-start gap-1">
                                    <button
                                      onClick={() => chooseCharger(c)}
                                      className={clsx(
                                        "flex min-w-0 flex-1 items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-canvas",
                                        c.sku === charger?.sku && "bg-canvas",
                                      )}
                                    >
                                      <Check
                                        className={clsx("mt-0.5 size-4 shrink-0", c.sku === charger?.sku ? "text-ink" : "invisible")}
                                        aria-hidden
                                      />
                                      <span className="min-w-0">
                                        <span className="block text-sm font-semibold">{c.name}</span>
                                        <ModelNo sku={c.sku} />
                                        <span className="block text-xs tabular-nums text-muted">{c.kw} kW</span>
                                      </span>
                                    </button>
                                    <FavouriteStar
                                      on={favourites.is("chargers", c.sku)}
                                      onToggle={() => favourites.toggle("chargers", c.sku)}
                                      name={c.name}
                                    />
                                  </div>
                                ))}
                            </div>
                            {kitSearchFoot("Search EV chargers")}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="order-2 -mr-8">
                    <button
                      onClick={() => openMenu(menu === "inverters" ? false : "inverters")}
                      aria-expanded={menu === "inverters"}
                      aria-haspopup="true"
                      title={fitted.length ? `Inverter: ${fitted.map((i) => i.name).join(" + ")}` : "Inverter: choose one"}
                      aria-label="The inverters this design is drawn for"
                      className={clsx(
                        "flex h-12 w-[6.5rem] whitespace-nowrap flex-col items-start justify-center rounded-l-full border pl-3.5 shadow-lift backdrop-blur-md",
                        menu === "inverters"
                          ? "border-line bg-primary text-primary-ink"
                          : fitted.length
                            ? KIT_LIT
                            : "border-line bg-surface/90 text-muted hover:bg-surface hover:text-ink",
                      )}
                    >
                      <Zap className={fitted.length ? "size-[18px]" : "size-[22px]"} aria-hidden />
                      {fitted.length > 0 && (
                        <span className="mt-px text-[11px] font-semibold leading-none tabular-nums">{fittedKw} kW</span>
                      )}
                    </button>
                    {menu === "inverters" && (
                      <div
                        ref={kitMenu}
                        onScroll={kitScrolled}
                        style={kitMenuStyle}
                        className={kitMenuClass(
                          "absolute left-1/2 top-full z-30 mt-2 max-h-[calc(var(--pic-h,60vh)-8.5rem)] w-[24rem] max-w-[85vw] -translate-x-1/2 overflow-y-auto shadow-lift rounded-lg border border-line bg-surface p-2",
                        )}
                      >
                        {kitSheetHead("Inverters")}
                        <p className={clsx(label, "px-2 py-1")}>On this design</p>
                        {fitted.length === 0 && (
                          <p className="px-2 pb-1 text-sm text-muted">None yet. Add one, or more for a larger system.</p>
                        )}
                        <ul className="space-y-0.5">
                          {fitted.map((spec, n) => (
                            <li key={n} className="flex items-center gap-2 rounded-md bg-canvas px-2 py-1.5">
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-ink">
                                {n + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{spec.name}</span>
                                <ModelNo sku={spec.sku} />
                                <span className="block text-xs tabular-nums text-muted">
                                  {spec.kw} kW ·{" "}
                                  {fittedItems[n]
                                    ? fittedItems[n]?.electrical
                                      ? `${inputsOf(n)} inputs · strings can be checked`
                                      : "limits not on file"
                                    : "no longer in our range"}
                                </span>
                              </span>
                              <button
                                onClick={() => removeInverter(n)}
                                className="px-1 text-lg leading-none text-muted hover:text-danger"
                                aria-label={`Take inverter ${n + 1} off the design`}
                                title="Take it off the design"
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                        <button
                          onClick={() => setSuggesting(!suggesting)}
                          aria-expanded={suggesting}
                          // Lit, so it stands apart from the list (10 Nov 2026, Martin).
                          className={clsx(
                            "mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-md border border-sun-line/70 px-4 text-sm font-semibold text-ink hover:bg-sun-line/35",
                            suggesting ? "bg-sun-line/35" : "bg-sun-line/20",
                          )}
                        >
                          <Sparkles className="mr-1.5 size-4 text-sun-line" aria-hidden /> Suggest one for these panels
                        </button>
                        {suggesting && (
                          <div className="mt-1 space-y-1 rounded-md border border-sun-line bg-sun p-2">
                            {summary.panels === 0 && (
                              <p className="px-1 text-sm text-ink-2">Put panels on the roof first: the suggestion is sized to them.</p>
                            )}
                            {summary.panels > 0 && suggestions.length === 0 && (
                              <p className="px-1 text-sm text-ink-2">
                                Nothing in our range suits {summary.kw.toFixed(2)} kW of panels by the usual sizing. Pick one from the list
                                below.
                              </p>
                            )}
                            {suggestions.map((sug) => (
                              <div key={sug.inverter.sku + sug.kind} className="rounded-lg bg-surface p-2">
                                <p className={label}>{sug.kind}</p>
                                <p className="mt-0.5 text-sm font-semibold">
                                  {sug.count > 1 ? `${sug.count} × ` : ""}
                                  {sug.inverter.name}
                                </p>
                                <ModelNo sku={sug.inverter.sku} />
                                <p className="mt-0.5 text-xs text-ink-2">{sug.why}</p>
                                <button
                                  className="mt-1.5 text-sm font-semibold underline underline-offset-4"
                                  onClick={() => takeSuggestion(sug)}
                                >
                                  Use {sug.count > 1 ? "these" : "this one"}
                                </button>
                              </div>
                            ))}
                            {suggestions.length > 0 && (
                              <p className="px-1 text-[11px] text-muted">
                                One for each kind in our range: choose by the home&apos;s supply and whether a battery is wanted. Sized by
                                rule from the panels, not a design check.
                              </p>
                            )}
                          </div>
                        )}
                        {phaseAsk && (
                          <div role="alert" className="mt-2 rounded-lg border border-danger/40 bg-danger/10 p-2.5" data-phase-ask>
                            <p className="text-sm font-semibold text-danger">Single-phase home</p>
                            <p className="mt-1 text-xs leading-relaxed text-ink">{clashWords(phaseAsk.inverter.name)}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <button
                                className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-ink"
                                onClick={() => setPhaseAsk(null)}
                              >
                                Choose another
                              </button>
                              <button
                                className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold"
                                title="Only if the home really has a three-phase supply: check the meter box or the bill"
                                onClick={() => {
                                  const held = phaseAsk;
                                  setQuote({ ...quoteNow, form: { ...quoteNow.form, phase: "three" } });
                                  setPhaseAsk(null);
                                  setFitted(
                                    [
                                      ...(held.count > 1 ? [] : fitted),
                                      ...Array.from({ length: held.count }, (_, n) => ({
                                        sku: held.inverter.sku,
                                        name: held.inverter.name,
                                        kw: held.inverter.kw,
                                        x: cm((view.x + view.w * (0.8 - (fitted.length + n) * 0.06) - ROOF_IMAGE.width / 2) * scale),
                                        y: cm((view.y + view.h * 0.36 - ROOF_IMAGE.height / 2) * scale),
                                      })),
                                    ].slice(0, MAX_INVERTERS),
                                  );
                                  setSuggesting(false);
                                  openMenu(false);
                                  setSeek("");
                                  setSaved("changed");
                                }}
                              >
                                The home is three phase: set it and add
                              </button>
                            </div>
                          </div>
                        )}
                        <p className={clsx(label, "mt-2 px-2 py-1")}>
                          {fitted.length >= MAX_INVERTERS
                            ? `That is the most a design takes (${MAX_INVERTERS})`
                            : fitted.length
                              ? "Add another"
                              : "Add one"}
                        </p>
                        {fitted.length < MAX_INVERTERS && (
                          <>
                            {kitSearchHere("Search inverters")}
                            <div className="mt-1 space-y-0.5">
                              {favourites
                                .sorted("inverters", props.inverters)
                                .filter((i) =>
                                  seek
                                    .toLowerCase()
                                    .split(/\s+/)
                                    .every((word) => `${i.name} ${i.sku}`.toLowerCase().includes(word)),
                                )
                                .map((i) => (
                                  <div key={i.sku} className="group flex items-start gap-1">
                                    <button
                                      onClick={() => addInverter(i)}
                                      className="flex min-w-0 flex-1 items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-canvas"
                                    >
                                      <Plus className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                                      <span className="min-w-0">
                                        <span className="block text-sm font-semibold">{i.name}</span>
                                        <ModelNo sku={i.sku} />
                                        <span className="block text-xs tabular-nums text-muted">
                                          {clashesWithSupply(i, quoteNow.form.phase) && (
                                            <span className="font-semibold text-danger">
                                              Three phase: not for this single-phase home ·{" "}
                                            </span>
                                          )}
                                          {i.kw} kW ·{" "}
                                          {i.electrical
                                            ? `${i.electrical.mppts.length} inputs, up to ${i.electrical.maxVoltage} V · strings can be checked`
                                            : "limits not on file: strings can't be checked"}
                                        </span>
                                      </span>
                                    </button>
                                    <FavouriteStar
                                      on={favourites.is("inverters", i.sku)}
                                      onToggle={() => favourites.toggle("inverters", i.sku)}
                                      name={i.name}
                                    />
                                  </div>
                                ))}
                            </div>
                            {kitSearchFoot("Search inverters")}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="order-4 -ml-8">
                    <button
                      onClick={() => openMenu(menu === "batteries" ? false : "batteries")}
                      aria-expanded={menu === "batteries"}
                      aria-haspopup="true"
                      title={battery ? `Battery: ${battery.qty} × ${battery.name}` : "Battery: add one"}
                      aria-label="The battery on this design"
                      className={clsx(
                        "flex h-12 w-[6.5rem] whitespace-nowrap flex-col items-end justify-center rounded-r-full border pr-3.5 shadow-lift backdrop-blur-md",
                        menu === "batteries"
                          ? "border-line bg-primary text-primary-ink"
                          : battery
                            ? KIT_LIT
                            : "border-line bg-surface/90 text-muted hover:bg-surface hover:text-ink",
                      )}
                    >
                      <BatteryCharging className={battery ? "size-[22px]" : "size-[26px]"} aria-hidden />
                      {battery && <span className="mt-px text-[11px] font-semibold leading-none tabular-nums">{batteryKwh} kWh</span>}
                    </button>
                    {menu === "batteries" && (
                      <div
                        ref={kitMenu}
                        onScroll={kitScrolled}
                        style={kitMenuStyle}
                        className={kitMenuClass(
                          "absolute left-1/2 top-full z-30 mt-2 max-h-[calc(var(--pic-h,60vh)-8.5rem)] w-[24rem] max-w-[85vw] -translate-x-1/2 overflow-y-auto shadow-lift rounded-lg border border-line bg-surface p-2",
                        )}
                      >
                        {kitSheetHead("Batteries")}
                        <p className={clsx(label, "px-2 py-1")}>On this design</p>
                        {battery ? (
                          <div className="rounded-md bg-canvas px-2 py-2">
                            <p className="truncate text-sm font-semibold">{battery.name}</p>
                            <ModelNo sku={battery.sku} />
                            <div className="mt-1.5 flex items-center gap-2 text-sm">
                              <button
                                className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface font-semibold disabled:bg-surface-2 disabled:text-muted"
                                disabled={battery.qty <= 1}
                                onClick={() => {
                                  setBattery({ ...battery, qty: battery.qty - 1 });
                                  changed();
                                }}
                                aria-label="One fewer"
                              >
                                −
                              </button>
                              <span className="min-w-28 text-center tabular-nums">
                                {battery.qty} × {battery.kwh} kWh = <strong>{batteryKwh} kWh</strong>
                              </span>
                              <button
                                className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface font-semibold disabled:bg-surface-2 disabled:text-muted"
                                disabled={battery.qty >= MAX_BATTERY_QTY}
                                onClick={() => {
                                  setBattery({ ...battery, qty: battery.qty + 1 });
                                  changed();
                                }}
                                aria-label="One more"
                              >
                                +
                              </button>
                              <button
                                className="ml-auto text-sm font-medium text-danger hover:underline"
                                onClick={() => {
                                  setBattery(undefined);
                                  changed();
                                }}
                              >
                                Take it off
                              </button>
                            </div>
                            <label className="mt-2 flex items-start gap-2 text-sm">
                              <input
                                type="checkbox"
                                className="mt-0.5 size-4"
                                checked={Boolean(battery.backup)}
                                onChange={(e) => {
                                  // Backup off takes the module kept for it away too.
                                  const { reserve, ...rest } = battery;
                                  setBattery(
                                    e.target.checked
                                      ? { ...rest, backup: true }
                                      : { ...rest, backup: undefined, qty: reserve ? Math.max(1, rest.qty - 1) : rest.qty },
                                  );
                                  changed();
                                }}
                              />
                              <span>
                                Blackout backup: wire chosen circuits to it. Adds the backup circuits to the quote; the battery still runs
                                the evenings.
                              </span>
                            </label>
                            {/* Only on a backup system (19 Nov 2026, Martin): a module more, kept for blackouts. */}
                            {battery.backup && (
                              <label className="ml-6 mt-1.5 flex items-start gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  className="mt-0.5 size-4"
                                  checked={Boolean(battery.reserve)}
                                  disabled={!battery.reserve && battery.qty >= MAX_BATTERY_QTY}
                                  onChange={(e) => {
                                    const rest = { ...battery };
                                    delete rest.reserve;
                                    setBattery(
                                      e.target.checked
                                        ? { ...rest, qty: rest.qty + 1, reserve: true }
                                        : { ...rest, qty: Math.max(1, rest.qty - 1) },
                                    );
                                    changed();
                                  }}
                                />
                                <span>
                                  Add a module kept for blackouts: one more {battery.kwh} kWh module, held full for an outage and not
                                  counted in the savings.
                                </span>
                              </label>
                            )}
                            <p className="mt-1.5 text-xs text-muted">It is on the picture: drag it to the wall it will stand against.</p>
                          </div>
                        ) : (
                          <p className="px-2 pb-1 text-sm text-muted">None: this design is solar only. Choose one below.</p>
                        )}
                        {batteryIdea && batteryIdea.size > 0 && (
                          <div className="mt-2 space-y-1 rounded-md border border-sun-line bg-sun p-2">
                            <p className="flex items-center gap-1.5 px-1 text-sm font-semibold text-sun-ink">
                              <Sparkles className="size-4" aria-hidden /> Recommended for this home: about {batteryIdea.size} kWh
                            </p>
                            <p className="px-1 text-xs text-ink-2">{batteryIdea.note}</p>
                            {batteryIdea.suggestions.slice(0, 3).map((sug) => (
                              <div key={sug.battery.sku} className="rounded-lg bg-surface p-2">
                                <p className="text-sm font-semibold">
                                  {sug.qty > 1 ? `${sug.qty} × ` : ""}
                                  {sug.battery.name}
                                </p>
                                <ModelNo sku={sug.battery.sku} />
                                <p className="mt-0.5 text-xs text-ink-2">{sug.why}</p>
                                <button
                                  className="mt-1 text-sm font-semibold underline underline-offset-4"
                                  onClick={() => {
                                    chooseBattery(sug.battery);
                                    setBattery((b) => (b ? { ...b, qty: sug.qty } : b));
                                  }}
                                >
                                  Use this
                                </button>
                              </div>
                            ))}
                            {!finance && <p className="px-1 text-[11px] text-muted">Add the customer&apos;s bill for a closer size.</p>}
                          </div>
                        )}
                        <p className={clsx(label, "mt-2 px-2 py-1")}>
                          {battery ? "Change it" : "Batteries to choose from"} · {batteriesShown.length} to choose from
                        </p>
                        {fitted.length > 0 && batteriesThatFit.length < props.batteries.length && (
                          <p className="px-2 pb-1 text-[11.5px] text-muted">
                            {allBatteries
                              ? "Showing every battery on your lists, including those that don't work with the inverter on this design. "
                              : `Only batteries that work with the inverter on this design: its own maker's, or AC coupled. `}
                            <button
                              type="button"
                              onClick={() => setAllBatteries((a) => !a)}
                              className="font-medium text-ink underline underline-offset-2"
                            >
                              {allBatteries
                                ? "Show only those that fit"
                                : `Show the ${props.batteries.length - batteriesThatFit.length} others`}
                            </button>
                          </p>
                        )}
                        {kitSearchHere("Search batteries")}
                        <div className="mt-1 space-y-0.5">
                          {favourites
                            .sorted("batteries", batteriesShown)
                            .filter((b) =>
                              seek
                                .toLowerCase()
                                .split(/\s+/)
                                .every((word) => `${b.name} ${b.sku}`.toLowerCase().includes(word)),
                            )
                            .map((b) => (
                              <div key={b.sku} className="group flex items-start gap-1">
                                <button
                                  onClick={() => chooseBattery(b)}
                                  className={clsx(
                                    "flex min-w-0 flex-1 items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-canvas",
                                    b.sku === battery?.sku && "bg-canvas",
                                  )}
                                >
                                  <Check
                                    className={clsx("mt-0.5 size-4 shrink-0", b.sku === battery?.sku ? "text-ink" : "invisible")}
                                    aria-hidden
                                  />
                                  <span className="min-w-0">
                                    <span className="block text-sm font-semibold">{b.name}</span>
                                    <ModelNo sku={b.sku} />
                                    <span className="block text-xs tabular-nums text-muted">{b.kwh} kWh each</span>
                                  </span>
                                </button>
                                <FavouriteStar
                                  on={favourites.is("batteries", b.sku)}
                                  onToggle={() => favourites.toggle("batteries", b.sku)}
                                  name={b.name}
                                />
                              </div>
                            ))}
                        </div>
                        {kitSearchFoot("Search batteries")}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* The pad, in the top left corner: the select arrow in a circle of its own, since it is the tool every other
                  is left for, with two smaller half-rounds growing out of it for the two things done most with it:
                  add a panel (to its right) and erase (beneath it). */}
              <div
                className={clsx("absolute z-20 size-[6.25rem]", props.tight ? "hidden" : "left-4 top-4")}
                role="toolbar"
                aria-label="Select, add a panel, landscape, erase"
              >
                <button
                  onClick={() => {
                    const wasOpen = fanOpen;
                    // With panels picked, the fan is for turning them: Select stays on so they stay picked (Martin).
                    if (!(tool === "select" && pickedPanels.length)) pickTool("panel");
                    setFanOpen(!wasOpen);
                  }}
                  title={tool === "select" && pickedPanels.length ? "Portrait or landscape for the picked panels" : "Add a panel"}
                  aria-label="Add a panel"
                  aria-pressed={tool === "panel"}
                  className={clsx(
                    "absolute left-[2.375rem] top-[0.5625rem] flex h-[2.625rem] w-[3.75rem] items-center justify-end rounded-r-full border border-line pr-2.5 shadow-lift backdrop-blur-md",
                    tool === "panel" ? "bg-primary text-primary-ink" : "bg-surface/90 text-ink hover:bg-surface",
                  )}
                >
                  <SquarePlus className="size-5" aria-hidden />
                </button>
                {/* The way chosen, as a small mark on Add a panel while the card is shut. */}
                {addLandscape !== null && !fanOpen && (
                  <span
                    aria-hidden
                    className={clsx(
                      "pointer-events-none absolute left-[5.4rem] top-[2.4rem] block rounded-[2px] border border-ink bg-surface",
                      addLandscape ? "h-2 w-3" : "h-3 w-2",
                    )}
                  />
                )}
                {/* Portrait or landscape (1 Nov 2026, Martin, as Primero's: the bubbles were underwhelming): pressing Add a panel
                    opens a card of two drawn panels with their names, and following the roof face. Choosing one sets the way
                    new panels go down (and, with panels picked, lays them that way, `turnLandscape`), and the card closes. */}
                {fanOpen && (
                  <div
                    className="absolute left-[2.375rem] top-[3.75rem] z-30 w-60 rounded-2xl bg-surface p-2 text-left text-ink shadow-lift ring-1 ring-line"
                    role="radiogroup"
                    aria-label={pickedPanels.length && tool === "select" ? "The picked panels" : "New panels"}
                  >
                    <span className="block px-1 pb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
                      {pickedPanels.length && tool === "select" ? "Lay the picked panels" : "New panels go down"}
                    </span>
                    <span className="grid grid-cols-2 gap-1.5">
                      {([false, true] as const).map((land) => {
                        const turning = tool === "select" && pickedPanels.length > 0;
                        const on = turning ? pickedPanels.every((p) => Boolean(p.across) === land) : addLandscape === land;
                        return (
                          <button
                            key={String(land)}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            title={land ? "Landscape: on their side" : "Portrait: upright"}
                            onClick={() => {
                              setAddLandscape(land);
                              if (pickedPanels.length) turnLandscape(land);
                              setFanOpen(false);
                            }}
                            className={clsx(
                              "flex flex-col items-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition",
                              on ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink-2 hover:text-ink hover:ring-1 hover:ring-ink",
                            )}
                          >
                            <PanelDrawing landscape={land} size={34} />
                            {land ? "Landscape" : "Portrait"}
                          </button>
                        );
                      })}
                    </span>
                    {!(tool === "select" && pickedPanels.length) && (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={addLandscape === null}
                        onClick={() => {
                          setAddLandscape(null);
                          setFanOpen(false);
                        }}
                        className={clsx(
                          "mt-1.5 w-full rounded-xl px-2 py-1.5 text-[11px] font-medium transition",
                          addLandscape === null ? "bg-sun text-sun-ink" : "text-muted hover:text-ink",
                        )}
                      >
                        Follow the roof face (or the panel beside it)
                      </button>
                    )}
                  </div>
                )}
                <button
                  onClick={() => pickTool("erase")}
                  title="Erase"
                  aria-label="Erase"
                  aria-pressed={tool === "erase"}
                  className={clsx(
                    "absolute left-[0.5625rem] top-[2.375rem] flex h-[3.75rem] w-[2.625rem] items-end justify-center rounded-b-full border border-line pb-2.5 shadow-lift backdrop-blur-md",
                    tool === "erase" ? "bg-primary text-primary-ink" : "bg-surface/90 text-ink hover:bg-surface",
                  )}
                >
                  <Eraser className="size-5" aria-hidden />
                </button>
                <button
                  onClick={() => pickTool("select")}
                  title="Select"
                  aria-label="Select"
                  aria-pressed={tool === "select"}
                  className={clsx(
                    // Orange, always: it is the tool to come back to. Taken up, it is ringed.
                    "absolute left-0 top-0 flex size-[3.75rem] items-center justify-center rounded-full bg-sun-line text-white shadow-lift hover:brightness-105",
                    tool === "select" ? "ring-[3px] ring-white" : "ring-1 ring-white/40",
                  )}
                >
                  <MousePointer2 className="size-6" aria-hidden />
                </button>
                {/* The arrays: a round under the eraser that lists them, and writes each one's size on the picture. */}
                <button
                  data-popup
                  onClick={() => {
                    setArraysOpen(!arraysOpen);
                    setShadeOn(false);
                  }}
                  title="Arrays: what each one is"
                  aria-label="Arrays"
                  aria-expanded={arraysOpen}
                  className={clsx(
                    "absolute left-[0.5625rem] top-[6.5rem] flex size-[2.625rem] items-center justify-center rounded-full border shadow-lift backdrop-blur-md",
                    arraysOpen ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface/90 text-ink hover:bg-surface",
                  )}
                >
                  <LayoutGrid className="size-5" aria-hidden />
                </button>
              </div>
              {shadeOn && shadeOpen && tool !== "string" && (
                <div
                  className="absolute right-3 top-[7.5rem] z-20 max-h-[calc(100%-14rem)] w-[19rem] max-w-[calc(100%-1.5rem)] overflow-auto rounded-2xl border border-line bg-surface p-4 shadow-lift"
                  role="region"
                  aria-label="Shade analysis"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Shade analysis · estimate</p>
                    <span className="flex items-center gap-2">
                      <button
                        className="text-muted hover:text-ink"
                        onClick={() => setShadeOpen(false)}
                        title="Fold it to a widget"
                        aria-label="Fold the shade analysis to a widget"
                      >
                        <Minus className="size-4" aria-hidden />
                      </button>
                      <button
                        className="text-muted hover:text-ink"
                        onClick={() => setShadeOn(false)}
                        aria-label="Put the shade analysis away"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </span>
                  </div>
                  {terrain === null ? (
                    <p className="mt-3 text-sm text-ink-2">Measuring what stands around the roof…</p>
                  ) : terrain === "none" ? (
                    <p className="mt-3 text-sm text-ink-2">
                      There&apos;s no height data for this address, so shade can&apos;t be worked out here. Check it on site.
                    </p>
                  ) : summary.panels === 0 ? (
                    <p className="mt-3 text-sm text-ink-2">Put panels on the roof and each is checked for shade through the year.</p>
                  ) : !shadeNow ? (
                    <p className="mt-3 text-sm text-ink-2">Working it out…</p>
                  ) : (
                    <>
                      <p className="mt-2 flex items-baseline gap-2">
                        <span className="text-[2rem] font-semibold leading-none tabular-nums text-ink">
                          {Math.round(shadeNow.report.access * 100)}%
                        </span>
                        <span className="text-sm text-ink-2">of the year&apos;s direct sun reaches the panels</span>
                      </p>
                      <p className="mt-2 text-[13px] leading-snug text-ink-2">
                        {shadeNow.report.shaded === 0
                          ? "No panel loses more than a tenth of its direct sun to shade."
                          : `${shadeNow.report.shaded} of ${shadeNow.report.panels.length} panels lose more than a tenth. The least open gets ${Math.round(shadeNow.report.worst * 100)}%.`}
                      </p>
                      <div className="mt-3 flex h-14 items-end gap-1" role="img" aria-label="Sun reaching the panels, month by month">
                        {shadeNow.report.byMonth.map((share, m) => (
                          <div key={m} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${Math.round(share * 100)}%`}>
                            <div className="flex h-10 w-full items-end rounded-sm bg-surface-2">
                              <div
                                className="w-full rounded-sm"
                                style={{ height: `${Math.round(share * 100)}%`, background: accessColour(share) }}
                              />
                            </div>
                            <span className="text-[9px] uppercase text-muted">{"JFMAMJJASOND"[m]}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2">
                        {(
                          [
                            [1, "Open"],
                            [0.8, "Some shade"],
                            [0.5, "Mostly shaded"],
                          ] as const
                        ).map(([level, name]) => (
                          <span key={name} className="inline-flex items-center gap-1.5">
                            <span className="size-2.5 rounded-sm" style={{ background: accessColour(level) }} /> {name}
                          </span>
                        ))}
                      </p>
                    </>
                  )}
                  <p className="mt-3 border-t border-line pt-2 text-[11px] leading-snug text-muted">
                    Worked out from {nearmapHeights ? `Nearmap's height data (${nearmapHeights})` : "Google's height data"} for this
                    address: where the sun is each half hour through the year, and what stands in its way. That data can be older than the
                    roof and the trees. It is a guide for design, not a shade assessment on site, and the quote&apos;s output figures
                    don&apos;t take it off.
                  </p>
                </div>
              )}
              {arraysOpen && (
                <div
                  className="absolute left-[4.25rem] top-[7rem] z-20 max-h-[calc(100%-13rem)] w-[28rem] max-w-[calc(100%-6.5rem)] overflow-auto rounded-2xl border border-line bg-surface p-4 shadow-lift"
                  role="region"
                  aria-label="Arrays"
                  data-popup
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                      Arrays · <span className="tabular-nums">{arrayList.length}</span> ·{" "}
                      <span className="tabular-nums">{summary.kw.toFixed(2)} kW</span>
                    </p>
                    <button className="text-muted hover:text-ink" onClick={() => setArraysOpen(false)} aria-label="Close the arrays list">
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  {arrayList.length === 0 ? (
                    <p className="mt-3 text-sm text-ink-2">No panels on this design yet.</p>
                  ) : (
                    <table className="mt-2 w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                          <th className="py-2 pr-2 font-medium">Array</th>
                          <th className="px-2 py-2 font-medium">Faces</th>
                          <th className="px-2 py-2 font-medium">Tilt</th>
                          <th className="px-2 py-2 text-right font-medium">Panels</th>
                          <th className="px-2 py-2 text-right font-medium">kW</th>
                          <th className="py-2 pl-2 font-medium">Strings</th>
                        </tr>
                      </thead>
                      <tbody>
                        {arrayList.map((a, i) => (
                          <tr key={i} className="border-b border-line last:border-0">
                            <td className="py-2.5 pr-2 font-semibold tabular-nums text-ink">{i + 1}</td>
                            <td className="whitespace-nowrap px-2 py-2.5 text-ink">
                              {compass(a.facing)} <span className="tabular-nums">({a.facing}°)</span>
                            </td>
                            <td className="px-2 py-2.5 tabular-nums text-ink">{a.tilt}°</td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-ink">{a.panels}</td>
                            <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-ink">{a.kw.toFixed(2)}</td>
                            <td className="py-2.5 pl-2">
                              {a.strings.length ? (
                                <span className="flex flex-wrap gap-1">
                                  {a.strings.map((n) => (
                                    <span
                                      key={n}
                                      className="inline-flex size-6 items-center justify-center rounded text-[11px] font-semibold text-[#0b0c0e]"
                                      style={{ background: STRING_COLOURS[n % STRING_COLOURS.length] }}
                                    >
                                      {letter(n)}
                                    </span>
                                  ))}
                                </span>
                              ) : (
                                <span className="text-xs text-muted">Not strung</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p className="mt-2 text-xs text-muted">Numbered largest first. Direction and tilt are as set on the design.</p>
                </div>
              )}
              {/* The second pad, in the top right corner, the mirror of the first: stringing the panels in its circle, with
                  tracing a roof face (to its left) and the guide line (beneath it) as its half-rounds. */}
              {/* Top right (8 Nov 2026, Martin: one round, its tools folded under it): stringing, with tracing a roof face and
                  the guide line coming out beneath on hover. The round shows whichever of the three is in use. */}
              {!props.tight && (
                <div className="absolute right-4 top-4 z-20">
                  <ToolFan
                    label="String panels (trace a roof face and the guide line beneath)"
                    direction="down"
                    onMain={() => pickTool("string")}
                    main={() => (
                      <span
                        className={clsx(
                          "flex size-[3.75rem] items-center justify-center rounded-full border shadow-lift",
                          tool === "string" || tool === "trace" || tool === "rule"
                            ? "border-primary bg-primary text-primary-ink"
                            : "border-line bg-surface text-ink hover:bg-canvas",
                        )}
                      >
                        {tool === "trace" ? (
                          <PenTool className="size-6" aria-hidden />
                        ) : tool === "rule" ? (
                          <Ruler className="size-6" aria-hidden />
                        ) : (
                          <Cable className="size-6" aria-hidden />
                        )}
                      </span>
                    )}
                  >
                    <Leg label="String panels" on={tool === "string"} onClick={() => pickTool("string")}>
                      <Cable className="size-5" aria-hidden />
                    </Leg>
                    <Leg label="Trace a roof face" on={tool === "trace"} onClick={() => pickTool("trace")}>
                      <PenTool className="size-5" aria-hidden />
                    </Leg>
                    <Leg label="Guide line" on={tool === "rule"} onClick={() => pickTool("rule")}>
                      <Ruler className="size-5" aria-hidden />
                    </Leg>
                  </ToolFan>
                </div>
              )}
              {!(solHolds && picks.length > 0) &&
                (deskFoot
                  ? tips.cornerAt({
                      className: "bottom-[18px] left-[7.25rem] z-[56] transition-transform duration-300 motion-reduce:transition-none",
                      style: trayRow,
                    })
                  : tips.corner)}
              {phone && stage && turnHint && !zooming && (
                <div
                  className="pointer-events-auto absolute inset-x-0 z-20 flex justify-center"
                  style={{ top: stage.pt + stage.photoH - (solHolds ? 34 + 64 : 34) }}
                >
                  <p className="flex items-center gap-1.5 rounded-full bg-primary/90 py-0.5 pl-2.5 pr-0.5 text-[11px] text-white shadow-lift backdrop-blur-md">
                    <Smartphone className="size-3 rotate-90 text-sun-line" aria-hidden />
                    Turn sideways for a bigger view
                    <button
                      type="button"
                      onClick={putTurnHintAway}
                      aria-label="Put this away"
                      className="flex size-6 items-center justify-center rounded-full text-white/60 hover:text-white"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </p>
                </div>
              )}
              {sideways && solHolds && homeHint && !zooming && (
                <div className="pointer-events-auto absolute left-2 top-2 z-20 max-w-[17rem]">
                  <p className="flex items-start gap-1.5 rounded-2xl bg-primary/90 py-1.5 pl-2.5 pr-0.5 text-[11px] leading-snug text-white shadow-lift backdrop-blur-md">
                    {homeHint === "ios" ? (
                      <Share className="mt-0.5 size-3.5 shrink-0 text-sun-line" aria-hidden />
                    ) : (
                      <Maximize className="mt-0.5 size-3.5 shrink-0 text-sun-line" aria-hidden />
                    )}
                    <span>
                      {HOME_SCREEN_LEAD} <span className="font-semibold">{HOME_SCREEN_STEPS[homeHint]}</span>.
                    </span>
                    <button
                      type="button"
                      onClick={putHomeHintAway}
                      aria-label="Put this away"
                      className="-my-1 flex size-7 shrink-0 items-center justify-center rounded-full text-white/60 hover:text-white"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </p>
                </div>
              )}
              {/* The graphite tray end to end along the picture's foot on a computer (22 Nov 2026, Martin): the foot row
                  stands in it, and Sol's step or suggestion forms inside it, the tray growing to hold the card. */}
              {deskFoot && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[29] rounded-t-[22px] bg-[#26282c] shadow-[0_-10px_30px_rgba(0,0,0,0.25)] transition-[height] duration-300 motion-reduce:transition-none"
                  style={{ height: trayH }}
                />
              )}
              {/* The greeting above the tray on a computer: the tray itself is full of the foot row. */}
              {deskFoot && !sideDeckUp && greetingNote && (
                <div
                  className="pointer-events-none absolute left-1/2 z-[31] -translate-x-1/2 rounded-full bg-[#26282c]/92 px-4 py-2 shadow-lift backdrop-blur"
                  style={{ bottom: trayH + 40 }}
                >
                  {greetingNote}
                </div>
              )}
              {/* Sol leading the design: the step at hand, over Ask Sol. */}
              {guideShown && (
                <div
                  className={clsx(
                    "pointer-events-none absolute inset-x-0 flex justify-center",
                    // Above Sol's box while it is open (16 Nov 2026, Martin: the box hid the step at hand).
                    props.tight && !solAway && commandOpen ? "z-[56]" : "z-30",
                    // Sideways, short and at the foot of the picture, so the roof stays in view (sideways-sol in globals.css).
                    (underUp || sideDeck) && "sol-moulded",
                    underUp && solFolded && "sol-folded",
                    underUp && solDragging && "sol-dragging",
                    deskFoot
                      ? sideDeck && "desk-deck bottom-0"
                      : sideways
                        ? sideDeck
                          ? "sideways-sol sideways-deck bottom-0"
                          : "sideways-sol bottom-[5.5rem]"
                        : !phone && (props.tight && !solAway && commandOpen ? "bottom-[10.5rem]" : "bottom-[6.25rem]"),
                  )}
                  // On a phone it starts just under the picture, so the roof it asks about stays in view.
                  style={
                    sideDeck
                      ? deskFoot
                        ? undefined
                        : solNotch(0, 40)
                      : underUp && foot !== null
                        ? ({
                            top: deckTop ?? foot,
                            bottom: "auto",
                            ...solNotch(0, 30),
                            "--sol-rest": `${(stage?.rest ?? 156) - 8 + lift}px`,
                          } as React.CSSProperties)
                        : chatDeck
                          ? { bottom: trayH + 12 }
                          : undefined
                  }
                  ref={sideDeck ? sideDeckRef : underUp ? setSolUnder : undefined}
                  onClickCapture={(e) => {
                    // Folded, a press anywhere on the strip opens it again.
                    if (foldable && solFolded && !(e.target as HTMLElement).closest("button[aria-expanded]")) {
                      e.stopPropagation();
                      e.preventDefault();
                      setSolFolded(false);
                    }
                  }}
                >
                  {foldButton}
                  <SolGuide
                    step={guideNow}
                    house={
                      lot
                        ? {
                            address: lot.registered ? titleCase(lot.registered) : props.address.split(",")[0],
                            found: lot.outlines.length > 0,
                            doubt: lotDoubt(lot),
                            nearby: props.onPickAddress ? lot.nearby : [],
                          }
                        : {
                            address: props.address.split(",")[0],
                            found: true,
                            doubt: lotMissing
                              ? "I couldn't check it against the land register just now: check it's the house in the middle of the picture."
                              : null,
                            nearby: [],
                          }
                    }
                    canSearch={Boolean(props.onSearchAddress)}
                    placing={
                      guideAnswered.includes("place") && !guideAnswered.includes("reached")
                        ? {
                            panels: summary.panels,
                            of: guideTarget ? panelsFor(guideTarget.kw, panelOf(design).watts) : null,
                            kw: summary.kw,
                          }
                        : null
                    }
                    first={firstName ?? null}
                    home={{ phase: quoteNow.form.phase, storeys: quoteNow.form.storeys, roof: quoteNow.form.roof }}
                    suggested={guideSuggested}
                    target={guideTarget}
                    canFind={Boolean(props.jobId)}
                    finding={Boolean(usageRead?.busy)}
                    panelName={guidePanel?.name ?? "standard panel"}
                    existing={existingNow}
                    inverterName={
                      guideInverter ? `${guideInverter.count > 1 ? `${guideInverter.count} × ` : ""}${guideInverter.inverter.name}` : null
                    }
                    batteryName={batteryNameOf(guideBattery)}
                    freeBatteryName={batteryNameOf(guideFreeBattery)}
                    batteryKit={
                      guideBattery ? { qty: guideBattery.qty, name: guideBattery.battery.name, kwh: guideBattery.battery.kwh } : null
                    }
                    freeBatteryKit={
                      guideFreeBattery
                        ? { qty: guideFreeBattery.qty, name: guideFreeBattery.battery.name, kwh: guideFreeBattery.battery.kwh }
                        : null
                    }
                    unstrung={guideFacts.leftWhy ? { left: guideFacts.unstrung, why: guideFacts.leftWhy } : null}
                    bill={{ amount: bill.amount, interval: bill.interval }}
                    onBill={(change) => setBill(billWith(bill, change))}
                    dailyKwh={dailyFromBillFields(bill)}
                    onUpload={(file) => void readBillPhoto(file)}
                    reading={usageRead?.photo ? { busy: usageRead.busy, ...(usageRead.error ? { error: usageRead.error } : {}) } : null}
                    kw={summary.kw}
                    onBack={guideAnswered.length ? guideBack : null}
                    {...guideHandlers}
                  />
                </div>
              )}
              {/* Sol beside the design: one suggestion or question at a time, over Ask Sol, never while his panel is out. */}
              {nudgeShown && (
                <div
                  className={clsx(
                    "pointer-events-none absolute inset-x-0 z-30 flex justify-center",
                    // Sideways it stands above Sol's round, which holds the tools there too.
                    (underUp || sideDeck) && "sol-moulded",
                    underUp && solFolded && "sol-folded",
                    underUp && solDragging && "sol-dragging",
                    deskFoot
                      ? sideDeck && "desk-deck bottom-0"
                      : sideways
                        ? sideDeck
                          ? "sideways-sol sideways-deck bottom-0"
                          : "sideways-sol bottom-[5.5rem]"
                        : !phone && "bottom-[6.25rem]",
                  )}
                  style={
                    sideDeck
                      ? deskFoot
                        ? undefined
                        : solNotch(0, 40)
                      : underUp && foot !== null
                        ? ({
                            top: deckTop ?? foot,
                            bottom: "auto",
                            ...solNotch(0, 30),
                            "--sol-rest": `${(stage?.rest ?? 156) - 8 + lift}px`,
                          } as React.CSSProperties)
                        : undefined
                  }
                  ref={sideDeck ? sideDeckRef : underUp ? setSolUnder : undefined}
                  onClickCapture={(e) => {
                    // Folded, a press anywhere on the strip opens it again.
                    if (foldable && solFolded && !(e.target as HTMLElement).closest("button[aria-expanded]")) {
                      e.stopPropagation();
                      e.preventDefault();
                      setSolFolded(false);
                    }
                  }}
                >
                  {foldButton}
                  <SolNudges
                    nudges={nudges}
                    onAct={actOnNudge}
                    onDismiss={(id) => {
                      setResumeSaid(true);
                      setNudgesAside((a) => [...a, id]);
                    }}
                    resume={resumeLine}
                    focus={nudgeFocus}
                    onBack={nudgeDone.length ? nudgeBack : guideOn && guideAnswered.length ? guideBack : null}
                  />
                </div>
              )}
              {/* The third pad, in the bottom left corner (above the map's own mark): the hand that moves the picture in its
                  circle, with zoom in (to its right) and zoom out (above it) as its half-rounds. */}
              {/* The hand to grab the map, in reach on a phone (22 Nov 2026, Martin: "an easy way of selecting the grab
                  tool… grab the map and reposition and recenter the rooftop"): one round, lit while in hand; again puts it down. */}
              {solHolds && !(sideways && picks.length > 0 && !solTray) && (
                <div
                  className="pointer-events-auto absolute z-[55]"
                  // Sideways and upright alike: to Sol's right, the Select and panel rounds to his left (22 Nov 2026, Martin).
                  style={
                    // Upright the foot row always stands on the picture's foot either side of Sol, his card up or not
                    // (23 Nov 2026, Martin: "a glitch in the designer dock": with nothing said, the rounds sat off centre on
                    // the map while Sol dropped into the grey under it).
                    underUp
                      ? { left: "calc(50% + 3.75rem)", top: deckTop ?? 0, transform: "translate(-50%, -50%)" }
                      : sideways
                        ? { left: "calc(50% + 3.4rem)", bottom: sideDeckUp ? sideDeckH - 18 : 20, transform: "translateX(-50%)" }
                        : { left: "calc(50% + 3.75rem)", top: (foot ?? 300) - 12, transform: "translate(-50%, -100%)" }
                  }
                >
                  <button
                    type="button"
                    onClick={() => pickTool(tool === "pan" ? "select" : "pan")}
                    aria-pressed={tool === "pan"}
                    aria-label={tool === "pan" ? "Put the hand down" : "Grab the map: drag to move it"}
                    title={tool === "pan" ? "Put the hand down" : "Grab the map: drag to move it"}
                    className={clsx(
                      "flex items-center justify-center rounded-full border shadow-lift",
                      sideways ? "size-9" : "size-11",
                      tool === "pan" ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface text-ink hover:bg-canvas",
                    )}
                  >
                    <Hand className={sideways ? "size-5" : "size-6"} aria-hidden />
                  </button>
                  {/* Erase beside the hand (22 Nov 2026, Martin: out of Sol's tools, onto the map). */}
                  <button
                    type="button"
                    onClick={() => pickTool(tool === "erase" ? "select" : "erase")}
                    aria-pressed={tool === "erase"}
                    aria-label={tool === "erase" ? "Put the eraser down" : "Erase: press or drag across what to take away"}
                    title={tool === "erase" ? "Put the eraser down" : "Erase: press or drag across what to take away"}
                    className={clsx(
                      "absolute bottom-0 left-full ml-2 flex items-center justify-center rounded-full border shadow-lift",
                      sideways ? "size-9" : "size-11",
                      tool === "erase" ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface text-ink hover:bg-canvas",
                    )}
                  >
                    <Eraser className={sideways ? "size-[18px]" : "size-5"} aria-hidden />
                  </button>
                </div>
              )}
              {/* Sol's card under the picture, an outlined box whose outline runs round him (22 Nov 2026, Martin): a ring
                  of the same line round his round, meeting the box's edge at its notch. */}
              {(deckUp || sideDeckUp) && !deskFoot && (guideShown || nudgeShown) && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute z-[54] rounded-full border-[1.5px] border-sun-line/70"
                  style={
                    sideDeckUp
                      ? {
                          left: "50%",
                          bottom: sideDeckH,
                          width: deskFoot ? 84 : 60,
                          height: deskFoot ? 84 : 60,
                          transform: "translate(-50%, 50%)",
                        }
                      : { left: "50%", top: deckTop ?? 0, width: 60, height: 60, transform: "translate(-50%, -50%)" }
                  }
                />
              )}
              {/* The panel round, on the map's bottom centre on a phone (22 Nov 2026, Martin: out of Sol's tool kit, on the map):
                  a press takes up Add a panel and asks which way they go down; a press with it in hand puts it down. */}
              {solHolds && !solTray && (!sideways || picks.length === 0) && (
                <div
                  className="pointer-events-auto absolute z-[55] flex flex-col items-center"
                  style={
                    sideways
                      ? { left: "calc(50% - 3.4rem)", bottom: sideDeckUp ? sideDeckH - 18 : 20, transform: "translateX(-50%)" }
                      : underUp
                        ? { left: "calc(50% - 3.75rem)", top: (deckTop ?? 300) + 22, transform: "translate(-50%, -100%)" }
                        : { left: "50%", top: (foot ?? 300) - 12, transform: "translate(-50%, -100%)" }
                  }
                >
                  {panelCard && tool === "panel" && panelWayCard}
                  <div className="relative">
                    {/* Select, the pointer, beside it (22 Nov 2026, Martin: "we are missing the pointer… only discoverable in
                      the tools menu"): the tool every other is left for, lit while in hand. */}
                    <button
                      type="button"
                      onClick={() => {
                        setPanelCard(false);
                        setPhonePitch(false);
                        pickTool("select");
                      }}
                      aria-pressed={tool === "select"}
                      aria-label="Select"
                      title="Select: press a panel to pick it, drag to move it"
                      className={clsx(
                        "absolute bottom-0 right-full mr-2 flex items-center justify-center rounded-full border shadow-lift",
                        sideways ? "size-9" : "size-11",
                        tool === "select" ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface text-ink",
                      )}
                    >
                      <MousePointer2 className="size-5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (tool === "panel" && !panelCard) {
                          pickTool("select");
                          return;
                        }
                        setPhonePitch(false);
                        if (tool !== "panel") pickTool("panel");
                        setPanelCard((v) => !v);
                      }}
                      aria-pressed={tool === "panel"}
                      aria-label={tool === "panel" ? "Put Add a panel down" : "Add a panel"}
                      title={tool === "panel" ? "Adding panels: press to stop" : "Add a panel"}
                      className={clsx(
                        "relative flex items-center justify-center rounded-full border shadow-lift",
                        sideways ? "size-9" : "size-11",
                        tool === "panel" ? "border-sun-line bg-sun-line text-white" : "border-line bg-surface text-ink",
                      )}
                    >
                      <SquarePlus className="size-5" aria-hidden />
                      {addLandscape !== null && (
                        <span
                          aria-hidden
                          className={clsx(
                            "absolute -bottom-0.5 -right-0.5 block rounded-[2px] border border-current bg-inherit",
                            addLandscape ? "h-2 w-3" : "h-3 w-2",
                          )}
                        />
                      )}
                    </button>
                  </div>
                </div>
              )}
              {/* In a computer's pop-up the tray's left end: zoom out, zoom in and the whole picture as rounds of the tray. */}
              {deskFoot && (
                <div
                  className="pointer-events-auto absolute bottom-[14px] left-4 z-[56] flex items-center gap-2 transition-transform duration-300 motion-reduce:transition-none"
                  style={trayRow}
                  role="group"
                  aria-label="Getting about"
                >
                  <FootRound label="Whole picture" on={false} onClick={() => setView(WHOLE)}>
                    <Maximize className="size-5" aria-hidden />
                  </FootRound>
                  {/* The calculator in the dock (25 Nov 2026, Martin: "another way of providing sol instructions for
                      design"): it opens Sol's size-a-system card, whose Design this lays it out. */}
                  {!costsHidden && (
                    <FootRound label="Size a system with the calculator" on={calcOpen} onClick={() => setCalcOpen((o) => !o)}>
                      <Calculator className="size-5" aria-hidden />
                    </FootRound>
                  )}
                </div>
              )}
              <div data-lift className={clsx("absolute bottom-8 left-4 z-10", (solHolds || deskFoot) && "hidden")}>
                <ToolFan
                  label="Getting about: zoom in, zoom out, move the picture"
                  direction="right"
                  main={({ open }) => (
                    <span
                      className={clsx(
                        "flex size-[3.25rem] items-center justify-center rounded-full border shadow-lift",
                        tool === "pan" || open
                          ? "border-primary bg-primary text-primary-ink"
                          : "border-line bg-surface text-ink hover:bg-canvas",
                      )}
                    >
                      {tool === "pan" ? <Hand className="size-6" aria-hidden /> : <Move className="size-6" aria-hidden />}
                    </span>
                  )}
                >
                  <Leg label="Zoom in" onClick={() => zoom(1 / ZOOM_STEP)}>
                    <ZoomIn className="size-5" aria-hidden />
                  </Leg>
                  <Leg label="Zoom out" onClick={() => zoom(ZOOM_STEP)}>
                    <ZoomOut className="size-5" aria-hidden />
                  </Leg>
                  {/* In the pop-up the hand is in the foot row beside Sol. */}
                  {!props.tight && (
                    <Leg label="Move the picture" on={tool === "pan"} onClick={() => pickTool(tool === "pan" ? "select" : "pan")}>
                      <Hand className="size-5" aria-hidden />
                    </Leg>
                  )}
                </ToolFan>
              </div>
              {drawn && faces.length === 0 && modelFaces !== null && !Array.isArray(modelFaces) && (
                <p className="absolute left-1/2 top-[6.25rem] z-10 w-[22rem] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg border border-line bg-surface/95 px-3 py-2 text-center text-[13px] text-ink-2 shadow-lift">
                  There&apos;s no roof data for this address to draw from. Trace the roof faces (top right) and they are drawn here.
                </p>
              )}
              {/* The dock under the picture while Sol has nothing to say (24 Nov 2026, Martin: the band "is defaulting to
                  this light grey"): the same graphite plate notched round him, so Sol and the foot row always stand on it. */}
              {underUp && !deckUp && stage && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-[29] flex flex-col items-center justify-end gap-1 rounded-t-[26px] bg-[#26282c] px-4 pb-3 shadow-[0_-8px_24px_rgba(0,0,0,0.25)]"
                  style={{ top: foot ?? 0, height: stage.pb, ...solNotch(0, 30) }}
                >
                  {panelCount ? (
                    <div className="absolute inset-x-20 bottom-2 flex min-h-12 items-center justify-center">{panelCount}</div>
                  ) : (
                    greetingNote && (
                      <div className="absolute inset-x-20 bottom-4 flex min-h-12 items-center justify-center">{greetingNote}</div>
                    )
                  )}
                  {/* Back to the deal (24 Nov 2026, Martin: "just the deal icon… somewhere in the graphite area"): the deal
                      mark in the dock's bottom left, the way back that sat beside the address under the map. */}
                  {props.onOpenDeal && (
                    <button
                      type="button"
                      onClick={props.onOpenDeal}
                      aria-label={props.customerName ? `Open ${props.customerName}'s deal` : "Open the deal"}
                      title={props.customerName ? `${props.customerName}: open the deal` : "Open the deal"}
                      className="pointer-events-auto absolute bottom-4 left-4 flex size-12 items-center justify-center text-white/85 transition active:scale-95"
                    >
                      <SquareKanban className="size-7" strokeWidth={1.75} aria-hidden />
                    </button>
                  )}
                  {/* On to the quote (24 Nov 2026, Martin: "in the bottom right corner an arrow pointing right… it should take
                      me to the quote"; then "just the arrow, not with a circle around it… give the length of the horizontal
                      arrow line a little more"): a long orange arrow, no round; the quote sheet carries Proceed to proposal. */}
                  {!props.sitesOnly && !costsHidden && (
                    <button
                      type="button"
                      onClick={() => showSide("quote")}
                      aria-label="Next: the quote"
                      title="Next: the quote"
                      className="pointer-events-auto absolute bottom-4 right-3 flex h-12 w-20 items-center justify-center text-sun-line transition active:translate-x-0.5"
                    >
                      <svg
                        viewBox="0 0 64 24"
                        className="h-6 w-16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M3 12h56M49 3l10 9-10 9" />
                      </svg>
                    </button>
                  )}
                </div>
              )}
              {/* Sol's controller for what is picked (22 Nov 2026, Martin): upright a plate under the picture moulded round
                  him, sideways the two thumbs in the picture's bottom corners and a slim pill round him. */}
              {solHolds && picks.length > 0 && !solTray && (sideways || foot !== null) && (
                <div
                  className={clsx("absolute z-[54]", sideways ? "pointer-events-none inset-0" : "inset-x-0")}
                  // A style of its own, so the phone's smaller drawing (designer-compact) leaves its thumbs full size.
                  style={sideways ? { zIndex: 54 } : { top: foot ?? 0 }}
                >
                  <SolController
                    layout={sideways ? "sideways" : "upright"}
                    count={picks.length}
                    panels={pickedPanels.length}
                    tilt={pickedTilt}
                    facing={pickedFacing === null ? null : compass(pickedFacing)}
                    landscape={pickedPanels.every((p) => Boolean(p.across)) ? true : pickedPanels.every((p) => !p.across) ? false : null}
                    canUndo={changedSincePicked}
                    onUndo={undoKeepingPicks}
                    onTurn={(degrees) => turn(degrees)}
                    onSlide={(by) => {
                      // Along the panels' own row (across the way they face), left or right as seen on the picture.
                      const first = pickedPanels[0];
                      if (!first) return;
                      const f = ((pickedFacing ?? panelFacing(first)) * Math.PI) / 180;
                      let ax = Math.cos(f);
                      let ay = Math.sin(f);
                      if (ax < -1e-6 || (Math.abs(ax) <= 1e-6 && ay < 0)) {
                        ax = -ax;
                        ay = -ay;
                      }
                      nudge(cm(ax * by * SLIDE_STEP_M), cm(ay * by * SLIDE_STEP_M));
                    }}
                    onLandscape={turnLandscape}
                    onTilt={(by) => amend((p) => ({ ...p, tilt: Math.max(0, Math.min(TILT.max, (p.tilt ?? TILT.roof) + by)) }))}
                    onDelete={removePicked}
                    onDone={() => setPicks([])}
                    wholeArray={wholeArray?.length ?? null}
                    onWholeArray={() => wholeArray && setPicks(wholeArray)}
                    wholeLine={wholeLine?.length ?? null}
                    onWholeLine={() => wholeLine && setPicks(wholeLine)}
                    onTakeBack={(degrees) => {
                      const mark = thumbMark.current;
                      if (mark) history.current.takeBack = { len: mark.len };
                      turn(-degrees);
                    }}
                    // Held, its turns are one step to undo (the history waits while sliding, as for the tilt slider).
                    onHold={(holding) => {
                      if (holding) thumbMark.current = { len: history.current.past.length };
                      sliding.current = holding;
                      if (!holding) setSettled((n) => n + 1);
                    }}
                    height={stage?.rest ?? 140}
                    onHeight={setCtrlH}
                    folded={ctrlFolded}
                    onFold={setCtrlFolded}
                    counter={panelCount}
                  />
                </div>
              )}
              {/* The dock, centred on the foot of the picture, clear of the map's own mark and credit at the very bottom. The
                  comment bubble is its centre: a round larger than the rest, standing proud of the plate, with undo and
                  redo, the whole picture and the label to its left, and the two ways of looking to its right (the roof
                  as a drawing, and the shade analysis). */}
              <div
                className={clsx(
                  "pointer-events-none absolute inset-x-2 bottom-7 flex items-end gap-2",
                  // Over Sol's black panel while it is out, so the pill stands at its foot as one piece.
                  (props.tight && !solAway && (commandOpen || commandReply || commandBusy || opening || calcOpen)) || props.tight
                    ? "z-[55]"
                    : "z-10",
                )}
              >
                {/* Record a walkthrough, floating beside Ask Sol (14 Nov 2026, Martin: in sight, not in the bar): talk the
                    customer through their design, with Sol's subtitles; it plays on their proposal. */}
                {props.jobId && !props.sitesOnly && !props.tight && (
                  <button
                    type="button"
                    onClick={() => setRecordOpen(true)}
                    data-popup
                    title="Record a walkthrough: talk the customer through their design, with Sol's subtitles"
                    aria-label="Record a walkthrough of this design for the customer"
                    className={clsx(
                      "pointer-events-auto absolute bottom-0 flex items-center gap-2 rounded-full bg-surface pl-3 pr-4 text-[14px] font-medium text-ink shadow-[0_12px_32px_rgba(11,11,12,0.25)] ring-1 ring-line transition hover:-translate-y-0.5 motion-reduce:transition-none",
                      // In the pop-up it sits at the foot of the rail on the left instead.
                      "left-[calc(50%+9rem)] h-12",
                    )}
                  >
                    <span className="relative flex size-3">
                      <span className="relative m-auto size-3 rounded-full bg-[#ef4444]" />
                    </span>
                    Record
                  </button>
                )}
                {/* The peak of the tray behind Sol (22 Nov 2026, Martin: Sol "a little higher than the icons either side… like
                    a mountain peak"): a graphite round risen with him out of the tray's top edge. */}
                {deskFoot && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-3 left-1/2 size-24 -translate-x-1/2 rounded-full bg-[#26282c] transition-transform duration-300 motion-reduce:transition-none"
                    style={trayRow}
                  />
                )}
                {/* His chat box's outline, drawn out of his round, down a neck and round the box in the tray (30 Nov 2026,
                    Martin: "make the outline of the box emerge out of the sol icon"). Its middle is Sol's own. */}
                {chatDeck && chatSize && <SolBoxOutline w={chatSize.w} h={chatSize.h} rise={trayRise} />}
                {/* The foot row on a computer (22 Nov 2026, Martin: the phone's bottom tool bar on the desktop designer):
                    Select and Add a panel to Sol's left, the hand and Erase to his right, risen with him when his plate is up. */}
                {deskFoot && (
                  <div
                    className="pointer-events-none absolute inset-x-0 -bottom-3.5 transition-transform duration-300 motion-reduce:transition-none"
                    style={trayRow}
                  >
                    <div className="pointer-events-auto absolute bottom-0 right-[calc(50%+2.875rem)] flex items-end gap-2">
                      <FootRound
                        label="Select (V)"
                        on={tool === "select"}
                        onClick={() => {
                          setPanelCard(false);
                          pickTool("select");
                        }}
                      >
                        <MousePointer2 className="size-5" aria-hidden />
                      </FootRound>
                      <div className="relative">
                        {panelCard && tool === "panel" && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2">{panelWayCard}</div>
                        )}
                        <FootRound
                          label={tool === "panel" ? "Adding panels: press to stop" : "Add a panel (P)"}
                          on={tool === "panel"}
                          onClick={() => {
                            if (tool === "panel" && !panelCard) return pickTool("select");
                            if (tool !== "panel") pickTool("panel");
                            setPanelCard((v) => !v);
                          }}
                        >
                          <SquarePlus className="size-5" aria-hidden />
                          {addLandscape !== null && (
                            <span
                              aria-hidden
                              className={clsx(
                                "absolute -bottom-0.5 -right-0.5 block rounded-[2px] border border-current bg-inherit",
                                addLandscape ? "h-2 w-3" : "h-3 w-2",
                              )}
                            />
                          )}
                        </FootRound>
                      </div>
                    </div>
                    {/* Zoom out and in as rounds coming out of Sol either side (25 Nov 2026, Martin): above the foot row,
                        each centred over the pair under it. */}
                    <button
                      type="button"
                      onClick={() => zoom(ZOOM_STEP)}
                      aria-label="Zoom out"
                      title="Zoom out"
                      className="sol-emerge pointer-events-auto absolute bottom-[3.5rem] left-[calc(50%-94px)] flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-white/15 bg-[#26282c] text-white shadow-lift hover:bg-[#33363b] [--emerge-x:58px]"
                    >
                      <Minus className="size-5" strokeWidth={2.6} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => zoom(1 / ZOOM_STEP)}
                      aria-label="Zoom in"
                      title="Zoom in"
                      className="sol-emerge pointer-events-auto absolute bottom-[3.5rem] left-[calc(50%+94px)] flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-white/15 bg-[#26282c] text-white shadow-lift hover:bg-[#33363b] [--emerge-x:-58px]"
                    >
                      <Plus className="size-5" strokeWidth={2.6} aria-hidden />
                    </button>
                    <div className="pointer-events-auto absolute bottom-0 left-[calc(50%+2.875rem)] flex items-end gap-2">
                      <FootRound
                        label={tool === "pan" ? "Put the hand down" : "Grab the map: drag to move it (H)"}
                        on={tool === "pan"}
                        onClick={() => pickTool(tool === "pan" ? "select" : "pan")}
                      >
                        <Hand className="size-5" aria-hidden />
                      </FootRound>
                      <FootRound
                        label={tool === "erase" ? "Put the eraser down" : "Erase: press or drag across what to take away (E)"}
                        on={tool === "erase"}
                        onClick={() => pickTool(tool === "erase" ? "select" : "erase")}
                      >
                        <Eraser className="size-5" aria-hidden />
                      </FootRound>
                    </div>
                  </div>
                )}
                {/* In the pop-up the foot of the picture is Sol alone (8 Nov 2026, Martin): ask him to change the design. */}
                {props.tight ? (
                  <button
                    ref={solPill}
                    type="button"
                    onClick={() => {
                      // Open: put away. Away (or never opened): the same panel back, his last answer in it, the box ready.
                      const shown = !solAway && (commandOpen || commandReply || commandBusy || opening || calcOpen);
                      if (shown) return putSolAway();
                      // Sol himself opens his chat; the + coming out of him opens his tools (25 Nov 2026, Martin).
                      setSolTray(false);
                      tips.nudge("sol-pressed");
                      setAwayFrom(null);
                      setCommandOpen(true);
                      requestAnimationFrame(() => commandBox.current?.focus());
                    }}
                    aria-expanded={!solAway && commandOpen}
                    data-popup
                    // Sideways with his plate at the foot, his middle on its top edge, as upright (the dock is drawn at 0.68).
                    // His middle on the plate's top edge (the picture's foot upright), worked out from how far that edge
                    // stands above where he sits (the dock is drawn at 0.68, his middle 43.5 px up).
                    style={
                      deskFoot
                        ? trayRow
                        : sideDeckUp
                          ? { transform: `translateY(${-Math.max(0, (sideDeckH - 43.5) / 0.68)}px)` }
                          : underUp && stage
                            ? { transform: `translateY(${-Math.max(0, (stage.pb + lift - 43.5) / 0.68)}px)` }
                            : undefined
                    }
                    title={
                      props.tight
                        ? "Ask Sol to change the design (/). The + opens his tools."
                        : "Tell Sol what to change: “fit 8 kW on the north face”, “use the Sigenergy battery”, “why is string B failing?”"
                    }
                    className={clsx(
                      "pointer-events-auto absolute bottom-0 left-1/2 flex h-14 -translate-x-1/2 items-center gap-3 rounded-full bg-primary pl-2 pr-5 text-white shadow-[0_12px_32px_rgba(11,11,12,0.35)] ring-1 ring-white/10 transition hover:brightness-110",
                      // On a phone, with something picked, his card is this round grown open: no second pill under it.
                      // Upright with his plate under the picture, he rises to sit on the picture's foot, in its notch.
                      "transition-transform duration-300 motion-reduce:transition-none",
                      // In the pop-up (phone and computer alike) Sol is a round of his own, a + coming out of him: no words.
                      "!size-[4.5rem] !gap-0 !p-0 justify-center",
                    )}
                    aria-label={props.tight ? "Ask Sol to change the design" : undefined}
                  >
                    {/* Sol as he is in the menu (8 Nov 2026, Martin: keep Sol consistent): his lit sun in the graphite round, the stars above. */}
                    <span className={clsx("sol-orb relative flex items-center justify-center rounded-full", "size-[3.75rem]")}>
                      <span className="sol-heartbeat inline-flex">
                        <SolMark className="size-12" />
                      </span>
                      {props.tight ? (
                        <SolEmerging
                          small={deskFoot}
                          tray={solTray}
                          onPlus={() => setSolTray((open) => !open)}
                          held={tool !== "select" && tool !== "panel" ? (TOOLS.find((x) => x.tool === tool)?.icon ?? null) : null}
                        />
                      ) : (
                        <SolStars className="pointer-events-none absolute -right-3 -top-3.5 size-[22px]" />
                      )}
                    </span>
                    {!props.tight && (
                      <>
                        <span className="whitespace-nowrap text-[15px] font-medium">Ask Sol</span>
                        <kbd className="rounded border border-white/25 px-1.5 text-[11px] text-white/60 max-sm:hidden">/</kbd>
                      </>
                    )}
                  </button>
                ) : (
                  <div
                    className={clsx(GLASS, "pointer-events-auto absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 p-1.5")}
                    role="toolbar"
                    aria-label="Design tools"
                  >
                    {/* Either side of the comment round the same width, so it sits dead centre whatever stands beside it. */}
                    {/* Undo, redo, the whole picture and the label, folded into one round (8 Nov 2026, Martin). */}
                    <div className={clsx("flex items-center justify-end gap-1", props.tight ? "w-[4.5rem]" : "w-[5.5rem]")}>
                      {!props.tight && (
                        <ToolFan
                          label="Undo, redo, the whole picture and a label"
                          direction="up"
                          main={({ open }) => (
                            <span
                              className={clsx(
                                "flex size-9 items-center justify-center rounded-xl",
                                open || tool === "label" ? "bg-primary text-primary-ink" : "text-ink hover:bg-canvas",
                              )}
                            >
                              <Ellipsis className="size-5" aria-hidden />
                            </span>
                          )}
                        >
                          <Leg label="Undo (Ctrl+Z)" onClick={undo}>
                            <Undo2 className="size-5" aria-hidden />
                          </Leg>
                          <Leg label="Redo (Ctrl+Shift+Z)" onClick={redo}>
                            <Redo2 className="size-5" aria-hidden />
                          </Leg>
                          <Leg label="Show the whole picture" onClick={() => setView(WHOLE)}>
                            <Maximize className="size-5" aria-hidden />
                          </Leg>
                          {(() => {
                            const { icon: Icon, name } = TOOLS.find((x) => x.tool === "label")!;
                            return (
                              <Leg label={name} on={tool === "label"} onClick={() => pickTool(tool === "label" ? "select" : "label")}>
                                <Icon className="size-5" aria-hidden />
                              </Leg>
                            );
                          })()}
                        </ToolFan>
                      )}
                    </div>
                    <button
                      onClick={() => pickTool(tool === "comment" ? "select" : "comment")}
                      title="Comment"
                      aria-label="Comment"
                      aria-pressed={tool === "comment"}
                      className={clsx(
                        "-my-3 mx-1 flex size-[3.25rem] shrink-0 items-center justify-center rounded-full border shadow-lift",
                        tool === "comment"
                          ? "border-primary bg-primary text-primary-ink"
                          : "border-line bg-surface text-ink hover:bg-canvas",
                      )}
                    >
                      <MessageCircle className="size-7" aria-hidden />
                    </button>
                    <div className={clsx("flex items-center justify-start gap-1", props.tight ? "w-[4.5rem]" : "w-[5.5rem]")}>
                      <button
                        onClick={toggleShade}
                        title={shadeOn ? "Put the shade analysis away" : "Shade analysis: how open each panel is to the sun"}
                        aria-label="Shade analysis"
                        aria-pressed={shadeOn}
                        className={clsx(
                          "flex size-9 items-center justify-center rounded-xl",
                          shadeOn ? "bg-primary text-primary-ink" : "text-ink hover:bg-canvas",
                        )}
                      >
                        <SunMedium className="size-5" aria-hidden />
                      </button>
                      {/* Design it for me (Martin: part of the dock): three designs for three outcomes, said first, made on "Make the three designs". */}
                      <button
                        onClick={() => setMineIntro(!mineIntro)}
                        data-popup
                        aria-expanded={mineIntro}
                        disabled={mine === "busy" || costsHidden}
                        title={
                          costsHidden
                            ? "Design it for me designs against prices, which your account can't see. Ask the owner."
                            : mine === "busy"
                              ? "Designing…"
                              : "Design it for me: three designs for this home, the fastest payback, the best return and the most independence"
                        }
                        aria-label="Design it for me"
                        className={clsx(
                          "flex size-9 items-center justify-center rounded-xl disabled:text-muted",
                          mineIntro || mine === "busy" ? "bg-primary text-primary-ink" : "text-sun-ink hover:bg-canvas",
                        )}
                      >
                        <WandSparkles className={clsx("size-5", mine === "busy" && "animate-pulse")} aria-hidden />
                      </button>
                    </div>
                  </div>
                )}
                <span className="flex-1" aria-hidden />
                {/* What Design it for me (in the dock) says before it starts, and the three designs it made. */}
                <div className="pointer-events-auto flex max-w-80 shrink-0 flex-col items-end gap-1.5">
                  {typeof mine === "object" && !mineOpen && (
                    <div className={clsx(GLASS, "flex items-center gap-1 py-1 pl-3 pr-1 text-[13px]")}>
                      <button className="font-medium text-ink" onClick={() => setMineOpen(true)} aria-expanded={false}>
                        {mine.options.length} designs for this home
                      </button>
                      <button
                        className="flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                        onClick={() => setMine("idle")}
                        aria-label="Close the designs"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>
                  )}
                  {billMoved && (
                    <div className={clsx(GLASS, "w-80 p-3 text-[13px]")} role="status">
                      <p className="text-ink">
                        The bill has changed since the three designs were made, and they&apos;ve been changed by hand.
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => void designForMe(false)}
                          className="flex-1 rounded-full bg-primary py-1.5 text-xs font-semibold text-primary-ink hover:bg-forest"
                        >
                          Redesign for this bill
                        </button>
                        <button
                          onClick={keepMyDesigns}
                          className="flex-1 rounded-full bg-surface py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-surface-2"
                        >
                          Keep mine
                        </button>
                      </div>
                    </div>
                  )}
                  {typeof mine === "object" && mineOpen && (
                    <div className={clsx(GLASS, "max-h-[22rem] w-80 space-y-2 overflow-y-auto p-3 text-[13px]")} role="status">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-ink">Designed for this home</p>
                        <span className="flex">
                          {mine.options.length > 0 && (
                            <button
                              className="flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                              onClick={() => setMineOpen(false)}
                              aria-label="Fold the designs away"
                            >
                              <ChevronDown className="size-4" aria-hidden />
                            </button>
                          )}
                          <button
                            className="flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                            onClick={() => setMine("idle")}
                            aria-label="Close the designs"
                          >
                            <X className="size-4" aria-hidden />
                          </button>
                        </span>
                      </div>
                      {mine.options.map((o, i) => (
                        <button
                          key={o.key}
                          onClick={() => {
                            show(everyDesign(), i);
                            // Picked: fold the card away so the roof has the room.
                            setMineOpen(false);
                          }}
                          className={clsx(
                            "block w-full rounded-lg border p-2.5 text-left hover:border-ink",
                            active === i ? "border-sun-line bg-surface" : "border-line bg-surface/70",
                          )}
                        >
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-ink">{o.label}</span>
                            <span className="tabular-nums text-ink-2">
                              {o.figures.kw} kW{o.figures.batteryKwh ? ` · ${o.figures.batteryKwh} kWh` : ""}
                            </span>
                          </span>
                          {!costsHidden && (
                            <span className="mt-1 block tabular-nums text-ink-2">
                              {dollars(o.figures.youPay)} after STCs
                              {o.figures.saving !== null && ` · saves ${dollars(o.figures.saving)} a year`}
                              {o.figures.payback !== null && ` · pays back in ${o.figures.payback} yrs`}
                            </span>
                          )}
                          <span className="mt-1 block text-muted">{o.why}</span>
                        </button>
                      ))}
                      {mine.notes.map((n) => (
                        <p key={n} className="text-ink-2">
                          {n}
                        </p>
                      ))}
                      {roofCheckNow && hasSolar(roofCheckNow.things) && (
                        <button
                          type="button"
                          onClick={() => void answerExisting(!replacing)}
                          className="rounded-full px-3 py-1 text-[12.5px] font-medium text-ink ring-1 ring-line hover:bg-surface-2"
                        >
                          {replacing ? "Keep clear of the existing panels" : "The existing panels are being replaced: use their roof"}
                        </button>
                      )}
                      <p className="text-muted">
                        Estimates from the bill and the price lists: one price at all times, no price rises. Check every design against the
                        picture before it goes to the customer.{" "}
                        <button className="font-medium text-ink underline underline-offset-2" onClick={() => setMine("idle")}>
                          Close
                        </button>
                      </p>
                    </div>
                  )}
                  {mineIntro && (
                    <div
                      className={clsx(GLASS, "relative w-80 space-y-2 p-3 text-[13px] text-ink-2")}
                      role="dialog"
                      aria-label="Design it for me"
                      data-popup
                    >
                      <button
                        type="button"
                        onClick={() => setMineIntro(false)}
                        aria-label="Close"
                        className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                      <p className="font-semibold text-ink">Design it for me</p>
                      <p>Three designs for this home, each priced from your price lists and set against the customer&apos;s bill:</p>
                      <ul className="space-y-1.5">
                        {DESIGN_GOALS.map((goal) => (
                          <li key={goal}>
                            <span className="font-semibold text-ink">{SELF_DESIGN_LABELS[goal]}.</span> {SELF_DESIGN_AIMS[goal]}
                          </li>
                        ))}
                      </ul>
                      <p>
                        Each is laid by the installer&apos;s rules (rows from the gutter up, portrait and landscape mixed to fit the most,
                        clear of every edge) {faces.length ? "on the roof faces you traced" : "from Google's roof data"}, with an inverter
                        and strings.
                      </p>
                      {!finance && Number(bill.amount) <= 0 && (
                        <p className="text-sun-ink">
                          No bill yet: they&apos;re sized to about {NO_BILL_KW} kW.{" "}
                          <button
                            className="font-medium underline underline-offset-2"
                            onClick={() => {
                              setMineIntro(false);
                              openMenu("bill");
                            }}
                          >
                            Add the bill
                          </button>{" "}
                          to size them to this home.
                        </p>
                      )}
                      {everyDesign().some((d) => d.faces.length || d.loose?.length) && (
                        <p>They replace this roof&apos;s designs (the traced faces are kept). Best return is the primary.</p>
                      )}
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          className="rounded-full px-3 py-1.5 font-medium text-ink-2 hover:text-ink"
                          onClick={() => setMineIntro(false)}
                        >
                          Cancel
                        </button>
                        <button
                          className="rounded-full bg-primary px-3.5 py-1.5 font-medium text-primary-ink hover:bg-forest"
                          onClick={() => void designForMe()}
                        >
                          Make the three designs
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className={clsx("flex flex-wrap items-center gap-2", props.tight ? "mt-1" : "mt-3")}>
              {/* In the pop-up the tool's hint goes (its name and keys are on the tool itself), so the picture fits the window. */}
              {!props.tight && (
                <>
                  <span className="rounded bg-primary px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-primary-ink">
                    {TOOLS.find((t) => t.tool === tool)?.name}
                  </span>
                  <span className="text-sm text-muted">{TOOLS.find((t) => t.tool === tool)?.hint}</span>
                </>
              )}
              {chosenPanel && !chosenPanel.sizeKnown && (
                <span className="w-full text-sm text-sun-ink">
                  This panel&apos;s size isn&apos;t on file, so it is drawn at {size.long} × {size.short} m. Check it against the datasheet
                  before relying on how many fit.
                </span>
              )}
              {tool === "trace" && tracing.length > 0 && (
                <>
                  <button className={button} onClick={() => finish(tracing)} disabled={tracing.length < 3}>
                    Finish this face
                  </button>
                  <button className={button} onClick={() => setTracing(tracing.slice(0, -1))}>
                    Undo last corner
                  </button>
                </>
              )}
            </div>
          </div>

          <aside className="mt-5 grid items-start gap-5 empty:hidden md:grid-cols-2 xl:grid-cols-3">
            {tool === "label" && (
              <div className="space-y-3 rounded-lg border-2 border-forest bg-surface p-4">
                <p className={label}>The label to place</p>
                <div className="flex flex-wrap gap-2">
                  {LABEL_KINDS.map((kind) => (
                    <button
                      key={kind}
                      className={clsx(button, labelKind === kind && "!border-primary !bg-primary !text-primary-ink")}
                      onClick={() => setLabelKind(kind)}
                    >
                      {kind}
                    </button>
                  ))}
                </div>
                {labelKind === "Note" && (
                  <input
                    value={labelText}
                    onChange={(e) => setLabelText(e.target.value)}
                    maxLength={80}
                    placeholder="What the note says"
                    className="block min-h-10 w-full rounded-md border border-line bg-surface px-3 text-sm outline-none focus:border-forest"
                  />
                )}
                <p className="text-xs text-muted">Then click the spot on the picture.</p>
              </div>
            )}

            {face && tool !== "string" && tool !== "label" && (
              <div className="space-y-4 rounded-lg border border-line bg-surface p-4">
                <p className={label}>
                  This face · {summary.faces.find((f) => f.id === face.id)?.panels ?? 0} panels · {faceArea(face).toFixed(0)} m² from above
                </p>
                <SlopeNote slope={slopes[face.id]} nearmap={nearmapHeights} onRead={() => void readSlope(face.id, face.points, true)} />
                <label className="block text-sm">
                  <span className="flex justify-between">
                    Rows run at <span className="tabular-nums">{face.angle}°</span>
                  </span>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    value={face.angle}
                    onChange={(e) => update(face.id, { angle: Number(e.target.value), off: [] })}
                    className="mt-1 w-full"
                  />
                </label>
                <div className="flex gap-2">
                  {[-5, -1, 1, 5].map((step) => (
                    <button
                      key={step}
                      className={button}
                      onClick={() => update(face.id, { angle: Math.max(-90, Math.min(90, face.angle + step)), off: [] })}
                      aria-label={`Turn the rows ${Math.abs(step)} degrees ${step < 0 ? "anticlockwise" : "clockwise"}`}
                    >
                      {step > 0 ? "+" : "−"}
                      {Math.abs(step)}°
                    </button>
                  ))}
                </div>
                <button className={button} onClick={() => update(face.id, { angle: angleOfLongestEdge(face), off: [] })}>
                  Line up with the longest edge
                </button>
                <div className="flex gap-2">
                  {[false, true].map((landscape) => (
                    <button
                      key={String(landscape)}
                      className={clsx(button, face.landscape === landscape && "!border-primary !bg-primary !text-primary-ink")}
                      onClick={() => update(face.id, { landscape, off: [] })}
                    >
                      {landscape ? "Landscape" : "Portrait"}
                    </button>
                  ))}
                </div>
                <label className="block text-sm">
                  <span className="flex justify-between">
                    Kept in from the edges <span className="tabular-nums">{face.setback.toFixed(1)} m</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.1}
                    value={face.setback}
                    onChange={(e) => update(face.id, { setback: Number(e.target.value), off: [] })}
                    className="mt-1 w-full"
                  />
                </label>
                <div className={clsx("rounded-md text-sm", pitchDue.includes(face.id) && "animate-pulse bg-sun p-2 ring-2 ring-sun-line")}>
                  <label className="block">
                    <span className="flex justify-between">
                      {pitchDue.includes(face.id) ? "Check the roof pitch" : "Roof pitch"}{" "}
                      <span className="tabular-nums">{face.tilt ?? TILT.roof}°</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={TILT.max}
                      value={face.tilt ?? TILT.roof}
                      onChange={(e) => {
                        update(face.id, { tilt: Number(e.target.value) });
                        setPitchDue((due) => due.filter((x) => x !== face.id));
                      }}
                      {...slides}
                      className="mt-1 w-full"
                    />
                  </label>
                  {pitchDue.includes(face.id) && (
                    <button
                      type="button"
                      onClick={() => setPitchDue((due) => due.filter((x) => x !== face.id))}
                      className="mt-1.5 inline-flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-[11px] font-semibold text-primary-ink"
                    >
                      <Check className="size-3.5" aria-hidden /> Keep {face.tilt ?? TILT.roof}°
                    </button>
                  )}
                </div>
                <p className="text-sm text-ink-2">
                  Its panels face {compass(faceFacing(face))} ({faceFacing(face)}°), square to the rows: the arrows.{" "}
                  <strong className="font-semibold text-ink">{besideFlat(face.tilt ?? TILT.roof, faceFacing(face))}</strong> over a year.
                </p>
                <label className="block text-sm">
                  Slopes down towards
                  <select
                    value={face.facing}
                    onChange={(e) => update(face.id, { facing: e.target.value as Facing })}
                    className="mt-1 block min-h-10 w-full rounded-md border border-line bg-surface px-3"
                  >
                    {FACINGS.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-muted">
                  Changing the rows, the layout or the edge distance lays this face&apos;s rows out afresh. Panels placed by hand stay where
                  they are.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button className={button} onClick={() => update(face.id, { off: [] })} disabled={!face.off.length}>
                    Put every row panel back
                  </button>
                  <button className={clsx(button, "text-danger")} onClick={() => removeFace(face.id)}>
                    Delete this face
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
        {/* Beside the picture, one view at a time. Every view stays on the page, only hidden, so the quote keeps working
            out the figures above while another view (or none) is open. In Proposal view the column lies over the picture's
            right half, so the proposal, its chat and timeline have room (3 Nov 2026, Martin, as Primero's); the picture
            keeps its size underneath. */}
        {/* The handle on the right edge: hovering a view (or pressing it) brings the column out over the picture. */}
        {/* Not in the pop-up: the rounds beside the window switch the views there (8 Nov 2026, Martin), a site's too. */}
        {!peek && shown && !props.tight && (
          <div
            className="absolute right-0 top-24 z-40 flex flex-col gap-1 rounded-l-2xl bg-surface/95 p-1 shadow-[-6px_6px_24px_rgba(20,22,26,0.16)] ring-1 ring-line backdrop-blur"
            aria-label="Beside the picture"
          >
            {SIDE_VIEWS.filter((v) => (v.id !== "quote" || !costsHidden) && (v.id !== "proposal" || !props.sitesOnly)).map((v) => (
              <button
                key={v.id}
                type="button"
                onMouseEnter={() => showSide(v.id)}
                onClick={() => showSide(v.id)}
                title={v.hint}
                className="relative flex w-9 flex-col items-center gap-1.5 rounded-xl py-2.5 text-[11px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
              >
                {v.id === "designer" ? (
                  <PenTool className="size-4" aria-hidden />
                ) : v.id === "quote" ? (
                  <ReceiptText className="size-4" aria-hidden />
                ) : (
                  <FileText className="size-4" aria-hidden />
                )}
                <span className="[writing-mode:vertical-rl]">{v.label}</span>
                {v.id === "proposal" && (props.waiting ?? 0) > 0 && (
                  <span className="absolute -left-1.5 -top-1 min-w-5 rounded-full bg-sun-line px-1 text-center text-[10px] font-semibold leading-5 text-white">
                    {props.waiting}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div
          onMouseEnter={holdPeek}
          onMouseLeave={(e) => {
            // Leaving it folds it away, unless something in it is being typed in.
            const box = e.currentTarget;
            holdPeek();
            // The quote stays out until another view is chosen or it is closed (8 Nov 2026, Martin): it is worked in.
            if (sideNow.current.side === "quote") return;
            peekTimer.current = window.setTimeout(() => {
              const typing =
                box.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "");
              if (!typing) setPeek(false);
            }, 450);
          }}
          className={clsx(
            "transition duration-200 ease-out motion-reduce:transition-none",
            quoteSheet ? "quote-sheet fixed inset-0 z-[90] bg-canvas" : "absolute right-0 top-0 z-40",
            quoteSheet
              ? ""
              : shown === "proposal"
                ? "w-[min(calc(50%+10rem),100%)]"
                : shown === "quote" && quoteShort
                  ? "w-[min(15rem,100%)]"
                  : shown === "quote"
                    ? // The quote's lines down one side, what needs deciding on the other (8 Nov 2026, Martin).
                      "w-[min(calc(100%-1.5rem),70rem)]"
                    : "w-[min(26rem,100%)]",
            peek ? "translate-x-0 opacity-100" : "pointer-events-none invisible translate-x-6 opacity-0",
            !shown && "hidden",
          )}
        >
          <div
            className={
              quoteSheet
                ? "h-full space-y-3 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
                : "max-h-[calc(100dvh-7rem)] space-y-3 overflow-y-auto overscroll-contain rounded-3xl bg-canvas/95 p-3 shadow-[0_12px_40px_rgba(20,22,26,0.22)] ring-1 ring-line backdrop-blur"
            }
            // No taller than the first fold, so it scrolls inside itself and never the page under it.
            style={foldPx && !quoteSheet ? { maxHeight: foldPx } : undefined}
          >
            {/* On a phone the quote is a sheet over the whole screen (22 Nov 2026, Martin: Finalise the quote opened it
                cramped over the roof); Minimise folds it back to the design as it was, nothing reloaded. The window's own
                white cross is top right, so the way back is on the left. */}
            {quoteSheet && (
              <div className="sticky top-0 z-20 -mx-3 flex items-center gap-2 border-b border-line bg-canvas/95 pb-2 pl-3 pr-16 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
                <button
                  type="button"
                  onClick={() => setPeek(false)}
                  aria-label="Minimise the quote and go back to the design"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-ink"
                >
                  <ChevronDown className="size-4" aria-hidden />
                  Back to the design
                </button>
                <p className="ml-auto text-sm font-semibold text-ink">{net !== null ? dollars(net) : "Quote"}</p>
              </div>
            )}
            {/* One view at a time, chosen at the top of the column (as Primero's); the cross folds it away. */}
            <div className={clsx("items-center justify-end gap-1.5", quoteSheet ? "hidden" : "flex")}>
              <div
                role="tablist"
                aria-label="Beside the picture"
                className={clsx("flex-1 rounded-lg border border-line bg-surface-2 p-1", props.tight ? "hidden" : "flex")}
              >
                {SIDE_VIEWS.filter((v) => (v.id !== "quote" || !costsHidden) && (v.id !== "proposal" || !props.sitesOnly)).map((v) => (
                  <button
                    key={v.id}
                    role="tab"
                    aria-selected={shown === v.id}
                    onClick={() => showSide(v.id)}
                    title={v.hint}
                    className={clsx(
                      "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium tabular-nums",
                      shown === v.id ? "bg-surface text-ink shadow-[0_1px_3px_rgba(11,11,12,0.12)]" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {v.label}
                    {v.id === "quote" && net !== null ? <span className="text-ink-2">· {dollars(net)}</span> : null}
                    {v.id === "proposal" && (props.waiting ?? 0) > 0 && (
                      <span
                        className="rounded-full bg-sun-line px-1.5 text-[11px] font-semibold leading-5 text-white"
                        aria-label={`${props.waiting} waiting`}
                      >
                        {props.waiting}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPeek(false)}
                aria-label="Fold it away"
                title="Fold it away"
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className={clsx("space-y-3", shown !== "designer" && "hidden")}>
              <section className="rounded-lg border border-line bg-surface p-3" aria-label="This home">
                <HomeToggles
                  form={quoteNow.form}
                  settled={guideAnswered.includes("home")}
                  onPick={(name, value) => setQuote({ ...quoteNow, form: { ...quoteNow.form, [name]: value } as QuoteFields["form"] })}
                />
                {!props.sitesOnly && (
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event(SOL_TOGGLE))}
                    className="mt-3 flex w-full items-center gap-2 rounded-md border border-line px-3 py-2 text-left text-sm font-medium text-ink hover:border-forest"
                  >
                    <SolIcon className="size-5" />
                    Ask Sol about this design
                  </button>
                )}
              </section>
              {/* What the home already has: counted in the yield, the bill and the battery while this design keeps it. */}
              <ExistingSystemCard
                key={existingRev}
                existing={existingNow}
                out={Boolean(quoteNow.existingOut)}
                dailyKwh={existingDailyKwh}
                seen={Boolean(roofCheckNow && hasSolar(roofCheckNow.things))}
                onChange={(existing) => setExisting(existing)}
                onOut={(out) => setExisting(existingNow, out)}
              />
              {/* The switchboard from a photo: Sol reads it, a rule suggests the upgrade and RCBO, one press puts them on the quote. */}
              <section className="rounded-lg border border-line bg-surface p-3" aria-label="The switchboard">
                <p className="text-sm font-medium text-ink">The switchboard</p>
                <p className="mt-0.5 text-xs text-muted">
                  A photo of the board, cover open: Sol reads its phases, spare spaces and safety switches.
                </p>
                <div className="mt-2">
                  <CaptureButtons
                    onFiles={(files) => files[0] && void readBoard(files[0])}
                    accept="image/jpeg,image/png,image/webp"
                    busy={Boolean(board?.busy)}
                    photoLabel="Photo of the board"
                    fileLabel="Choose a photo"
                    desktopLabel="Read a switchboard photo"
                    size="sm"
                  />
                </div>
                {board?.error && <p className="mt-2 rounded-md bg-warning-soft px-2.5 py-2 text-xs text-warning">{board.error}</p>}
                {board?.advice && (
                  <div className="mt-2 rounded-md bg-surface-2 p-2.5 text-xs text-ink">
                    {/* The two answers first (3 Nov 2026, Martin): which phase, and whether the solar's circuits fit. */}
                    <p className="text-sm font-semibold">{board.advice.phaseLine}</p>
                    <p
                      className={clsx(
                        "mt-1 text-sm font-semibold",
                        board.advice.room === "yes" ? "text-positive" : board.advice.room === "no" ? "text-danger" : "text-sun-ink",
                      )}
                    >
                      {board.advice.roomLine}
                    </p>
                    <ul className="mt-2 space-y-1 border-t border-line pt-2 text-ink-2">
                      {board.advice.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-ink-2">
                      Suggests: switchboard upgrade{" "}
                      <strong>{board.advice.upgrade === null ? "to check" : board.advice.upgrade ? "included" : "left out"}</strong>, RCBO{" "}
                      <strong>{board.advice.rcbo === null ? "to check" : board.advice.rcbo ? "included" : "left out"}</strong>
                      {board.advice.phase ? `, ${board.advice.phase}-phase` : ""}.
                    </p>
                    {!costsHidden &&
                      (board.applied ? (
                        <p className="mt-2 font-medium text-positive">On the quote: change it there like any decision.</p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => applyBoard(board.advice!)}
                          className="mt-2 inline-flex h-8 items-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-ink"
                        >
                          Put this on the quote
                        </button>
                      ))}
                    <p className="mt-2 text-[11px] text-muted">A guide from a photo, not the electrician&apos;s assessment of the board.</p>
                  </div>
                )}
              </section>
              <div data-private>{props.notes}</div>
            </div>
            <div className={clsx(shown !== "quote" && "hidden")}>
              <DesignQuote
                homeSettled={guideAnswered.includes("home")}
                design={`Design ${active + 1} of ${designs.length}${active === primary ? " (primary)" : ""}`}
                onDesign={designs.length > 1 ? (step) => show(everyDesign(), (active + step + designs.length) % designs.length) : undefined}
                spec={spec}
                workspace={props.workspace}
                onWorkspace={props.onWorkspace}
                rates={props.rates}
                value={quoteNow}
                onChange={setQuote}
                onNet={onNet}
                compact={quoteShort}
                wide={shown === "quote" && !quoteShort}
                onCompact={quoteSheet ? undefined : shortQuote}
                homeless
                onProceed={props.sitesOnly ? undefined : () => void toProposal()}
                proceedSaid={proceedSaid}
                lineup={
                  designs.length > 1 ? (
                    <ProposalLineupPicker
                      designs={everyDesign()}
                      primary={primary}
                      lineup={lineup}
                      full={lineupFull}
                      onToggle={setOnProposal}
                      onRecommend={recommend}
                    />
                  ) : undefined
                }
              />
            </div>
            <div className={clsx("space-y-3", shown !== "proposal" && "hidden")}>
              <section className="rounded-lg border border-line bg-surface p-3" aria-label="Proposal">
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Proposal</p>
                <p className="mt-1 text-sm text-ink-2">
                  {props.proposalHref
                    ? "Publish design brings the proposal up to date. Its link stays the same."
                    : "Publish design makes the proposal from the starred design."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {props.proposalHref ? (
                    <Link href={props.proposalHref} className={button}>
                      <FileText className="mr-1.5 size-4" aria-hidden /> View proposal
                    </Link>
                  ) : (
                    <button disabled title="Publish the design first: that makes its proposal" className={button}>
                      <FileText className="mr-1.5 size-4" aria-hidden /> View proposal
                    </button>
                  )}
                </div>
              </section>
              {props.proposal}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The loupe: a magnified circle of the picture round a point, drawn from the picture itself (`<use>`), with a cross
 *  where the finger is. Nothing in it can be pressed. */
function Loupe(props: { artId: string; at: Point; per: number; u: number; left: boolean; top: number }) {
  const SIZE = 132;
  const ZOOM = 2.5;
  const span = (SIZE * props.per) / ZOOM;
  const { x, y } = props.at;
  const arm = (9 * props.u) / ZOOM;
  return (
    <div
      aria-hidden
      className={clsx(
        "pointer-events-none absolute z-40 overflow-hidden rounded-full bg-surface-2 shadow-lift ring-[3px] ring-white",
        props.left ? "left-3" : "right-3",
      )}
      style={{ top: props.top, width: SIZE, height: SIZE }}
    >
      <svg viewBox={`${x - span / 2} ${y - span / 2} ${span} ${span}`} width={SIZE} height={SIZE} className="block">
        <use href={`#${props.artId}`} />
        <g stroke="#FF5A1F" strokeWidth={(1.4 * props.u) / ZOOM} strokeLinecap="round">
          <line x1={x - arm} x2={x + arm} y1={y} y2={y} />
          <line x1={x} x2={x} y1={y - arm} y2={y + arm} />
        </g>
      </svg>
    </div>
  );
}

/**
 * Which of the roof's designs go on the proposal, on the quote above Proceed to proposal (3 Dec 2026, Martin: "I'm also
 * not able to select which design I do and don't want on the proposal": the switches were only in the designs list).
 * The leading design is always on; the others are ticked on or off, and one of those on is recommended.
 */
function ProposalLineupPicker({
  designs,
  primary,
  lineup,
  full,
  onToggle,
  onRecommend,
}: {
  designs: RoofDesign[];
  primary: number;
  lineup: { on: number[]; recommended: number | null };
  full: boolean;
  onToggle: (index: number, on: boolean) => void;
  onRecommend: (index: number) => void;
}) {
  return (
    <div className="mb-3" data-proposal-lineup>
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">On the proposal</p>
      <ul className="mt-1.5 space-y-1">
        {designs.map((d, i) => {
          const sum = designSummary(d);
          const on = lineup.on.includes(i);
          return (
            <li key={i} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5">
              <label className={clsx("flex min-w-0 flex-1 items-center gap-2", i === primary ? "cursor-default" : "cursor-pointer")}>
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-[var(--sun-line)]"
                  checked={on}
                  disabled={i === primary}
                  onChange={(e) => onToggle(i, e.target.checked)}
                  aria-label={`Design ${i + 1} on the proposal`}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-ink">
                    Design {i + 1}
                    {d.label ? <span className="font-normal text-ink-2"> · {d.label}</span> : null}
                  </span>
                  <span className="block truncate text-[11px] tabular-nums text-muted">
                    {sum.kw.toFixed(2)} kW
                    {d.battery ? ` · ${(d.battery.kwh * d.battery.qty).toFixed(1)} kWh battery` : ""}
                    {i === primary ? " · leading, always on" : ""}
                  </span>
                </span>
              </label>
              {on && lineup.on.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRecommend(i)}
                  disabled={lineup.recommended === i}
                  aria-pressed={lineup.recommended === i}
                  title={lineup.recommended === i ? "Recommended to the customer" : "Recommend this one"}
                  className={clsx(
                    "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold",
                    lineup.recommended === i ? "bg-ink text-canvas" : "text-muted ring-1 ring-line hover:text-ink",
                  )}
                >
                  <ThumbsUp className={clsx("size-3", lineup.recommended === i && "fill-current")} aria-hidden />
                  {lineup.recommended === i ? "Recommended" : "Recommend"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {full && <p className="mt-1 text-[11px] text-warning">A proposal holds {MAX_PROPOSAL_OPTIONS} designs at most.</p>}
    </div>
  );
}

/**
 * The photos of the ground round the roof's own, each a whole picture across or down, drawn only once the view reaches
 * them (so a roof that fits costs no more pictures). Kept once loaded, so moving back and forth doesn't ask again.
 */
function AroundPhotos({ view, href }: { view: { x: number; y: number; w: number; h: number }; href: (dx: number, dy: number) => string }) {
  const W = ROOF_IMAGE.width;
  const H = ROOF_IMAGE.height;
  const [seen, setSeen] = useState<string[]>([]);
  const wanted: string[] = [];
  for (const dy of [-1, 0, 1])
    for (const dx of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const x = dx * W;
      const y = dy * H;
      if (view.x < x + W && view.x + view.w > x && view.y < y + H && view.y + view.h > y) wanted.push(`${dx},${dy}`);
    }
  const missing = wanted.filter((k) => !seen.includes(k));
  if (missing.length) setSeen([...seen, ...missing]);
  return (
    <g aria-hidden>
      {seen.map((k) => {
        const [dx, dy] = k.split(",").map(Number);
        return <image key={k} href={href(dx, dy)} x={dx * W} y={dy * H} width={W} height={H} preserveAspectRatio="none" />;
      })}
    </g>
  );
}
