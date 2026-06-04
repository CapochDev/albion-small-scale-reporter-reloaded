// Triggers the local ingest route with the CRON_SECRET (loaded from .env.local
// by the npm script). Requires the dev server to be running (npm run dev).
// Override the target with INGEST_URL=... or PORT=... if needed.

const port = process.env.PORT ?? "3000";
const url = process.env.INGEST_URL ?? `http://localhost:${port}/api/cron/ingest`;
const secret = process.env.CRON_SECRET;

if (!secret) {
  console.error("CRON_SECRET is not set (expected in .env.local).");
  process.exit(1);
}

const started = Date.now();
try {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    console.error(`Ingest failed: HTTP ${res.status}`, body ?? "");
    process.exit(1);
  }
  console.log(`Ingest OK (${Date.now() - started}ms):`, JSON.stringify(body));
} catch (err) {
  console.error(
    `Could not reach ${url} — is the dev server running? (npm run dev)`
  );
  console.error(err.message);
  process.exit(1);
}
