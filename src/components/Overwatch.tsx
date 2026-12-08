"use client";

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Sky, ContactShadows } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import DemoSchool from "./three/DemoSchool";
import SchoolModel from "./three/SchoolModel";
import CameraMarker from "./three/CameraMarker";
import KidAvatar from "./three/KidAvatar";
import WalkControls, { type MoveInput } from "./three/WalkControls";
import { api, timeAgo } from "@/lib/client-api";
import { hashString, shortId } from "@/lib/ids";
import { CRAYON_COLORS, emptyConfig, emptyLive, emptyRoster, type CameraNode, type Kid, type LiveState, type OverwatchConfig, type Roster, type Vec3 } from "@/lib/types";

type Mode = "orbit" | "walk";
type Tool = "select" | "place" | "move-cam" | "move-zone";

function kidSpot(kid: Kid, cam: CameraNode): Vec3 {
  const a = hashString(kid.id) * Math.PI * 2;
  const r = cam.zone.radius * 0.75 * Math.sqrt(hashString(kid.id + "r"));
  return [cam.zone.center[0] + Math.cos(a) * r, cam.zone.center[1], cam.zone.center[2] + Math.sin(a) * r];
}

class ModelBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode; onError?: (e: Error) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error) {
    this.props.onError?.(e);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function Overwatch() {
  const [config, setConfig] = useState<OverwatchConfig>(emptyConfig());
  const [roster, setRoster] = useState<Roster>(emptyRoster());
  const [live, setLive] = useState<LiveState>(emptyLive());
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("orbit");
  const [editing, setEditing] = useState(false);
  const [tool, setTool] = useState<Tool>("select");
  const [selectedCam, setSelectedCam] = useState<string | null>(null);
  const [selectedKid, setSelectedKid] = useState<string | null>(null);
  const [panel, setPanel] = useState<"kids" | "cameras" | "model">("kids");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [now, setNow] = useState(0);
  const input = useRef<MoveInput>({ forward: 0, right: 0, run: false });
  const orbit = useRef<OrbitControlsImpl | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);

