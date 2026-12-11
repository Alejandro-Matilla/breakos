# BreakOS

BreakOS is a local-first dashboard for planning Christmas break from December 13, 2026 through January 10, 2027. It includes a calendar, an Isaac Lab / Isaac Sim project roadmap, a Summer 2027 internship pipeline, fitness logs, and analytics.

## Run locally

1. Extract the ZIP and open the `BreakOS` folder in VS Code.
2. Install Node.js 22 or newer if needed.
3. Open the VS Code terminal in the project folder and run:

   ```sh
   npm ci
   npm run dev
   ```

4. Open the local URL printed by Vite, usually http://localhost:5173.

Run `npm run build` to type-check the source and generate the production build in `dist/`. Use `npm run preview` to check that build locally.

## Use the dashboard

- The dashboard opens on today's date. If your break has yet to start, use **View next planned day** or pick a date.
- Use **Schedule templates** on a dashboard or calendar day to replace its unfinished template blocks. Custom activities and completed blocks are preserved. Use the edit pencil to change an activity's time, date, or category.
- Drag planned activities to a different day in calendar Week or Month view. To change the time, open the activity editor. Use **Actual** to review completed activities and detailed logs.
- Completing a scheduled RL or fitness activity credits its scheduled duration or distance when applicable. Use its **Log actual activity** button to replace the estimate with measured values. Applications count by their applied date. Strength exercises sharing a date and session name count as one workout.
- **Settings & data** lets you change dates and targets, fill empty days after extending the break, export or import JSON, and reset the workspace. The light/dark toggle is in the top bar.
- Data lives in your current browser profile and site origin. Export a JSON backup before switching browsers, changing the URL, or clearing site storage.

## Push to GitHub

For an existing repository, copy the extracted project files into your local checkout, including `.gitignore` and `package-lock.json`. Review and commit the changes in VS Code Source Control, then push your branch. For a new repository, use **Publish to GitHub** in VS Code Source Control or add your GitHub remote from the terminal.

The source, lockfile, and README are ready to commit. The generated build and dependencies are ignored by Git. Keep personal JSON backups outside the repository.

## Project layout

- `src/data.ts`: seed plan, persistence validation, date utilities, and metrics.
- `src/main.tsx`: navigation, storage, and record editing.
- `src/planning.tsx`: dashboard, day planning, and calendar.
- `src/trackers.tsx`: RL, applications, fitness, and analytics.
- `src/fields.ts`, `src/ui.tsx`, and `src/styles.css`: form schemas, shared components, and design.
