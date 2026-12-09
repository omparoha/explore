import http from 'node:http';
import { PassThrough } from 'node:stream';

export function dispatchRequest(app, method, url, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';

    const chunks = [];
    socket.on('data', (chunk) => chunks.push(chunk));

    const payload = body ? JSON.stringify(body) : null;
    const req = new PassThrough();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = {
      'content-type': 'application/json',
      ...(payload ? { 'content-length': String(Buffer.byteLength(payload)) } : {}),
      ...headers,
    };
    req.socket = socket;
    req.connection = socket;
    req.httpVersion = '1.1';
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;

    const res = new http.ServerResponse(req);
    res.assignSocket(socket);

    res.on('finish', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const splitIdx = raw.indexOf('\r\n\r\n');
      const bodyText = splitIdx !== -1 ? raw.slice(splitIdx + 4) : raw;
      try {
        resolve({ status: res.statusCode, headers: res.getHeaders(), body: JSON.parse(bodyText) });
      } catch {
        resolve({ status: res.statusCode, headers: res.getHeaders(), body: bodyText });
      }
    });

    app.handle(req, res, reject);

    setImmediate(() => {
      if (payload) req.push(payload);
      req.push(null);
    });
  });
}
