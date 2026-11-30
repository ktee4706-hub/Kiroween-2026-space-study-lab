# Hook: on-save
**Event:** file save (any file under `src/`)

When a file under `src/` is saved, remind the developer of the following checklist items relevant to the changed file:

1. If the saved file is in `src/modules/` or `src/core/`: confirm that no bare physics constants appear outside `src/core/constants.js`. Flag any numeric literal that looks like G, c, or M☉.

2. If the saved file is in `src/ui/`: confirm that no hardcoded pixel values bypass the CSS custom property system, and that new interactive elements have visible `:focus` styles.

3. If the saved file is `src/data/catalogue.js`: confirm that every entry has non-null values for `mass_kg`, `radius_m`, and `notes`, and that `notes` is at least 3 sentences.

4. For any saved file: confirm that no `import` statement references a URL starting with `http://` or `https://`.

Output a brief one-line status per check: ✅ or ❌ with a short reason.
