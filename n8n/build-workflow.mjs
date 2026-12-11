import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const source = (await readFile(new URL('./approval-triage.mjs', import.meta.url), 'utf8')).replace('export function triage', 'function triage');
const code = source + '\nreturn [{ json: triage($input.first().json) }];';
const node = (name, type, parameters, position, typeVersion = 1) => ({ id: name.toLowerCase().replaceAll(' ', '-'), name, type, typeVersion, parameters, position });
const workflow = {
  name: 'PayAgentic approval ageing and expiry review (read-only)',
  nodes: [
    node('Run review', 'n8n-nodes-base.manualTrigger', {}, [0, 300]),
    node('Read pending approvals', 'n8n-nodes-base.httpRequest', {
      method: 'GET', url: 'https://app.payagentic.ai/v1/approvals',
      authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendQuery: true, queryParameters: { parameters: [{ name: 'status', value: 'pending' }] },
      options: { timeout: 15000, redirect: { redirect: { followRedirects: false } }, response: { response: { fullResponse: true, neverError: true, responseFormat: 'json' } } },
    }, [260, 300], 4.2),
    node('Triage returned approvals', 'n8n-nodes-base.code', { mode: 'runOnceForAllItems', jsCode: code }, [520, 300], 2),
    node('Needs human attention', 'n8n-nodes-base.if', { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, conditions: [{ id: 'attention', leftValue: '={{ $json.needsAttention }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} }, [780, 300], 2.2),
    node('Human review required', 'n8n-nodes-base.code', { mode: 'runOnceForAllItems', jsCode: "return $input.all().map(item => ({ json: { ...item.json, nextAction: 'Review the pending queue in PayAgentic. This workflow cannot approve or reject a payment.' } }));" }, [1050, 180], 2),
    node('No queue alert', 'n8n-nodes-base.code', { mode: 'runOnceForAllItems', jsCode: "return $input.all().map(item => ({ json: { ...item.json, nextAction: 'No ageing or expiry alert in the returned queue; this is not payment authorization.' } }));" }, [1050, 420], 2),
    node('Setup and safety', 'n8n-nodes-base.stickyNote', { content: '## Setup before running\n1. Create a dedicated connector credential limited to reading approvals in PayAgentic.\n2. In the HTTP node select your own Header Auth credential: Authorization = Bearer YOUR_SCOPED_KEY. Never put it in JSON or chat.\n3. Use only your synthetic organization for review. Confirm access manually in a fresh import.\n4. Fixed production GET endpoint; for staging edit it to https://app.staging.payagentic.ai/v1/approvals before attaching staging credentials. Redirects are disabled.\n5. Manual trigger only. No approvals, transfers, funding, emails or scheduled work.\n6. The Code node outputs sanitized row numbers, age/expiry bands and separate currency totals. Raw HTTP output still contains account data; use a trusted n8n workspace and restricted execution access.', height: 420, width: 570 }, [0, -200]),
    node('What this report means', 'n8n-nodes-base.stickyNote', { content: '## Review guide\nUrgent: expires within 2 hours. Ageing: pending for at least 24 hours. Expired: deadline passed.\nHTTP authorization/rate-limit/errors produce blocked results. Malformed rows, duplicates and pagination/capped queues require attention. They never become a clean bill of health.\nCurrency totals use exact decimals and exclude expired, duplicate, invalid and non-pending rows. No currency conversion or spend decision is made.\nBefore submission: import into a fresh supported n8n instance, attach a synthetic read-only credential, execute all described branches and record the version/results. Local tests alone do not prove n8n runtime or live API acceptance.', height: 400, width: 570 }, [640, -200]),
  ],
  connections: {
    'Run review': { main: [[{ node: 'Read pending approvals', type: 'main', index: 0 }]] },
    'Read pending approvals': { main: [[{ node: 'Triage returned approvals', type: 'main', index: 0 }]] },
    'Triage returned approvals': { main: [[{ node: 'Needs human attention', type: 'main', index: 0 }]] },
    'Needs human attention': { main: [[{ node: 'Human review required', type: 'main', index: 0 }], [{ node: 'No queue alert', type: 'main', index: 0 }]] },
  },
  settings: { executionOrder: 'v1', saveDataErrorExecution: 'none', saveDataSuccessExecution: 'none', saveManualExecutions: false },
  active: false, pinData: {}, tags: [],
};
await writeFile(fileURLToPath(new URL('./approval-triage.workflow.json', import.meta.url)), JSON.stringify(workflow, null, 2) + '\n');
