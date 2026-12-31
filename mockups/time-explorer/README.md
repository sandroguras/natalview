# NatalView Time Explorer V89

The English V89 prototype supplies the main interface at `/workspace/`. The hosted version opens the dashboard and the newer timing workspace as separate tools. The offline build keeps the original dashboard behaviour. From the repository root with the locked npm dependencies installed, run

```sh
node mockups/time-explorer/build.mjs
node --test mockups/time-explorer/*.test.mjs
```

Open `.cache/Time-Explorer.html` locally. An optional first argument to the build script changes the output path. Edit `explorer.html` and the calculation modules here. The builder substitutes the marked comments with the modules, NatalView tokens, fonts, Three.js and the bundled Swiss Ephemeris engine and data. The generated file works offline.

[Competitive review and design backlog](competition.md)

## V89 Touch navigation

On touch screens, choose **Scroll page** to swipe vertically over a studio chart, or **Move chart** to give the chart the full gesture. The switch stays visible during scrolling and remembers only this preference. Mouse-only layouts keep their existing controls. In Chrome at 844 × 390 a vertical swipe moved the page 130px in Scroll page and 0px in Move chart. Touch checks used emulation. Mobile Safari still needs a device check.

See [Claude’s product and design review](app-review.md) for the next app priorities.

## V88 Pane sizes

Open a studio above 700px wide and use the split selector beside the pane count. Choose equal widths or give either side 67% of the space. Three and four panes also offer taller top and bottom rows. Each preset resets the other axis to equal shares. Drag a divider for a custom split, or focus it and press the matching arrow keys in 3 percentage point increments. Home and End select 30% and 70%. Undo and Redo include these changes. Save layout retains the split. Stacked phone layouts and expanded single panes hide the selector.

