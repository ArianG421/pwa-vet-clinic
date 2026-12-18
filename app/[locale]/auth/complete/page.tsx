import { Suspense } from "react";
import type { Metadata } from "next";
import { CompleteSignIn } from "@/components/auth/complete-sign-in";
import { PawLoader } from "@/components/paw-loader";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthCompletePage() {
  return (
    <Suspense fallback={<PawLoader />}>
      <CompleteSignIn />
    </Suspense>
  );
}
