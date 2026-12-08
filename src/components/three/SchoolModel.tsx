"use client";

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { ModelInfo } from "@/lib/types";

/**
 * The uploaded LiDAR scan. The scan is centred on the origin with its lowest
 * point on the floor, then the admin's scale/rotation/offset are applied.
 */
export default function SchoolModel({ model }: { model: ModelInfo }) {
  const { scene } = useGLTF(model.url);
  const centred = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const c = box.getCenter(new THREE.Vector3());
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false;
        m.receiveShadow = true;
        const mat = m.material as THREE.Material & { side?: number };
        if (mat && "side" in mat) mat.side = THREE.DoubleSide;
      }
    });
    return { scene, shift: [-c.x, -box.min.y, -c.z] as [number, number, number] };
  }, [scene]);
  return (
    <group rotation-y={(model.rotationY * Math.PI) / 180} scale={model.scale} position={model.offset}>
      <primitive object={centred.scene} position={centred.shift} />
    </group>
  );
}
