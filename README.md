# Ethalys MCP Server & Official SDK — Verifiable Permissions for AI Agents

**English** | [Español](./README.es.md)

**Official Model Context Protocol (MCP) server and zero-dependency JS/ESM SDK for [Ethalys](https://ethalys.com).**

**No payment or outbound send by your AI agent without verifiable permission.**

This MCP server gives AI agents (Claude Desktop, Cursor, Windsurf, and custom MCP hosts) a deterministic, idempotent authorization gate before executing financial transactions, transfers, or external outbound actions. Every request is protected out-of-the-box by a 3-layer Fail-Closed architecture:
1. **01 · EHRKAN Post-Quantum Membrane:** In-RAM zero-copy prompt-injection quarantine + hybrid **ML-DSA-65 (NIST FIPS 204) + Ed25519** signatures.
2. **02 · Ethalys Deterministic Engine:** Idempotent policy rules for payments, transfers, and external tool sends with offline-verifiable receipts (`/.well-known/agent-trust.json`).
3. **03 · Akore MG Kernel Core:** Fail-Closed execution isolation via **Landlock, UserNS, cgroups v2, and networkless AF_UNIX** (`FROZEN_ALERT` human review).

---

## Zero-Payload Retention vs. 100% Offline Verification

- **What Leaves Your Machine (`ETHALYS_KEY`):** Only cryptographic hashes (`beneficiary_hash`, `operation_id`) and rule parameters (`amount`, `currency`) travel to `POST /v1/evaluate` in volatile RAM—never raw prompts, card numbers, account numbers, or PII (*Zero-Payload Retention*).
- **100% Offline Receipt Verification (`JWKS`):** Once the signed receipt (`ML-DSA-65 + Ed25519`) is issued, your payment executor or API validates the signature locally against `/.well-known/agent-trust.json` with zero network calls at execution time.

---

## MCP Server Capabilities

This server implements the **Model Context Protocol (`2024-11-05`)** over `stdio`.

* **Tools:** 2 (`ethalys_evaluate`, `ethalys_get_decision`)
* **Resources:** None (stateless authorization server; receipts are returned directly as tool output)
* **Prompts:** None

### Available MCP Tools

#### 1. `ethalys_evaluate`
Requests deterministic, idempotent permission from Ethalys before an AI agent executes a payment, transfer, or outbound send. Returns an authorization decision (`APPROVED`, `BLOCKED`, or `FROZEN_ALERT`) along with a cryptographically signed receipt (`ML-DSA-65 + Ed25519`).

**Input Schema:**

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `string` | **Yes** | Action identifier to authorize (e.g., `"payment.transfer"`, `"outbound.email"`, `"api.call"`). |
| `amount` | `number` | No | Monetary amount for payment or transfer actions. |
| `currency` | `string` | No | ISO 4217 currency code (e.g., `"USD"`, `"MXN"`, `"EUR"`). |
| `idempotency_key` | `string` | No | Unique key to guarantee idempotent policy evaluation and receipt generation. |
| `recipient` | `string` | No | Target recipient, account, or destination endpoint for the action. |
| `metadata` | `object` | No | Optional structured context for deterministic policy evaluation. |

#### 2. `ethalys_get_decision`
Retrieves an existing Ethalys authorization decision and its signed cryptographic receipt (`ML-DSA-65 + Ed25519`) by decision ID.

**Input Schema:**

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `decision_id` | `string` | **Yes** | The unique identifier of a previously evaluated Ethalys decision. |

---

## How `mcp/server.mjs` Works

* **Zero-Dependency `stdio` Transport:** Built natively on Node.js (`node:readline` over `process.stdin` / `process.stdout`), speaking standard **JSON-RPC 2.0** (`initialize`, `ping`, `tools/list`, `tools/call`) with zero external runtime dependencies.
* **Bridge to Ethalys Engine:** `mcp/server.mjs` instantiates `createEthalysClient` from `./sdk/ethalys-client.mjs` using `process.env.ETHALYS_KEY` and forwards `tools/call` payloads to the Ethalys evaluation and decision endpoints (`https://ethalys.com`), returning structured JSON responses or MCP `isError` payloads on failure.

---

## MCP Client Configuration (Claude Desktop / Cursor)

1. Install the package or clone this repository:
```bash
npm install github:KrypteraGP/Ethalys_sdk
```

2. Add the server to your MCP client configuration (e.g., `claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "ethalys": {
      "command": "node",
      "args": ["/absolute/path/to/Ethalys_sdk/mcp/server.mjs"],
      "env": {
        "ETHALYS_KEY": "ek_live_your_api_key_here"
      }
    }
  }
}
```

*(Alternatively, if installed globally via npm, use `"command": "ethalys-mcp"` with `"args": []`.)*

### Environment Variables
* `ETHALYS_KEY` *(Required)*: Your Ethalys API key (`ek_...`).
* `ETHALYS_BASE_URL` *(Optional)*: Defaults to `https://ethalys.com`.

---

### Zero-Retention Evaluation vs. 100% Offline Verification
* **Ephemeral In-RAM Evaluation (`ETHALYS_KEY`):** Authenticates structured intent metadata (`amount_cents`, `currency`, `beneficiary_hash`) evaluated in volatile RAM (`POST /v1/evaluate`) without storing prompts, card numbers, or PII on disk (*Zero-Payload Retention*).
* **100% Offline Receipt Verification (`intent_binding` + `JWKS`):** Once signed (`ML-DSA-65 + Ed25519`), your payment gateway or backend validates the receipt locally via `node:crypto` (`verifyReceiptEd25519`) against `/.well-known/agent-trust.json`—zero network calls at execution time.

## Standalone JS/ESM SDK & Offline Verifier

You can also import the zero-dependency client and Ed25519 offline receipt verifier directly in Node.js:

```js
import { createEthalysClient, verifyReceiptEd25519 } from '@krypteragp/ethalys-sdk';

const ethalys = createEthalysClient({ apiKey: process.env.ETHALYS_KEY });

const decision = await ethalys.evaluate({
  action: 'payment.transfer',
  amount: 250.00,
  currency: 'USD',
  idempotency_key: 'ord_2026_001',
});
```


### Per-Payment Cryptographic Binding (`intent_binding`) & Zero-Payload Alerts

Every receipt returned by `/v1/evaluate` includes an `intent_binding` block signed with **Ed25519 over RFC 8785 (JCS)**, cryptographically binding `amount_cents`, `currency`, `beneficiary_hash`, `operation_id`, `decision_id`, and `expires_at_unix`. Altering even 1 cent invalidates the binding offline against `/.well-known/agent-trust.json`.

You can also register a per-environment recipient email for instant `BLOCKED` notifications or 1-click human review links (`REVIEW_REQUIRED` / `FROZEN_ALERT`, single-use `HTTP 410 Gone` after consumption) under strict **Zero-Payload Retention** (zero prompts or amounts sent by email):

```bash
curl -X POST https://ethalys.com \
  -H "Authorization: Bearer \$ETHALYS_KEY" \
  -H "Content-Type: application/json" \
  -d '{"alert_email": "security@yourcompany.com"}'
```

### API Endpoints Covered
* **Evaluate Intent:** `POST https://ethalys.com` (`Authorization: Bearer ek_...`)
* **Get Decision:** `GET https://ethalys.com`
* **Human Review Resolution:** `POST https://ethalys.com{decision_id}/resolve` (or 1-click email link `/v1/reviews/email/{token}`)
* **Configure Environment Alerts:** `POST https://ethalys.com`
* **Public JWKS:** `GET https://ethalys.com`
* **Public Key (Hex):** `GET https://ethalys.com`

Licensed under MIT — **Ethalys** ([ethalys.com](https://ethalys.com)).
