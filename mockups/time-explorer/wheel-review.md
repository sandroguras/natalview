# V118 wheel comparison

## Evidence

The supplied Astrocogy screenshots show switches for Human Design, numerology, Chinese, Hebrew, Vedic and Tarot layers, plus Rings and View options in the chart sidebar. The screenshot shows four layers active. Claude could not open the public reference pages to verify the exact conventions, defaults, gestures or behaviour of the other layers.

## NatalView workspace

The combined wheel supports those six independent switches, inside Chart settings and in the wheel pane. The side panel also offers a keyboard-accessible sector selector with each sector’s bounds. On small wheels, segments remain visible even when their text would collide. The inspector supplies the full labels. Only enabled ring identifiers persist.

The gate, Chinese solar-month and Tarot conventions follow the offline prototype. Nakshatras use the Lahiri frame. Hebrew and numerology months use solar positions at local civil midnight in the display zone. The last sector closes the circle. The entered birth date anchors personal months across zone changes. These conventions are not verified against Astrocogy.

## Next checks

- Compare full-size chart reading and gestures on phone and desktop, including native Safari.
- Evaluate dedicated wheel zoom, adjustable ring order and chart appearance presets. The prototype has more styling controls.
- Verify the reference calculations against known examples before claiming parity.

Research and implementation by Claude Code with Codex integration and QA. Local branch codex/time-explorer-milestones.

## Local verification

Chrome passed 14 layer and 14 workspace flows across 13 languages and an unknown birth time. Checks included phone taps, keyboard changes, native selectors, switching methods, clearing, reloading and switching planets. Nisan remained selected across a Hebrew leap year. Direct workspace smoke tests ran at 320 to 1605px. Verify passed with 2766 tests and 45 skipped. Build passed.
