import { createPublicKey, verify } from 'node:crypto';

export function createEthalysClient({ apiKey, baseUrl = 'https://ethalys.com', fetchImpl = fetch } = {}) {
  const headers = { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) };

  async function req(path, opts = {}) {
    const res = await fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
    if (!res.ok) throw new Error(`Ethalys HTTP ${res.status}`);
    return res.json();
  }

  return {
    evaluate: (payload) => req('/v1/evaluate', { method: 'POST', body: JSON.stringify(payload) }),
    getDecision: (id) => req(`/v1/decisions/${encodeURIComponent(id)}`),
    resolveReview: (id, body) => req(`/v1/reviews/${encodeURIComponent(id)}/resolve`, { method: 'POST', body: JSON.stringify(body) }),
    getPublicKey: () => req('/v1/public-key'),
    getJwks: () => req('/.well-known/agent-trust.json'),
    health: () => req('/health'),
  };
}

export function verifyReceiptEd25519({ payloadBytes, signatureHex, publicKeyHex }) {
  const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
  const pubKey = createPublicKey({ key: Buffer.concat([spkiPrefix, Buffer.from(publicKeyHex, 'hex')]), format: 'der', type: 'spki' });
  return verify(null, Buffer.from(payloadBytes), pubKey, Buffer.from(signatureHex, 'hex'));
}
