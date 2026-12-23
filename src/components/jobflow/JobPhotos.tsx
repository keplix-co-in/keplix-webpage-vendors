"use client";
import { useT } from "@/lib/i18n";
import { errorText } from "@/lib/serverText";
import { useEffect, useRef, useState } from "react";
import { Ico, ICON, shrink } from "@/components/steps";

export const JOB_PHOTO_LIMIT = 10;
const BTN = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold disabled:cursor-default disabled:opacity-50";
const DARK = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1f1b16] px-4 text-sm font-semibold text-white disabled:opacity-50";

/**
 * Take several photos in a row (or upload them), keep them in a tray, then save them together.
 * A job holds at most 10 of these; the server checks the same limit.
 */
export function JobPhotos({ saved, onSave }: { saved: number; onSave: (dataUrl: string) => Promise<unknown> }) {
  const tr = useT();
  const [tray, setTray] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const room = Math.max(0, JOB_PHOTO_LIMIT - saved - tray.length);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setOpen(false); };
  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { if (open && video.current) { video.current.srcObject = stream.current; void video.current.play().catch(() => {}); } }, [open]);

  const openCamera = async () => {
    setError("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      setOpen(true);
    } catch {
      // no permission or no in-page camera: fall back to the phone's own camera app
      native.current?.click();
    }
  };
  const shoot = () => {
    const v = video.current;
    if (!v?.videoWidth || !room) return;
    const r = Math.min(1, 360 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * r); c.height = Math.round(v.videoHeight * r);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    const shot = c.toDataURL("image/jpeg", 0.6);
    setTray((t) => [...t, shot]);
    if (room === 1) stop();
  };
  const addFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    setError(list.length > room ? tr("Only {a} photos per job. The extra ones were left out.", { a: JOB_PHOTO_LIMIT }) : "");
    const shots = await Promise.all(list.slice(0, room).map((f) => shrink(f)));
    setTray((t) => [...t, ...shots]);
  };
  const save = async () => {
    setBusy(true); setError("");
    // one at a time, and each saved photo leaves the tray, so a retry never saves it twice
    for (const shot of tray) {
      try { await onSave(shot); } catch (e) { setError(e instanceof Error ? errorText(tr, e) : tr("Could not save the photo")); break; }
      setTray((t) => t.filter((x) => x !== shot));
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <input ref={upload} type="file" accept="image/*" multiple hidden aria-label={tr("Upload photos")} onChange={(e) => { void addFiles(e.target.files).finally(() => { e.target.value = ""; }); }} />
      <input ref={native} type="file" accept="image/*" capture="environment" hidden aria-label={tr("Camera")} onChange={(e) => { void addFiles(e.target.files).finally(() => { e.target.value = ""; }); }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={DARK} disabled={!room || busy} onClick={() => void openCamera()}><Ico d={ICON.camera} s={20} />{tr("Open camera")}</button>
        <button type="button" className={BTN} disabled={!room || busy} onClick={() => upload.current?.click()}><Ico d={ICON.plus} s={20} />{tr("Upload photos")}</button>
        <span className="text-[13px] text-muted">{tr("{a} of {b}", { a: saved + tray.length, b: JOB_PHOTO_LIMIT })}</span>
      </div>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={tr("Camera")} className="fixed inset-0 z-50 flex flex-col bg-black">
          <video ref={video} playsInline muted className="min-h-0 flex-1 object-contain" />
          <div className="flex items-center justify-between gap-3 p-4">
            <span className="min-w-16 text-sm font-semibold text-white">{tr("{a} of {b}", { a: saved + tray.length, b: JOB_PHOTO_LIMIT })}</span>
            <button type="button" aria-label={tr("Take photo")} onClick={shoot} className="size-18 cursor-pointer rounded-full border-4 border-white/60 bg-white" />
            <button type="button" onClick={stop} className="min-h-11 min-w-16 cursor-pointer rounded-xl bg-white px-4 text-sm font-semibold">{tr("Done")}</button>
          </div>
        </div>
      )}
      {tray.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-line p-3">
          <div className="flex flex-wrap gap-2">
            {tray.map((shot, i) => (
              <span key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot} alt={tr("New photo {a}", { a: i + 1 })} className="h-20 w-24 rounded-lg border border-line object-cover" />
                <button type="button" aria-label={tr("Remove new photo {a}", { a: i + 1 })} disabled={busy} onClick={() => setTray((t) => t.filter((_, k) => k !== i))} className="kx-x absolute -right-1.5 -top-1.5 size-7 cursor-pointer rounded-full bg-[#1f1b16] text-white">×</button>
              </span>
            ))}
          </div>
          <div><button type="button" className={DARK} disabled={busy} onClick={() => void save()}>{busy ? tr("Saving…") : (tray.length > 1 ? tr("Save {a} photos", { a: tray.length }) : tr("Save 1 photo"))}</button></div>
        </div>
      )}
      {error && <p role="alert" className="m-0 text-[13px] font-semibold text-bad">{error}</p>}
    </div>
  );
}
