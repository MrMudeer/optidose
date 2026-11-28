import type { Metadata } from "next";
import { Suspense } from "react";
import { QuickCheckClient } from "./quick-check-client";

export const metadata: Metadata = { title: "Dose Advisor · OPTIDOSE" };

export default function Page() {
  return (
    <Suspense>
      <QuickCheckClient />
    </Suspense>
  );
}
