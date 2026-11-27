const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app, classifyMlException, classifyMlHttpError, fetchMlWithRetry } = require('../server');

function startServer(serverOrApp) {
  return new Promise((resolve) => {
    const srv = serverOrApp.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ server: srv, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

describe('Gateway ML Diagnostic & Failure Handling', () => {
  const serversToClose = [];

  afterEach(async () => {
    while (serversToClose.length > 0) {
      await closeServer(serversToClose.pop());
    }
    delete process.env.ML_SERVICE_URL;
  });

  it('handles ML service unavailable (connection refused) cleanly', async () => {
    const temp = http.createServer();
    const { server: tempSrv, url: deadUrl } = await startServer(temp);
    await closeServer(tempSrv);

    process.env.ML_SERVICE_URL = deadUrl;
    const { server: gwSrv, url: gwUrl } = await startServer(app);
    serversToClose.push(gwSrv);

    const res = await fetch(`${gwUrl}/api/v1/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Valid news article body exceeding ten characters for testing.' })
    });
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.equal(body.error_category, 'SERVICE_UNAVAILABLE');
    assert.ok(!body.error.includes('127.0.0.1'));
  });

  it('handles ML service returning invalid JSON cleanly', async () => {
    const badJsonServer = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('not-valid-json-payload');
    });
    const { server: mlSrv, url: mlUrl } = await startServer(badJsonServer);
    serversToClose.push(mlSrv);

    process.env.ML_SERVICE_URL = mlUrl;
    const { server: gwSrv, url: gwUrl } = await startServer(app);
    serversToClose.push(gwSrv);

    const res = await fetch(`${gwUrl}/api/v1/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Valid news article body exceeding ten characters for testing.' })
    });
    const body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.error_category, 'INVALID_RESPONSE');
  });

  it('handles ML model loading failure (HTTP 503) cleanly', async () => {
    const modelFailServer = http.createServer((req, res) => {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ detail: 'NLP Model is not loaded.' }));
    });
    const { server: mlSrv, url: mlUrl } = await startServer(modelFailServer);
    serversToClose.push(mlSrv);

    process.env.ML_SERVICE_URL = mlUrl;
    const { server: gwSrv, url: gwUrl } = await startServer(app);
    serversToClose.push(gwSrv);

    const res = await fetch(`${gwUrl}/api/v1/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Valid news article body exceeding ten characters for testing.' })
    });
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.equal(body.error_category, 'MODEL_UNAVAILABLE');
  });

  it('classifies ML request timeout cleanly without exposing stack traces', async () => {
    const slowServer = http.createServer((req, res) => {
      setTimeout(() => {
        res.writeHead(200);
        res.end('{}');
      }, 500);
    });
    const { server: slowSrv, url: slowUrl } = await startServer(slowServer);
    serversToClose.push(slowSrv);

    await assert.rejects(
      () => fetchMlWithRetry(`${slowUrl}/api/v1/predict/text`, { method: 'POST', body: '{}' }, 'timeout_test', 0, 50),
      (err) => {
        const info = classifyMlException(err);
        assert.equal(info.category, 'TIMEOUT');
        assert.equal(info.httpStatus, 504);
        assert.equal(info.logTag, '[ML_SERVICE] Request timed out');
        return true;
      }
    );
  });

  it('classifies HTTP 500 from ML service safely', () => {
    const info = classifyMlHttpError(500, 'Internal Python traceback...');
    assert.equal(info.logTag, '[ML_SERVICE] HTTP 500');
    assert.equal(info.category, 'UPSTREAM_HTTP_ERROR');
    assert.ok(!info.userMessage.includes('traceback'));
  });

  it('retries once on initial HTTP 502 HTML response and succeeds on second attempt', async () => {
    let attempts = 0;
    const fakeMl = http.createServer((req, res) => {
      attempts += 1;
      if (attempts === 1) {
        res.writeHead(502, { 'Content-Type': 'text/html' });
        res.end('<html><body>502 Bad Gateway</body></html>');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ verdict: 'REAL', trust_score: 85, confidence: 85, signals: [] }));
    });
    const { server, url } = await startServer(fakeMl);
    serversToClose.push(server);

    const res = await fetchMlWithRetry(
      `${url}/api/v1/predict/text`,
      () => ({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Sample news article for retry test.' })
      }),
      'text_predict_retry_test',
      1,
      5000
    );

    assert.equal(attempts, 2);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.verdict, 'REAL');
  });
});
