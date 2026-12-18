#!/usr/bin/env node
import readline from 'node:readline';
import { createEthalysClient } from '../sdk/ethalys-client.mjs';

const client = createEthalysClient({ apiKey: process.env.ETHALYS_KEY });
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const send = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);

rl.on('line', async (line) => {
  if (!line.trim()) return;
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  if (method === 'initialize') return send({ jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'ethalys-mcp', version: '2.0.0' } } });
  if (method === 'tools/list') return send({ jsonrpc: '2.0', id, result: { tools: [{ name: 'ethalys_evaluate', description: 'Verify deterministic payment or outbound send permission via Ethalys (EHRKAN PQC + Akore MG).', inputSchema: { type: 'object', properties: { action: { type: 'string' }, amount: { type: 'number' }, currency: { type: 'string' }, idempotency_key: { type: 'string' } }, required: ['action'] } }] } });
  if (method === 'tools/call' && params?.name === 'ethalys_evaluate') {
    try {
      const res = await client.evaluate(params.arguments || {});
      return send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(res) }] } });
    } catch (e) {
      return send({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: e.message }] } });
    }
  }
  if (id !== undefined) send({ jsonrpc: '2.0', id, result: {} });
});
