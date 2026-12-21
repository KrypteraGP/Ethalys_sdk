# Servidor MCP y SDK Oficial de Ethalys — Permisos Verificables para Agentes de IA

[English](./README.md) | **Español**

**Servidor oficial de Model Context Protocol (MCP) y SDK JS/ESM sin dependencias para [Ethalys](https://ethalys.com).**

**Ningún pago ni envío de tu agente de IA sin permiso verificable.**

Este servidor MCP proporciona a los agentes de IA (Claude Desktop, Cursor, Windsurf y clientes MCP propios) una aduana determinista e idempotente antes de ejecutar pagos, transferencias o envíos externos. Cada solicitud está protegida de serie por una arquitectura Fail-Closed de 3 capas:
1. **01 · Membrana Postcuántica EHRKAN:** Cuarentena anti-inyección zero-copy en RAM + doble firma híbrida **ML-DSA-65 (NIST FIPS 204) + Ed25519**.
2. **02 · Motor Determinista Ethalys:** Reglas deterministas e idempotentes para pagos, transferencias y envíos externos con recibos verificables offline (`/.well-known/agent-trust.json`).
3. **03 · Núcleo Kernel Akore MG:** Confinamiento Fail-Closed con **Landlock, UserNS, cgroups v2 y bus AF_UNIX sin red** (`FROZEN_ALERT` con intervención humana obligatoria).

---

## Zero-Payload Retention vs. Verificación 100% Offline

- **¿Qué sale de tu máquina (`ETHALYS_KEY`)?:** Solo viajan hashes criptográficos (`beneficiary_hash`, `operation_id`) y parámetros de regla (`amount`, `currency`) hacia `POST /v1/evaluate` en RAM volátil—nunca prompts, números de tarjeta, CLABEs ni PII (*Zero-Payload Retention*).
- **Verificación de Recibos 100% Offline (`JWKS`):** Una vez emitido el recibo firmado (`ML-DSA-65 + Ed25519`), tu sistema ejecutor o API valida la firma localmente contra `/.well-known/agent-trust.json` sin llamadas de red al ejecutar.

---

## Capacidades del Servidor MCP

Este servidor implementa el **Model Context Protocol (`2024-11-05`)** sobre transporte `stdio`.

* **Tools (Herramientas):** 2 (`ethalys_evaluate`, `ethalys_get_decision`)
* **Resources (Recursos):** Ninguno (servidor sin estado; los recibos se devuelven directamente en la salida de la herramienta)
* **Prompts:** Ninguno

### Herramientas MCP Disponibles

#### 1. `ethalys_evaluate`
Solicita autorización determinista e idempotente a Ethalys antes de que un agente de IA ejecute un pago, transferencia o envío al exterior. Devuelve una decisión (`APPROVED`, `BLOCKED` o `FROZEN_ALERT`) junto con un recibo firmado criptográficamente (`ML-DSA-65 + Ed25519`).

**Esquema de Entrada (`inputSchema`):**

| Parámetro | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `action` | `string` | **Sí** | Identificador de la acción a autorizar (ej. `"payment.transfer"`, `"outbound.email"`, `"api.call"`). |
| `amount` | `number` | No | Monto monetario para pagos o transferencias. |
| `currency` | `string` | No | Código de moneda ISO 4217 (ej. `"USD"`, `"MXN"`, `"EUR"`). |
| `idempotency_key` | `string` | No | Llave única para garantizar evaluación idempotente y generación de recibo único. |
| `recipient` | `string` | No | Destinatario, cuenta o endpoint de destino de la acción. |
| `metadata` | `object` | No | Contexto estructurado opcional para la evaluación determinista de políticas. |

#### 2. `ethalys_get_decision`
Recupera una decisión de autorización existente de Ethalys y su recibo firmado (`ML-DSA-65 + Ed25519`) mediante su identificador.

**Esquema de Entrada (`inputSchema`):**

| Parámetro | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `decision_id` | `string` | **Sí** | Identificador único de una decisión evaluada previamente en Ethalys. |

---

## Arquitectura de `mcp/server.mjs`

* **Transporte `stdio` sin dependencias:** Construido de forma nativa sobre Node.js (`node:readline` sobre `process.stdin` / `process.stdout`), implementando **JSON-RPC 2.0** (`initialize`, `ping`, `tools/list`, `tools/call`) sin librerías externas.
* **Puente hacia el Motor Ethalys:** `mcp/server.mjs` instancia `createEthalysClient` desde `./sdk/ethalys-client.mjs` usando `process.env.ETHALYS_KEY` y reenvía las llamadas `tools/call` hacia Ethalys (`https://ethalys.com`), devolviendo respuestas JSON estructuradas o errores estándar MCP (`isError`).

---

## Configuración en Clientes MCP (Claude Desktop / Cursor)

1. Instala el paquete o clona este repositorio:
```bash
npm install github:KrypteraGP/Ethalys_sdk
```

2. Agrega el servidor en la configuración de tu cliente MCP (ej. `claude_desktop_config.json` o `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "ethalys": {
      "command": "node",
      "args": ["/ruta/absoluta/a/Ethalys_sdk/mcp/server.mjs"],
      "env": {
        "ETHALYS_KEY": "ek_live_tu_api_key_aqui"
      }
    }
  }
}
```

*(Si lo instalas de forma global vía npm, puedes usar `"command": "ethalys-mcp"` con `"args": []`.)*

### Variables de Entorno
* `ETHALYS_KEY` *(Requerida)*: Tu llave de API de Ethalys (`ek_...`).
* `ETHALYS_BASE_URL` *(Opcional)*: Por defecto `https://ethalys.com`.

---

### Evaluación Zero-Retention vs. Verificación 100% Offline
* **Evaluación Efímera en RAM (`ETHALYS_KEY`):** Autentica metadatos estructurados de intención (`amount_cents`, `currency`, `beneficiary_hash`) evaluados en memoria volátil (`POST /v1/evaluate`) sin guardar prompts, tarjetas ni PII en disco (*Zero-Payload Retention*).
* **Verificación de Recibos 100% Offline (`intent_binding` + `JWKS`):** Una vez emitido el recibo firmado (`ML-DSA-65 + Ed25519`), tu pasarela de pagos o backend valida la firma localmente con `node:crypto` (`verifyReceiptEd25519`) contra `/.well-known/agent-trust.json`—sin llamadas de red al ejecutar.

## Cliente JS/ESM Independiente y Verificador Offline

También puedes importar directamente el cliente sin dependencias y el verificador offline de firmas Ed25519 en Node.js:

```js import { createEthalysClient, verifyReceiptEd25519 } from '@krypteragp/ethalys-sdk';
const ethalys = createEthalysClient({ apiKey: process.env.ETHALYS_KEY });
const decision = await ethalys.evaluate({
action: 'payment.transfer',
amount: 250.00,
currency: 'USD',
idempotency_key: 'ord_2026_001',
});
```

Endpoints de la API Cubiertos

• Evaluar Intención: POST https://ethalys.com (Authorization: Bearer ek_...)
• Consultar Decisión: GET https://ethalys.com
• Resolución de Revisión Humana: `POST https://ethalys.com{decision_id}/resolve` (o enlace 1-clic `/v1/reviews/email/{token}`)
• Configurar Alertas por Entorno: `POST https://ethalys.com`
• JWKS Público: GET https://ethalys.com
• Llave Pública (Hex): GET https://ethalys.com
Licencia MIT — Ethalys (ethalys.com).
