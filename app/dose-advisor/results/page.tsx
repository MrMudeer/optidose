import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultsClient } from "./results-client";

export const metadata: Metadata = { title: "Dose prediction · OPTIDOSE" };

export default function Page() {
  return (
    <Suspense>
      <ResultsClient />
    </Suspense>
  );
}
