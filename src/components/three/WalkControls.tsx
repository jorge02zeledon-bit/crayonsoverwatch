"use client";
/* eslint-disable react-hooks/immutability -- three.js cameras are mutated by design */

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type MoveInput = { forward: number; right: number; run: boolean };

/**
 * First-person "video game" controls: drag (mouse or finger) to look around,
 * WASD / arrow keys or the on-screen pad to walk. Eye height stays at 1.6 m.
 */
export default function WalkControls({ input, enabled, eyeHeight = 1.6, speed = 4 }: { input: React.MutableRefObject<MoveInput>; enabled: boolean; eyeHeight?: number; speed?: number }) {
  const { camera, gl } = useThree();
  const yaw = useRef(0);
  const pitch = useRef(0);
  const keys = useRef(new Set<string>());
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    yaw.current = e.y;
    pitch.current = e.x;
    camera.position.y = eyeHeight;
    const el = gl.domElement;
    const pressed = keys.current;
    const down = (ev: PointerEvent) => {
      if (drag.current) return;
      drag.current = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    };
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== ev.pointerId) return;
      const dx = ev.clientX - d.x;
      const dy = ev.clientY - d.y;
      d.x = ev.clientX;
      d.y = ev.clientY;
      yaw.current -= dx * 0.004;
      pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.003, -1.3, 1.3);
    };
    const up = (ev: PointerEvent) => {
      if (drag.current?.id === ev.pointerId) drag.current = null;
    };
    const kd = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.tagName === "INPUT") return;
      pressed.add(ev.code);
    };
    const ku = (ev: KeyboardEvent) => pressed.delete(ev.code);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      pressed.clear();
    };
  }, [enabled, camera, gl, eyeHeight]);

  useFrame((_, dt) => {
    if (!enabled) return;
    const k = keys.current;
    let f = input.current.forward;
    let r = input.current.right;
    if (k.has("KeyW") || k.has("ArrowUp")) f += 1;
    if (k.has("KeyS") || k.has("ArrowDown")) f -= 1;
    if (k.has("KeyD") || k.has("ArrowRight")) r += 1;
    if (k.has("KeyA") || k.has("ArrowLeft")) r -= 1;
    const run = input.current.run || k.has("ShiftLeft") || k.has("ShiftRight");
    camera.quaternion.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, "YXZ"));
    if (f || r) {
      const v = new THREE.Vector3(r, 0, -f).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
      camera.position.addScaledVector(v, (run ? speed * 2 : speed) * Math.min(dt, 0.05));
    }
    camera.position.y = eyeHeight;
  });
  return null;
}
