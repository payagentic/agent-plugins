# Marketplace logo

The reviewed PayAgentic mark is the existing black symbol on a white rounded
square, 512 × 512 PNG. It was visually checked on December 11, 2026. Do not
regenerate the mark or substitute a letter/avatar/another company's icon.

SHA-256: `389ea677cfbb48bede3ab2c84be022a862cb58b6a5c55cececc40bc4274ae4fb`.

| Surface | Image and wiring |
| --- | --- |
| Claude directory | `claude-code/.claude-plugin/icon.png`; portal still says icon waiting for review |
| Cursor | `cursor/assets/logo.png`; `logo` in `.cursor-plugin/plugin.json` |
| Codex/OpenAI package | `codex/plugins/payagentic/assets/logo.png`; `interface.logo` and `interface.composerIcon` |
| Glama / n8n / other dashboards | Set the same reviewed PNG through the dashboard's supported listing-image field; verify its preview after saving |
| Hermes | Do not add an unsupported manifest image key; ask the catalog owner about its supported display mechanism |

Run `node scripts/check-brand-assets.mjs` and `node --test test/*.test.mjs` before
submission. The check resolves package-local paths, checks PNG dimensions and
compares the exact reviewed bytes, including Codex's composer icon. A passed
source check does not mean a marketplace accepted or rendered the image.

For every portal save, verify the preview's actual image at small size and the
public listing after publication. Capture the version and result in release
evidence. A pending icon-review badge must stay pending in status reports.
