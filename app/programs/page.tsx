"use client";

import { getPrograms } from "@/lib/db";
import { useLive } from "@/lib/live";
import { Loading } from "@/components/loading";
import { ButtonLink, Empty, Header, Page } from "@/components/ui";
import { ProgramList } from "./list";

export default function ProgramsPage() {
  const programs = useLive(getPrograms);
  if (!programs) return <Loading />;

  return (
    <Page>
      <Header
        title="Programs"
        action={<ButtonLink href="/programs/new" variant="primary">New</ButtonLink>}
      />

      {programs.length === 0 ? (
        <Empty>No programs yet.</Empty>
      ) : (
        <ProgramList programs={programs} />
      )}

      <p className="mt-4 text-xs text-ink-faint">
        Drag by the handle to reorder. Swipe your own programs left to delete them;
        presets can only be hidden, and the ★ pinned program cannot be deleted. It is
        always the first card on the home screen.
      </p>
    </Page>
  );
}
