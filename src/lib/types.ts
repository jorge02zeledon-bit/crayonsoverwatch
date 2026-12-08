export type Vec3 = [number, number, number];

export type ModelInfo = {
  url: string;
  name: string;
  size: number;
  uploadedAt: string;
  /** Uniform scale applied to the scan. Most LiDAR apps export in meters, so 1 is usually right. */
  scale: number;
  /** Rotation around the vertical axis, in degrees. */
  rotationY: number;
  /** Translation applied after centering the scan on the origin. */
  offset: Vec3;
};

export type CameraNode = {
  id: string;
  name: string;
  /** Where the camera hangs, in model meters. */
  position: Vec3;
  /** The point the lens looks at. */
  lookAt: Vec3;
  /** Horizontal field of view, degrees. */
  fov: number;
  color: string;
  /** The floor area this camera covers. Kids seen by this camera are drawn here. */
  zone: { center: Vec3; radius: number };
};

export type OverwatchConfig = {
  schoolName: string;
  model: ModelInfo | null;
  cameras: CameraNode[];
  updatedAt: string;
};

export type Kid = {
  id: string;
  name: string;
  grade: string;
  teacher: string;
  /** Short code printed inside the badge QR. */
  badge: string;
  color: string;
};

export type Roster = { kids: Kid[]; updatedAt: string };

export type SightingSource = "badge" | "manual" | "checkin";

export type Sighting = { cameraId: string; at: number; via: SightingSource };

export type Occupancy = { count: number; at: number; detector: string };

export type LiveState = {
  /** kidId -> last sighting */
  kids: Record<string, Sighting>;
  /** cameraId -> last occupancy report */
  cameras: Record<string, Occupancy>;
  updatedAt: number;
};

export type LiveUpdate = {
  cameraId?: string;
  count?: number;
  detector?: string;
  /** Badge codes read by this camera, with the time they were seen. */
  badges?: { badge: string; at: number }[];
  /** A staff member placing a kid by hand. */
  place?: { kidId: string; cameraId: string | null; via?: SightingSource };
};

export const emptyLive = (): LiveState => ({ kids: {}, cameras: {}, updatedAt: 0 });
export const emptyConfig = (): OverwatchConfig => ({ schoolName: "Crayons Christian School", model: null, cameras: [], updatedAt: "" });
export const emptyRoster = (): Roster => ({ kids: [], updatedAt: "" });

export const CRAYON_COLORS = ["#ef3f36", "#ff8a1f", "#ffc726", "#2fb46a", "#2d7ff9", "#8e4fd6", "#ff5fa2", "#19b5c9", "#a0522d", "#5c6b73"];

/** The text encoded in a printed badge QR. */
export const BADGE_PREFIX = "COW:";
