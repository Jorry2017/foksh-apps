// Server-only release catalog (underscore prefix keeps it private from Vercel routing).
// Never imported by frontend code. Supports optional process.env.GITHUB_TOKEN for private repos.

const DEFAULT_OWNER = process.env.GITHUB_OWNER || "Jorry2017";
const DEFAULT_REPO = process.env.GITHUB_REPO || "foksh-apps";
const DEFAULT_TAG = process.env.GITHUB_RELEASE_TAG || "Access";

export const RELEASE_OWNER = DEFAULT_OWNER;
export const RELEASE_REPO = DEFAULT_REPO;
export const RELEASE_TAG = DEFAULT_TAG;

export const CATALOG = {
  "mishkal": [
    { asset: "Mishkal.-.2026.accdb", filename: "Mishkal - 2026.accdb" }
  ],
  "periodic-table": [
    { asset: "Periodic.Table.-.2026.zip", filename: "Periodic Table - 2026.zip" }
  ],
  "foksh-tts": [
    { asset: "FokshTTS.-.2026.zip", filename: "FokshTTS - 2026.zip" }
  ],
  "ribbon-builder": [
    { asset: "Ribbon.Builder.32.-.2026.zip", filename: "Ribbon Builder 32 - 2026.zip" },
    { asset: "Ribbon.Builder.64.-.2026.zip", filename: "Ribbon Builder 64 - 2026.zip" }
  ],
  "menu-builder": [
    { asset: "Menu.Builder.V.3.-.2026.zip", filename: "Menu Builder V.3 - 2026.zip" }
  ],
  "trust-center-update": [
    { asset: "Trust.Center.Update.-.2026.zip", filename: "Trust Center Update - 2026.zip" }
  ],
  "popup-msg": [
    { asset: "PopUp.MSG.-.2026.accdb", filename: "PopUp MSG - 2026.accdb" }
  ],
  "tbl-protector": [
    { asset: "Tbl.Protector.-.2026.accdb", filename: "Tbl Protector - 2026.accdb" }
  ],
  "cross-arch-packager": [
    { asset: "Cross.Arch.Packager.1.5.exe", filename: "Cross Arch Packager 1.5.exe" }
  ],
  "access-setup-builder": [
    { asset: "Access.Setup.Builder.-.2026.zip", filename: "Access Setup Builder - 2026.zip" }
  ],
  "foksh-sms": [
    { asset: "SMS.Foksh.32.-.2026.accde", filename: "SMS Foksh 32 - 2026.accde" },
    { asset: "SMS.Foksh.64.-.2026.accde", filename: "SMS Foksh 64 - 2026.accde" },
    { asset: "FokshSMS.V.2.0.apk", filename: "FokshSMS V.2.0.apk" }
  ],
  "converter": [
    { asset: "Converter.32.-.2025.zip", filename: "Converter 32 - 2025.zip" },
    { asset: "Converter.64.-.2025.zip", filename: "Converter 64 - 2025.zip" }
  ],
  "email-sender": [
    { asset: "EmailSender.-.2026.zip", filename: "EmailSender - 2026.zip" }
  ],
  "employees-system": [
    { asset: "Employees.System.-.2024.zip", filename: "Employees System - 2024.zip" }
  ],
  "language-check": [
    { asset: "LanguageCheck.V.2.5.-.2025.accdb", filename: "LanguageCheck V 2.5 - 2025.accdb" }
  ],
  "foksh-turtle": [
    { asset: "Foksh.Turtle.-.2026.zip", filename: "Foksh Turtle - 2026.zip" }
  ],
  "domino-network": [
    { asset: "Domino.Network.-.2026.zip", filename: "Domino Network - 2026.zip" }
  ],
  "uno-game": [
    { asset: "Uno.Game.-.32.-.2026.zip", filename: "Uno Game - 32 - 2026.zip" },
    { asset: "Uno.Game.-.64.-.2026.zip", filename: "Uno Game - 64 - 2026.zip" }
  ],
  "connect-4": [
    { asset: "Connect.4.-.32.-.2026.zip", filename: "Connect 4 - 32 - 2026.zip" },
    { asset: "Connect.4.-.64.-.2026.zip", filename: "Connect 4 - 64 - 2026.zip" }
  ],
  "plants-vs-snake": [
    { asset: "Plants.VS.Snake.-.2026.zip", filename: "Plants VS Snake - 2026.zip" }
  ],
  "xo-game": [
    { asset: "X-O.Game.-.2026.accdb", filename: "X-O Game - 2026.accdb" }
  ]
};

export function publicDownloadUrl(assetName) {
  return `https://github.com/${RELEASE_OWNER}/${RELEASE_REPO}/releases/download/${encodeURIComponent(RELEASE_TAG)}/${encodeURIComponent(assetName)}`;
}

export function releaseApiUrl() {
  return `https://api.github.com/repos/${RELEASE_OWNER}/${RELEASE_REPO}/releases/tags/${encodeURIComponent(RELEASE_TAG)}`;
}

export function authHeaders(extra = {}) {
  const headers = { "User-Agent": "foksh-apps-server", ...extra };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}
