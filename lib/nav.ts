export type NavItem = {
  href: string;
  short: string;
  title: string;
  purpose: string;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dose-advisor",
    short: "Dose Advisor",
    title: "Dose Advisor",
    purpose: "Pump rate and crude flow in → actual dose (ppm), status, yearly chemical cost and quality vs spec out.",
  },
  {
    href: "/sweet-spot",
    short: "Sweet Spot",
    title: "Sweet-Spot Finder + Step-Down Plan",
    purpose: "Dose vs lab-result history in → lowest dose that safely meets spec, yearly saving and a step-down test plan out.",
  },
  {
    href: "/vendors",
    short: "Vendors",
    title: "Vendor Comparison",
    purpose: "Bottle tests for several products in → cost per 1,000 bbl treated to spec, ranking and best product + dose out.",
  },
  {
    href: "/lab-reader",
    short: "Lab Reader (AI)",
    title: "AI Lab Sheet Reader",
    purpose: "Photo of a lab sheet in → structured, editable results with confidence out, ready for Dose Check.",
  },
];
