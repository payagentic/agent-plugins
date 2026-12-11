# Approval ageing and expiry review — replacement candidate

This replaces the **use case** of rejected template 20490 (synthetic Set-node
summary), not its portal record. No replacement has been submitted. n8n's
October 6 feedback was that the original was too basic. This candidate fetches
real authorized data and produces an actionable queue review with error handling.

## Import and setup

Import `approval-triage.workflow.json` into a current n8n instance supporting
HTTP Request 4.2, Code 2 and If 2.2. This is a manual workflow; it contains no
notification destination, scheduler, payment or approval mutation.

1. Use a trusted n8n workspace. Raw HTTP execution data includes account records
   before the sanitizing Code node. The export disables execution persistence;
   verify your instance's global/manual logging and retention controls too.
2. In PayAgentic create a dedicated connector key with only `approvals:read` for
   a synthetic organization. In n8n create/select **Header Auth**, name
   `Authorization`, value `Bearer <your key>`. Configure it in the HTTP node,
   never in exported JSON, sticky notes, screenshots or chat.
3. The endpoint is the API's documented production origin,
   `https://app.payagentic.ai/v1/approvals?status=pending`. To test staging, edit
   the node to `https://app.staging.payagentic.ai/v1/approvals` first, then select
   the staging credential. Do not send production credentials to arbitrary hosts.
4. Run manually and inspect the report/attention branch. The Code node lists row
   numbers rather than account IDs; match them against the fetched queue in the
   protected execution view. Review actual requests in PayAgentic before deciding.
5. Revoke the test key and verify denial when acceptance is complete. Never export
   selected credential IDs, execution/pinned data or customer records for review.

## Behavior

- Urgent: expiry in two hours or less. Ageing: at least 24 hours old. Expired:
  deadline reached. These thresholds are review aids, not spending policies.
- Authorization failure, rate limiting and server errors block the report.
  Network/JSON parsing failures stop the HTTP node; they cannot produce a healthy
  empty queue. Investigate the execution and retry manually after correction.
- Malformed rows, duplicate IDs, unexpected statuses and capped/paginated results
  require human attention. A 100-row response is conservatively incomplete.
- Non-expired pending totals stay separate per currency and use exact decimals.
  No FX conversion, spending authorization, approval or rejection occurs.

## Validation and submission gate

```sh
node n8n/build-workflow.mjs
node --test n8n/test/*.test.mjs
```

These tests exercise the actual embedded Code-node function using synthetic
fixtures and inspect export wiring. They **do not** prove n8n runtime or live API
acceptance. Before resubmitting existing workflow 20490, record:

- Fresh import into n8n; exact version, all node settings and credential selection.
- Synthetic live GET success with current, ageing, urgent and expired records.
- Empty queue, revoked/narrow scope denial, 429/upstream error and incomplete data.
- Both If branches, no side effects, exact currency totals and no data in exports.
- A real walkthrough if requested; no invented demonstration/video URL.

The creator portal is https://creators.n8n.io/workflows/20490. Ask the Creators
team whether to revise that record or replace it; do not bypass its review state
with duplicates. Guidance: [Creator Hub](https://n8n.notion.site/n8n-Creator-hub-7bd2cbe0fce0449198ecb23ff4a2f76f?pvs=4),
[creator support](https://support.n8n.io/article/becoming-an-n8n-template-creator-and-getting-help).

The workflow export has no logo field in its supported node metadata. Do not add
an invented one. The PayAgentic creator/listing image must be set in the portal
using the reviewed image documented in [BRANDING.md](../BRANDING.md).
