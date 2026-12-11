# PayAgentic functionality and marketplace policy audit

Checked 11 December 2026. This records source behavior, local tests and current published requirements; it is not a new production acceptance test or a platform approval.

## Scope and evidence

Application: [main c8e7a74a](https://github.com/payagentic/monorepo/commit/c8e7a74a18af795d8a0e3ee2a917798228f23cd8), latest main fetched for this audit. Plugin baseline: [71208f73](https://github.com/payagentic/agent-plugins/commit/71208f73f68ae99d04b3e8b9296f5fc390058b87), remediation PR #3. The old July/August checkouts were not treated as current. Existing local work was preserved.

## What the application implements

| Area | Source capabilities | Public plugin access |
|---|---|---|
| Accounts and organizations | Organization selection, identity/access controls, API credentials and audit records | Authorized account reads only |
| Wallets | List/balance/address/status; wallet setup/linking, freeze, funding and withdrawal routes | List wallets and read one balance; no setup, freeze, funding or withdrawal |
| Transactions and transfers | History/details, transfer creation, reconciliation and approval/rejection routes | Recent transaction data only; no transfers or reconciliation execution |
| Policies and approvals | Policy creation/update/preview, approval queues and approve/deny operations | Read policy configuration and approval status only; no policy decision or approval action |
| Agents | List/create, deployments, pause/resume/invoke and capability bindings | List existing agents only |
| Merchant commerce | Checkout intents and their evaluation/approval/receipt lifecycle, merchant reporting, payout creation and refund/payout records | No commerce, checkout, payout or refund tools |
| Integrations | Webhook registration/deliveries, API access, MCP OAuth grants and revocation | First-party authenticated account visibility |
| Separate paid services | Payment Verification and Payment Reconciliation, x402 settlement, durable retry/recovery and audit/backup modules | Not exposed by this six-tool plugin |

Evidence: `workers/api/src/lib.rs` route registration, `workers/api/src/mcp_oauth.rs`, `workers/api/src/wallets.rs`, and `workers/payment-tools/src/{index,seller,verify,reconcile}.ts`. A route or implementation does not prove every provider, chain or deployed UI flow works. Refund records do not establish a refund-execution feature. Financial licensing, business eligibility and live operational readiness require their own evidence.

## The exact plugin contract

| Tool | Result | Does not do |
|---|---|---|
| `list_wallets` | Visible wallets and supported stablecoin balances; optional chain filter | Create/link/fund a wallet |
| `get_balance` | One visible wallet's balance/details | Sign or send a transaction |
| `list_recent_transactions` | Recent account transaction data | Guarantee complete history or reconcile payments |
| `list_policies` | Visible policy configuration/enabled status | Evaluate or authorize a purchase |
| `payagentic_list_agents` | Existing visible agents | Create/deploy/run an agent |
| `payagentic_list_approvals` | Visible approval queue/status | Approve or reject a request |

Claude and Codex package their own native OAuth configuration. Cursor's candidate uses a scoped host-configured connector key. Hermes supplies skills with a separately configured hosted OAuth server. Standalone skills do not grant access by themselves. n8n is a separate manual, read-only approval-triage workflow, not another MCP tool or an automatic approval system.

The MCP Worker uses a fixed six-tool allowlist and fixed API read routes. The OAuth transport uses POST to `/v1/oauth/mcp/read`, but that facade validates the resource-bound grant, organization, expiry, registered client and tool scope, creates a Viewer actor, and dispatches only the six internal reads. It is not a general POST proxy. Wallet response fields inspected contain account metadata/balances rather than private keys. This source review does not replace live cross-organization and revoked-token tests.

## Functional verification and repair

The existing 11 MCP tests passed before changes. New behavioral cases exercise all six routes with both credential types, reject nine write-like/path-injection attempts per credential type, and check malformed upstream success responses under both supported protocols.

A real defect was fixed: malformed upstream JSON with HTTP 200 previously became a successful tool result. It now produces `isError: true`, without structured account data or raw upstream HTML. The full repository MCP command (MCP tests plus deployment-target tests) passes **17/17** with the fix. Miniflare `4.20260730.0` was installed in a temporary directory; no production credentials or payments were used. These tests stub the API binding; they do not exercise the Rust API against a live tenant or prove host-side authorization acceptance.

The latest service-region code rejects the United States and its territories and fails closed when location cannot be established. Reviewers must be told this. Do not bypass region restrictions or expose a public credential to make a healthcheck green.

## Platform assessment

“Gap” means release evidence or a policy question remains; it does not mean a platform has issued a new rejection.

| Platform / official source | Assessment and action |
|---|---|
| [Anthropic directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy) | **Eligibility clarification required.** Its policy says it does not generally allow cryptocurrency software. The package reads stablecoin/wallet data, so read-only behavior alone does not settle eligibility. Describe that use honestly and request a written decision for this exact scope. The v0.2.4 wording repair removes an endorsement implication; publication of an older version is not permission for every future capability. Complete reviewer access, three working prompts and hosted acceptance. |
| [OpenAI ChatGPT/Codex guidelines](https://developers.openai.com/plugins/plugin-guidelines) | **Scope fits the no-transfer boundary; submission gaps remain.** Keep money/crypto execution and digital-service sales/upsells out of this plugin. Existing paid-account access is distinguished by these guidelines from selling new subscriptions. Refresh hosted submission auth metadata independently of the native Codex manifest; provide verified publisher access, sample account, reliable host tests and complete privacy disclosures. No approval is inferred. |
| [Cursor publisher terms](https://cursor.com/marketplace-publisher-terms) | **Clarification required before resubmission.** Terms 3.1 prohibit direct or indirect fees for plugin access/use, and 3.3 require permissive OSS. This package is MIT, but paid connector/account prerequisites need an explicit answer. Do not assume OpenAI's paid-account exception applies to Cursor. The October rejection did not state a reason; the policy concern is not a proven explanation. The rejection-reason follow-up has already been sent. |
| [Hermes catalog](https://hermesagent.com/docs/user-guide/features/plugin-catalog) | **Conditional upstream review, not final publication.** Keep the exact reviewed skills pin, declared capabilities and data-to-AI-host disclosure; only maintainers assign official/verified tiers. A new source pin requires review and final-head checks. The separately added OAuth connector still needs acceptance evidence; plugin installation does not establish that connection. |
| [Glama terms, section 13](https://glama.ai/policies/terms-of-service) | **Listing exists; connection acceptance remains open.** Metadata must be accurate and owned; registry content is public and subject to a persistent redistribution licence. Never put reviewer credentials or account records into public listing fields. Use the protected synthetic read-only OAuth Test Profile requested in the review, restore health and verify the displayed logo. No general financial approval is established by the listing. |
| [n8n Creator Hub](https://n8n.notion.site/n8n-Creator-hub-7bd2cbe0fce0449198ecb23ff4a2f76f?pvs=4), [creator help](https://support.n8n.io/article/becoming-an-n8n-template-creator-and-getting-help) | **Prepared revision; runtime acceptance missing.** The prior rejection was for a workflow being too basic. The new triage flow adds useful paths and local tests, but must pass a fresh n8n import and end-to-end runs for all documented inputs. Strip credentials, personal data and account references. Follow the creators team's revision instructions; one-at-a-time limits apply to new creators. |
| [Official MCP Registry terms](https://modelcontextprotocol.io/registry/terms-of-service) | **Publisher/publication evidence required.** Use authorized namespace login, accurate metadata and no endorsement claims. Submitted registry metadata is public and dedicated under CC0; do not include account data or credentials. Publication would be discoverability, not an authentication, financial-safety or legal certification. |
| [Smithery transition notice](https://www.smithery.ai/future) | **Historical setup superseded.** Managed proxy/identity, accounts/keys and old endpoints shut down October 31; the public directory remains. Use the first-party URL and confirm today's registry/Arcade publication process and applicable publisher terms. Old namespace or proxy evidence does not close this channel. Current registry-specific contractual eligibility was not established. |
| [skills.sh terms](https://www.skills.sh/terms) | **Source/licence fit reviewed; installation is separate from connection.** Public third-party skills retain their repository licence. Keep the MIT source, truthful instructions and no implied security guarantee. Directory presence does not grant account access or establish another marketplace's acceptance. |
| [Agentic Market terms](https://agentic.market/terms), [seller tools](https://agentic.market/validate) | **Separate paid-API route.** Sellers must control the service, describe endpoints/prices accurately and meet applicable legal/sanctions requirements. Bazaar discovery indexes after a verified payment. The current six-tool OAuth account connector is not proof of an x402 listing. Deploy and validate the intended paid endpoint, obtain approved spending authority, then record exact public endpoint/listing and settlement evidence. |
| [PayAPI terms](https://payapi.market/terms) | **Paid-route validation required.** Control of the API and receiving wallet is required. Disclose a route that settles before running; otherwise service output should be successfully computed before settlement, with errors reported as errors. Inspected `seller.ts` computes/persists verification results first and returns 503 without charging on inconclusive/provider errors. Live deployed-route evidence and a review decision remain missing. A badge is not a business endorsement. |
| [x402 List terms](https://x402-list.com/terms), [submission process](https://x402-list.com/about) | **Acknowledgement only.** Submit valid x402 responses and accurate endpoint metadata; monitoring/verified tiers cannot be self-assigned. Recent rejected resubmissions and free-compute hosts may incur review fees; no paid submission is authorized by this audit. A fee buys review, not acceptance. Follow up on the existing record before creating duplicates. |

## Cross-platform gaps to close

1. **Public privacy disclosure:** Package READMEs disclose account data entering the selected AI host's conversation; the current public privacy page does not clearly describe this MCP recipient/context flow. Publish accurate categories, purposes, AI-host recipients, user controls and actual grant/audit retention. Do not invent a 30-day deletion promise: current operational-log wording is broad and financial-record retention is different. Confirm legal age and geographic eligibility; the current under-16 privacy statement does not by itself resolve host rules for younger users.
2. **Production evidence:** Record consent, the six reads, least-scope/Viewer denials, organization isolation, expiry, refresh/replay, disconnect/revocation and unavailable-service behavior for every host/profile on the deployed version. Use protected synthetic accounts; never chat or public metadata for secrets. Declare the US restriction and resolve reviewer access through the vendor's supported process.
3. **Commercial scope:** Owner must confirm whether read-only account access is free, and platform teams must answer unresolved eligibility/fee questions. Do not hide crypto or market transfer/purchase execution under a read-only listing. Paid x402 APIs have their own pricing, receiving-wallet, settlement and listing acceptance gates.
4. **Branding:** Canonical 512px PayAgentic PNG is consistent in the four checked Claude/Cursor/Codex references. Source checks do not establish portal rendering or logo-review approval. Verify portal previews; do not add another platform's approval/verified badge without that platform's permission. Hermes card images have their own banner proportions.

## Review questions ready for owners/vendors

- Anthropic: Is a first-party connector limited to these six reads of an existing PayAgentic organization's stablecoin wallets, transactions, policies, agents and approval status eligible under the cryptocurrency restriction? No transfer, trading, funding, payment or approval execution is offered. What permission or review evidence is required?
- Cursor: Is this free MIT skills/connector package eligible when it needs an existing PayAgentic account and scoped read-only credential? Which account/connector billing arrangements are permissible under section 3.1? Please identify the actual reason for the October rejection and the supported revision route.
- Mandla/business owner: Confirm real MCP audit/grant retention and account pricing; publish the accurate privacy addition, verify geography/reviewer access, and supply protected host acceptance evidence. Fixing source checks cannot substitute for these decisions.

No new platform application, legal attestation, fee, payment, production deployment or approval claim was made in this audit. Continue existing submissions rather than creating duplicates. See SUBMISSIONS.md for the separate evidence ledger.
