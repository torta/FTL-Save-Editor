# FTL Full Save Editor

Open `index.html` in a browser and choose your `continue.sav` file. The editor runs offline. Select values from the dropdowns and use **Download copy** to export your edited run.

- **Ship** — choose the ship model, name, difficulty, hull, supplies, reactor capacity, and system levels. Under **Ship systems**, install or remove systems compatible with your layout at a clear beacon. Switching between a Medbay and Clone Bay uses the same slot. Removing Weapons or Drone Control moves its equipped items to cargo if they fit. The available choices reflect the save’s Advanced Edition setting.
- **Crew** — choose names, species, health, and training levels for all six skills. You can hire crew at a clear beacon if there is room aboard.
- **Equipment** — choose equipped weapons, drones, augmentations, and cargo. Newly equipped weapons and drones start unpowered.

Changing ship models at a clear beacon installs the new model’s layout, systems, and starting equipment. Your crew, supplies, and cargo carry over. Use **Undo** to reverse a change, or reopen the original file to start over.

The editor supports vanilla FTL save formats 2, 7, 8, 9, and 11. For custom layouts, the available controls depend on which fields the editor can read. Quit FTL before replacing your save and keep a backup of the original.

Run the format and ship-refit checks with `node --test`.
