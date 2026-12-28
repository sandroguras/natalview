# Working on NatalView

Read this file and the relevant sections of README.md before editing. These rules apply to all contributors and AI agents in this repository.

## Collaboration

Read [the agent collaboration guide](docs/agent-collaboration.md) before starting or resuming work. Check existing ownership, coordinate shared files and leave a signed handoff for unfinished work. If you cannot access GitHub, follow the guide’s local fallback.

## Workflow

- Use a feature branch from the latest `origin/main`. Continue on the current feature branch for related work. Never push directly to `main`.
- Review the working tree first. Preserve unrelated edits and keep changes focused. Use a pull request for integration. Only merge or release when the owner asks.
- Use the Node version in `.tool-versions` and npm with the committed lockfile. Do not edit generated output in `.svelte-kit`, `.vercel`, `build` or `static/sweph`.
- Run `npm run format` for changed source files. Review the diff, then run `npm run verify` and `git diff --check`. Run `npm run build` for changes to app code, dependencies or build configuration.
- Fix failures at their source. Do not weaken rules to pass CI. Explain any narrowly scoped exception inline. Report checks that could not run.

## Code

- Follow `.editorconfig`, `.prettierrc.json`, `eslint.config.js` and `stylelint.config.js`. Use strict TypeScript, precise types, type-only imports and `unknown` for untrusted input. Avoid explicit `any`, debug logs and nonessential dependencies.
- Use Svelte 5 runes. Use `$derived` for computed state and `$effect` for external side effects. Clean up timers, event handlers and animation frames. Key dynamic lists by stable identity.
- Find all consumers before changing shared components. Keep shared behavior in one component or helper. Cover both the top panel and repeated actions below the data tables.
- Use the existing locale system for user-facing text. Update all 13 locales together. Keep dates, numbers, glyphs and long labels readable.
- Preserve the privacy boundaries in README.md. Keep raw birth details and names on the device. Never log chart data, questions, URL fragments or secrets. Use synthetic data in tests.
- Add regression tests for bug fixes where possible. Keep calculation and validation logic in testable TypeScript modules.

## Open Graph and search

- Follow [the preview standards](README.md#open-graph-and-search) for every published language. Keep the full page title and OG title within 60 characters, social descriptions within 125 and search descriptions within 160. Use separate copy when the heading is longer.
- For article changes, check localized cards, links and sitemap entries. After building, run `python3 scripts/check-open-graph.py`. Review the rendered card text in every affected language and preserve existing artwork unless a redesign is requested.

## Interface

- Reuse the tokens in `src/app.css` for colors, typography and corners. Use `--chip-radius` for small labels, `--control-radius` for buttons and fields, and `--menu-radius` for menus and segmented containers. Keep header controls aligned. Reserve circles for genuinely circular elements such as the wheel and slider thumb.
- Reuse `HomeTabs`, `ReadingButton`, `ReadingPrivacy` and `ActionMenus` for their existing roles. Keep the reading focus picker, privacy disclosure and action toolbar consistent across screens. Use one prominent primary action per panel.
- Use semantic controls, visible keyboard focus, accessible names and touch targets of at least 44 CSS pixels on phones. Support reduced motion. Keep the wheel and active controls stable through transitions.
- For UI changes, check affected flows in light and dark themes at desktop and phone widths, including 320px and a long translation. Check Natal, Match, Vedic and Map when shared styles change. Verify keyboard navigation, returning to a tab, and opening and closing menus.
