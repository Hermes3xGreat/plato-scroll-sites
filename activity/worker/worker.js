/* Cloudflare Worker relay for Plato Scroll read-together rooms.
   One Durable Object per voice channel; broadcasts leader positions.
   Deploy:  npx wrangler deploy   (free plan is enough)            */
export class Room {
  constructor(state) { this.state = state; this.socks = new Set(); }
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket')
      return new Response('expected websocket', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.socks.add(server);
    server.addEventListener('message', (ev) => {
      for (const s of this.socks) if (s !== server) { try { s.send(ev.data); } catch (e) {} }
    });
    const drop = () => this.socks.delete(server);
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);
    return new Response(null, { status: 101, webSocket: client });
  }
}
export class Store {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const cors = { 'access-control-allow-origin': '*',
                   'access-control-allow-methods': 'GET,PUT,OPTIONS',
                   'access-control-allow-headers': 'content-type' };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method === 'PUT') {
      const body = await request.text();
      if (body.length > 512 * 1024) return new Response('too large', { status: 413, headers: cors });
      await this.state.storage.put('blob', body);
      return new Response('ok', { headers: cors });
    }
    const blob = await this.state.storage.get('blob');
    return blob ? new Response(blob, { headers: { 'content-type': 'application/json', ...cors } })
                : new Response(null, { status: 204, headers: cors });
  }
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    let m = path.match(/^\/room\/([^/]+)$/);
    if (m) return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(request);
    m = path.match(/^\/kv\/([a-f0-9]{64})$/);
    if (m) return env.STORE.get(env.STORE.idFromName(m[1])).fetch(request);
    return new Response('Plato Scroll sync relay', { status: 200 });
  }
};
