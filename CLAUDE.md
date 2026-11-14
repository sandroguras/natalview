# Working on NatalView with Claude

The README is the main guide (principles, privacy rules, how to develop and deploy). These are the owner's standing
instructions for Claude sessions on top of it.

## After every change

- Once a change the owner asked for is built and checked by you (type check, tests, a look in the browser), run a
  **QA pass with a separate agent** before handing it back: a fresh agent that did not write the code, briefed on what
  changed and how to reach it, that tests it at phone (iPhone 13 emulation) and desktop widths in light and dark and
  reports problems with evidence. It reports only; you decide on and make the fixes.
- Tell the owner what the QA pass found and what you fixed, then deploy the preview.

## Previews

- Deploy branch previews from a plain copy of the branch, without git details, as the README's "Workflow and deploy"
  section shows. Deployed from inside the repo, Vercel blocks previews whose commits are authored by Claude.
- Give the owner the preview link after each round of changes.
