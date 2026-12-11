# PayAgentic agent plugins

Public distribution packages for PayAgentic read-only account tools.

Start with the [installation guide](INSTALLATION.md) for Codex, Claude, Cursor, Hermes and standalone skills, including current availability and connection requirements.

- `cursor/`: Cursor review candidate with a scoped connector-key configuration and one account skill. The root `.cursor-plugin/marketplace.json` points to this package.
- `claude-code/`: Claude plugin candidate with workflow skills, a public OAuth client and a fixed native callback port.
- `codex/`: Codex marketplace review source with a read-only OAuth plugin and two skills. The root `.agents/plugins/marketplace.json` points to this package.
- `hermes/`: portable Agent Plugin with workflow skills; the native Hermes MCP connector is configured separately with OAuth.

These packages work with their named clients using the documented connection methods. Availability, review outcomes and live account acceptance are tracked separately in [the submission ledger](SUBMISSIONS.md). Package installation alone does not establish a working account connection.

The [n8n approval-triage candidate](n8n/README.md) adds a read-only queue review workflow. Before submitting a revision, run its fresh-import and live synthetic-account acceptance procedure.

See the [functionality and platform-policy audit](FUNCTIONALITY-AND-POLICY.md) for the exact six-tool boundary, current eligibility questions and outstanding release evidence.

See [brand assets and logo validation](BRANDING.md). Run all local checks with:

```sh
node --test test/*.test.mjs n8n/test/*.test.mjs
node scripts/check-brand-assets.mjs
```

## Standalone skills

The two workflow skills are discoverable at [skills.sh](https://www.skills.sh/payagentic/agent-plugins).
An isolated Cursor install was verified on October 5, 2026 with `skills@1.7.0`:

```sh
npx --yes skills@1.7.0 add https://github.com/payagentic/agent-plugins/tree/1dbb6b42d0b138fc3aeb4bb2f78335bdc6cad67e/hermes --skill account-overview get-started --agent cursor
```

This pins the reviewed source. A GitHub tree URL using the slash-containing branch name is misparsed by this CLI version; use the commit URL above. Installing skills does not create an MCP connection or establish authenticated account access. Complete the host's approved connection setup separately, and stop if discovery or authorization fails.

Only public plugin assets are included. This repository does not contain the PayAgentic application, customer data, credentials, relayer services or wallet keys.

Documentation: https://payagentic.ai/platform/developers
Support: https://payagentic.ai/contact or hello@payagentic.ai
Privacy: https://payagentic.ai/legal/privacy
Terms: https://payagentic.ai/legal/terms

Licensed under MIT; see LICENSE.

Native callback configuration and acceptance are documented in [OAUTH-NATIVE-CLIENTS.md](OAUTH-NATIVE-CLIENTS.md).
