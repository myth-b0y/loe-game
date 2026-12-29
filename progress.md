Original prompt: okay lets go ahead and start with the checkpoint bug and smooth out the card selection process for higher waves.

make sure you dont overwrite previous builds in teh git so we can alwasy roll back builds if we need to

- Preserved commit 7c11a65 on rollback/pre-checkpoint-prep and main. Work is isolated on feature/checkpoint-prep.
- Reproduced Path and Core rollback after a successful prep selection. Found overlapping Evolution completion callbacks.
- v1.3.2 uses cache 13.2.0 and schema 8. Checkpoint picks now return success explicitly, and a pending Evolution finishes once without using another pick. The header, progress and last selection remain visible across offers.
- Corrected a null title preview on fresh slots and delayed legacy version stamps identified during browser testing.
- Passed 31 syntax checks and all seven validation scripts. Extended the run-depth test to exercise the checkpoint flow.
- Chromium checks with disposable game data covered waves 10, 30 and 100. Confirmed 40 selections at level 41 on wave 100, one countdown, retained ranks, rapid repeat inputs, AUTO, reroll, Banish, keyboard focus, reduced motion, a forced PACKFIRE, and an ordinary draft after prep.
- Inspected narrow phone, landscape and desktop layouts. Physical device testing remains open. No changes to the other three planned features.
