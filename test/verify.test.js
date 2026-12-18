import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { createEthalysClient, verifyReceiptEd25519 } from '../sdk/ethalys-client.mjs';

test('verifyReceiptEd25519 valida firma Ed25519 en hex correctamente', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pubHex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');
  const msg = Buffer.from('{"decision_id":"dec_001","verdict":"APPROVED"}');
  const sigHex = sign(null, msg, privateKey).toString('hex');

  assert.equal(verifyReceiptEd25519({ payloadBytes: msg, signatureHex: sigHex, publicKeyHex: pubHex }), true);
  assert.equal(verifyReceiptEd25519({ payloadBytes: Buffer.from('tampered'), signatureHex: sigHex, publicKeyHex: pubHex }), false);
});

test('createEthalysClient envía Authorization Bearer y ruta /v1/evaluate', async () => {
  let captured = null;
  const mockFetch = async (url, opts) => {
    captured = { url, opts };
    return { ok: true, json: async () => ({ verdict: 'APPROVED', decision_id: 'dec_001' }) };
  };
  const client = createEthalysClient({ apiKey: 'ek_test_123', fetchImpl: mockFetch });
  const res = await client.evaluate({ action: 'payment.transfer', amount: 100 });
  assert.equal(res.verdict, 'APPROVED');
  assert.equal(captured.url, 'https://ethalys.com/v1/evaluate');
  assert.equal(captured.opts.headers.Authorization, 'Bearer ek_test_123');
});
