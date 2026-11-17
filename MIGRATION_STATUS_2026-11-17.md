# Triglav v11.0.0 — GitHub import status

This file documents the state after the root-layout cleanup.

## Current working tree
- Repository: `nickkessart-blip/Triglav`
- Branch: `main`
- Current build: v11.0.0, project root.
- The full source was promoted from `triglav/triglav-2d-v11.0.0/triglav-2d/` to the repository root.
- 375 source files were moved; `BUILD_MANIFEST.json` lists 374 files besides itself. All 374 paths are present.
- `asset-pack.json` references 126 assets; all 126 paths are present.

## Preserved history
- `archive/v10.10.0/` — 187 files from the prior release snapshot.
- `archive/v10.9-series/` — earlier working folder, including backups.
- `archive/legacy-copy/` — older duplicate copy.
- `archive/triglav-2d_10_4.7z` — original archive preserved unchanged.

## Historical incomplete import branch
The branch `project/triglav-v11.0.0` records an earlier staging import: 78 text/code/config/test files copied from 375 and 297 binary or oversized files omitted. It is not the current playable source. It remains intact for traceability; no empty placeholders were created.

## Verification boundary
The current main-tree check confirms manifest paths. It does not independently recalculate SHA-256 for binary blobs or execute browser tests. Refer to `TEST_RESULTS.json` and the test documentation for recorded automated checks. Human and device acceptance remain open.
