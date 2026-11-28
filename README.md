# FTL Full Save Editor

Open `index.html` in a browser and choose your `continue.sav` file. The editor runs offline. Choose from the available values and use **Download copy** to export your edited run.

To display FTL sprites, choose **Load FTL artwork** and select `ftl.dat` or both `data.dat` and `resource.dat` from your game installation. On macOS these files are under `FTL.app/Contents/Resources`. The editor stores the required sprites and metadata in the current browser so they load automatically on future visits. Use **Remove artwork** to clear that copy. If the browser blocks local storage, the artwork lasts for the current session. Crew portraits show standing sprites, and weapons show their idle animation frame.

- **Ship** — choose the model, name, difficulty, hull, supplies, and reactor capacity. The original hull sprite appears under the interactive room layout once artwork is loaded. Select a room on the ship layout or use **Room or system** to edit oxygen and system levels, repair system damage, extinguish fires, or seal breaches. At a clear beacon, compatible rooms also offer system installation and removal. Removing Weapons or Drone Control moves its equipment to cargo if it fits.
- **Crew** — see each crew member’s species, health, and strongest skills at a glance. Expand the row to edit their name, species, health, or any of the six skills. You can hire crew at a clear beacon if there is room aboard.
- **Equipment** — open a slot to search for weapons, drones, augmentations, or cargo by name. Weapon and drone slots show power requirements and can move equipped items to cargo at a clear beacon. Use the arrow keys to browse search results and Enter to select. Newly equipped weapons and drones start unpowered.

Changing ship models at a clear beacon opens a refit preview. Review the changes and choose **Apply refit** to install the new layout, systems, and starting equipment. Your crew, supplies, and cargo carry over. Use **Review** to see changes since you opened the file or downloaded a copy, and **Undo** to reverse an edit.

The editor supports vanilla FTL save formats 2, 7, 8, 9, and 11. For custom layouts, the available controls depend on which fields the editor can read. Quit FTL before replacing your save and keep a backup of the original.

Run the format and ship-refit checks with `node --test`.
