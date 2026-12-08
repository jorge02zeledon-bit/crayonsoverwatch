"use client";

import { useRef } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Kid, Sighting } from "@/lib/types";

export default function KidAvatar({ kid, now, target, sighting, highlighted, onSelect }: { kid: Kid; now: number; target: [number, number, number]; sighting: Sighting; highlighted?: boolean; onSelect?: (id: string) => void }) {
  const group = useRef<THREE.Group>(null);
  const goal = new THREE.Vector3(...target);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    if (g.position.lengthSq() === 0) g.position.copy(goal);
    g.position.lerp(goal, Math.min(1, dt * 2.5));
    g.position.y = target[1] + Math.sin(state.clock.elapsedTime * 3 + kid.id.length) * 0.04;
  });
  const stale = now - sighting.at > 10 * 60_000;
  return (
    <group ref={group} onClick={(e) => { e.stopPropagation(); onSelect?.(kid.id); }}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.5, 6, 12]} />
        <meshStandardMaterial color={kid.color} transparent={stale} opacity={stale ? 0.45 : 1} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#f6d3b3" transparent={stale} opacity={stale ? 0.45 : 1} />
      </mesh>
      {highlighted && (
        <mesh position={[0, 1.65, 0]} rotation-x={Math.PI}>
          <coneGeometry args={[0.2, 0.4, 12]} />
          <meshBasicMaterial color="#ffc726" />
        </mesh>
      )}
      <Html position={[0, 1.5, 0]} center zIndexRange={[40, 0]}>
        <div className="label3d" style={{ borderColor: kid.color, opacity: stale ? 0.6 : 1 }}>
          {kid.name}
        </div>
      </Html>
    </group>
  );
}
