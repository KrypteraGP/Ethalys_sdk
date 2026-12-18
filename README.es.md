# Ethalys — Permisos Verificables para Agentes de IA (SDK y Especificación Oficial)

[English](./README.md) | **Español**

**Ningún pago ni envío de tu agente de IA sin permiso verificable.**

Aduana determinista e idempotente protegida de serie por una arquitectura Fail-Closed de 3 capas ([ethalys.com](https://ethalys.com)):
1. **01 · Membrana Postcuántica EHRKAN:** Cuarentena anti-inyección zero-copy en RAM + doble firma híbrida **ML-DSA-65 (NIST FIPS 204) + Ed25519**.
2. **02 · Motor Determinista Ethalys:** Reglas deterministas e idempotentes para pagos, transferencias y envíos externos con recibos verificables offline (`/.well-known/agent-trust.json`).
3. **03 · Núcleo Kernel Akore MG:** Confinamiento Fail-Closed con **Landlock, UserNS, cgroups v2 y bus AF_UNIX sin red** (`FROZEN_ALERT` con intervención humana obligatoria).

## Instalación en 1 Comando e Inicio Rápido (30s)

```bash
npm install github:KrypteraGP/Ethalys_sdk
```


- **Evaluar Intención:** `POST https://ethalys.com` (`Authorization: Bearer ek_...`)
- **JWKS Público:** `GET https://ethalys.com`
- **Llave Pública (Hex):** `GET https://ethalys.com`
- **Resolución de Revisión Humana:** `POST https://ethalys.com`

## Cliente JS/ESM sin Dependencias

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

Licencia MIT — **Ethalys** ([ethalys.com](https://ethalys.com)).
