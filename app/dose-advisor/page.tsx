import type { Metadata } from "next";
import { Suspense } from "react";
import { AdvisorFormClient } from "./advisor-form-client";

export const metadata: Metadata = { title: "Dose Advisor · OPTIDOSE" };

export default function Page() {
  return (
    <Suspense>
      <AdvisorFormClient />
    </Suspense>
  );
}
