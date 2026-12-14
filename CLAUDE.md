# Working on NatalView with Claude

@AGENTS.md
@docs/agent-collaboration.md

Follow the shared coding, UI and verification rules in AGENTS.md.

The README is the main guide (principles, privacy rules, how to develop and deploy). These are the owner's standing
instructions for Claude sessions on top of it.

## After every change

Match the checking to the size of the change (the owner's rule since 2026-12-14).

- **Small change** (styling, wording, one component): check what changed yourself at phone and desktop widths, run
  `npm run verify` and push. No QA agent.
- **Big change** (a new feature, calculations, payments, accounts, anything across several pages): check it yourself
  and push first, so the owner has the preview. Then run a **QA pass with a separate agent**: a fresh one that did not
  write the code, briefed only on what changed and how to reach it, with **10 minutes at most**. It reports with
  evidence and changes nothing; you decide on the fixes and push them to the same branch.
- Old problems found on the way get one line to the owner. Don't look into them unless the owner asks.
- Tell the owner what you checked, whether QA ran, and what it found.

## Previews and releases

- Push the branch: Vercel builds its preview by itself and posts the link on the pull request (or find it with the
  Vercel API, `api.vercel.com`, by the branch name). Give the owner that link after each round of changes.
- Going live is a merge into `main`, only when the owner asks ("go live", "push live"). Mark a draft pull request
  ready first, check it contains the latest `main`, and merge with the head commit pinned. Vercel deploys `main` by itself; check the production
  deployment reaches Ready before saying it's live.
- Don't deploy with the Vercel CLI, from plain copies or under another author: if Vercel blocks a deployment, tell the
  owner what its message says.
- Check the live site through the Vercel API (the production deployment for the merged commit). Since 2026-11-24 the
  environment allows natalview.com and has a Vercel token for `api.vercel.com` (it sees the site's project only, not
  the bot's).

## Working notes

- The owner writes short messages and wants plain answers: what changed, what was found, the link.
- With no `ANTHROPIC_API_KEY` here, real AI text can't be checked: dev plays `src/lib/server/reading/sample.ts`. When
  the owner pastes a real reading, check it against the prompt rules (`src/lib/server/reading/prompt.ts`) and the
  marks handling (`src/lib/reading/marks.ts`).
- The `vedicPrompt.test.ts` pair prompt is a literal: a change to the pair rules needs the same line added there.

## Open small points (from the owner's review, not yet done)

- None. The last four (pair summary says "your Venus", a saved person's and two saved people's reading endings and
  titles, long names in the picture chips) were done on 2026-11-24.
