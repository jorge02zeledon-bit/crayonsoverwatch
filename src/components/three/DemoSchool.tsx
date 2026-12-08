"use client";

/**
 * A procedurally built placeholder school so the overwatch works before the
 * real LiDAR scan is uploaded. Roughly 60 x 40 meters, origin at the courtyard.
 */
const WALL = "#fff4df";
const ROOF = "#ef3f36";
const TRIM = "#2d7ff9";

function Building({ x, z, w, d, h = 3.4, roof = ROOF, label }: { x: number; z: number; w: number; d: number; h?: number; roof?: string; label?: string }) {
  void label;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      {/* window band */}
      <mesh position={[0, h * 0.6, 0]}>
        <boxGeometry args={[w + 0.02, 0.9, d + 0.02]} />
        <meshStandardMaterial color="#9cc3ff" metalness={0.2} roughness={0.3} />
      </mesh>
      <mesh position={[0, h + 0.25, 0]} castShadow>
        <boxGeometry args={[w + 0.8, 0.5, d + 0.8]} />
        <meshStandardMaterial color={roof} />
      </mesh>
    </group>
  );
}

function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.25, 1.6, 8]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <coneGeometry args={[1.4, 3, 10]} />
        <meshStandardMaterial color="#2fb46a" />
      </mesh>
    </group>
  );
}

export default function DemoSchool() {
  return (
    <group>
      {/* ground */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[90, 70]} />
        <meshStandardMaterial color="#d8e6c3" />
      </mesh>
      {/* courtyard */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[26, 18]} />
        <meshStandardMaterial color="#e9dcc3" />
      </mesh>
      {/* main hall across the back */}
      <Building x={0} z={-16} w={48} d={8} h={4} roof={TRIM} />
      {/* classroom wings */}
      <Building x={-19} z={-2} w={10} d={20} />
      <Building x={19} z={-2} w={10} d={20} roof="#ffc726" />
      {/* cafeteria / gym */}
      <Building x={-14} z={16} w={20} d={10} h={5} roof="#8e4fd6" />
      {/* office */}
      <Building x={16} z={15} w={14} d={8} h={3.2} roof="#2fb46a" />
      {/* playground */}
      <mesh rotation-x={-Math.PI / 2} position={[30, 0.02, 10]} receiveShadow>
        <circleGeometry args={[9, 32]} />
        <meshStandardMaterial color="#ff8a1f" />
      </mesh>
      <group position={[30, 0, 10]}>
        <mesh position={[0, 1.4, 0]} castShadow>
          <boxGeometry args={[3, 0.3, 3]} />
          <meshStandardMaterial color="#2d7ff9" />
        </mesh>
        {[[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].map(([a, b]) => (
          <mesh key={`${a}${b}`} position={[a, 0.7, b]}>
            <cylinderGeometry args={[0.08, 0.08, 1.4, 8]} />
            <meshStandardMaterial color="#ffc726" />
          </mesh>
        ))}
        <mesh position={[3.5, 0.9, 0]} rotation-z={-0.6} castShadow>
          <boxGeometry args={[4, 0.15, 0.9]} />
          <meshStandardMaterial color="#ef3f36" />
        </mesh>
      </group>
      {/* trees */}
      {[[-34, -20], [-36, 5], [-30, 22], [36, -20], [38, 24], [8, 26], [-6, 27], [26, -24]].map(([x, z], i) => (
        <Tree key={i} x={x} z={z} s={0.8 + (i % 3) * 0.25} />
      ))}
      {/* flag pole */}
      <mesh position={[0, 4, 24]}>
        <cylinderGeometry args={[0.06, 0.06, 8, 8]} />
        <meshStandardMaterial color="#cfd8dc" />
      </mesh>
      <mesh position={[0.7, 7.3, 24]}>
        <planeGeometry args={[1.4, 0.9]} />
        <meshStandardMaterial color="#ef3f36" side={2} />
      </mesh>
    </group>
  );
}
