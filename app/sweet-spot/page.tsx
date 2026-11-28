import type { Metadata } from "next";
import { Suspense } from "react";
import { SweetSpotClient } from "./sweet-spot-client";

export const metadata: Metadata = { title: "Sweet Spot · OPTIDOSE" };

export default function Page() {
  return (
    <Suspense>
      <SweetSpotClient />
    </Suspense>
  );
}
