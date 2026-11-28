import type { Metadata } from "next";
import { NewAnalysisClient } from "./new-analysis-client";

export const metadata: Metadata = { title: "New analysis · Dose Advisor · OPTIDOSE" };

export default function Page() {
  return <NewAnalysisClient />;
}
