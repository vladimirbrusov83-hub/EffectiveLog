import Link from "next/link";
import { Header, Page, Panel } from "@/components/ui";
import { ShareApp } from "@/components/share-app";

export default function AboutPage() {
  return (
    <Page>
      <Header back={{ href: "/settings", label: "More" }} title="About" />

      <Panel className="border-accent/40">
        <p className="display text-2xl font-semibold">Your data never leaves this phone.</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          Effective Log has no accounts and no server. The database runs inside your browser and
          saves to this device only. Nobody else can see your training, not even me. The flip
          side: if the phone is lost or its site data is cleared, the log goes with it. That is
          what <Link href="/backup" className="text-accent underline">Backup</Link> is for.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          The only thing sent anywhere is an anonymous count of which screens get opened (Vercel
          Web Analytics: no cookies, no account, nothing from your log).
        </p>
      </Panel>

      <Panel className="mt-3">
        <h2 className="eyebrow">What it does</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-dim">
          A training log built around <span className="text-ink">effective reps</span>, the last
          reps before failure, which drive muscle growth. Rate each set by reps in reserve (RIR)
          and the app counts how many effective reps every muscle got, per workout and per week.
          It records and counts. It never suggests a weight.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          The reference bands are 5 hard sets a week as the floor, 10–16 as the productive range,
          and 20–40 effective reps per muscle per session.
        </p>
      </Panel>

      <Panel className="mt-3">
        <h2 className="eyebrow">License</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-dim">
          © 2026 Vladimir Brusov. Licensed under{" "}
          <a
            href="https://creativecommons.org/licenses/by-nc/4.0/"
            target="_blank"
            rel="noopener license"
            className="text-accent underline"
          >
            Creative Commons Attribution-NonCommercial 4.0
          </a>{" "}
          (CC BY-NC 4.0). You are free to share and adapt it for non-commercial purposes, as long
          as you credit Vladimir Brusov, link to the license, and say if you changed anything.
        </p>
        <p className="mt-2 text-sm text-ink-dim">
          Questions? <Link href="/contact" className="text-accent underline">Contact</Link>.
        </p>
      </Panel>

      <ShareApp className="mt-3" />

      <p className="mt-5 text-center text-[11px] text-ink-faint">
        Effective Log · © 2026 Vladimir Brusov · CC BY-NC 4.0
      </p>
    </Page>
  );
}
