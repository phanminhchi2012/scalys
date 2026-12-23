const backendOrigin = 'https://scalys-api.onrender.com'
const productListPath = '/api/products'
const productListSeconds = 60

// Only public responses that are the same for every visitor may be kept at the edge.
function edgeCacheKey(request, url) {
  const cacheable =
    request.method === 'GET' &&
    (url.pathname === productListPath || url.pathname.startsWith('/api/product-images/'))
  return cacheable ? new Request(url.origin + url.pathname) : null
}

function keepAtEdge(context, cache, key, response, isProductList) {
  const headers = new Headers(response.headers)
  headers.delete('set-cookie')
  if (isProductList) headers.set('cache-control', `public, max-age=${productListSeconds}`)
  context.waitUntil(cache.put(key, new Response(response.clone().body, { status: 200, headers })))
}

// The browser must ask again each time, so a change made by the shop shows on reload.
function forBrowser(response, isProductList) {
  if (!isProductList) return response
  const headers = new Headers(response.headers)
  headers.set('cache-control', 'no-cache')
  return new Response(response.body, { status: response.status, headers })
}

export async function onRequest(context) {
  const incomingUrl = new URL(context.request.url)
  const path = incomingUrl.pathname
  if (!path.startsWith('/api/') && !path.startsWith('/oauth2/') && !path.startsWith('/login/oauth2/')) {
    return context.next()
  }

  const cache = globalThis.caches?.default
  const cacheKey = cache ? edgeCacheKey(context.request, incomingUrl) : null
  const isProductList = path === productListPath
  if (cacheKey) {
    const cached = await cache.match(cacheKey)
    if (cached) return forBrowser(cached, isProductList)
  }

  const upstreamUrl = new URL(path + incomingUrl.search, backendOrigin)
  // The browser sees Pages and the API as one origin. Do not forward its Origin
  // and Referer to Render, where they would be treated as cross-origin requests.
  const upstreamRequest = new Request(upstreamUrl, context.request)
  for (const name of ['origin', 'referer', 'host']) upstreamRequest.headers.delete(name)
  upstreamRequest.headers.set('x-visitor-ip', context.request.headers.get('cf-connecting-ip') ?? '')
  const upstreamResponse = await fetch(upstreamRequest, { redirect: 'manual' })

  if (cacheKey && upstreamResponse.status === 200) {
    keepAtEdge(context, cache, cacheKey, upstreamResponse, isProductList)
  } else if (cache && !['GET', 'HEAD', 'OPTIONS'].includes(context.request.method)) {
    // An order or an admin change may alter stock or prices.
    await cache.delete(new Request(incomingUrl.origin + productListPath))
  }

  const responseHeaders = new Headers(upstreamResponse.headers)
  const location = responseHeaders.get('location')
  if (location) {
    const redirectUrl = new URL(location, backendOrigin)
    if (redirectUrl.origin === backendOrigin) {
      responseHeaders.set(
        'location',
        incomingUrl.origin + redirectUrl.pathname + redirectUrl.search + redirectUrl.hash,
      )
    }
  }
  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  })
}
