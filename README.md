# CrayonsOverwatch

Live map of **Crayons Christian School**: a LiDAR scan of the building becomes a 3D school you can walk through like a video game, and camera nodes show how many people each one sees and which kids are in its zone.

Live at https://crayonsoverwatch.com

## How it fits together

1. **Scan** (`/scan`). Safari cannot read the iPad's LiDAR sensor, so the scan is captured with a free LiDAR app (Scaniverse, 3D Scanner App, Polycam), exported as a `.glb`, and uploaded on this page. The upload goes straight from the iPad to Vercel Blob, so multi-hundred-megabyte scans are fine.
2. **Overwatch 3D** (`/overwatch`). three.js scene of the scan (or a demo school until one is uploaded). Orbit mode or first-person walk mode (drag to look, WASD or the on-screen pad to move). In Edit mode, tap the model to place cameras; each camera gets a floor zone. Kids appear as avatars inside the zone of the camera that last saw them, with a live roster panel.
3. **Camera nodes** (`/camera/<id>`). Any iPad, phone or laptop opens its camera page and leaves it on. In the browser, MediaPipe counts people and jsQR reads badge QR codes. Only the count and badge codes are posted to `/api/live`; video never leaves the device.
4. **Badges** (`/badges`). Printable QR badges for every kid in the roster. The QR holds a random badge code, never a name.
5. **Dashboard** (`/admin`). Roster (paste from a spreadsheet), school name, links to everything.

No face recognition is used anywhere. Kids are located by badge, by staff placing them by hand, or not at all; cameras otherwise only count people.

## Stack

- Next.js 16 (App Router), React 19, Tailwind CSS 4, deployed on Vercel
- three.js via @react-three/fiber and drei for the 3D school
- @mediapipe/tasks-vision (EfficientDet-Lite0) for on-device person counting, jsqr for badges
- Vercel Blob for the scan file, camera layout, roster and (by default) live positions
- Optional Cloudflare Worker + Durable Object for live positions (`worker/`)

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_PASSCODE` | yes | Passcode staff enter to open every non-public page. |
| `NEXT_PUBLIC_SITE_URL` | yes | Public URL, used in printed QR codes. |
| `BLOB_READ_WRITE_TOKEN` | yes | Added automatically by the connected Blob store. |
| `LIVE_ENDPOINT`, `LIVE_SECRET` | no | Point live positions at the Cloudflare worker instead of Blob. |

Roster, camera layout and positions are JSON files in the Blob store under an unguessable folder derived from the passcode. Changing the passcode starts a fresh, empty folder.

## Development

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSCODE; add BLOB_READ_WRITE_TOKEN from Vercel for uploads
npm run dev
```

Without a Blob token, data lives in memory and resets on restart; the scan upload is disabled.
