// Returns aggregated download counts keyed only by app id (zero repo/file paths leaked).
import { CATALOG, authHeaders, releaseApiUrl } from "./_catalog.js";

export async function GET() {
  try {
    const res = await fetch(releaseApiUrl(), {
      headers: authHeaders({ Accept: "application/vnd.github+json" })
    });
    if (!res.ok) {
      console.error("Stats upstream error", { status: res.status });
      return Response.json({ counts: {} }, { status: 502 });
    }
    const data = await res.json();
    const byName = new Map();
    for (const asset of data.assets || []) {
      if (asset && asset.name) {
        byName.set(asset.name, Number(asset.download_count || 0));
      }
    }
    const counts = {};
    for (const [id, files] of Object.entries(CATALOG)) {
      const perFile = files.map((f) => (byName.has(f.asset) ? byName.get(f.asset) : 0));
      const total = perFile.reduce((sum, n) => sum + n, 0);
      counts[id] = { total, files: perFile };
    }
    return Response.json(
      { counts },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
  } catch (err) {
    console.error("Stats endpoint failed", { error: String(err) });
    return Response.json({ counts: {} }, { status: 502 });
  }
}
