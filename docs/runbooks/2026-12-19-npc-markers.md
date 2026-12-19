# Runbook: Find NPCs easier (minimap icons + overhead markers)

- **Status:** in progress
- **Started:** 2026-12-19 SGT
- **Last updated:** 2026-12-19 SGT
- **Owner:** main session

## Goal

User: "How can I find the NPCs easier? Minimap? HUD?" Decided: both — minimap icons (quest ! / ?, shop, bank) and
overhead ! / ? above NPCs in 2D and 3D.

## Tasks

- [x] M1 npcQuestMarkers — story (mutant red)
- [x] M2 npcMarkerSource + world.setNpcMarker (3D minimap part dropped) — graphics (mutant red)
- [x] M3 vfx.setNpcMarker 2D (bob by motion level) — vfx (mutant red)
- [x] M4 minimap icon overlay (2D + 3D modes; s.minimapMarkers; vector fallback until npcMarkerSource) — hud (mutants red); 3D-minimap part dropped from M2 to avoid duplicates
- [x] MM1 overlay rotation sign flipped (+yaw), N keep-out, .minimap3d inset; wedge = world edge — integrator (mutant red; phone 3D shots viewed by agent)
- [ ] M5 wire markers + roles into scenes/minimap — integrator
- [ ] Push + notify user

## Log

- 2026-12-19 M2 + MM1 done. v0.5.1 pushed (minimap fix; marker code unwired). M5 next.

- 2026-12-19 user screenshot: minimap weird after rotating 3D view → MM1.

- 2026-12-19 v0.5.0 deployed (7b5fd11). M1 done; M2/M3/M4 dispatched in parallel.
