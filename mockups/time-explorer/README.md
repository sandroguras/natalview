# NatalView Time Explorer V10

Standalone English prototype. It is outside the SvelteKit application and its deployment routes. From the repository root with the locked npm dependencies installed, run

```sh
node mockups/time-explorer/build.mjs
node --test mockups/time-explorer/*.test.mjs
```

Open `.cache/Time-Explorer.html` locally. An optional first argument to the build script changes the output path. Edit `explorer.html` and the calculation modules here. The builder substitutes the marked comments with the modules, NatalView tokens, fonts, Three.js and the bundled Swiss Ephemeris engine and data. The generated file works offline.

## Exploring the workspace

- **Custom** opens the saved pane arrangement or the House Tower, Planet Rose, Threads and Wheel. **Research** opens Connections, Aspect Timeline, Eclipse Atlas and Planetary Cycles.
- Click a pane, then use **Views** or Ctrl/⌘ K to replace it. Drag its grip to swap panes, or click the grip to swap with the next pane. Double-click the scene to maximize or restore. Ctrl/⌘ Z and Shift Ctrl/⌘ Z undo and redo layout changes.
- **Library** searches the views and keeps recent and starred views in local browser storage. Drag a result onto either half of a pane to insert a view before or after it. At four panes, dropping replaces the target.
- Use each pane’s person selector to add or edit comparison chart B. The gear controls the time source, planet lock and view settings. Choose a pair or a natal return in Planetary Cycles. Use **◎** in Planet Rose to switch projections.
- Open **ⓘ** or click a caption to inspect a pane. Drag the inspector by its heading or dock it alongside other readings. Select a house number for its ruler, occupants and upcoming crossings. Exact dates adjust the linked clock or the pane’s independent time.
- **Export** previews the active canvas and its caption. Wheels, the Explorer, declination plots and research charts export SVG paths and text with simplified lighting. The four spatial scenes use an embedded snapshot. Use **Print / PDF** to save through the browser. Table views do not have canvas exports.
- **Save layout** updates Custom. **Layouts** stores named arrangements. Chart inputs and locked dates are session-only. Layout names are stored in local browser storage, so avoid putting personal details in them.

- **Charts** creates up to 26 lettered charts in this tab. In the gear menu for A, select the other chart to compare. For B onward the other chart is A. Saved layouts retain letter assignments where available. Reloading clears chart details.
- Right-click a scene for point actions. Use the Wheel gear for a minimal display or toggle individual rings. Threads offers 10, 30 and 100 years. The transport includes UTC time, hour and day windows and minute and hour playback speeds.
- Readings combine conventional astrological themes with measured angles and calculated events. The sign-change scan samples every day (six hours for the Moon) and may miss a very brief reversal near a boundary.

## Chart techniques

The Wheel supports every technique. Compatible views retain their projection when changing technique. Other options are disabled. House Tower supports comparisons with a house grid, Threads can follow the most recent solar return and Connections plots contacts. Synastry compares the other person's planets with the selected person's birth chart. Composite uses short-arc midpoints without houses. For exactly opposite points it takes the midpoint 90° after the lower normalized longitude.

Secondary progressions advance one day per 365.2422 days of life. Solar arc applies the progressed Sun's displacement to all natal planets. Solar return takes the most recent return at or before the selected instant and uses the birth location for houses when available.

## Interpretation and scope

The Rose projects geocentric Cartesian vectors in AU and joins successive local minima. Its heliocentric mode plots the orbits of Earth and the selected planet with chords between simultaneous positions. Threads uses sampled outer-planet tracks and 365.25-day years. House widths follow the selected cusp system. The timeline plots absolute deviation from the aspect, capped at three orb widths. Eclipse times are global maxima, not local visibility forecasts. Cycles uses a ten-year window and may have no crossings for a slow pair. Timings are numerical estimates for smooth planetary ephemerides.

WebGL2 supplies the solid geometry in the workspace. Canvas draws labels and analytical plots and provides line projections when WebGL2 is unavailable. The standalone prototype uses synthetic sample data and English labels. It has no server-side chart storage.
