Original prompt: okay lets go ahead and start with the checkpoint bug and smooth out the card selection process for higher waves.

make sure you dont overwrite previous builds in teh git so we can alwasy roll back builds if we need to

- Preserved commit 7c11a65 on rollback/pre-checkpoint-prep and main. Work is isolated on feature/checkpoint-prep.
- Reproduced Path and Core rollback after a successful prep selection. Found overlapping Evolution completion callbacks.
- v1.3.2 uses cache 13.2.0 and schema 8. Checkpoint picks now return success explicitly, and a pending Evolution finishes once without using another pick. The header, progress and last selection remain visible across offers.
- Corrected a null title preview on fresh slots and delayed legacy version stamps identified during browser testing.
- Passed 31 syntax checks and all seven validation scripts. Extended the run-depth test to exercise the checkpoint flow.
- Chromium checks with disposable game data covered waves 10, 30 and 100. Confirmed 40 selections at level 41 on wave 100, one countdown, retained ranks, rapid repeat inputs, AUTO, reroll, Banish, keyboard focus, reduced motion, a forced PACKFIRE, and an ordinary draft after prep.
- Inspected narrow phone, landscape and desktop layouts. Physical device testing remains open. No changes to the other three planned features.

## v1.3.3

User request — Fix save protection, Engineer transactions, research and launch. Keep Git rollback points. Preserve the existing balance and skip purchases without an effect.

- Started feature/v133-station-fixes from c328395. The v1.3.2 snapshot remains on rollback/pre-v133 and feature/checkpoint-prep. The v1.3.1 snapshot remains on main and rollback/pre-checkpoint-prep.
- Retained schema 8 and advanced the runtime cache to 13.3.0. Save reads isolate slots. Writes retain unrelated records, preserve the previous healthy archive and keep a recovery snapshot before modifying a partially damaged archive. New / Load locks unreadable records and offers JSON export. Repair and import remain manual.
- Connected Engineer comms to the current refit and Module offers. One purchase per visit uses run salvage after success. A rank-seven refit can trigger an Evolution before departure.
- Routed R&D through the Foundation catalog. The live limits are Fire Control 5, Drone Development 6, Flight Development 6, Tactical Systems 5 and Ship Engineering 5. Operations has no active benefit. Unsupported ranks are retained for old saves and unavailable for sale. Flight models require ranks 2, 4 and 6, plus the appropriate hull.
- Combined readiness and Launch in the fixed Station footer. One modal handles checkpoints. The pilot is required and unarmed launches require an explicit choice. Drone Control uses the assigned seat for draft eligibility.
- Passed 36 syntax checks, all eight Node validations and scripts/browser/v133.cjs in Chromium. The browser checks cover damaged records, overwrite and delete, failed research writes, seven hulls, repeated inputs, launch through wave 500 selection, wave 10 prep, and wave 19 and 39 trades. Also checked legacy reload, a rank-seven refit with one Evolution and normal departure, mobile and landscape layouts, and a localhost smoke run.
- Physical-device testing and the hosted GitHub workflow remain unverified. No deployment or remote branch changes.
