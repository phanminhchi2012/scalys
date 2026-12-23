import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('account invoice lookup renders for Google accounts without a phone', async () => {
  const server = await createServer({
    configFile: 'vite.config.js',
    server: { middlewareMode: true },
    appType: 'custom',
  })

  try {
    const { default: AccountInvoiceLookup } = await server.ssrLoadModule(
      '/src/components/AccountInvoiceLookup.jsx',
    )
    const render = (phone) =>
      renderToStaticMarkup(
        React.createElement(AccountInvoiceLookup, {
          code: '',
          onCodeChange: () => {},
          phone,
        }),
      )

    assert.match(render(null), /type="tel"/)
    assert.doesNotMatch(render('0901234567'), /type="tel"/)
  } finally {
    await server.close()
  }
})
