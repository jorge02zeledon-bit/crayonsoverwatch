# Live-state worker

A tiny Cloudflare Worker with one Durable Object that stores the latest kid
positions and camera counts. It is optional: without it the site keeps the
same data in Vercel Blob. The worker makes updates atomic (no lost writes when
several cameras post at once) and reads instant.

The site reaches it through two environment variables on Vercel:

| Variable | Value |
| --- | --- |
| `LIVE_ENDPOINT` | `https://live.crayonsoverwatch.com` |
| `LIVE_SECRET` | the same secret stored on the worker as `LIVE_SECRET` |

Deploy with the Cloudflare API (what the initial setup did) or with wrangler:

```toml
name = "crayonsoverwatch-live"
main = "live-worker.js"
compatibility_date = "2025-06-01"
[[durable_objects.bindings]]
name = "LIVE"
class_name = "LiveState"
[[migrations]]
tag = "v1"
new_sqlite_classes = ["LiveState"]
```
