"use client";

import { useMemo } from "react";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { CameraNode, Occupancy } from "@/lib/types";

export default function CameraMarker({ cam, now, occupancy, selected, onSelect, showZone = true }: { cam: CameraNode; now: number; occupancy?: Occupancy; selected?: boolean; onSelect?: (id: string) => void; showZone?: boolean }) {
  const { quat, cone } = useMemo(() => {
    const pos = new THREE.Vector3(...cam.position);
    const target = new THREE.Vector3(...cam.lookAt);
    const dist = Math.max(0.5, pos.distanceTo(target));
    const m = new THREE.Matrix4().lookAt(pos, target, new THREE.Vector3(0, 1, 0));
    const quat = new THREE.Quaternion().setFromRotationMatrix(m);
    const len = dist * 1.15;
    const r = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * len;
    const cone = new THREE.ConeGeometry(r, len, 24, 1, true);
    cone.rotateX(Math.PI / 2);
    cone.translate(0, 0, len / 2);
    return { quat, cone };
  }, [cam.position, cam.lookAt, cam.fov]);
  const stale = !occupancy || now - occupancy.at > 90_000;
  return (
    <group>
      <group position={cam.position} quaternion={quat} onClick={(e) => { e.stopPropagation(); onSelect?.(cam.id); }}>
        <mesh>
          <boxGeometry args={[0.35, 0.25, 0.45]} />
          <meshStandardMaterial color={selected ? "#ffffff" : "#222c44"} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <cylinderGeometry args={[0.1, 0.13, 0.2, 16]} />
          <meshStandardMaterial color={cam.color} />
        </mesh>
        <mesh geometry={cone}>
          <meshBasicMaterial color={cam.color} transparent opacity={selected ? 0.22 : 0.1} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <Html position={[0, 0.45, 0]} center zIndexRange={[50, 0]}>
          <div className="label3d" style={{ borderColor: cam.color }}>
            📷 {cam.name}
            {occupancy ? ` · ${occupancy.count}` : ""}
            {stale ? " · offline" : ""}
          </div>
        </Html>
      </group>
      {showZone && (
        <group position={[cam.zone.center[0], cam.zone.center[1] + 0.03, cam.zone.center[2]]} onClick={(e) => { e.stopPropagation(); onSelect?.(cam.id); }}>
          <mesh rotation-x={-Math.PI / 2}>
            <circleGeometry args={[cam.zone.radius, 48]} />
            <meshBasicMaterial color={cam.color} transparent opacity={selected ? 0.3 : 0.16} depthWrite={false} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[cam.zone.radius - 0.08, cam.zone.radius, 64]} />
            <meshBasicMaterial color={cam.color} transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}
