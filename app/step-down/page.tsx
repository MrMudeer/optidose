import type { Metadata } from "next";
import { Suspense } from "react";
import { StepDownClient } from "./step-down-client";

export const metadata: Metadata = { title: "Step-Down Plan · OPTIDOSE" };

export default function Page() {
  return (
    <Suspense>
      <StepDownClient />
    </Suspense>
  );
}
