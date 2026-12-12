# Sprite tools besides PixelLab (research, 2026-12-05)

I haven't tested any of these. The links come from web searches, and some descriptions come from the vendors themselves.

| Option | Type | Cost | Consistent across directions? | Fit for the diver |
| --- | --- | --- | --- | --- |
| PixelLab, paid month | hosted service with an MCP server (already connected) | about $12 a month | yes: 8 directions plus template animations from one character | best fit; the only problems so far were the prompt and the budget |
| [Retro Diffusion](https://astropulse.itch.io/retrodiffusion) | Aseprite extension plus web app | $20 (Lite) to $65 one-time for the extension; credits on the web | single images; animation only on the web, with credits | good for single frames inside Aseprite; weaker on rotation |
| [PerfectPixel Studio](https://www.sourcepulse.org/projects/31645438) | open-source repo | free code, plus image-model API costs | claims 8 directions: 5 generated, 3 mirrored | untested; check how it keeps the character the same |
| [character-animation-creator-skill](https://www.sourcepulse.org/projects/32289298) | skill for Codex and GPT agents | free code, plus API costs | claims 8 directions: idle, walk, attack from a 64×64 base | untested; 64 px base, ours is 80 |
| [sprite-forge-mcp](https://github.com/kitepon-rgb/sprite-forge-mcp) | MCP server, MIT licence | free code, plus API costs | reference sheet plus training data for one character | untested |
| [ComfyUI sprite templates](https://comfy.org/workflows/use-cases/sprite-sheet-generator/) | local workflow | free, but its template calls Gemini | idle, walk, attack, jump from one image | the [Apatero guide](https://www.apatero.com/blog/generate-clean-spritesheets-comfyui-guide-2025) says real consistency needs a character LoRA trained on 15–20 views |
| [Aseprite MCP servers](https://github.com/diivi/aseprite-mcp) (also [pixel-mcp](https://pkg.go.dev/github.com/willibrandon/pixel-mcp)) | let Claude drive Aseprite | free; needs Aseprite | n/a: these draw and edit, they don't generate | useful for cleanup and export (palette snap, layers, grip slots), not for drawing the hero |

Research background: [Sprite Sheet Diffusion](https://arxiv.org/abs/2412.03685), a paper on keeping a character consistent across animation frames.
