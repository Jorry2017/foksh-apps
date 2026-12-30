// Server-only GitHub REST & atomic Git Data API helper.
// Uses GITHUB_TOKEN exclusively on the server (never exposed to the client).
import vm from "node:vm";
import { RELEASE_OWNER, RELEASE_REPO, authHeaders } from "./_catalog.js";

const BRANCH = process.env.GITHUB_BRANCH || "main";

function repoApi(path) {
  return `https://api.github.com/repos/${RELEASE_OWNER}/${RELEASE_REPO}${path}`;
}

async function ghJson(path, options = {}) {
  const res = await fetch(repoApi(path), {
    ...options,
    headers: authHeaders({
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    const err = new Error(`GitHub API ${res.status} on ${path}: ${errText.slice(0, 240)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function getHeadRef() {
  const ref = await ghJson(`/git/ref/heads/${encodeURIComponent(BRANCH)}`);
  return ref.object.sha;
}

export async function getFileTextAtRef(filePath, ref) {
  const data = await ghJson(`/contents/${filePath.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(ref)}`);
  if (!data || !data.content) throw new Error(`Missing content for ${filePath}`);
  return Buffer.from(data.content, "base64").toString("utf8");
}

// Safely parses data/apps.js without executing arbitrary network/filesystem access.
export function parseAppsJs(source) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { timeout: 200 });
  const config = sandbox.window.FOKSH_CONFIG;
  const apps = sandbox.window.FOKSH_APPS;
  if (!config || typeof config !== "object" || !Array.isArray(apps)) {
    throw new Error("Invalid data/apps.js structure");
  }
  return {
    config: JSON.parse(JSON.stringify(config)),
    apps: JSON.parse(JSON.stringify(apps))
  };
}

// Parses api/_catalog.js constants purely via JSON extraction (never executes arbitrary code).
export function parseCatalogJs(source) {
  const m = source.match(/export\s+const\s+CATALOG\s*=\s*(\{[\s\S]*?\n\});/);
  if (!m) throw new Error("Could not locate CATALOG object in api/_catalog.js");
  const catalog = JSON.parse(m[1]);
  if (!catalog || typeof catalog !== "object") throw new Error("Invalid CATALOG object");
  return catalog;
}

export async function listReleases() {
  const releases = await ghJson("/releases?per_page=30");
  return (Array.isArray(releases) ? releases : []).map((rel) => ({
    tag: String(rel.tag_name || ""),
    name: String(rel.name || rel.tag_name || ""),
    draft: Boolean(rel.draft),
    assets: (rel.assets || []).map((a) => ({
      name: String(a.name || ""),
      size: Number(a.size || 0),
      downloads: Number(a.download_count || 0)
    }))
  }));
}

// Commits multiple file changes (text or binary Buffer/base64) in ONE atomic Git commit.
export async function commitAtomic({ baseCommitSha, message, files }) {
  const headSha = await getHeadRef();
  if (baseCommitSha && baseCommitSha !== headSha) {
    const err = new Error("CONFLICT: Repository changed since you loaded the panel.");
    err.code = "CONFLICT";
    err.latestSha = headSha;
    throw err;
  }

  const baseCommit = await ghJson(`/git/commits/${headSha}`);
  const treeItems = [];

  for (const file of files) {
    const blob = await ghJson("/git/blobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: file.encoding === "base64" ? file.content : Buffer.from(file.content, "utf8").toString("base64"),
        encoding: "base64"
      })
    });
    treeItems.push({
      path: file.path,
      mode: "100644",
      type: "blob",
      sha: blob.sha
    });
  }

  const newTree = await ghJson("/git/trees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      base_tree: baseCommit.tree.sha,
      tree: treeItems
    })
  });

  const newCommit = await ghJson("/git/commits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      tree: newTree.sha,
      parents: [headSha]
    })
  });

  await ghJson(`/git/refs/heads/${encodeURIComponent(BRANCH)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sha: newCommit.sha, force: false })
  });

  return { sha: newCommit.sha, previousSha: headSha };
}
