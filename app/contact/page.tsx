import { Header, Page, Panel } from "@/components/ui";

const EMAIL = "vladimirbrusov83@gmail.com";

export default function ContactPage() {
  return (
    <Page>
      <Header back={{ href: "/settings", label: "More" }} title="Contact" />

      <Panel>
        <p className="eyebrow">Made by</p>
        <p className="display mt-1 text-3xl font-semibold">Vladimir Brusov</p>
        <p className="mt-1 text-sm text-ink-dim">Strength coach</p>
        <a
          href={`mailto:${EMAIL}?subject=${encodeURIComponent("Effective Log")}`}
          className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-accent px-4
                     text-sm font-semibold text-black"
        >
          Email me
        </a>
        <p className="tnum mt-2 select-all break-all text-center text-sm text-ink-dim">{EMAIL}</p>
      </Panel>

      <Panel className="mt-3">
        <h2 className="eyebrow">Worth writing about</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-dim marker:text-accent">
          <li>Something broke, or a number looks wrong</li>
          <li>A lift or muscle group you want in the library</li>
          <li>Questions about effective reps or RIR</li>
          <li>An idea that would make your training log better</li>
        </ul>
        <p className="mt-3 text-[11px] leading-snug text-ink-faint">
          I cannot see your log — it never leaves your phone. If a bug report needs your data,
          export a backup and attach the file yourself.
        </p>
      </Panel>
    </Page>
  );
}
