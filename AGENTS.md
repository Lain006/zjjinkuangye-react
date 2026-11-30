# Project instructions

- Preserve the Vue baseline at commit `06e241c` in the separate legacy repository.
- Use Node.js 24 and npm workspaces. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, and the PostgreSQL-backed tests before release.
- React code lives in `frontend/`. Express, migrations and the curated course dataset live in `backend/`. Put submission notes and deployment verification in `docs/`.
- Keep application and database configuration in environment variables. Never commit credentials, database dumps, or individual submissions with personal information.
- Explain legacy-to-new behavior and retain public provenance in Simplified Chinese. Use English for API contracts and names in code.

## React V2 repository boundary

- The only writable project for the current semester is `D:\benkeshengxiangmu\zjjinkuangye-react`, whose Git remote is `https://github.com/Lain006/zjjinkuangye-react.git`.
- `D:\benkeshengxiangmu\zjjinkuangye` is the previous-semester Vue project and the DSH/STRATA reference. It is read-only: do not edit, commit, reset, or clean it.
- Verify repository identity with `git remote -v`, `git rev-parse --show-toplevel`, and `frontend/package.json`. Do not infer the target from modification time, recent commits, or the presence of design/redesign documents.
- Run shell commands through PowerShell, not WSL/bash, unless a project command explicitly requires a POSIX shell.
- Preserve the confirmed handcrafted paper UI and the existing relief globe. In particular, do not replace `frontend/src/RegionGlobe.tsx`, its NASA Blue Marble relief asset, fallback land points, drag inertia, lighting, or exhibit styling with an unrelated visualization.
