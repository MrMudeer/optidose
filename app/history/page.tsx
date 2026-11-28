import type { Metadata } from "next";
import { HistoryClient } from "./history-client";

export const metadata: Metadata = { title: "Sample history · OPTIDOSE" };

export default function Page() {
  return <HistoryClient />;
}