V87 added the [linked profection timeline](competition.md#shipping-app) in the local SvelteKit app.

## V86 Touch controls

Pane headers, Layers and the planet strip now keep 44px touch targets on landscape phones and tablets. The local app also increases the Map back button’s touch area in city details.

## V85 Annual profections in the local app

The single natal result in the SvelteKit app now includes **Annual profections** below the chart data table. Open it to select an age or one of twelve equal monthly periods. The chart’s Ascendant determines the whole-sign sequence. Age zero begins in the first house. Birthdays use the UTC birth moment, with 29 February mapped to 28 February in non-leap years. The visitor can inspect ages 0–200 and return to the current year. Unknown birth times display a localized explanation.

The app and standalone **Time lords** pane share the tested TypeScript birthday functions and traditional rulers. The explorer build bundles them locally. Neither view requires a calculation service. The app controls are available in all 13 locales. This is a local pilot and has not been deployed.

## V84 Multi-event study

**Multi-event study** pairs the study with a trial wheel and an unchanged natal wheel. Enter 3–12 distinct event dates or fill a blank form with illustrative dates. Choose ±30, 60 or 120 minutes and an integer seed. Select **Compare**. Drag on the score curve, move the slider with arrow keys or inspect the peak. **Show on trial wheel** applies the selected offset to the temporary trial. **Original** returns it to zero. The existing **Birth time study** retains its single-event workflow.

Each date is evaluated at noon UTC. Each candidate minute uses the natal tropical Ascendant and Midheaven. Among Mars through Pluto, the nearest conjunction, sextile, square, trine or opposition to either angle contributes 100 points at exactness, decreasing linearly to zero at a 2° orb. The score is the mean across dates. Comparison sets preserve the number of distinct dates in each UTC year after birth. Every one of 99 sets searches the same minute grid. Repeat with the same seed and dates to reproduce the scores. Results are marked inconclusive below five dates, below 50 points or when five or more comparison sets score at least as high. These heuristic thresholds do not validate a birth time. This tool is exploratory and limited to latitudes up to 65° north or south.

Dates and per-event contacts stay in the open study and are cleared by **Clear** or replacing the pane. Both quick-save and named layouts omit the trial offset. A study report includes aggregate results and the offset scores. The event dates and individual contacts are excluded. A separate trial wheel report can still show the trial chart, so review workspace reports before sharing.

## V83 Distribution through bounds

Open **Distribution through bounds** for two synchronized tracks beside the wheel. Click or drag on either track to compare the Egyptian and Ptolemaic rulers at the same age. Arrow keys move between periods on the focused track. The previous and next buttons move through the selected table. **Pane date** returns to the date of that chart, clipped to ages 0–120. Selecting a row inspects a period. Preview its start or end before changing the chart clock. CSV includes both tables, direction, time key, ruler, longitude limits, UTC dates and rotation arcs.

The tropical Ascendant advances through bounds by oblique ascension. A boundary begins when its zero-latitude ecliptic degree rises. Direct and converse use increasing and decreasing meridian right ascension. The two keys use the V82 rates. At exact boundaries the entering period wins. The visible interval is clipped at birth and age 120. The model requires coordinates and supports latitudes through ±65°. All dates are symbolic.

The tables follow the [Egyptian print on PDF page 65](https://www.astro.nu/wp-content/uploads/Ptolemys-Tetrabiblos-.pdf#page=65) and the [Ptolemaic print on PDF page 68](https://www.astro.nu/wp-content/uploads/Ptolemys-Tetrabiblos-.pdf#page=68) in Book I of the Tetrabiblos. Where the Ptolemaic print stacks alternatives, V83 uses the upper readings except in Leo, where it uses Saturn first and Venus third so each ruler occurs once. Other editions can differ. The tests check the totals and use Swiss house calculations to verify Ascendant transitions immediately before and after each boundary across five locations.

## V82 Primary directions

Choose **Primary directions** to pair the new timing pane with the wheel. Select a planet, angle or rotation direction. A row shows the rotation needed for a natal planet to reach the eastern horizon (AC), western horizon (DC), upper meridian (MC) or lower meridian (IC). The dial measures this rotation from zero. Use **Next from pane date** to inspect the next event or **Preview date** to change a clock. The paired wheel displays the chart at that symbolic date according to its own settings. The existing **Directions** view still calculates solar arcs.

**Mundane** uses fixed equatorial positions from Swiss Ephemeris. **Zodiacal** projects the tropical longitude onto the ecliptic before conversion to equatorial coordinates. Direct rotation increases the right ascension of the local meridian. Converse decreases it. Bodies that never cross the horizon retain their meridian events. Neither mode includes secondary motion or aspects to intermediate house cusps.

The Ptolemy key advances 1° per year and Naibod advances 0.98564736°. Dates use 365.2422 days per year. The list and CSV stop at age 120, so changing keys can move an event outside the list. The preview is disabled beyond the workspace timeline. These are symbolic dates, with precision limited by the recorded birth time.

The numerical tests compare the rounded intermediate angles and historical timing table in [Houlding’s worked example, pp. 12–14](https://www.skyscript.co.uk/easy_directions.pdf#page=13) using a synthetic epoch. Separate tests rotate the observer’s longitude and check altitude and azimuth independently.

## V81 Local electional conditions

In **Electional search → Match windows**, choose **Horizon** or **House** on any condition. For example, set the Sun above the horizon and the Moon in House 10. Results use the location of the pane chart and the search dates in UTC. Changing location invalidates local results. Coordinates stay on the device and are omitted from the window CSV.

Horizon uses the geometric altitude of the planet’s centre without refraction, terrain or parallax corrections. Whole-sign houses are calculated at the search instant from the tropical Ascendant. Changing the wheel’s house system has no effect on this search. House filters are limited to latitudes from 60° south to 60° north. Horizon filters remain available outside that range.

## V80 Electional search

Choose **Electional search** to pair **Match windows** with the wheel. Set a UTC start date and a 7, 30, 90 or 365 day span. **Pane date** copies the pane’s current UTC day. Combine up to eight conditions. A window must satisfy every condition simultaneously. The calculation uses tropical geocentric positions even if the wheel uses a different reference frame. Phase splits at new and full Moon. Aspects use unsigned separation with an inclusive tolerance of 0.1° to 10°.

Select Search to calculate, then select a window to preview its midpoint or move the linked timeline. Results are clipped to the search range and displayed to the nearest second. Export the pane as CSV to keep the times and conditions. Changing a condition or cancelling clears results. Searches use adaptive sampling and numerical refinement. Very short events near stationary points may be sensitive to numerical precision.

## V79 Chart exchange

Open **Charts → Import or export charts**. Preview a local UTF-8 CSV or AAF file of up to 256 KiB and 250 records. The preview marks invalid rows and leaves likely duplicates unchecked. Duplicate checks compare UTC seconds and coordinates rounded to arcseconds. Selected records fill free slots in order, starting after the existing charts. The first new chart opens in the active pane. Reloading clears session imports. Use Saved charts separately for deliberate persistence.

**CSV** preserves local civil time, IANA zone and coordinates. A downloadable template shows the columns `date,time,zone,latitude,longitude,utc`. UTC is optional except during a repeated local hour. Unknown times and clock gaps are rejected. Coordinates may both be empty. Latitude is limited to ±89.99° in the workspace.

**AAF** supports a subset of the [Astrodienst exchange specification](https://www.astro.com/astrowiki/en/AAF). It expects one A93 and one B93 per chart, a known time, and either a Julian date or a numeric offset and daylight flag 0 or 1. A supplied Julian date takes precedence. The UTC instant must be within one second of a whole minute. AAF export uses UTC and coordinates rounded to arcseconds. Use CSV for original zones and historical second-based offsets. Neither format imports or exports names or notes. Downloaded files still contain private birth details.

## V78 Releasing studio

**Zodiacal releasing** pairs the wheel with four nested timing levels for each of Spirit and Fortune. The active sign buttons select a track and set the scale to twelve years, one year, three months or thirty days. The buttons describe the pane clock. Selecting a different band inspects it without moving the clock. Drag across the plot to seek or use the arrow keys to change tracks and periods. CSV includes all eight rows and the full boundaries of every visible period.

The default units are 360 days, 30 days, 60 hours and 5 hours. Each sign uses its own count of units. Child periods start at the parent sign and stop at the parent boundary. After twelve signs, any remaining interval continues from the opposite sign. A diamond identifies this jump, called loosing of the bond. **Next bond** previews the next jump for the selected level and lot. Level 1 has no jump and previews level 2. The alternative 365.25-day setting scales all four units.

## V77 Timing studio

**Timeline** shares the clock with Connections and Tunnel. Select a band to read its interval and preview the start or end. Drag to seek, use up and down to change tracks and left and right to step across boundaries. Enter previews the start. **Go to first month** moves the active clock to the selected period’s start and zooms to 30 days. **Restore date and range** returns to the previous instant and scale. Changing the scale manually clears that shortcut. CSV includes the full boundaries of all periods intersecting the viewport.

Profections advance from the rising sign at UTC birthdays with twelve equal subdivisions. Firdaria uses birthdays and seven equal planetary sub-periods. The two nodes are undivided and come last unless the night option puts them after Mars. See [Firdaria](https://www.astro.com/astrowiki/en/Firdaria).

[Zodiacal releasing](https://www.projecthindsight.com/articles/Zodiacal%20Releasing%20-%20John%20Kerry.pdf) uses the tropical lots of Spirit and Fortune, reversed by night. A complete minor circuit continues from the opposite sign. [Decennials](https://horoscopes.astro-seek.com/decennials-traditional-astrology-calculator) begin with the sect light and follow natal zodiac order in 129-month periods. The day track advances the opening lord every 129 days. Both techniques use 360-day years by default. Choosing 365.25 days scales all their subdivisions proportionally.

## V76 Local panorama

**Around you** pairs a first-person sky with Sky Dome. Follow a moving body or one of twelve fixed natal degrees at the chart location. Drag or use arrows to pan freely. Change the magnification, grid, labels and layers independently. CSV includes both layers in degrees with azimuth measured eastward from north.

Crossings use geocentric body centres or fixed tropical degrees at zero ecliptic latitude, with no terrain, parallax or refraction. The next crossing and the one after it each use a 26-hour search. Select a crossing to preview it in one pane or move linked panes.

## V75 Family charts

**Runs in the family** pairs the current natal chart with up to three other charts in this session. Assign a parent, partner or child from Charts or add a chart directly in the selector. Roles are temporary and never saved in layouts. The sample replaces all four slots with synthetic examples until you leave it. Clearing roles leaves session charts intact.

Shared placements match the same planet and tropical sign across charts. The heading counts distinct shared placements. The diagram shows up to 36 closest pairs and the list and CSV include all matches. Major aspects compares all ten bodies across each pair using conjunctions, sextiles, squares, trines and oppositions with a configurable orb. Select a planet to limit results to matches involving it.

## V74 Planetary descent

**The way down** pairs the symbolic journey in Macrobius’s [Commentary on the Dream of Scipio, I.12](https://canesnobiles.com/files/pdf/lat-014-commentary-on-the-dream-of-scipio.pdf#page=109) with Wheels within wheels. Step through the spheres from Saturn to the Moon, reach Earth and return to the opposite gate. Playback, speed and scrubbing affect the illustration independently of chart time. Reduced motion advances a stage per press.

The traditional gates sit at tropical 90° and 270°. Galactic mode uses the intersection of the Galactic and ecliptic planes at the pane date, computed with Astronomy Engine. Swiss Ephemeris supplies the seven tropical longitudes. Earth has no geocentric longitude in the CSV. The path and relative sizes are illustrative.

## V73 Sign rooms

**The endless room** represents the 1,728 combinations of tropical Sun, Moon and Ascendant signs. Room numbers follow Sun, then Moon, then Ascendant in Aries-first order. Rotate or zoom the lattice, choose another sign on any axis, or restore Chart signs to follow the pane date.

Visit search intersects successive Sun, Moon and Ascendant sign intervals at the chart location over 400 days on each side of the pane date within the supported range. Results use Swiss Ephemeris and export UTC intervals. Preview opens the midpoint of the selected interval. Search is disabled at absolute latitudes of 66.5° and above where the rising sign can jump.

## V72 Celestial circles

**Wheels within wheels** pairs four concentric rings with the Milky Way view. The local geometric horizon, celestial equator of date, ecliptic of date and Galactic plane share the same centre. Radius is a visual aid. Astronomy Engine supplies the rotations. Swiss Ephemeris supplies tropical positions for the ten planets and named Bayer stars brighter than visual magnitude 5.

Each star appears once on its nearest great circle if within the selected angular distance (5° by default). The planets always project to the ecliptic. Rotate by dragging or using arrow keys, zoom, choose a marker or isolate its circle. Hiding a circle removes its markers from the selector and CSV. The exported circle angles are azimuth east of north, right ascension in degrees, tropical longitude and Galactic longitude respectively. Distances are unsigned.

## V71 Solar activity

**The winged Sun** shows daily group positions on the solar disk. Select a marker, use the group selector or press up and down on the diagram. The wings plot daily group latitudes up to eleven years before and after the report. Select a wing point or use the date controls to preview another report. Chart day restores the link to the pane clock. CSV exports the displayed report. X increases rightward and Y downward in disk radii. North is up and east is left.

[David Hathaway’s Solar Cycle Science archive](https://solarcyclescience.com/activeregions.html) supplies the Greenwich and USAF/NOAA observations. Coverage is May 1874 through October 2026. Before 1982 the archive gives daily groups without individual counts. From 1982 midnight reports default to the close of the chart’s UTC day, with an opening option. Missing records and dates outside the archive are distinct from quiet days. Some archive entries are interpolated. Areas use the reported foreshortening-corrected millionths of a hemisphere without cross-era calibration. Markers are illustrative and enlarged by default.

To rebuild `groups71.bin`, download the 1874–2024 ZIP archive and g2025.txt and g2026.txt from the linked archive into one directory. Run `python3 pack71.py /path/to/downloads` here. The offline builder embeds this daily index and decodes it on first use.

## V70 Rainbow sky

**Rainbow sky** pairs Your rainbow with Every horizon at the chart location. The model centres the primary bow on the point opposite the Sun. It intersects a 42° circle with the astronomical horizon and converts each marked direction to tropical ecliptic longitude using Swiss Ephemeris. The secondary bow is illustrative. The display models geometry only and has no weather or terrain input.

Pick a direction on the chart or in the selector, centre it, pan with the pointer or arrow keys and toggle the secondary bow or the part below the horizon. CSV includes azimuth from north, geometric altitude and tropical longitude. Every horizon exports the altitude of each planet for each displayed city.

## V69 World horizons

**World horizons** pairs Every horizon with The light over you. The local horizon is a unit circle. Each named city is mapped to its own stereographically projected Hopf fibre relative to the chart location. The drawing samples city centres, with coincident locations merged and the exact antipodal projection singularity omitted. The rings show relationships between locations. Their sizes are not geographic distances.

Pick a city or a planet, rotate the view or change the zoom. Planet positions above the home ring use the chart location. The readout and CSV compare geometric altitudes at the chart time using Swiss Ephemeris. The Sun is labelled on the edge within 1.5° of the horizon, in twilight below that band down to −18°, and otherwise in day or night. This visual classification does not model atmospheric refraction or terrain.

## V68 Zodiac knots

**Zodiac knots** pairs Knots of time with Connections on the natal chart. The centre of each sign advances 90° around a torus and 120° around its cross-section. These two cycles trace a single (3,4) torus knot, meeting the four element hoops and three quality hoops. Planet markers follow longitude continuously. Group membership uses half-open 30° signs.

Drag or use arrow keys to rotate. Choose a planet, sign or hoop in the diagram or selector. The element and quality buttons count the ten displayed bodies. CSV records each planet’s longitude, sign, element and quality.

## V67 Aspect strip

**Aspect strip** opens The strip of aspects and Connections on the natal chart. The ten bodies make 45 unordered pairs. The strip doubles the midpoint longitude and maps the shorter angular separation to distance from its centre. The width coordinate flips sign at the seam so swapping two planets leaves the point unchanged. Conjunctions fall on the single continuous edge and oppositions on the centreline. Sextiles, squares and trines follow paired tracks between them.

Rotate by dragging or using arrow keys. Select a crossing or use the ranked pair menu to inspect a separation and its gap from the nearest major aspect. Choose a planet to browse its nine pairs. The local orb defaults to 5° and is adjustable independently of the wheel. Each angle button shows its count within the orb and jumps to the nearest pair on that track. All pairs reveals the remaining points. CSV includes all 45 pairs in order of increasing gap.

## V66 Sky twins

**Sky twins** opens two views of The great year, one before birth and one after. Each offers five ranked dates per period, including a first-century option, and a planet selector for individual angular differences. Drag or use arrows to rotate. Replay and the slider interpolate the seven shortest arcs between birth and the selected match. The in-between frames are illustrative. Set chart time is available inside the shared chart clock range (1801–2397). CSV covers all three lists.

The local search uses Swiss Ephemeris with the Moshier option for a consistent tropical frame over 100–2999 CE (proleptic Gregorian). It samples returns to the natal lunar longitude, excluding a year either side of birth. It screens candidates using angular speed allowances, refines the lunar crossing and ranks the mean absolute circular longitude gap across Sun through Saturn. Results are ranked lunar returns, with no claim of exhaustive continuous-time optimisation. Concurrent panes share the calculation for an identical birth instant. Rankings are independent of the zodiac display preference.

## V65 Planetary seals

**Planetary seals** pairs The seals with Correspondences. Choose one of seven traditional planets, or use Chart ruler with a known Ascendant. Drag or use the arrow keys to rotate the raised square. Flat removes perspective. Inspect tiles on the canvas or by number to see row and column arithmetic. Totals toggles edge labels. CSV includes one row per tile.

Trace follows a schematic grid adaptation of [Agrippa’s planetary characters, Book II, chapter 22](https://esotericarchives.com/agrippa/op2.htm). Number path follows the sequence used by Correspondences instead. Scrub either trace with the slider. Reduced motion advances one eighth per press. On-path flags count sampled points within 0.39 cell widths of the centre on both axes. This is a geometric convention for these drawings.

## V64 Planet symbols

**Planet symbols** pairs Correspondences with Wheel. Choose a planet or follow a thread from the wheel, then use the row selector or arrow keys on the diagram to inspect each step. The expandable list gives a text version for the selected planet. CSV includes all seven columns and the active roles. Chart ruler uses the traditional ruler of the birth Ascendant. Day and hour follow local sunrise and the current chart instant, including the preceding planetary day before dawn. Missing locations and incomplete polar sunrise cycles leave unavailable roles blank. Birth and adjacent hour buttons move the chart clock.

The symbolic associations combine several conventions. Forms are visual motifs, tarot uses [Golden Dawn correspondences](https://beltarot.app/en/learn/correspondences), square orders follow [Agrippa, Book II, chapter 22](https://esotericarchives.com/agrippa/op2.htm) and the final row traces successive integers on each square. The square entries give the common line total for consecutive integers starting at one.

## V63 Orbital geometry

Open **Orbital geometry** to pair Kepler’s nest with Why retrograde. Drag or use arrow keys to rotate the nest, step inward through the five solids, and inspect a planet by clicking it or using the orbit picker. Mercury, Venus, Mars, Jupiter and Saturn can also be selected in the adjacent pane. Earth is the observer there.

The [historical nesting order](https://online-exhibitions.library.columbia.edu/exhibits/show/political_ecologies/item/4759) sets five ratios of circumradius to inradius. The reconstruction uses concentric spheres with zero thickness and defaults to Earth at 1 AU. The scale menu fits a sphere to a selected planet at the chart instant. Compare shows dashed circles for instantaneous Swiss Ephemeris heliocentric distances, projected into the orbital diagram. The planet markers use heliocentric longitudes on the model rings. The signed percentage is the model radius minus the chart distance, divided by that distance. CSV includes the model and chart distances, longitude, percentage and reference for all six bodies.

## V62 Cosmic scale

Select **Cosmic scale** to open Universe to atom beside Voyage. Drag or use arrow keys on the canvas to rotate, tap to step inward, or play the ten stops. The slider interpolates logarithmically within each interval. Earth returns to the comparison diameter. CSV exports the reference sizes in metres. Reduced motion uses discrete stops during playback.

The scenes are schematic. Sizes refer to different landmarks, including an illustrative human height, cell and nucleus. The distance across Neptune’s orbit is a planetary reference, not the outer limit of the solar system. See [NASA on the observable universe and galaxy](https://www.nasa.gov/science-research/astrophysics/how-big-is-space-we-asked-a-nasa-expert-episode-61/), [Sun facts](https://science.nasa.gov/sun/facts/) and [NHGRI on DNA width](https://www.genome.gov/2007-national-dna-day-online-chatroom-transcript).

## V61 Cosmic rain

**Rain on your life** plots gravitational-wave candidates between birth and today. The catalog covers September 2015 to November 2025. Switch to O1 + O2 for the original eleven events, filter by network signal-to-noise ratio, or zoom to the observed years. Rotate the timeline, play arrivals in chronological order, select an event and set the chart clock. Export includes the filtered rows. Ages use Julian years of 365.25 days.

Data from the [Gravitational Wave Open Science Center](https://gwosc.org/eventapi/html/GWTC/) and [GWTC-6.0](https://gwosc.org/eventapi/html/GWTC-6.0/) via [Cardiff Gravity](https://data.cardiffgravity.org/gwcat-data/data/data.json), snapshot dated 17 December 2026. Credit LIGO Scientific Collaboration, Virgo Collaboration and KAGRA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The offline extract retains the 492 GWTC rows, excluding GraceDB alerts. It groups GWTC-6.0 under O4c according to its release and uses GPS arrival times converted to UTC. Heights use the median redshift in a flat matter and cosmological constant model with H₀ = 67.7 km/s/Mpc and Ωₘ = 0.31. These are approximate travel times. The 142 events lacking redshift appear on the floor only.

## V60 Earth tides

**The ground under your birth** pairs the solid Earth tide with the lunar phase. Start at birth, scrub the graph, step to either daily extreme, compare the Sun and Moon and move the chart clock to the preview. The horizontal scale covers the local civil day including daylight-saving changes. Export includes local time and UTC, with the following midnight as the closing sample.

This approximation uses the radial degree-two term from [IERS Conventions 2010, chapter 7](https://iers-conventions.obspm.fr/content/chapter7/icc7.pdf). Swiss Ephemeris supplies geocentric Sun and Moon positions and Greenwich sidereal time. The site uses WGS84 geocentric latitude, a nominal radial Love number of 0.6078 and a permanent tide correction relative to the mean. Component views show contributions before that correction. The graph samples 288 equal intervals. Daily extremes are refined around the leading samples. Relief is exaggerated. Higher-degree terms, frequency dependence and ocean loading are omitted.

## V59 Chart mind

**Your chart as a mind** pairs a rotating network with the wheel. Switch between nerve cells and galaxies. Select a natal planet or a day, play the year, step through exact hits, or move the chart clock with **Go to hit**. The local preview leaves the chart clock unchanged until you jump. CSV export follows the selected natal planet.

Each pulse represents one exact crossing of an enabled aspect to one natal planet. The moving Moon is optional. Natal links use configured orbs. Birthday years use UTC birth time, with 29 February falling on 28 February in common years. The opening instant counts and the next anniversary belongs to the next year. The busiest week uses seven consecutive birthday-relative days. The longest pause counts consecutive days with no hits. Ties use the earliest interval. This visual metaphor uses NatalView’s own counting method.

## V58 Magnetic field

**Your magnetic line** compares the full internal field and its degree-one dipole at the chart location. Choose Natal for the birth epoch or move the transit clock. Follow or scrub the highlighted line, inspect its altitude and strength, and select either surface endpoint. Export includes the sampled path. The background loops illustrate the dipole in both views.

The offline [IAGA IGRF-14 coefficients hosted by NOAA](https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt) retain all 195 data rows with normalized spaces. The model interpolates five-year epochs from 1900 and applies secular variation from 2025 through 2030. Dates in 2030 use the 2030.0 endpoint. The integrator follows the normalized field with fourth-order Runge–Kutta steps from the WGS84 ellipsoid. It stops at the next surface intersection or ten reference radii. This extrapolation omits external currents, so high-altitude paths are illustrative. Surface checks use ppigrf 2.2.0.

## V57 Wave arrival

**The wave through you** pairs a replay of GW150914 with the solar neutrino view. Drag the Earth, scrub or replay the crossing, compare sites, align traces and explore the ring of directions consistent with the 6.9 ms delay. Go to event sets the chart clock. Export lists modeled site delays.

The traces use [LIGO Scientific Collaboration and Virgo Collaboration, Figure 1 data](https://dcc.ligo.org/LIGO-G1600204-v6/public), filtered observations H and L from Fig1_Data.zip. Take every fourth row starting at the first, convert seconds to milliseconds and round time and both strain columns to six decimals. Alignment linearly interpolates and inverts Livingston after delaying it 6.9 ms. The globe anchors the strongest displayed Hanford excursion to the simulated Hanford crossing. The simulated centre time varies with direction. The calculation assumes a spherical Earth of radius 21.25 light-ms and ignores measurement uncertainty. These directions illustrate timing alone.

## V56 IceCube

**The telescope under the ice** pairs an interactive detector with the V55 alert sphere. Pick an alert in either pane. The detector uses its recorded arrival direction and time, rotated to the South Pole with the zero meridian as reference. The simulated muon crosses the centre along that axis. Replay or scrub the 1,480 m track, select a lit sensor, step between arrivals or zoom out to see the surface. Export includes simulated arrival times in microseconds.

The schematic layout follows [IceCube’s detector overview](https://icecube.wisc.edu/science/icecube/) and [DeepCore description](https://docushare.icecube.wisc.edu/dsweb/Get/Document-58521/Gaisser-Venice5.pdf#page=6). Locations, string numbers and pulses are illustrative. The model uses a uniform refractive index of 1.32 and straight, unscattered rays. The radius control sets a distance cutoff. The catalog provides no individual sensor measurements. See V55 for data attribution.

## V55 Particles

**The Sun through you** illustrates the direction of solar neutrinos at the chart location. Advance by one hour or jump to the next upper or lower solar meridian crossing. The geometric chord through a spherical Earth uses a mean radius of 6,371 km. Relative flux shows inverse-square distance scaling for constant emission. Particle speed and density are illustrative. Animation starts only on request.

**Neutrinos in your chart** compares 348 candidate tracks with the natal Sun, Moon or a planet. The sky angle uses the birth-date ecliptic for both vectors. The longitude comparison uses the tropical ecliptic of each respective date. Directions have measurement uncertainty. A close longitude is a coordinate comparison and carries no implication of causation. Go to alert moves both clocks in the paired workspace. The IceCube catalog and the solar illustration represent separate phenomena.

Data attribution for `icecat55.csv` — IceCube Collaboration, [ICECAT-1](https://doi.org/10.7910/DVN/SCRUCD), via [Julien Simon’s IceCube alert dataset](https://huggingface.co/datasets/juliensimon/icecat-neutrino-alerts), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The offline CSV retains 11 columns of the 2011–2023 mirror in source order. Coordinates, ranking and UTC display are computed locally. The catalog ends in October 2023.

## V54 Eclipse journey

**Your eclipses** traces 10, 30, 80 or 100 Julian years from birth, capped at the end of the chart range. Each point is a global maximum. Choose one to move the clock and inspect the corresponding season. Drag or use the arrow keys to turn the globe. Birthplace restores the camera.

Filter by eclipse type, visibility at the chart location and conjunctions within 3° of the natal Sun, Moon, Ascendant or Midheaven. Local circumstances use Swiss Ephemeris at sea level. **Nearest path** compares the central lines of solar eclipses in the filtered list. The reported distance uses a spherical Earth with a 6,371 km radius and a refined search along the Swiss central line. A path can pass far away while a partial eclipse is visible locally. The table export includes global and local maxima and solar obscuration as a fraction.

## V53 Twilight

**Heliacal rising** estimates first morning or last evening visibility from the selected local mean solar date. Select a star on the dome or by name. Go to peak targets the current window and Next event advances to the following season. Swiss Ephemeris uses a standard unaided observer at sea level, 15 °C and 40% humidity. Visibility varies with weather, terrain and light pollution. Some stars have no event at the given latitude.

**Zodiacal light** plots a schematic plume along 60° of ecliptic longitude from the Sun at −18° or −12° altitude. Compare morning and evening or jump to the 15th of any available month. Gold marks the steepest mid-month sample with the plume tip above the horizon. The Moon button finds the next such twilight within 31 days with the geocentric Moon below −1°. Times are displayed in UTC.

**Voyage** eases between named distances and frames selections with a short rotation. The slider and reduced-motion preference bypass interpolation.

## V52 Light travel

**Voyage** moves from 30 m above the birthplace to a schematic galaxy. Use the distance stops or the logarithmic slider, drag to rotate, and select visible points or choose a source from the list. Distances to objects are geocentric. Stellar coordinates and catalog distances are held at J2000. The pink circle shows the distance light has travelled since birth, using today for a natal pane and the pane time otherwise. It is visible near the Birth light stop.

**Your light cone** shows approximate light travel times for the ten bodies using Swiss apparent geocentric distances. Use the linear scale for proportional depth or the logarithmic scale to separate nearby bodies. Go to departure moves the pane back by the selected delay. Birth restores the chart instant. Both views support arrow keys and table export.

## V51 Galactic sky

**Milky Way** plots the galactic equator and bright stars against the local horizon. Select the band, a planet or a catalog star for altitude and azimuth. The texture is illustrative. Rise and set buttons find the next geometric horizon crossing of the Galactic center from the pane time. The search refines daily altitude extrema to catch brief grazing passes. The model excludes atmospheric refraction, terrain and light pollution. Birth returns to the chart instant.

**Precession** traces the mean north celestial pole from Julian epoch −11000 to 15000, sampled every 100 years in the J2000 ecliptic frame. Select the path or scrub the year independently of the chart clock. Follow chart restores the pane time. The axis and equinox use the rotation between simultaneous geometric barycentric stellar directions in Swiss Ephemeris mean equatorial and J2000 ecliptic coordinates. The nearest star is chosen from Bayer entries brighter than magnitude 4 in the bundled catalog. Very distant epochs extrapolate stellar motion and are illustrative.

## V50 Star atlas

**13 constellations** compares equal tropical signs to the unequal arcs crossed by the ecliptic. Select a planet in either pane to center the sky map. Select a sector or use its menu to examine the angular width. The two views default to the natal instant. Switch the pane method to Transits to follow the clock.

**Constellations** shows a stereographic map. Choose a catalog star or select its dot to center it. Drag or use arrows to pan, choose a zoom level, and use Recenter to follow the planet again. The blue band is a schematic of the galactic equator. The star layer is limited to Bayer entries in the bundled Swiss file. Planet classifications use instantaneous apparent coordinates including latitude. Stars, ecliptic arcs and map geometry use the nearest UTC noon within the same calendar day.

The offline builder extracts the B1875 boundaries from the locked MIT-licensed Astronomy Engine package. The same library supplies frame rotations and constellation lookup. Boundary tests check both sides of each rendered segment against that lookup.

## V49 Planet calendar

**Cylinder** traces ten planetary longitudes from the first midnight UTC of the selected calendar month to the next. The base is the natal chart. Rotate with the arrow keys or drag, select a planet to highlight it, or select a day to move the clock while keeping the UTC time. The month arrows clamp the date to the last available day.

**Daily ephemeris** follows the highlighted body, defaulting to the Sun. Each row navigates to midnight UTC. Both panes offer exact-time navigation for new moons, full moons, planetary stations and sign changes. The calculations sample every six hours and refine detected crossings. Intervals containing a station are split at the reversal to catch brief sign visits. The CSV includes the event list and positions at six-hour intervals for the cylinder or daily intervals for the ephemeris.

## V48 Chart portraits

**Eye** places the Ascendant on the left, with planetary contacts inside the pupil. If the place is unknown, 0° Aries is used as a reference. The closest contact button alternates between its two planets. Aspect settings control the angles and orbs.

**Chart waves** doubles the reciprocal of each mean period until it falls between 8 and 16 Hz. The Sun uses the Earth’s year, the Moon uses the synodic month, and planets use approximate sidereal periods. Each sine starts at that body’s chart longitude. This is a silent illustration. The percentage is the signed mean amplitude. Peak searches the largest absolute excursion over 60 seconds at 5 ms intervals and refines locally to 1 ms. Select the overview or scrub with the slider to center a one-second window on that instant. Combine overlays the individual traces and their mean.

Both panes start at birth. Change the pane method to Transits to follow the clock. Planet selection is shared unless isolated by a pane setting.

## V47 Moon rhythms

**Lunar helix** links the Sun and its opposite at new and full moons. Choose a one, three or five year span. **The Moon’s weave** compares the current lunar path with the birth orbit and samples across a nodal cycle. Paths cover one mean sidereal month each, with latitude exaggerated fourfold. The node menu uses actual latitude crossings. Sampling is clipped at the clock limits.

Select a rung, a blue path or a menu entry to move the clock. Earlier and Later step through phases or crossings. Drag or use arrow keys to rotate. Both views use tropical coordinates. Lifetime counts unwrap phase and J2000 lunar longitude against their mean periods. CSV includes the events within the menu interval.

## V46 Shared journey

**Two lives** compares chart A with another session chart. The sample offers a synthetic chart B. Each strand starts at birth, with one dot per tropical solar return through the next return after today or the selected date. The connecting lines pair equal return numbers. Select a dot and choose **Same return** to visit its counterpart when available.

**The road between you** interpolates between the birthplaces along a great circle on a sphere of radius 6,371 km. Each percentage step moves the linked clock by the same fraction of the time between births. The midpoint uses the existing Davison convention. Outside the interval, the globe highlights the closer endpoint. The route is illustrative and says nothing about travel history. Missing or ambiguous locations leave the timeline available. CSV lists distances and interpolated times without location coordinates.

## V45 Life journey

**Every day you have lived** counts the birth instant as day one and advances in 24-hour steps. Drag the slider or select a ring to move the linked clock. The milestone menu uses UTC birthdays and counts elapsed days from zero. Leap day birthdays fall on 28 February in non-leap years. The series extends through today or the latest selected future day. Before birth the chart previews day one. Daylight uses the birth latitude, interpolated solar declination and a standard −0.833° solar altitude. Terrain, weather and relocation are omitted. Longest and Shortest search the visible range. Long histories thin the rendered rings while keeping every day available.

**Your road** separates Earth’s orbits along an illustrative time axis. Distance around the Sun integrates Swiss Ephemeris heliocentric speed sampled every four days. Galactic travel assumes [NASA’s approximate solar system speed](https://science.nasa.gov/sun/facts/) of 720,000 km/h. Both panes export daily values for the visible range.

## V44 Solar light

**The Sun’s dance** traces the geometric J2000 ecliptic position of the Sun around the solar system barycentre. The cross marks the origin. The distance readout is three-dimensional. Crossings use a nominal radius of 695,700 km. A 7-day or 14-day scan checks radial velocity reversals for grazing passages, then bisection refines each crossing. Select a sampled point to move the clock, or choose a refined crossing directly. The trace recentres near its ends. CSV lists the crossings in view.

**The planets’ light** shows apparent magnitude, illuminated fraction and angular diameter computed using [Swiss Ephemeris](https://www.astro.com/swisseph/swephprg.htm). Select a body and open the prism for a schematic of shared [solar Fraunhofer lines](https://www.eureca.de/index.php?article_id=4914&clang=1+). The illustration omits object-specific absorption and does not represent a measured spectrum. CSV includes all ten bodies.

## V43 Chart clocks

Choose **Birth** to inspect the recorded instant. **Hour check** shows the current rising interval in local time. Set uncertainty from zero to three hours either side. The rose arc covers that range and the highlighted bands show which signs can rise. Select the ring or jump to the current or next ingress. Each dial covers one Aries-to-Aries cycle, so its duration differs slightly from a civil day. Continuous rising intervals require a location below 66.5° absolute latitude.

**Your clockwork** uses Swiss Ephemeris positions and speeds. The gearing is decorative. Drag around the centre to change the active instant by one, 30 or 365 days per turn. Select a planet to inspect its speed. Both panes support left and right arrows to step a minute or Shift with an arrow to step an hour. These adjustments leave birth data unchanged. CSV includes rising intervals or planetary speeds.

## V42 Chart patterns

**Sign drum** puts the selected planet at the front of a twelve-sided zodiac. The position along its length separates planets for readability. Rotate by dragging or using the arrow keys. Select a planet on either diagram or from the menu to inspect it in both panes.

**Harmonic bloom** multiplies each longitude by an order from 1 through 24 and wraps it at 360°. The score is the length of the mean of ten unit vectors, expressed as a percentage. Opposing directions cancel. **Strongest** selects the highest score at the current instant. CSV includes all 24 scores as fractions and each folded longitude. The score describes angular clustering and has no predictive interpretation.

## V41 Eclipse cycles

**Eclipse seasons** marks global maxima within 186 days either side of the active instant. The orbital tilt is exaggerated and the two 17° sectors around the true lunar nodes are illustrative. **Saros dial** displays 223 mean lunar months. Each cell begins a quarter month before the mean new Moon. Gears illustrate the cycle. The dial recentres near either end of its window.

Select a marker or a date to jump to global maximum. Previous and Next follow chronological order within the selected solar or lunar filter. **Previous in series** and **Next in series** follow the nearest eclipse’s Swiss Ephemeris series and member number, when available. Drag or use arrow keys to rotate. CSV includes the filtered events. Global maxima do not establish visibility from a specific location.

## V40 Lunar cycle

**Moon phase** shows the illuminated fraction, phase age, distance and tropical longitude at the active time. The four markers visit the major phases of the current lunation. Previous and Next step across lunations. The Moon’s surface is illustrative. The default orientation places celestial north up. The lit fraction excludes eclipse darkening.

**Lunar eclipse** previews the closest global maximum. Select a contact or scrub from first to last penumbral contact to change the clock in both panes. P1 and P4 bound the penumbral phase, U1 and U4 the umbral phase and U2 and U3 totality. Global contacts use Swiss Ephemeris. The diagram compresses distances and approximates shadow radii at maximum. With coordinates, the geometric altitude of the Moon’s centre is shown for the preview instant. Terrain, refraction and weather can affect visibility. CSV exports phase or contact times.

## V39 Planet meetings

Choose **Planet meetings** to compare Jupiter–Saturn conjunctions as seen from Earth with the seven-planet alignment around the Sun. Both panes follow the clock. **Birth** returns to the chart instant. Rotate either diagram by dragging or using the arrow keys. Select a date, a path or an individual planet for details. CSV exports conjunctions in the displayed group or current heliocentric coordinates.

**Conjunction** plots the year around the nearest group of apparent tropical longitude crossings. Previous and Next visit individual passes, including repeated crossings within a year. **Alignment** excludes Earth and Pluto. The highlighted arc contains Mercury through Neptune around the Sun. The optional search estimates the narrowest arc in the first century after birth, limited by the supported date range. It uses the slower planets to prune intervals, samples promising intervals every six hours, then refines the best sample. It can miss a narrower minimum between samples.

## V38 Planet motion

Choose **Planet motion** to compare **Why retrograde** and **Graph**. Select Mercury through Pluto in either pane. Drag or rotate the orbit with the arrow keys and select a sampled position to jump in time. **Rx** and **Direct** jump just past stations. **Birth** restores the chart instant. Choose 30, 90 or 365 days on the graph and select a curve or a gold conjunction. The graph arrow keys step days. CSV exports the selected planet’s samples.

The orbit is a projection onto the ecliptic. The reference ellipses are two-body approximations at the current instant. The sightlines use geometric Swiss Ephemeris positions. The speed, longitude, stations and graph use apparent tropical positions. Graph conjunctions cover natal Sun through Saturn and the two angles when available. The graph uses samples up to one day apart and refines conjunction times separately.

## V37 Chart studio

**Chart studio** gives the Wheel two thirds of the workspace and stacks Connections above Tunnel. Drag a divider to change the proportions. **AC/MC** pins a 30-hour scale above the main date ruler for ranges longer than 30 hours. This is the default in Chart studio until you choose a preference, which is remembered locally across workspaces. Shorter timelines always show matching angle tracks.

Click or drag the signs to adjust the active clock without changing the long range. With the tracks focused, left and right step one minute, or one hour with Shift. Choose AC or MC and use the double arrows to reach a sign boundary. **Local** uses the active chart’s time zone. The tracks require coordinates and respect read-only natal clocks.

## V36 Sky instruments

Open **Sky instruments** to pair **Earth in the zodiac** with **Astrolabe**. Choose **Birth** or step five minutes at a time. Select planets on the drawings or below them. Drag or use left and right arrows to turn the instruments. Reset view restores their orientation. Both views need a location and support CSV export.

The Earth ring shows zodiac longitudes. The astrolabe uses a stereographic projection centred on the local celestial pole and ends at the opposite tropic. The Sun’s hour angle gives local apparent solar time, which can differ from civil time. Bright star coordinates refresh daily. Planet positions and the eastern crossing follow the selected instant.

## V35 Birth sky

**Birth sky** pairs **The light over you** and **Who saw you born** on the shared timeline. Choose **Birth** to visit the chart instant, or follow a sunrise, sunset or planetary crossing. Rotate each globe by dragging or with the arrow keys. Select a body on the sky or in the list to inspect its altitude and azimuth. Export the measurements as CSV. Both views need coordinates.

Distance to the geometric day–night boundary uses a spherical Earth of radius 6,371 km and rounds to 10 km. The shadow assumes a vertical metre on level ground. Sunrise and sunset follow Swiss Ephemeris upper-limb times including refraction. The planet count and crossing jumps use geometric centre altitudes. The crossing search samples every ten minutes over 26 hours, then refines a sign change. It also refines local extrema near the horizon to catch brief crossings. A body above the horizon can still be obscured by daylight, terrain or weather.

## V34 Sectors of the day

Choose **Sectors of the day** to compare a planet’s progress through its daily cycle with the linked East horizon. **Birth** moves both linked panes to the selected birth instant. Select a planet on the dial or in the list. Drag or use arrow keys to rotate. Previous and next move one second across the selected planet’s sector boundary. The CSV reports both the twelve-part grouping and the underlying Swiss sector for each planet.

Three geometric Gauquelin sectors (Swiss method 0, including ecliptic latitude) make one dial sector. Each planet has its own horizon crossings. Rise, upper culmination, set and lower culmination start sectors 1, 4, 7 and 10 respectively. Sectors 1 and 4 are highlighted for visual comparison. These crossings use the geometric horizon, so times can differ from observed rise and set. Without a complete rising cycle, the affected body is marked unavailable. A boundary that cannot be established disables the corresponding jump.

## V33 East horizon

Open **East horizon** to pair the local sky with Rising times. Both panes start on the shared timeline. **Birth** moves to the selected chart’s birth instant. Step by five minutes or select a sign in Rising times and use **Go to** to watch it cross the horizon. The person and zodiac selectors update both panes. Lock a pane to compare different instants.

Drag or use the arrow keys to rotate. Select a planet on the sky or below it to inspect geometric altitude and clockwise azimuth from north. The selected planet also offers jumps to its next rise and set when available. These use the Swiss Ephemeris refraction model, so the geometric altitude can be slightly negative at the event. The AC marker is the eastern intersection of the ecliptic and the horizon. The zodiac ribbon follows the chosen tropical or sidereal coordinates while planetary directions stay fixed at the same instant. CSV includes the angles of the crossing and the ten bodies. A location is required and the geographic poles are excluded.

## V32 Rising times

Open **Rising times** in the workspace menu to compare one Ascendant rotation with the natal wheel. The first view starts at birth. Select a sign on the dial or in the list to preview its start and end in the chart time zone. **Go to** moves to one second after ingress and switches a natal dial to an independent clock. The natal wheel stays at birth. Select **AC** to follow the rising sign again. Drag the dial or focus it and press the arrow keys to rotate.

The twelve sectors have equal angular widths. Height measures elapsed minutes between consecutive Ascendant sign changes. The cycle starts at Aries and contains the pane instant. The zodiac selector supports tropical and sidereal calculations. CSV includes unrounded UTC instants and durations to two decimal places. Continuous cycles require coordinates and a latitude strictly between 66.5° south and 66.5° north. This conservative cutoff avoids interpreting polar Ascendant reversals as ordinary ingresses.

## V31 Sunrise year

Select **Daylight** to explore the annual Sun paths beside the linked Sky Dome. Open **Sunrise year** from Local sky for a single view. Drag the horizon or use the arrow keys to rotate. Gold traces the selected date, blue traces 21 June and 21 December. The Sun marker appears above the apparent horizon. The paths sample the sky every ten minutes.

Scrub the year strip to visit local noon or jump to the longest or shortest day. Sunrise and sunset move the clock to the calculated event. A missing event is disabled. The strip uses local clock hours, while the duration measures elapsed time, including daylight saving changes. CSV exports include the full local year. The chart needs a location and time zone. It uses the Swiss Ephemeris horizon model at sea level without local terrain.

## V30 Planet returns

Press 9 or choose **Planet returns** for a wheel and positions table. Both start with the Moon. Change either chart type to choose the Sun, Moon, Mercury, Venus, Mars, Jupiter or Saturn. The selected date is a reference. The chart shows the most recent crossing of that planet’s natal longitude in the selected zodiac. Houses use the original location if supplied.

Use **Previous return** and **Next return** to visit adjacent crossings, including individual retrograde passes. These controls move the selected pane’s clock, so an independently locked clock can keep another chart at a different date. Navigation is limited to the timeline range.

## V29 Relationship charts

Press 8 or select Relationship charts. Enter chart B or choose **Use sample chart B** when exploring the default demo. Both birth records stay in memory. The composite wheel uses short-arc planetary midpoints. The Davison wheel shows the sky halfway between the two birth instants. The positions table shows signed angular differences from the composite.

Switch both Davison panes between a great-circle midpoint and mean latitude with shortest-path longitude. Missing or ambiguous locations suppress houses while keeping the planetary comparison available. The midpoint clock is read-only. Switch to the shared timeline to move other linked charts.

## V28 European square

**Square comparison** opens a European square and round wheel side by side. From a natal or transit wheel with a location, use **Rings → European square**. **Round wheel** restores the circular layout with its saved rings. Square houses follow the natal cusps in the pane’s zodiac and house system. Transits move the planets through those natal houses. Without a chart location, the square prompts for one.

Choose a triangle to see its cusp and occupants, or use the arrow keys and Enter. Select a planet to highlight it across linked panes. Use **SVG ↓** for a standalone vector chart. A saved layout remembers the selected house.

## V27 Indian charts

**Indian charts** pairs the Rashi (D1) and Navamsa (D9) charts. Each pane can switch between North Indian fixed houses and South Indian fixed signs. North Indian houses require an ascendant. When no location is available, the fixed sign grid remains usable. Choose a sign to read its occupants or use arrow keys and Enter. Select a planetary abbreviation or table row to highlight that planet across panes. A raised R indicates retrograde motion.

Use **SVG ↓** or **Export → Chart SVG** to download a standalone diagram. The diagram includes the current selections. Workspace reports still use the position tables. Each pane remembers its layout and selected sign when saved.

## V26 Planet rings

**Planet rings** opens a natal wheel with a shared timeline for the sky and secondary progressions. A locked pane uses its own reference date. **Rings → Chart rings** adds the natal planets from any chart loaded in the current session. Select **Charts** to load another chart. Order the bands with the arrows or by dragging. Layouts remember chart letters only. On reload, add the matching chart again before interpreting a slot.

Pins indicate exact longitude when symbols move apart. Hover a planet to highlight major contacts with the natal wheel, or select it to inspect its longitude and contacts within 3°. **Layers → Inspect rings** also provides keyboard access. The comparison always uses the pane’s natal positions, including when a derived wheel replaces the center and contact lines are hidden.

## V25 Tarot wheel

Choose **Tarot wheel** for a paired wheel and solar timetable, or add **Tarot** in Layers. Each 10° decan has a numbered card and a planetary ruler following [Book T](https://benebellwen.com/wp-content/uploads/2013/02/mathers-and-felkin-golden-dawn-book-t-the-tarot-1888.pdf#page=24). Select a sector for its full name and range. Use **Traditions → Tarot decans** for the current card and up to 36 upcoming solar entries. Selecting a date moves the pane clock. Each pane uses its own zodiac, so choose the same zodiac in both for comparison.

## V24 Calendar wheel

Choose **Calendar wheel** to compare the linked Hebrew calendar with a wheel. Use **Layers** to switch bands and **Inspect rings** to read every sector, including labels hidden when space is tight. Select a sector on the wheel to open its entry. The wheel editor supports reordering the bands.

- The reference gate sequence starts with 41 at 302° tropical. Chinese solar months use twelve equal sectors starting with Tiger at 315°. These are separate from Chinese calendar dates.
- Numerology uses the digital root of birth day, birth month, displayed year and Gregorian month added together. Hebrew and Gregorian month starts are projected using the Sun in the chart zone. The final sector closes at the first longitude, so the Hebrew band is a visual year cycle. Use Calendars for civil dates.
- Vedic mansions use the selected sidereal frame, defaulting to Lahiri for tropical wheels. These are overlays, without a Human Design bodygraph.

## Exploring the workspace

- **Custom** opens the saved pane arrangement or the House Tower, Planet Rose, Threads and Wheel. **Research** opens Connections, Aspect Timeline, Eclipse Atlas and Planetary Cycles.
- Click a pane, then use **Views** or Ctrl/⌘ K to replace it. Drag its grip to swap panes, or click the grip to swap with the next pane. Double-click the scene to maximize or restore. Ctrl/⌘ Z and Shift Ctrl/⌘ Z undo and redo layout changes.
- **Library** searches the views and keeps recent and starred views in local browser storage. Drag a result onto either half of a pane to insert a view before or after it. At four panes, dropping replaces the target.
- Use each pane’s person selector to add or edit comparison chart B. The gear controls the time source, planet lock and view settings. Choose a pair or a natal return in Planetary Cycles. Use **◎** in Planet Rose to switch projections.
- Open **ⓘ** or click a caption to inspect a pane. Drag the inspector by its heading or dock it alongside other readings. Select a house number for its ruler, occupants and upcoming crossings. Exact dates adjust the linked clock or the pane’s independent time.
- **Export** previews the active canvas and its caption. Wheels, the Explorer, declination plots and research charts export SVG paths and text with simplified lighting. The four spatial scenes use an embedded snapshot. Use **Print / PDF** to save through the browser. Table views do not have canvas exports.
- **Save layout** updates Custom. **Layouts** stores named arrangements. Layouts exclude birth data and locked dates. Layout names are stored in local browser storage, so avoid putting personal details in them.

- **Charts** creates up to 26 lettered charts in this tab. In the gear menu for A, select the other chart to compare. For B onward the other chart is A. Saved layouts retain letter assignments where available. Reloading clears the lettered slots.
- Right-click a scene for point actions. Use the Wheel gear for a minimal display or toggle individual rings. Threads offers 10, 30 and 100 years. The transport includes UTC time, hour and day windows and minute and hour playback speeds.
- Readings combine conventional astrological themes with measured angles and calculated events. The sign-change scan samples every day (six hours for the Moon) and may miss a very brief reversal near a boundary.

## V23 fixed stars

Choose **Fixed stars** to open a natal wheel beside the catalogue or open **Read → Stars** in a single pane. The catalogue contains 520 named entries from the bundled Swiss Ephemeris file, grouped by designation. Search names, alternative names and designations. Sort by brightness, zodiac longitude or the closest longitude match to a natal planet, Ascendant or Midheaven. The angles require a birth location.

Select a star to mark its birth longitude on wheels using the same chart letter. Each wheel uses its own zodiac. The marker opens a detail panel. **Contacts only** filters by the selected orb from 0.5° to 3°. These differences in ecliptic longitude do not measure physical proximity in the sky. Export includes every filtered row, including matches beyond the displayed page. Layouts retain the selected star, sort and orb settings. Search text stays in the tab.

## V22 almanac

Open **Almanac** to compare a calendar with the wheel and Moon. **Traditions → Calendars** replaces a single pane. The dashboard calendar card opens the selected calendar on either the current date or the birthday. Birthday comparisons start with pane clocks locked to the birth instant.

Choose a calendar and either the chart zone or UTC. The arrows move to the first day of the adjacent month in that calendar. Day buttons show the calendar day, Gregorian month and day, and Moon illumination. Select a day for local noon or use the phase list for an exact instant. Use **Save layout** to keep the calendar and zone preferences. Export the calendar pane for the phase list and date comparisons.

Calendar availability and month names depend on browser Intl support. Dates use civil midnight boundaries and can differ from sunset-based dates or locally observed lunar months. When a clock change skips noon the grid uses a nearby valid time on that day. The Maya Long Count is a date conversion only, anchored to 13.0.0.0.0 on 21 December 2012.

## V21 derived charts

Open **Read → Derived charts** or select the workspace of that name. The wheel and Connections compare the outer derived positions with the natal chart inside. Positions shows the signed shortest shift for each planet. Select a planet to highlight it across the three panes. The linked workspace shares chart type, birth chart and zodiac for derived views. Save layout retains this link in Custom. In other arrangements you can select a derived method independently on Wheel, Connections or Positions.

Draconic subtracts the true north node. Antiscia reflects longitudes across the Cancer–Capricorn axis and Contra-antiscia across Aries–Libra. Harmonics 2 through 12 multiply each birth longitude by the selected integer and wrap at 360°. These are transformations of birth positions. Playback uses **Use shared timeline** and leaves them fixed. The summary counts major contacts within 3° including same-planet pairs. The diagram and inspector follow configured orbs and aspect choices.

## V20 timeline

The compact dock keeps playback, hour steps, journal and time spans beside the active clock. **More** reveals date entry, playback speed, reverse playback and transit controls. **Less** restores the compact view. This preference stays in the browser. **Collapse** hides the ruler.

Select **30 hours**, **24 hours** or **Hour** to inspect the Ascendant and Midheaven for the active chart location and zodiac. Hover to read a time or drag to seek. Choose AC or MC below the tracks and use the double arrows to visit the previous or next sign change. Natal panes need **Use shared timeline** to move. **Local** changes the time labels. The search checks up to one day in each direction and refines detected transitions by bisection. Very short reversals between samples (up to 3.6 minutes apart) may be missed. Displayed seconds indicate numerical resolution.

## V19 journal

Open **Workspace → Journal** or the pencil on the timeline. Choose **New entry** to record the current clock time or enter another UTC instant. Save explicitly to keep a title, category, time and optional note in this browser profile. The journal is unencrypted and shared across charts on this origin. It does not store a chart reference. Deleting a saved chart leaves journal entries intact.

Search by title or note and filter by category. Click a diamond on the ruler to find entries near that time. **Go to time** follows the active clock. A locked pane moves independently. For a natal pane, the shared timeline moves and the birth time remains fixed. Times are editable to the second. Close or cancel to discard unsaved changes.

## V18 chart library and reports

- **Charts → Saved charts** starts with the selected pane’s chart. Enter a label and explicitly opt in to save an unencrypted copy in this browser profile. Anyone with access to the profile can read it. Storage belongs to the current origin and can differ between local files and preview ports. Search, favorite, rename or delete saved copies here. Opening a copy adds a new lettered slot and assigns it to the selected pane. Deleting a copy leaves open slots intact.
- The **Planet strip** button beside a canvas caption shows one planet at a time. Step with the arrows, click the readout to toggle highlighting or press Escape inside the strip to close it.
- **Export** on a table opens its report directly. For multiple panes choose **All visible panes** or **Workspace report**. PNG summarizes long tables. Print / PDF includes full table rows. CSV includes table rows and positions for canvas panes. Reports omit saved labels but may include dates and other chart details. Treat downloads as private.

## V17 timing workspaces

- **Timing** combines a solar arc wheel with **Time lords** and **Directions**. Annual profections start on the UTC birthday, with 29 February observed on 28 February in common years. Each year has twelve equal periods. Choose a house, month or year to preview its start. Select a ruler to filter the directed planets.
- **Directions** advances each planet by the progressed Sun’s arc using one day per 365.2422 days. Select a row to focus that planet. The next ten exact contacts to the natal Sun, Moon and available angles are limited to the following decade and age 150. Preview a date locally or move linked panes together.
- **Birth time study** pairs trial and original natal wheels with **Rectification**. Move the trial by one or fifteen minutes, or choose a candidate within two hours of the original. Compare the closest transit to AC or MC at the selected event time. Reset returns to the original. The tool makes no claim to determine the correct birth time. Trial minutes are excluded from saved layouts.

## V16 workspaces

- Open **Layers** inside a Wheel, Orbit, Tunnel or Side pane to change the natal overlay where available. The Wheel also has independent point and ring switches. Escape closes the picker. Save the layout to keep these settings.

- **Zodiac comparison** pairs two natal wheels with their position tables. Each pane has its own zodiac button. Choose Tropical, Lahiri, Raman or Fagan-Bradley. The AC and MC ruler and sign jumps use the selected pane’s zodiac. Shared tropical transit markers are disabled for sidereal panes.
- **Jyotish** opens Rashi, Navamsa, Nakshatras and Vimshottari. Use the Traditions sidebar for Drishti or Dignities. These views default to Lahiri, use the true lunar node and share NatalView’s Vedic calculations. Select a major or minor period to preview its start.
- **Horizon atlas** compares four projections of the local sky. Their geometry uses true altitude and north-based azimuth. **World sky** combines natal cartography, local directions and a rolling 24-hour event list. Rise and set times include the Swiss Ephemeris standard refraction model, so they can differ from geometric horizon crossings. Events use UTC.

## V15 interactions

- Select a pane to target its clock. A locked pane owns its time, including playback, scrubbing and AC/MC tracks. Natal positions stay fixed. **Use shared timeline** changes the target without unlocking a pane. Solar return and progression labels distinguish the input date from the calculated instant. Transit markers and previous/next transit controls appear only for the main chart’s shared timeline.
- **Jump to…** finds sign changes of the Sun and Moon, new and full moons, solar returns and the next change of direction from Mercury through Pluto. Sign and station searches sample at half-day intervals before refining a crossing.
- **Dashboard** replaces the active pane in a workspace. Select an influence to highlight it or an upcoming date to preview it. The full card dashboard remains available from Explorer.
- **Rings** opens the Wheel editor. Choose a preset, drag rings or use the arrow buttons to change the order from inside out. Modalities use C, F and M for cardinal, fixed and mutable. Sign rulers use traditional rulership. Save the layout to retain style and ring order.
- **Connections** places planets at their zodiac longitudes and separates crowded labels. Paired charts use the inner set for natal positions. Select a planet to emphasize its contacts.

## Commands and shortcuts

- The header search button or Ctrl/⌘ Shift P opens Commands. Type to filter by group or action. Use arrows and Enter to run a command or Escape to close. Star commands to add them to Quick access in the right rail. Only command labels are stored for these shortcuts.
- Step an hour in either direction beside the ruler clock, even when the rest of the timeline is collapsed. The larger controls below still step by day and month.


- The left rail opens views, pins favorites, and switches chart techniques with keys 1–9. W opens Wheel, V opens 3D Chart and 0 returns home. The right rail targets the selected pane. On narrow screens the header opens one drawer at a time.
- Choose **30 hours** for AC and MC sign tracks using the chart location. The bands approximate boundaries with 240 samples. Click or drag to seek. **Local** changes the ruler clock to the chart zone. The date editor and event times remain in UTC.
- Undo and redo also cover event previews. Preview here isolates both the instant and selection. Drag a zoomed flat instrument to pan and Shift-drag to scrub time.
- Open the daily dashboard for ranked contacts, house rulers and grouped upcoming dates. The duration plot lets you visit points within a contact window.


- Each pane shows its clock and UTC date. Select the date to follow the timeline, lock the current time or return to natal positions. Dated markers open an event preview. Preview here locks the chosen pane. Move linked timeline moves the shared clock and includes that pane. Either action switches a natal event pane to Transits. Independent planet filters remain local.
- The Coming up, Retrograde and Eclipses cards open four related views. Select a ribbon or Year Ring contact to carry the planet and aspect into the Wheel and Aspect Timeline. Switch the Loom or globe projection beside the caption. Open the caption for keyboard event navigation and expand Show more for the complete list.
- The Wheel inspector ranks contacts by closeness relative to the configured orb. Each listed factor adds 0.18 to the score. Factors include a gap under one degree, involvement of the Sun, Moon or an angle, a slow transit and applying motion. These are interpretive weights. Entry and exit times use a bounded sampled search and may miss brief reversals or very long windows.
- Eclipse Path uses the selected chart coordinates, with zero elevation, for Swiss Ephemeris local circumstances. The shaded region estimates the penumbra from 48 bearings at the indicated time. The shadow is clipped at the globe edge and split across the map seam. Play shadow advances along the sampled path. Distances refer to the nearest sampled central point. The map is an overview. Use the inspector for local visibility.

## Instruments

**Instruments** and **Cycles** are four-pane presets. Use the view selector for all 29 views, including Double Helix and 90° Dial. Hover over a marker for its value. Click dated markers to preview a time, or open the caption to navigate by keyboard.

| View | What it shows |
| --- | --- |
| 3D Chart | A tilted projection of zodiac longitude with magnified ecliptic latitude. Composite and solar arc use a common plane. |
| Life Tunnel | A century of sampled outer-planet longitudes, with decade markers. |
| Aspect Loom | Exact major contacts of moving Jupiter through Pluto with natal Sun through Saturn. Choose a single natal planet to filter. The timeline spans the configured orb around each exact contact. In spatial mode the height separates ribbons by date. |
| 90° Dial | Fourth harmonic with a 2° highlight threshold in the original longitude. |
| Double Helix | A shared outer planet at equal ages in two charts. Add the second chart via Charts. |
| Year Ring | Lunar quarters and major outer-planet contacts with sampled longitude trajectories in the selected UTC year. |
| Birthday Stairs | Nine consecutive solar returns with Moon signs. Returns can fall in the same calendar year. |
| Retrograde Loop | Apparent longitude and latitude through an upcoming or current reversal. Select Mercury through Pluto. |
| Solar System | Heliocentric longitudes with compressed distances. Each guide represents the current radius. |
| Eclipse Path | Sampled central line of a solar eclipse, including the point of greatest eclipse. This is a global overview. |

The ten instruments use Canvas projections with SVG export. Eclipse Path uses Swiss Ephemeris and a simplified equirectangular background. The local land.json contains exterior rings from the zoom-zero land layer of the project's Natural Earth basemap (public domain), thinned to roughly 0.66° point spacing. Small islands and polar regions can be missing.

## Chart techniques

The Wheel supports every technique. Compatible views retain their projection when changing technique. Other options are disabled. House Tower supports comparisons with a house grid, Threads can follow the most recent solar return and Connections plots contacts. Synastry compares the other person's planets with the selected person's birth chart. Composite uses short-arc midpoints without houses. For exactly opposite points it takes the midpoint 90° after the lower normalized longitude.

Secondary progressions advance one day per 365.2422 days of life. Solar arc applies the progressed Sun's displacement to all natal planets. Solar return takes the most recent return at or before the selected instant and uses the birth location for houses when available.

## Interpretation and scope

The Rose projects geocentric Cartesian vectors in AU and joins successive local minima. Its heliocentric mode plots the orbits of Earth and the selected planet with chords between simultaneous positions. Threads uses sampled outer-planet tracks and 365.25-day years. House widths follow the selected cusp system. The timeline plots absolute deviation from the aspect, capped at three orb widths. Eclipse Atlas times are global maxima. Eclipse Path reports local visibility separately. Cycles uses a ten-year window and may have no crossings for a slow pair. Timings are numerical estimates for smooth planetary ephemerides.

WebGL2 supplies the solid geometry in the workspace. Canvas draws labels and analytical plots and provides line projections when WebGL2 is unavailable. The standalone prototype uses synthetic sample data and English labels. It has no server-side chart storage.
