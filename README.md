# FTL Full Save Editor

Open `index.html` in a browser and choose an FTL `continue.sav`. The editor runs offline and downloads a separate copy of your run.

**Quick edits** covers ship resources, crew skills, and weapon loadouts. **All parameters** lets you search the decoded save, filter by section, and edit individual fields. Select a collection such as Cargo or Augments to add or remove entries. Use **Edit as JSON** for nested records and other lists. Switching modes carries your edits forward.

The editor recognizes vanilla save formats 2, 7, 8, 9, and 11. Fields depend on the version and what is present in the run. For example, a nearby ship has its own crew, rooms, systems, and combat state. Some serialized fields still have unknown meanings. Trailing bytes are preserved and exposed as hexadecimal data. If the quick editor can open a modded save whose full layout is unknown, All parameters offers a hexadecimal view.

Export checks the binary layout, including record counts and conditional fields. FTL also uses blueprint IDs, room references, and gameplay rules that depend on the installed game data. Keep the original save when testing advanced changes in game.

Run the format checks with `node --test`.
