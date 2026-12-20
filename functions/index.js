// askJuno: the only server code. It keeps the Anthropic API key off the phone,
// checks that the caller is signed in, and caps each person's daily questions.
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import Anthropic from '@anthropic-ai/sdk';

initializeApp();
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const MODEL = 'claude-opus-5-5';
const DAILY_LIMIT = 60;

export const askJuno = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 120, memory: '256MiB' }, async req => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');

  const msgs = req.data?.messages;
  if (!Array.isArray(msgs) || !msgs.length || msgs.length > 12) throw new HttpsError('invalid-argument', 'messages');
  const messages = msgs.map(m => {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content || m.content.length > 12000) {
      throw new HttpsError('invalid-argument', 'message');
    }
    return { role: m.role, content: m.content };
  });
  if (messages[0].role !== 'user' || messages.at(-1).role !== 'user') throw new HttpsError('invalid-argument', 'order');

  // Per-person daily cap, counted in Firestore.
  const day = new Date().toISOString().slice(0, 10);
  const ref = getFirestore().doc(`usage/${uid}/days/${day}`);
  const used = await getFirestore().runTransaction(async t => {
    const n = (await t.get(ref)).data()?.n || 0;
    if (n >= DAILY_LIMIT) return n;
    t.set(ref, { n: FieldValue.increment(1) }, { merge: true });
    return n;
  });
  if (used >= DAILY_LIMIT) throw new HttpsError('resource-exhausted', 'Daily limit reached.');

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages,
    });
    if (res.stop_reason === 'refusal') {
      return { text: "I can't help with that one. If you're in a hard spot, please reach out to someone you trust or a local support line." };
    }
    const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
    return { text };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new HttpsError('resource-exhausted', 'Busy, try again soon.');
    if (e instanceof Anthropic.APIError) { console.error('anthropic', e.status, e.message); throw new HttpsError('unavailable', 'Juno is unavailable.'); }
    throw e;
  }
});
