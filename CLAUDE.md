# Working on NatalView with Claude

The README is the main guide (principles, privacy rules, how to develop and deploy). These are the owner's standing
instructions for Claude sessions on top of it.

## After every change

- Once a change the owner asked for is built and checked by you (type check, tests, a look in the browser), run a
  **QA pass with a separate agent** before handing it back: a fresh agent that did not write the code, briefed on what
  changed and how to reach it, that tests it at phone (iPhone 13 emulation) and desktop widths in light and dark and
  reports problems with evidence. It reports only; you decide on and make the fixes.
- Tell the owner what the QA pass found and what you fixed, then give them the preview link.

## Previews and releases

- Push the branch: Vercel builds its preview by itself and posts the link on the pull request (or find it with the
  Vercel API, `api.vercel.com`, by the branch name). Give the owner that link after each round of changes.
- Going live is a merge into `main`, only when the owner asks ("go live", "push live"). Mark a draft pull request
  ready first, check it contains the latest `main`, and merge with the head commit pinned. Vercel deploys `main` by itself; check the production
  deployment reaches Ready before saying it's live.
- Don't deploy with the Vercel CLI, from plain copies or under another author: if Vercel blocks a deployment, tell the
  owner what its message says.
- natalview.com can't be opened from a cloud session (the network blocks it): check the live site through the Vercel
  API (the production deployment for the merged commit) and say that the pages themselves weren't loaded.

## Working notes

- The owner writes short messages and wants plain answers: what changed, what QA found, the link.
- With no `ANTHROPIC_API_KEY` here, real AI text can't be checked: dev plays `src/lib/server/reading/sample.ts`. When
  the owner pastes a real reading, check it against the prompt rules (`src/lib/server/reading/prompt.ts`) and the
  marks handling (`src/lib/reading/marks.ts`).
- The `vedicPrompt.test.ts` pair prompt is a literal: a change to the pair rules needs the same line added there.

## Open small points (from the owner's review, not yet done)

- None. The last four (pair summary says "your Venus", a saved person's and two saved people's reading endings and
  titles, long names in the picture chips) were done on 2026-11-24.
- The phone first-screen options (`?first=small|form|jump`, home page) are temporary: once the owner picks one, make
  it the layout and remove the switch.
