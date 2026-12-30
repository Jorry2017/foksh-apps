// Returns aggregated download counts across all configured release tags keyed only by app id.
import { CATALOG, RELEASE_TAG, authHeaders, releaseApiUrl } from "./_catalog.js";

export async function GET() {
  try {
    const tags = new Set();
    for (const files of Object.values(CATALOG)) {
      for (const f of files || []) {
        tags.add(f.tag || RELEASE_TAG);
      }
    }
    if (!tags.size) tags.add(RELEASE_TAG);

    const byTagAndName = new Map();
    await Promise.all(
      Array.from(tags).map(async (tag) => {
        const res = await fetch(releaseApiUrl(tag), {
          headers: authHeaders({ Accept: "application/vnd.github+json" })
        });
        if (!res.ok) {
          console.error("Stats upstream error", { tag, status: res.status });
          return;
        }
        const data = await res.json();
        const m = new Map();
        for (const asset of data.assets || []) {
          if (asset && asset.name) {
            m.set(asset.name, Number(asset.download_count || 0));
          }
        }
        byTagAndName.set(tag, m);
      })
    );

    if (!byTagAndName.size) {
      return Response.json({ counts: {} }, { status: 502 });
    }

    const counts = {};
    for (const [id, files] of Object.entries(CATALOG)) {
      const perFile = (files || []).map((f) => {
        const tagMap = byTagAndName.get(f.tag || RELEASE_TAG);
        return tagMap && tagMap.has(f.asset) ? tagMap.get(f.asset) : 0;
      });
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
