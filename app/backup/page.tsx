"use client";

import { useRef, useState } from "react";
import {
  type Backup, type BackupSummary, backupFileName, exportBackup, markBackedUp, parseBackup,
  restoreBackup, summarize,
} from "@/lib/backup";
import { go, refresh, useLive } from "@/lib/live";
import { Button, Header, Page, Panel } from "@/components/ui";
import { BackupAge } from "@/components/backup";

/**
 * Export saves the whole log as one file; Import puts a file back. Export goes
 * through the share sheet where there is one (iPhone: Save to Files, iCloud
 * Drive, AirDrop, Mail) and downloads otherwise.
 */
export default function BackupPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<{ backup: Backup; summary: BackupSummary } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // The file is built ahead of the tap. iOS only opens the share sheet straight
  // from a tap; awaiting the export first loses the gesture and share() throws
  // NotAllowedError. Rebuilt after every refresh(), so it is always current.
  const prepared = useLive(async () => {
    const name = backupFileName();
    const json = JSON.stringify(await exportBackup());
    return { name, json, file: new File([json], name, { type: "application/json" }) };
  });
  const [retry, setRetry] = useState(false);

  async function saved(name: string) {
    await markBackedUp();
    refresh();
    setRetry(false);
    setMessage({ ok: true, text: `Saved ${name}. Keep it somewhere other than this phone.` });
  }

  function download(name: string, json: string) {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  function doExport() {
    if (!prepared) return;
    const { name, json, file } = prepared;
    setMessage(null);
    if (navigator.canShare?.({ files: [file] })) {
      // Nothing awaited before this call — see `prepared`.
      navigator.share({ files: [file], title: name }).then(
        () => saved(name),
        (err: Error) => {
          if (err?.name === "AbortError") return; // closed the sheet: nothing saved
          if (err?.name === "NotAllowedError") { setRetry(true); return; }
          setMessage({ ok: false, text: `Export failed: ${err?.message ?? err}` });
        },
      );
      return;
    }
    download(name, json);
    void saved(name);
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    try {
      const backup = parseBackup(await file.text());
      setPending({ backup, summary: summarize(backup) });
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function doRestore() {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending.backup);
      setPending(null);
      refresh();
      go("/");
    } catch (err) {
      setMessage({ ok: false, text: `Restore failed, nothing was changed: ${(err as Error)?.message ?? err}` });
      setBusy(false);
    }
  }

  return (
    <Page>
      <Header back={{ href: "/settings", label: "More" }} title="Backup" subtitle={<BackupAge />} />

      <Panel>
        <h2 className="eyebrow">Your log lives on this phone</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-dim">
          Nothing is sent anywhere, so there is no copy on a server to fall back on. A backup
          file is how you keep your history safe, move it to a new phone, or bring it into the
          home-screen app from a browser tab.
        </p>
        <Button variant="primary" className="mt-4 w-full" disabled={busy || !prepared} onClick={doExport}>
          {retry ? "Tap again to save" : "Export backup"}
        </Button>
        <p className="mt-2 text-[11px] text-ink-faint">
          One file with every workout, set, program, exercise and bodyweight entry. On iPhone,
          choose <span className="text-ink-dim">Save to Files</span> and put it in iCloud Drive.
        </p>
      </Panel>

      <Panel className="mt-3">
        <h2 className="eyebrow">Restore from a file</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-dim">
          Restoring <span className="text-ink">replaces everything</span> on this phone with what
          is in the file. You see what the file holds before anything changes.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <Button className="mt-4 w-full" disabled={busy} onClick={() => fileInput.current?.click()}>
          Choose backup file…
        </Button>
      </Panel>

      {message && (
        <p
          role="status"
          className={`mt-3 rounded-xl border px-3 py-2 text-sm ${
            message.ok ? "border-good/40 text-good" : "border-bad/40 text-bad"
          }`}
        >
          {message.text}
        </p>
      )}

      {pending && (
        <Confirm
          summary={pending.summary}
          busy={busy}
          onCancel={() => setPending(null)}
          onConfirm={doRestore}
        />
      )}
    </Page>
  );
}

function fmt(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "–";
}

function Confirm({
  summary, busy, onCancel, onConfirm,
}: { summary: BackupSummary; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  const rows: [string, string | number][] = [
    ["Workouts", summary.sessions],
    ["Sets logged", summary.sets],
    ["Programs", summary.programs],
    ["Exercises", summary.exercises],
    ["Bodyweight entries", summary.bodyweight],
    ["First workout", fmt(summary.firstWorkout)],
    ["Last workout", fmt(summary.lastWorkout)],
    ["File made", fmt(summary.exportedAt)],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal
        aria-label="Restore this backup?"
        className="w-full max-w-md rounded-2xl border border-line bg-panel p-4"
        style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <h2 className="display text-2xl font-semibold">Restore this backup?</h2>
        <dl className="tnum mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-dim">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-bad">
          Everything logged on this phone now is replaced by this file. Export first if you
          want to keep it.
        </p>
        <div className="mt-4 flex gap-2">
          <Button className="flex-1" disabled={busy} onClick={onCancel}>Cancel</Button>
          <Button variant="danger" className="flex-1" disabled={busy} onClick={onConfirm}>
            {busy ? "Restoring…" : "Replace & restore"}
          </Button>
        </div>
      </div>
    </div>
  );
}
