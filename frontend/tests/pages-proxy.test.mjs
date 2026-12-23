import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { onRequest } from '../functions/[[path]].js'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  delete globalThis.caches
})

test('forwards API path, query, and session cookie while removing browser origin', async () => {
  globalThis.fetch = async (request, options) => {
    assert.equal(request.url, 'https://scalys-api.onrender.com/api/admin/auth/session?x=1')
    assert.equal(request.headers.get('cookie'), 'JSESSIONID=session-value')
    assert.equal(request.headers.get('origin'), null)
    assert.equal(request.headers.get('referer'), null)
    assert.equal(request.headers.get('x-visitor-ip'), '203.0.113.7')
    assert.equal(options.redirect, 'manual')
    return new Response('{"authenticated":true}', {
      headers: {
        'content-type': 'application/json',
        'set-cookie': 'JSESSIONID=new-value; Path=/; Secure; HttpOnly',
      },
    })
  }
  const response = await onRequest({
    request: new Request('https://scalys.pages.dev/api/admin/auth/session?x=1', {
      headers: {
        'cf-connecting-ip': '203.0.113.7',
        'x-visitor-ip': 'forged',
        cookie: 'JSESSIONID=session-value',
        origin: 'https://scalys.pages.dev',
        referer: 'https://scalys.pages.dev/',
      },
    }),
  })
  assert.equal(response.headers.get('set-cookie'), 'JSESSIONID=new-value; Path=/; Secure; HttpOnly')
  assert.deepEqual(await response.json(), { authenticated: true })
})

test('streams POST body and preserves CSRF header', async () => {
  globalThis.fetch = async (request) => {
    assert.equal(request.method, 'POST')
    assert.equal(request.headers.get('x-csrf-token'), 'csrf-value')
    assert.equal(await request.text(), '{"identifier":"test"}')
    return new Response('{}', { status: 200 })
  }
  const response = await onRequest({
    request: new Request('https://scalys.pages.dev/api/auth/login', {
      method: 'POST',
      body: '{"identifier":"test"}',
      headers: { 'x-csrf-token': 'csrf-value', 'content-type': 'application/json' },
    }),
  })
  assert.equal(response.status, 200)
})

test('rewrites backend redirects onto the frontend origin', async () => {
  globalThis.fetch = async () =>
    new Response(null, {
      status: 302,
      headers: { location: 'https://scalys-api.onrender.com/login/oauth2/code/google?code=one' },
    })
  const response = await onRequest({
    request: new Request('https://scalys.pages.dev/oauth2/authorization/google'),
  })
  assert.equal(response.headers.get('location'), 'https://scalys.pages.dev/login/oauth2/code/google?code=one')
})

test('lets static pages use the normal Pages asset handler', async () => {
  globalThis.fetch = () => {
    throw new Error('Unexpected API request')
  }
  const response = await onRequest({
    request: new Request('https://scalys.pages.dev/products/1'),
    next: () => new Response('page'),
  })
  assert.equal(await response.text(), 'page')
})

function fakeEdge(respond) {
  const store = new Map()
  const waiting = []
  let upstreamCalls = 0
  globalThis.caches = {
    default: {
      match: async (key) => store.get(key.url)?.clone(),
      put: async (key, response) => {
        if (response.headers.has('set-cookie')) throw new Error('Must not store cookies')
        store.set(key.url, response)
      },
      delete: async (key) => store.delete(key.url),
    },
  }
  globalThis.fetch = async () => {
    upstreamCalls += 1
    return respond(upstreamCalls)
  }
  const send = async (path, init) => {
    const response = await onRequest({
      request: new Request('https://scalys.pages.dev' + path, init),
      waitUntil: (work) => waiting.push(work),
    })
    const body = await response.text()
    await Promise.all(waiting)
    return { body, response }
  }
  return { send, calls: () => upstreamCalls }
}

test('serves the product list from the edge until an order or admin change', async () => {
  const edge = fakeEdge(
    (n) => new Response('version ' + n, { headers: { 'set-cookie': 'a=b', 'cache-control': 'no-store' } }),
  )
  assert.equal((await edge.send('/api/products')).body, 'version 1')
  const second = await edge.send('/api/products?x=1')
  assert.equal(second.body, 'version 1')
  assert.equal(second.response.headers.get('cache-control'), 'no-cache')
  assert.equal(second.response.headers.get('set-cookie'), null)
  await edge.send('/api/orders', { method: 'POST', body: '{}' })
  assert.equal((await edge.send('/api/products')).body, 'version 3')
})

test('never keeps private, single-product or failed responses at the edge', async () => {
  const edge = fakeEdge((n) => new Response('reply ' + n, { status: n > 6 ? 503 : 200 }))
  for (const path of ['/api/admin/products', '/api/account/me', '/api/products/1']) {
    await edge.send(path)
    await edge.send(path)
  }
  assert.equal(edge.calls(), 6)
  await edge.send('/api/products')
  await edge.send('/api/products')
  assert.equal(edge.calls(), 8)
})
