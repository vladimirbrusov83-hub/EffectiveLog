"use client";

import { getMuscleTargets } from "@/lib/db";
import { useLive } from "@/lib/live";
import { Header, Page } from "@/components/ui";
import { Loading } from "@/components/loading";
import { TargetsForm } from "./form";

export default function TargetsPage() {
  const targets = useLive(getMuscleTargets);
  if (!targets) return <Loading />;
  return (
    <Page>
      <Header
        back={{ href: "/settings", label: "More" }}
        title="Targets"
        subtitle="Your own effective reps per muscle"
      />
      <TargetsForm targets={targets} />
    </Page>
  );
}
