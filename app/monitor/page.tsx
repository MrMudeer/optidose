import type { Metadata } from "next";
import { MonitorClient } from "../monitor-client";

export const metadata: Metadata = { title: "Performance Monitor · OPTIDOSE" };

export default function MonitorPage() {
  return <MonitorClient />;
}
