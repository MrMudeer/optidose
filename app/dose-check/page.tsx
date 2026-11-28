import type { Metadata } from "next";
import { DoseCheckClient } from "./dose-check-client";

export const metadata: Metadata = { title: "Dose Check · OPTIDOSE" };

export default function Page() {
  return <DoseCheckClient />;
}
