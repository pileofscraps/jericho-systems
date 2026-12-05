const recipient = 'isaac@jericho.systems';
const error = (message, status) => Response.json({error: message}, {status});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/inquiry') return new Response('Not found', {status: 404});
    if (request.method !== 'POST') return new Response('Method not allowed', {status: 405, headers: {Allow: 'POST'}});
    if (request.headers.get('Origin') !== url.origin) return error('Invalid origin.', 403);
    if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return error('Invalid form.', 415);
    const size = Number(request.headers.get('Content-Length') ?? NaN);
    if (!Number.isFinite(size) || size > 65536) return error('Please shorten your message.', 413);
    const fields = new URLSearchParams(await request.text());
    const value = key => (fields.get(key) || '').trim();
    const first = value('first'), last = value('last'), company = value('company');
    const email = value('email'), message = value('message');
    if (!first || !last || first.length > 150 || last.length > 150 || company.length > 250 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !message || message.length > 5000) {
      return error('Check your name and email, and keep your message under 5,001 characters.', 400);
    }
    try {
      await env.EMAIL.send({from: 'website@jericho.systems', to: recipient, subject: 'Jericho Systems website inquiry',
        text: [first + ' ' + last, company, email, '', message].join('\n')});
      return Response.json({sent: true});
    } catch {
      return error('Email delivery is unavailable. Please write directly or try again later.', 503);
    }
  }
};
