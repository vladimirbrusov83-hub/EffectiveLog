"use client";

import { getSettings } from "@/lib/db";
import { useLive } from "@/lib/live";
import { readTheme } from "@/lib/theme";
import { Header, Page } from "@/components/ui";
import { Loading } from "@/components/loading";
import { SettingsForm } from "./form";

export default function SettingsPage() {
  const settings = useLive(getSettings);
  if (!settings) return <Loading />;
  return (
    <Page>
      <Header back={{ href: "/settings", label: "More" }} title="Settings" />
      <SettingsForm settings={settings} theme={readTheme()} />
    </Page>
  );
}
