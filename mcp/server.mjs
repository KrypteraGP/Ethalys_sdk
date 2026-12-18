#!/usr/bin/env node
import readline from 'node:readline';
import { createEthalysClient } from '../sdk/ethalys-client.mjs';

const client = createEthalysClient({
  apiKey: process.env.ETHALYS_KEY,
  baseUrl: process.env.ETHALYS_BASE_URL || 'https://ethalys.com',
});

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const send = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);

const TOOLS = [
  {
    name: 'ethalys_evaluate',
    description:
      'Request deterministic, idempotent authorization from Ethalys before executing an AI agent payment, transfer, or outbound send. Protected by EHRKAN Post-Quantum Membrane and Akore MG Fail-Closed isolation.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Action identifier to authorize (e.g., "payment.transfer", "outbound.email", "api.call").',
        },
        amount: {
          type: 'number',
          description: 'Monetary amount for payment or transfer actions.',
        },
        currency: {
          type: 'string',
          description: 'ISO 4217 currency code (e.g., "USD", "MXN", "EUR").',
        },
        idempotency_key: {
          type: 'string',
          description: 'Unique key to guarantee idempotent policy evaluation and receipt generation.',
        },
        recipient: {
          type: 'string',
          description: 'Target recipient, account, or destination endpoint for the action.',
        },
        metadata: {
          type: 'object',
          description: 'Optional structured context for deterministic policy evaluation.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'ethalys_get_decision',
    description:
      'Retrieve an existing Ethalys authorization decision and its signed cryptographic receipt (ML-DSA-65 + Ed25519) by decision ID.',
    inputSchema: {
      type: 'object',
      properties: {
        decision_id: {
          type: 'string',
          description: 'The unique identifier of a previously evaluated Ethalys decision.',
        },
      },
      required: ['decision_id'],
    },
  },
];

rl.on('line', async (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return;
  }

  const { id, method, params } = msg;

  // JSON-RPC notifications have no id and expect no response
  if (id === undefined) return;

  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'ethalys-mcp', version: '2.0.0' },
      },
    });
  }

  if (method === 'ping') {
    return send({ jsonrpc: '2.0', id, result: {} });
  }

  if (method === 'tools/list') {
    return send({
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    });
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === 'ethalys_evaluate') {
        const res = await client.evaluate(args);
        return send({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] },
        });
      }

      if (toolName === 'ethalys_get_decision') {
        if (!args.decision_id) throw new Error('Missing required argument: decision_id');
        const res = await client.getDecision(args.decision_id);
        return send({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] },
        });
      }

      return send({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      });
    } catch (e) {
      return send({
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: e.message }] },
      });
    }
  }

  return send({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
});
