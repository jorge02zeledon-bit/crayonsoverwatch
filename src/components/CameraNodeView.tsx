"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import { api } from "@/lib/client-api";
import { BADGE_PREFIX, type CameraNode } from "@/lib/types";

const MP_VERSION = "0.10.35";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite";
const HEARTBEAT_MS = 20_000;

type Box = { x: number; y: number; w: number; h: number; score: number };

/**
 * Turns this device into a camera node. Everything runs in the browser:
 * MediaPipe counts people, jsQR reads badge codes. Only the count and the
 * badge codes are posted to the site.
 */
export default function CameraNodeView({ cam }: { cam: CameraNode }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const workRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Starting camera…");
  const [detector, setDetector] = useState<"loading" | "gpu" | "cpu" | "none">("loading");
  const [count, setCount] = useState(0);
  const [lastBadge, setLastBadge] = useState<string | null>(null);
  const [sent, setSent] = useState(0);
  const [running, setRunning] = useState(true);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const video = videoRef.current!;
    const overlay = overlayRef.current!;
    const work = workRef.current!;
    const octx = overlay.getContext("2d")!;
    const wctx = work.getContext("2d", { willReadFrequently: true })!;
    const history: number[] = [];
    let smoothed = -1;
    let lastDetect = 0;
    let lastQr = 0;
    let lastPost = 0;
    let pendingBadges = new Map<string, number>();
    const recentBadges = new Map<string, number>();
    let objectDetector: { detectForVideo: (v: HTMLVideoElement, t: number) => { detections: { boundingBox?: { originX: number; originY: number; width: number; height: number }; categories: { score: number; categoryName: string }[] }[] } } | null = null;
    let detectorName = "none";

    async function post(force: boolean) {
      const now = Date.now();
      const due = force || now - lastPost > HEARTBEAT_MS;
      if (!due) return;
      lastPost = now;
      const badges = [...pendingBadges].map(([badge, at]) => ({ badge, at }));
      pendingBadges = new Map();
      try {
        await api.postLive({ cameraId: cam.id, count: Math.max(0, smoothed), detector: detectorName, badges });
        setSent((n) => n + 1);
        setErr(null);
      } catch (e) {
        setErr((e as Error).message);
      }
    }

    async function loadDetector() {
      try {
        const mp = await import("@mediapipe/tasks-vision");
        const vision = await mp.FilesetResolver.forVisionTasks(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`);
        const make = (delegate: "GPU" | "CPU") =>
          mp.ObjectDetector.createFromOptions(vision, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate },
            runningMode: "VIDEO",
            scoreThreshold: 0.4,
            categoryAllowlist: ["person"],
            maxResults: 40,
          });
        try {
          objectDetector = await make("GPU");
          detectorName = "mediapipe-gpu";
          setDetector("gpu");
        } catch {
          objectDetector = await make("CPU");
          detectorName = "mediapipe-cpu";
          setDetector("cpu");
        }
      } catch (e) {
        setDetector("none");
        detectorName = "none";
        setErr(`Person detector failed to load (${(e as Error).message}). Badge scanning still works.`);
      }
    }

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        video.srcObject = stream;
        await video.play();
        setStatus("Watching");
        try {
          wakeLock = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null;
        } catch {
          /* wake lock is optional */
        }
        loadDetector();
        tick();
      } catch {
        setStatus("Camera unavailable");
        setErr("Allow camera access for this site, then reload.");
      }
    }

    function drawBoxes(boxes: Box[], w: number, h: number) {
      overlay.width = w;
      overlay.height = h;
      octx.clearRect(0, 0, w, h);
      octx.lineWidth = 4;
      octx.strokeStyle = cam.color;
      octx.font = "bold 20px Fredoka, system-ui";
      octx.fillStyle = cam.color;
      for (const b of boxes) {
        octx.strokeRect(b.x, b.y, b.w, b.h);
        octx.fillText(`person ${(b.score * 100) | 0}%`, b.x + 6, b.y + 24);
      }
    }

    function tick() {
      if (stopped) return;
      const t = performance.now();
      if (video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (objectDetector && t - lastDetect > 180) {
          lastDetect = t;
          try {
            const res = objectDetector.detectForVideo(video, t);
            const boxes: Box[] = res.detections
              .filter((d) => d.boundingBox && d.categories[0])
              .map((d) => ({ x: d.boundingBox!.originX, y: d.boundingBox!.originY, w: d.boundingBox!.width, h: d.boundingBox!.height, score: d.categories[0].score }));
            drawBoxes(boxes, w, h);
            history.push(boxes.length);
            if (history.length > 8) history.shift();
            const sorted = [...history].sort((a, b) => a - b);
            const median = sorted[Math.floor(sorted.length / 2)];
            if (median !== smoothed) {
              smoothed = median;
              setCount(median);
              post(true);
            }
          } catch {
            /* skip this frame */
          }
        }
        if (t - lastQr > 300) {
          lastQr = t;
          const scale = Math.min(1, 800 / w);
          work.width = Math.round(w * scale);
          work.height = Math.round(h * scale);
          wctx.drawImage(video, 0, 0, work.width, work.height);
          const img = wctx.getImageData(0, 0, work.width, work.height);
          const code = jsQR(img.data, work.width, work.height, { inversionAttempts: "dontInvert" });
          if (code?.data?.startsWith(BADGE_PREFIX)) {
            const badge = code.data.slice(BADGE_PREFIX.length).trim().toUpperCase();
            const now = Date.now();
            if (badge && now - (recentBadges.get(badge) || 0) > 10_000) {
              recentBadges.set(badge, now);
              pendingBadges.set(badge, now);
              setLastBadge(badge);
              if (navigator.vibrate) navigator.vibrate(60);
              post(true);
            }
          }
        }
        if (smoothed < 0 && detectorName === "none" && detector !== "loading") smoothed = 0;
        post(false);
      }
      raf = requestAnimationFrame(tick);
    }

    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((x) => x.stop());
      wakeLock?.release().catch(() => {});
      (objectDetector as { close?: () => void } | null)?.close?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, facing, cam.id]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">Camera node</p>
          <h1 className="font-display text-3xl font-bold" style={{ color: cam.color }}>📷 {cam.name}</h1>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}>🔄 Flip</button>
          <button className={`btn btn-sm ${running ? "btn-red" : "btn-green"}`} onClick={() => setRunning((r) => !r)}>{running ? "⏸ Pause" : "▶ Resume"}</button>
          <Link href="/camera" className="btn btn-ghost btn-sm">All cameras</Link>
        </div>
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl border-4 bg-black" style={{ borderColor: cam.color }}>
        <video ref={videoRef} className="block aspect-video w-full object-cover" muted playsInline />
        <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full" />
        <canvas ref={workRef} className="hidden" />
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="chip bg-night text-white">{status}</span>
          <span className="chip bg-white/90 text-ink">{detector === "loading" ? "loading detector…" : detector === "none" ? "no detector" : `detector: ${detector}`}</span>
        </div>
        <div className="absolute bottom-3 left-3 rounded-2xl bg-night/85 px-4 py-2 text-white">
          <span className="font-display text-4xl font-bold">{count}</span>
          <span className="ml-2 text-sm text-white/70">people in view</span>
        </div>
      </div>

      {err && <p className="mt-3 rounded-xl bg-crayon-red/10 p-3 text-sm text-crayon-red">{err}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs font-bold uppercase text-ink-soft">Last badge</p>
          <p className="mt-1 font-display text-2xl font-bold">{lastBadge ?? "—"}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-bold uppercase text-ink-soft">Updates sent</p>
          <p className="mt-1 font-display text-2xl font-bold">{sent}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-bold uppercase text-ink-soft">Zone</p>
          <p className="mt-1 text-sm">radius {cam.zone.radius} m · fov {cam.fov}°</p>
        </div>
      </div>

      <div className="card mt-4 p-5 text-sm text-ink-soft">
        <p className="font-display text-lg font-bold text-ink">Mounting tips</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Prop the device so it looks across the zone at about chest height, plugged into power. The screen stays awake while this page is open.</li>
          <li>Kids are identified only when their badge QR is facing the camera from within about 2 m. Mount a node at each doorway for the best reads.</li>
          <li>Video never leaves this device. Only the people count and badge codes are sent, at most every few seconds.</li>
        </ul>
      </div>
    </div>
  );
}
