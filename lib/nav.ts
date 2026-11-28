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
    href: "/vendors",
    short: "Vendors",
    title: "Vendor Comparison",
    purpose: "Bottle tests for several products in → cost per 1,000 bbl treated to spec, ranking and best product + dose out.",
  },

];
