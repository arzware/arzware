// The only server code on arzware.net: receives the contact form and emails it to the team.
// Every other address is served straight from dist/ and never runs this file (see wrangler.jsonc).
// Nothing is stored or logged: the message goes into one email and that's it.

const TO = 'team@arzware.net'; // must be a verified destination address in Cloudflare Email Service
const FROM = { email: 'website@arzware.net', name: 'Arzware website' };
const LIMITS = { name: 120, business: 200, country: 60, reach: 200, message: 5000 };
const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

const reply = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
const oneLine = (s) => s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim();

async function contact(request, env) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
  // Only our own pages may post here
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, { ok: false, error: 'origin' });
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return reply(415, { ok: false, error: 'type' });

  const raw = await request.text();
  if (raw.length > 20000) return reply(413, { ok: false, error: 'size' });
  let data;
  try { data = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'json' }); }
  if (!data || typeof data !== 'object') return reply(400, { ok: false, error: 'json' });

  // Hidden field that people never see. Bots fill it in; they get a "yes" and nothing is sent.
  if (data.website) return reply(200, { ok: true });

  const f = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const v = typeof data[key] === 'string' ? data[key].trim() : '';
    if (v.length > max) return reply(400, { ok: false, error: 'long', field: key });
    f[key] = key === 'message' ? v.replace(/\r\n?/g, '\n') : oneLine(v);
  }
  for (const key of ['name', 'reach', 'message']) if (!f[key]) return reply(400, { ok: false, error: 'missing', field: key });

  if (env.CONTACT_LIMIT) {
    const { success } = await env.CONTACT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return reply(429, { ok: false, error: 'busy' });
  }

  const mail = {
    to: TO,
    from: FROM,
    subject: `Website enquiry: ${f.name}${f.business ? ` (${f.business})` : ''}`,
    text: [
      `Name: ${f.name}`,
      `Business: ${f.business || '-'}`,
      `Country: ${f.country || '-'}`,
      `Reach them at: ${f.reach}`,
      `Page language: ${data.lang === 'ar' ? 'Arabic' : 'English'}`,
      '', f.message, '',
      '--', 'Sent from the contact form on arzware.net',
    ].join('\n'),
  };
  // Pressing Reply answers the customer directly when they left an email address
  const email = f.reach.split(/[\s,;]+/).find((w) => EMAIL_RE.test(w));
  if (email) mail.replyTo = email;

  try {
    await env.EMAIL.send(mail);
    return reply(200, { ok: true });
  } catch (e) {
    console.error('contact form email failed:', e && e.code, e && e.message); // the reason only, never the message
    return reply(502, { ok: false, error: 'send' });
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/contact') return contact(request, env);
    return env.ASSETS.fetch(request);
  },
};
