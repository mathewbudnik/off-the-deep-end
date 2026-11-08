# Agents: start here

This file is for any coding agent (Codex, Kimi, Gemini or another).

- **Project rules, commands and code map:** `CLAUDE.md`. Its rules apply to every agent.
- **Design docs:** the current ones are listed in `CLAUDE.md`. Older docs and handoffs in `docs/` are history, not instructions.

## Working alongside other agents

- Work in your own git worktree on your own branch. Never edit another agent's worktree.
- Never commit gameplay code straight to `main`. Mathew merges branches when he approves them.
- **Never push unless Mathew asks.** Every push to `main` deploys the live game (Cloudflare Pages).
- Never `git stash`, `reset`, `rebase` a shared branch, or force-push. Every worktree shares the same stash and branches.
- Commit only the files you changed for your task.

## Before you hand work over

These must pass:
- `node --test`;
- `node tools/verify_build.mjs`;
- `python3 tools/verify_art_guardrails.py`, if you changed anything in `assets/`.

If your change touches the sim, also run `node tools/sim-version.mjs --write`.

Never loosen a balance bound to make a test pass.

## Art

- Sprites are pixel art from an image model. Never draw art with code.
- Wire new visuals as named hooks listed in `docs/ART-HOOKS.md`.