  const refreshStatic = useCallback(async () => {
    try {
      const [c, r] = await Promise.all([api.config(), api.roster()]);
      setConfig(c);
      setRoster(r);
      setDirty(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(refreshStatic, 0);
    return () => clearTimeout(t);
  }, [refreshStatic]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const l = await api.live();
        if (!stop) setLive(l);
      } catch {
        /* keep the last state */
      }
    };
    const t = setTimeout(() => { setNow(Date.now()); tick(); }, 0);
    const id = setInterval(tick, 3000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stop = true;
      clearTimeout(t);
      clearInterval(id);
      clearInterval(clock);
    };
  }, []);

  const camById = useMemo(() => new Map(config.cameras.map((c) => [c.id, c])), [config.cameras]);
  const placed = useMemo(() => {
    const out: { kid: Kid; cam: CameraNode; at: number; via: string; pos: Vec3 }[] = [];
    for (const kid of roster.kids) {
      const s = live.kids[kid.id];
      if (!s) continue;
      const cam = camById.get(s.cameraId);
      if (!cam) continue;
      out.push({ kid, cam, at: s.at, via: s.via, pos: kidSpot(kid, cam) });
    }
    return out;
  }, [roster.kids, live.kids, camById]);
  const unseen = roster.kids.filter((k) => !live.kids[k.id] || !camById.get(live.kids[k.id].cameraId));

  function updateCamera(id: string, patch: Partial<CameraNode>) {
    setConfig((c) => ({ ...c, cameras: c.cameras.map((cam) => (cam.id === id ? { ...cam, ...patch } : cam)) }));
    setDirty(true);
  }

  function onSceneClick(e: ThreeEvent<MouseEvent>) {
    // The group receives one event per mesh under the pointer; keep only the nearest hit.
    e.stopPropagation();
    if (!editing || tool === "select" || e.delta > 6) return;
    const p = e.point;
    if (tool === "place") {
      const color = CRAYON_COLORS[config.cameras.length % CRAYON_COLORS.length];
      const cam: CameraNode = {
        id: shortId("cam-"),
        name: `Camera ${config.cameras.length + 1}`,
        position: [p.x + 1.5, p.y + 2.6, p.z + 1.5],
        lookAt: [p.x, p.y, p.z],
        fov: 80,
        color,
        zone: { center: [p.x, p.y, p.z], radius: 4 },
      };
      setConfig((c) => ({ ...c, cameras: [...c.cameras, cam] }));
      setSelectedCam(cam.id);
      setTool("select");
      setDirty(true);
      setPanel("cameras");
    } else if (selectedCam) {
      const cam = camById.get(selectedCam);
      if (!cam) return;
      if (tool === "move-cam") updateCamera(selectedCam, { position: [p.x, Math.max(p.y + 0.3, cam.position[1]), p.z] });
      if (tool === "move-zone") updateCamera(selectedCam, { zone: { ...cam.zone, center: [p.x, p.y, p.z] }, lookAt: [p.x, p.y, p.z] });
      setTool("select");
    }
  }

  async function save() {
    setSaving(true);
    try {
      const c = await api.saveConfig({ cameras: config.cameras, model: config.model, schoolName: config.schoolName });
      setConfig(c);
      setDirty(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function flyTo(target: Vec3) {
    const cam = cameraRef.current;
    const ctl = orbit.current;
    if (!cam) return;
    if (mode === "orbit" && ctl) {
      ctl.target.set(target[0], target[1] + 0.8, target[2]);
      cam.position.set(target[0] + 7, target[1] + 6, target[2] + 7);
      ctl.update();
    } else {
      cam.position.set(target[0] + 4, 1.6, target[2] + 4);
      cam.lookAt(target[0], 1, target[2]);
    }
  }

  async function placeKid(kidId: string, cameraId: string | null) {
    try {
      setLive(await api.postLive({ place: { kidId, cameraId } }));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const selCam = selectedCam ? camById.get(selectedCam) : undefined;
  const selKid = selectedKid ? roster.kids.find((k) => k.id === selectedKid) : undefined;
  const totalSeen = Object.values(live.cameras).reduce((n, o) => (now - o.at < 90_000 ? n + o.count : n), 0);

  return (
    <div className="overwatch-root">
      <Canvas shadows camera={{ position: [28, 22, 34], fov: 55, near: 0.1, far: 600 }} onCreated={({ camera }) => (cameraRef.current = camera)} dpr={[1, 1.75]}>
        <Sky sunPosition={[60, 40, 20]} turbidity={6} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[40, 50, 20]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} />
        <hemisphereLight args={["#dfe9ff", "#b7a27a", 0.5]} />
        <group onClick={onSceneClick}>
          {config.model && !modelFailed ? (
            <ModelBoundary fallback={<DemoSchool />} onError={() => setModelFailed(true)}>
              <Suspense fallback={<DemoSchool />}>
                <SchoolModel model={config.model} />
              </Suspense>
            </ModelBoundary>
          ) : (
            <DemoSchool />
          )}
          {/* an invisible floor catches clicks outside the model */}
          <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} visible={false}>
            <planeGeometry args={[600, 600]} />
            <meshBasicMaterial />
          </mesh>
        </group>
        <ContactShadows opacity={0.3} scale={120} blur={2} far={10} />
        {config.cameras.map((cam) => (
          <CameraMarker key={cam.id} cam={cam} now={now} occupancy={live.cameras[cam.id]} selected={cam.id === selectedCam} onSelect={(id) => { setSelectedCam(id); setPanel("cameras"); }} />
        ))}
        {placed.map((p) => (
          <KidAvatar key={p.kid.id} kid={p.kid} now={now} target={p.pos} sighting={{ cameraId: p.cam.id, at: p.at, via: p.via as "badge" }} highlighted={p.kid.id === selectedKid} onSelect={(id) => { setSelectedKid(id); setPanel("kids"); }} />
        ))}
        <OrbitControls ref={orbit} enabled={mode === "orbit"} makeDefault maxPolarAngle={Math.PI / 2 - 0.02} minDistance={2} maxDistance={250} />
        <WalkControls input={input} enabled={mode === "walk"} />
      </Canvas>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
        <div className="hud pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-2">
          <Link href="/admin" className="font-display text-base font-bold text-white">🖍️ {config.schoolName || "Overwatch"}</Link>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button className={`hud-btn ${mode === "orbit" ? "active" : ""}`} onClick={() => setMode("orbit")}>🛰️ Orbit</button>
          <button className={`hud-btn ${mode === "walk" ? "active" : ""}`} onClick={() => setMode("walk")}>🎮 Walk</button>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button className={`hud-btn ${editing ? "active" : ""}`} onClick={() => { setEditing((v) => !v); setTool("select"); }}>✏️ {editing ? "Editing" : "Edit"}</button>
          {editing && (
            <>
              <button className={`hud-btn ${tool === "place" ? "active" : ""}`} onClick={() => setTool(tool === "place" ? "select" : "place")}>➕ Place camera</button>
              <button className="hud-btn" onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : dirty ? "💾 Save" : "Saved"}</button>
            </>
          )}
        </div>
        <div className="hud pointer-events-auto px-3 py-2 text-xs text-white/80">
          <div><strong className="text-white">{totalSeen}</strong> people in view · <strong className="text-white">{placed.length}</strong> of {roster.kids.length} kids located</div>
          <div className="mt-0.5">{config.model ? (modelFailed ? "⚠️ scan failed to load, showing demo school" : `🗺️ ${config.model.name}`) : "🗺️ demo school (no scan uploaded yet)"}</div>
        </div>
      </div>

      {/* hint */}
      {(editing && tool !== "select") && (
        <div className="pointer-events-none absolute inset-x-0 top-24 flex justify-center">
          <div className="hud px-4 py-2 text-sm font-bold text-crayon-yellow">
            {tool === "place" && "Tap anywhere on the school to hang a camera there."}
            {tool === "move-cam" && "Tap where the camera should hang."}
            {tool === "move-zone" && "Tap the spot on the floor this camera watches."}
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-x-0 top-24 flex justify-center">
          <div className="hud px-4 py-2 text-sm text-crayon-red">{error} <button className="ml-2 underline" onClick={() => setError(null)}>dismiss</button></div>
        </div>
      )}

      {/* side panel */}
      <aside className="hud absolute bottom-3 right-3 top-20 flex w-[min(92vw,330px)] flex-col overflow-hidden max-md:top-auto max-md:max-h-[45vh]">
        <div className="flex border-b border-white/10">
          {([["kids", "👧 Kids"], ["cameras", "📷 Cameras"], ["model", "🗺️ Map"]] as const).map(([k, label]) => (
            <button key={k} className={`flex-1 px-2 py-2 text-xs font-bold ${panel === k ? "bg-white/10 text-white" : "text-white/60"}`} onClick={() => setPanel(k)}>{label}</button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 text-sm">
          {!loaded && <p className="text-white/60">Loading…</p>}
          {panel === "kids" && (
            <div className="space-y-2">
              {selKid && (
                <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                  <div className="flex items-center justify-between">
                    <strong style={{ color: selKid.color }}>{selKid.name}</strong>
                    <button className="text-xs text-white/60" onClick={() => setSelectedKid(null)}>close</button>
                  </div>
                  <p className="mt-1 text-xs text-white/60">{selKid.grade}{selKid.teacher ? ` · ${selKid.teacher}` : ""} · badge {selKid.badge}</p>
                  <label className="mt-2 block text-xs text-white/60">Place by hand</label>
                  <select className="hud-input mt-1" value={live.kids[selKid.id]?.cameraId || ""} onChange={(e) => placeKid(selKid.id, e.target.value || null)}>
                    <option value="">— not placed —</option>
                    {config.cameras.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {roster.kids.length === 0 && <p className="text-white/60">No kids yet. Add them in the <Link href="/admin" className="underline">dashboard</Link>, then print their badges.</p>}
              {placed.length > 0 && <p className="text-xs font-bold uppercase tracking-wide text-white/50">Located</p>}
              {placed
                .slice()
                .sort((a, b) => b.at - a.at)
                .map((p) => (
                  <button key={p.kid.id} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/10 ${selectedKid === p.kid.id ? "bg-white/10" : ""}`} onClick={() => { setSelectedKid(p.kid.id); flyTo(p.pos); }}>
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.kid.color }} />
                    <span className="flex-1 truncate">{p.kid.name}</span>
                    <span className="truncate text-xs text-white/60">{p.cam.name} · {timeAgo(p.at, now)}</span>
                  </button>
                ))}
              {unseen.length > 0 && <p className="mt-2 text-xs font-bold uppercase tracking-wide text-white/50">Not seen yet</p>}
              {unseen.map((k) => (
                <button key={k.id} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/10 ${selectedKid === k.id ? "bg-white/10" : ""}`} onClick={() => setSelectedKid(k.id)}>
                  <span className="h-3 w-3 shrink-0 rounded-full opacity-40" style={{ background: k.color }} />
                  <span className="flex-1 truncate text-white/70">{k.name}</span>
                  <span className="text-xs text-white/40">{k.grade}</span>
                </button>
              ))}
              {roster.kids.length > 0 && (
                <button className="hud-btn mt-3 w-full" onClick={async () => { if (confirm("Clear every kid's position?")) setLive(await api.clearLive()); }}>🧽 Clear all positions</button>
              )}
            </div>
          )}
          {panel === "cameras" && (
            <div className="space-y-2">
              {selCam ? (
                <div className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-3">
                  <div className="flex items-center justify-between">
                    <strong style={{ color: selCam.color }}>{selCam.name}</strong>
                    <button className="text-xs text-white/60" onClick={() => setSelectedCam(null)}>close</button>
                  </div>
                  <p className="text-xs text-white/60">
                    {live.cameras[selCam.id] ? `${live.cameras[selCam.id].count} people · ${timeAgo(live.cameras[selCam.id].at, now)} · ${live.cameras[selCam.id].detector}` : "no camera device connected yet"}
                  </p>
                  <button className="hud-btn w-full" onClick={() => flyTo(selCam.zone.center)}>🔍 Look at this zone</button>
                  <Link href={`/camera/${selCam.id}`} className="hud-btn block w-full text-center">📱 Open as camera node</Link>
                  {editing && (
                    <>
                      <label className="block text-xs text-white/60">Name<input className="hud-input mt-1" value={selCam.name} onChange={(e) => updateCamera(selCam.id, { name: e.target.value })} /></label>
                      <label className="block text-xs text-white/60">Zone radius · {selCam.zone.radius.toFixed(1)} m<input type="range" min={1} max={20} step={0.5} className="w-full" value={selCam.zone.radius} onChange={(e) => updateCamera(selCam.id, { zone: { ...selCam.zone, radius: Number(e.target.value) } })} /></label>
                      <label className="block text-xs text-white/60">Height · {selCam.position[1].toFixed(1)} m<input type="range" min={0.5} max={8} step={0.1} className="w-full" value={selCam.position[1]} onChange={(e) => updateCamera(selCam.id, { position: [selCam.position[0], Number(e.target.value), selCam.position[2]] })} /></label>
                      <label className="block text-xs text-white/60">Field of view · {selCam.fov}°<input type="range" min={30} max={150} step={5} className="w-full" value={selCam.fov} onChange={(e) => updateCamera(selCam.id, { fov: Number(e.target.value) })} /></label>
                      <label className="block text-xs text-white/60">Color<select className="hud-input mt-1" value={selCam.color} onChange={(e) => updateCamera(selCam.id, { color: e.target.value })}>{CRAYON_COLORS.map((c) => <option key={c} value={c} style={{ color: c }}>{c}</option>)}</select></label>
                      <div className="grid grid-cols-2 gap-2">
                        <button className={`hud-btn ${tool === "move-cam" ? "active" : ""}`} onClick={() => setTool(tool === "move-cam" ? "select" : "move-cam")}>Move camera</button>
                        <button className={`hud-btn ${tool === "move-zone" ? "active" : ""}`} onClick={() => setTool(tool === "move-zone" ? "select" : "move-zone")}>Move zone</button>
                      </div>
                      <button className="hud-btn w-full text-crayon-red" onClick={() => { if (confirm(`Remove ${selCam.name}?`)) { setConfig((c) => ({ ...c, cameras: c.cameras.filter((x) => x.id !== selCam.id) })); setSelectedCam(null); setDirty(true); } }}>Remove camera</button>
                    </>
                  )}
                </div>
              ) : config.cameras.length === 0 ? (
                <p className="text-white/60">No cameras yet. Turn on <strong>Edit</strong>, then <strong>Place camera</strong> and tap the school where it hangs.</p>
              ) : null}
              {config.cameras.map((c) => (
                <button key={c.id} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/10 ${selectedCam === c.id ? "bg-white/10" : ""}`} onClick={() => { setSelectedCam(c.id); flyTo(c.zone.center); }}>
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: c.color }} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-white/60">{live.cameras[c.id] && now - live.cameras[c.id].at < 90_000 ? `${live.cameras[c.id].count} 👤` : "offline"}</span>
                </button>
              ))}
            </div>
          )}
          {panel === "model" && (
            <div className="space-y-3">
              {config.model ? (
                <>
                  <p className="text-xs text-white/60">{config.model.name} · {(config.model.size / 1_048_576).toFixed(1)} MB · uploaded {new Date(config.model.uploadedAt).toLocaleDateString()}</p>
                  {editing ? (
                    <>
                      <label className="block text-xs text-white/60">Scale · ×{config.model.scale}<input type="range" min={-2} max={2} step={0.01} className="w-full" value={Math.log10(config.model.scale)} onChange={(e) => { setConfig((c) => ({ ...c, model: c.model && { ...c.model, scale: Number((10 ** Number(e.target.value)).toFixed(3)) } })); setDirty(true); }} /></label>
                      <label className="block text-xs text-white/60">Rotation · {config.model.rotationY}°<input type="range" min={-180} max={180} step={1} className="w-full" value={config.model.rotationY} onChange={(e) => { setConfig((c) => ({ ...c, model: c.model && { ...c.model, rotationY: Number(e.target.value) } })); setDirty(true); }} /></label>
                      {(["x", "y", "z"] as const).map((axis, i) => (
                        <label key={axis} className="block text-xs text-white/60">Offset {axis.toUpperCase()} · {config.model!.offset[i].toFixed(1)} m<input type="range" min={-50} max={50} step={0.1} className="w-full" value={config.model!.offset[i]} onChange={(e) => { setConfig((c) => { if (!c.model) return c; const o = [...c.model.offset] as Vec3; o[i] = Number(e.target.value); return { ...c, model: { ...c.model, offset: o } }; }); setDirty(true); }} /></label>
                      ))}
                      <p className="text-xs text-white/50">Tip: most LiDAR apps export in meters, so scale ×1 is usually right. Rotate until the entrance faces the way you expect.</p>
                    </>
                  ) : (
                    <p className="text-xs text-white/60">Turn on <strong>Edit</strong> to adjust scale, rotation and offset.</p>
                  )}
                </>
              ) : (
                <p className="text-white/60">Showing the demo school. Upload the LiDAR scan from the <Link href="/scan" className="underline">scan page</Link> and it appears here.</p>
              )}
              <Link href="/scan" className="hud-btn block w-full text-center">📱 Scan / upload page</Link>
              <button className="hud-btn w-full" onClick={refreshStatic}>↻ Reload map &amp; roster</button>
              <div className="rounded-xl border border-white/10 p-2 text-xs text-white/60">
                <p className="font-bold text-white/80">Controls</p>
                <p>Orbit: drag to rotate, scroll or pinch to zoom, right-drag to pan.</p>
                <p>Walk: drag to look, W A S D or the pad to move, Shift to run.</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* touch pad */}
      {mode === "walk" && (
        <div className="absolute bottom-4 left-4 grid select-none grid-cols-3 gap-1 max-md:bottom-[47vh]" style={{ touchAction: "none" }}>
          {([["", "▲", ""], ["◀", "", "▶"], ["", "▼", ""]] as const).map((row, r) =>
            row.map((label, c) => {
              const f = label === "▲" ? 1 : label === "▼" ? -1 : 0;
              const rt = label === "▶" ? 1 : label === "◀" ? -1 : 0;
              const press = () => { input.current.forward = f; input.current.right = rt; };
              const release = () => { input.current.forward = 0; input.current.right = 0; };
              return label ? (
                <button key={`${r}${c}`} className="hud grid h-14 w-14 place-items-center text-xl text-white active:bg-crayon-blue" onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>{label}</button>
              ) : (
                <span key={`${r}${c}`} />
              );
            }),
          )}
        </div>
      )}
    </div>
  );
}
