import type { Metadata } from "next";
import { CostClient } from "./cost-client";

export const metadata: Metadata = { title: "Cost Intelligence · OPTIDOSE" };

export default function Page() {
  return <CostClient />;
}
