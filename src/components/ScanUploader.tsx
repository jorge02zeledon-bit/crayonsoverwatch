"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import { api } from "@/lib/client-api";
import type { ModelInfo } from "@/lib/types";

const ACCEPT = ".glb,.gltf,model/gltf-binary,model/gltf+json";

export default function ScanUploader() {
  const [model, setModel] = useState<ModelInfo | null | undefined>(undefined);
  const [folder, setFolder] = useState<string | null>(null);
  const [blobReady, setBlobReady] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.config().then((c) => setModel(c.model)).catch((e) => setErr((e as Error).message));
    fetch("/api/model/upload", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { folder?: string; configured?: boolean }) => {
        setFolder(d.folder ?? null);
        setBlobReady(Boolean(d.configured));
      })
      .catch(() => {});
  }, []);

  async function onFile(file: File) {
    setErr(null);
    setMsg(null);
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setErr("Please export the scan as a .glb (preferred) or .gltf file. USDZ and OBJ are not supported by the viewer.");
      return;
    }
    if (!folder) {
      setErr("Upload folder not ready yet, try again in a second.");
      return;
    }
    setProgress(0);
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await upload(`${folder}/${safe}`, file, {
        access: "public",
        handleUploadUrl: "/api/model/upload",
        contentType: file.name.toLowerCase().endsWith(".glb") ? "model/gltf-binary" : "model/gltf+json",
        onUploadProgress: (p) => setProgress(p.percentage),
      });
      const info: ModelInfo = { url: blob.url, name: file.name, size: file.size, uploadedAt: new Date().toISOString(), scale: 1, rotationY: 0, offset: [0, 0, 0] };
      const c = await api.saveConfig({ model: info });
      setModel(c.model);
      setMsg("Scan uploaded. Open the 3D school to see it and fine-tune its rotation.");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeModel() {
    if (!confirm("Remove the current scan? The 3D school goes back to the demo building.")) return;
    try {
      const c = await api.saveConfig({ model: null });
      setModel(c.model);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="card p-6">
      <h2 className="font-display text-2xl font-bold">Upload the scan</h2>
      {!blobReady && <p className="mt-2 rounded-xl bg-crayon-red/10 p-3 text-sm text-crayon-red">Blob storage is not connected to this deployment, so uploads are disabled.</p>}
      {model === undefined ? (
        <p className="mt-2 text-sm text-ink-soft">Checking for a current scan…</p>
      ) : model ? (
        <div className="mt-3 rounded-xl border-2 border-crayon-green/40 bg-crayon-green/10 p-4 text-sm">
          <p className="font-bold">✅ Current scan: {model.name}</p>
          <p className="text-ink-soft">{(model.size / 1_048_576).toFixed(1)} MB · uploaded {new Date(model.uploadedAt).toLocaleString()}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/overwatch" className="btn btn-green btn-sm">🎮 View in 3D</Link>
            <button className="btn btn-ghost btn-sm" onClick={removeModel}>Remove scan</button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">No scan yet. The 3D school shows a demo building until one is uploaded.</p>
      )}

      <label className={`mt-5 block cursor-pointer rounded-2xl border-4 border-dashed p-8 text-center transition ${progress === null ? "border-line hover:border-crayon-blue" : "border-crayon-blue"}`}>
        <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" disabled={progress !== null || !blobReady} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        {progress === null ? (
          <>
            <div className="text-4xl">📦</div>
            <p className="mt-2 font-display text-lg font-bold">Tap to choose the .glb export</p>
            <p className="text-sm text-ink-soft">Big files are fine. Uploads go straight to storage; a 300 MB scan takes a few minutes on Wi-Fi.</p>
          </>
        ) : (
          <>
            <p className="font-display text-lg font-bold">Uploading… {progress.toFixed(0)}%</p>
            <div className="mx-auto mt-3 h-3 max-w-md overflow-hidden rounded-full bg-paper-2">
              <div className="h-full bg-crayon-blue transition-all" style={{ width: `${progress}%` }} />
            </div>
          </>
        )}
      </label>
      {msg && <p className="mt-3 rounded-xl bg-crayon-green/10 p-3 text-sm text-crayon-green">{msg}</p>}
      {err && <p className="mt-3 rounded-xl bg-crayon-red/10 p-3 text-sm text-crayon-red">{err}</p>}
    </div>
  );
}
