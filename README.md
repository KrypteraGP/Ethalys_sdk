# Ethalys — Verifiable Permissions for AI Agents (Official SDK & Spec)

**English** | [Español](./README.es.md)

**No payment or outbound send by your AI agent without verifiable permission.**

Deterministic, idempotent authorization gate protected out-of-the-box by a 3-layer Fail-Closed architecture ([ethalys.com](https://ethalys.com)):
1. **01 · EHRKAN Post-Quantum Membrane:** In-RAM zero-copy prompt-injection quarantine + hybrid **ML-DSA-65 (NIST FIPS 204) + Ed25519** signatures.
2. **02 · Ethalys Deterministic Engine:** Idempotent policy rules for payments, transfers, and external tool sends with offline-verifiable receipts (`/.well-known/agent-trust.json`).
3. **03 · Akore MG Kernel Core:** Fail-Closed execution isolation via **Landlock, UserNS, cgroups v2, and networkless AF_UNIX** (`FROZEN_ALERT` human review).

## 1-Command Install & 30-Second Quickstart

```bash
npm install github:KrypteraGP/Ethalys_sdk
```


- **Evaluate Intent:** `POST https://ethalys.com` (`Authorization: Bearer ek_...`)
- **Public JWKS:** `GET https://ethalys.com`
- **Public Key (Hex):** `GET https://ethalys.com`
- **Human Review Resolution:** `POST https://ethalys.com`

## Zero-Dependency JS/ESM Client

```js
import { createEthalysClient } from './sdk/ethalys-client.mjs';

const ethalys = createEthalysClient({ apiKey: process.env.ETHALYS_KEY });
const decision = await ethalys.evaluate({
  action: 'payment.transfer',
  amount: 250.00,
  currency: 'USD',
  idempotency_key: 'ord_2026_001',
});
```

Licensed under MIT — **Ethalys** ([ethalys.com](https://ethalys.com)).
