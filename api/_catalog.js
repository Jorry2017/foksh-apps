// Server-only release catalog (underscore prefix keeps it private from Vercel routing).
// Supports optional per-entry "tag" for multi-platform releases (Windows / Android / Access).
// Never imported by frontend code. Supports optional process.env.GITHUB_TOKEN for private repos.

export const RELEASE_OWNER = process.env.GITHUB_OWNER || "Jorry2017";
export const RELEASE_REPO = process.env.GITHUB_REPO || "foksh-apps";
export const RELEASE_TAG = process.env.GITHUB_RELEASE_TAG || "Access";

export const CATALOG = {
  "mishkal": [
    {
      "asset": "Mishkal.-.2026.accdb",
      "filename": "Mishkal - 2026.accdb",
      "tag": "Access"
    }
  ],
  "foksh-tts": [
    {
      "asset": "FokshTTS.-.2026.zip",
      "filename": "FokshTTS - 2026.zip",
      "tag": "Access"
    }
  ],
  "popup-msg": [
    {
      "asset": "PopUp.MSG.-.2026.accdb",
      "filename": "PopUp MSG - 2026.accdb",
      "tag": "Access"
    }
  ],
  "access-setup-builder": [
    {
      "asset": "Access.Setup.Builder.-.2026.zip",
      "filename": "Access Setup Builder - 2026.zip",
      "tag": "Access"
    }
  ],
  "periodic-table": [
    {
      "asset": "Periodic.Table.-.2026.zip",
      "filename": "Periodic Table - 2026.zip",
      "tag": "Access"
    }
  ],
  "ribbon-builder": [
    {
      "asset": "Ribbon.Builder.32.-.2026.zip",
      "filename": "Ribbon Builder 32 - 2026.zip",
      "tag": "Access"
    },
    {
      "asset": "Ribbon.Builder.64.-.2026.zip",
      "filename": "Ribbon Builder 64 - 2026.zip",
      "tag": "Access"
    }
  ],
  "menu-builder": [
    {
      "asset": "Menu.Builder.V.3.-.2026.zip",
      "filename": "Menu Builder V.3 - 2026.zip",
      "tag": "Access"
    }
  ],
  "trust-center-update": [
    {
      "asset": "Trust.Center.Update.-.2026.zip",
      "filename": "Trust Center Update - 2026.zip",
      "tag": "Access"
    }
  ],
  "tbl-protector": [
    {
      "asset": "Tbl.Protector.-.2026.accdb",
      "filename": "Tbl Protector - 2026.accdb",
      "tag": "Access"
    }
  ],
  "cross-arch-packager": [
    {
      "asset": "Cross.Arch.Packager.1.5.exe",
      "filename": "Cross Arch Packager 1.5.exe",
      "tag": "Access"
    }
  ],
  "foksh-sms": [
    {
      "asset": "SMS.Foksh.32.-.2026.accde",
      "filename": "SMS Foksh 32 - 2026.accde",
      "tag": "Access"
    },
    {
      "asset": "SMS.Foksh.64.-.2026.accde",
      "filename": "SMS Foksh 64 - 2026.accde",
      "tag": "Access"
    },
    {
      "asset": "FokshSMS.V.2.0.apk",
      "filename": "FokshSMS V.2.0.apk",
      "tag": "Access"
    }
  ],
  "converter": [
    {
      "asset": "Converter.32.-.2025.zip",
      "filename": "Converter 32 - 2025.zip",
      "tag": "Access"
    },
    {
      "asset": "Converter.64.-.2025.zip",
      "filename": "Converter 64 - 2025.zip",
      "tag": "Access"
    }
  ],
  "email-sender": [
    {
      "asset": "EmailSender.-.2026.zip",
      "filename": "EmailSender - 2026.zip",
      "tag": "Access"
    }
  ],
  "employees-system": [
    {
      "asset": "Employees.System.-.2024.zip",
      "filename": "Employees System - 2024.zip",
      "tag": "Access"
    }
  ],
  "language-check": [
    {
      "asset": "LanguageCheck.V.2.5.-.2025.accdb",
      "filename": "LanguageCheck V 2.5 - 2025.accdb",
      "tag": "Access"
    }
  ],
  "foksh-turtle": [
    {
      "asset": "Foksh.Turtle.-.2026.zip",
      "filename": "Foksh Turtle - 2026.zip",
      "tag": "Access"
    }
  ],
  "domino-network": [
    {
      "asset": "Domino.Network.-.2026.zip",
      "filename": "Domino Network - 2026.zip",
      "tag": "Access"
    }
  ],
  "uno-game": [
    {
      "asset": "Uno.Game.-.32.-.2026.zip",
      "filename": "Uno Game - 32 - 2026.zip",
      "tag": "Access"
    },
    {
      "asset": "Uno.Game.-.64.-.2026.zip",
      "filename": "Uno Game - 64 - 2026.zip",
      "tag": "Access"
    }
  ],
  "connect-4": [
    {
      "asset": "Connect.4.-.32.-.2026.zip",
      "filename": "Connect 4 - 32 - 2026.zip",
      "tag": "Access"
    },
    {
      "asset": "Connect.4.-.64.-.2026.zip",
      "filename": "Connect 4 - 64 - 2026.zip",
      "tag": "Access"
    }
  ],
  "plants-vs-snake": [
    {
      "asset": "Plants.VS.Snake.-.2026.zip",
      "filename": "Plants VS Snake - 2026.zip",
      "tag": "Access"
    }
  ],
  "xo-game": [
    {
      "asset": "X-O.Game.-.2026.accdb",
      "filename": "X-O Game - 2026.accdb",
      "tag": "Access"
    }
  ]
};

export function publicDownloadUrl(assetName, tag) {
  const safeTag = tag || RELEASE_TAG;
  return `https://github.com/${RELEASE_OWNER}/${RELEASE_REPO}/releases/download/${encodeURIComponent(safeTag)}/${encodeURIComponent(assetName)}`;
}

export function releaseApiUrl(tag) {
  const safeTag = tag || RELEASE_TAG;
  return `https://api.github.com/repos/${RELEASE_OWNER}/${RELEASE_REPO}/releases/tags/${encodeURIComponent(safeTag)}`;
}

export function authHeaders(extra = {}) {
  const headers = { "User-Agent": "foksh-apps-server", ...extra };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}
