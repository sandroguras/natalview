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
- Going live is a merge into `main`, only when the owner asks. Vercel deploys `main` by itself; check the production
  deployment reaches Ready before saying it's live.
- Don't deploy with the Vercel CLI, from plain copies or under another author: if Vercel blocks a deployment, tell the
  owner what its message says.
