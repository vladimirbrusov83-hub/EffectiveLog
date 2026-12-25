import { Header, Page, Panel } from "@/components/ui";

/**
 * Every feature shipped, newest first, in the words a lifter would use.
 * Add a new entry at the top when something ships. The one-time card on
 * Today (`components/whats-new.tsx`) is separate and only lists the latest batch.
 */
const RELEASES: { date: string; items: string[] }[] = [
  {
    date: "Dec 24, 2026",
    items: [
      "Resume workout: the whole day comes back, not only the lifts you did. Do half in the morning, finish, and resume in the evening with the rest of the plan waiting.",
    ],
  },
  {
    date: "Dec 12, 2026",
    items: [
      "Rest timer: the time you tap now sticks. Every set after it starts the timer on that time until you tap another one.",
      "Gym screen: a + ½ muscle button under the lift name sets the muscles it also works, right in the middle of a workout. Each set counts as half a set for them, and past workouts count it too.",
    ],
  },
  {
    date: "Nov 21, 2026",
    items: [
      "Resume a finished workout: open it from History and tap Resume workout to add exercises or more sets. It keeps its date, and the clock carries on from the time you already had.",
    ],
  },
  {
    date: "Nov 18, 2026",
    items: [
      "Finished workout: Effective reps, Volume and Duration show last week's numbers under today's, with the change. Last week is the last time you did the same program day.",
      "Gym screen: swipe a set left to delete it. Tapping a set still opens it.",
    ],
  },
  {
    date: "Nov 7, 2026",
    items: [
      "Gym screen ⋯ panel: new Last week and This week tabs, so you can see how a muscle is adding up across the week while you train.",
      "Swiping the panel follows your finger.",
    ],
  },
  {
    date: "Nov 6, 2026",
    items: [
      "Switching weeks or tabs keeps each muscle in the same place; numbers roll and bars glide to the new value.",
      "Swipes wrap around, so the week switch and the ⋯ panel never hit an end.",
    ],
  },
  {
    date: "Oct 31, 2026",
    items: [
      "Today: a Sess/time box shows your sessions and training time, this week and last.",
      "Today: swipe the effective reps per muscle box to see last week.",
      "Stats: By week has Intensity, your sets per minute.",
      "Stats: Days & time trained now counts sessions too.",
    ],
  },
  {
    date: "Oct 27, 2026",
    items: [
      "Today: effective reps, sessions and volume for the training week, counted from Monday.",
      "Today: effective reps and volume in their own boxes, this week over last week.",
    ],
  },
  {
    date: "Oct 25, 2026",
    items: [
      "Today: the 7-day drawer leads with effective reps, coloured against your weekly targets.",
      "Stats: the weekly chart switches between Eff reps, Sets and Volume, and starts at your first logged week.",
    ],
  },
  {
    date: "Oct 23, 2026",
    items: [
      "Your own targets: set weekly effective reps per muscle in More → Targets.",
      "New muscle group: Obliques.",
    ],
  },
  {
    date: "Oct 20, 2026",
    items: ["New muscle groups: Traps and Spinal erectors."],
  },
];

export default function WhatsNewPage() {
  return (
    <Page>
      <Header back={{ href: "/settings", label: "More" }} title="What's new" />
      <div className="space-y-3">
        {RELEASES.map((r, i) => (
          <Panel key={r.date} className={i < 4 ? `rise rise-${i}` : ""}>
            <h2 className={`eyebrow ${i === 0 ? "text-accent" : ""}`}>{r.date}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-snug text-ink-dim marker:text-accent">
              {r.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </Panel>
        ))}
      </div>
    </Page>
  );
}
