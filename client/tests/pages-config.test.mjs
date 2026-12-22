import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import viteConfig from '../vite.config.js'

const PUBLIC = ['/', '/ranking', '/register', '/login', '/terms', '/privacy']
const lines = async file => (await readFile(file, 'utf8')).replace(/\r\n/g, '\n').trim().split('\n')
const redirects = async () => (await lines('public/_redirects')).map(line => line.split(' '))
const covers = (rule, address) => rule.endsWith('/*') ? address.startsWith(rule.slice(0, -1)) : rule === address
const target = (rules, address) => rules.find(([from]) => covers(from, address))?.[1]

async function appRoutes() {
  const app = await readFile('src/App.tsx', 'utf8')
  const paths = [...app.matchAll(/path="(\/[^"]*)"/g)].map(match => match[1])
  const admin = [...(await readFile('src/pages/admin/adminRoutes.tsx', 'utf8')).matchAll(/path="([^/"*][^"]*)"/g)].map(match => `/admin/${match[1]}`)
  assert.ok(paths.length > 15 && admin.length > 5)
  return [...paths, ...admin, '/admin', '/welcome'].map(path => path.replace(/:\w+/g, 'x').replace(/\/\*$/, '/step'))
}

test('Cloudflare Pages moves the old welcome address in both languages', async () => {
  const rules = await redirects()
  assert.deepEqual(rules.filter(rule => rule[2] === '301'), [['/witaj', '/welcome', '301'], ['/en/witaj', '/en/welcome', '301']])
})

test('every app route opens in both languages, and public pages keep their static file', async () => {
  const rules = await redirects()
  for (const base of ['', '/en']) {
    for (const route of await appRoutes()) {
      const address = `${base}${route}`
      const expected = PUBLIC.includes(route) ? undefined
        : /^\/(login|register)\//.test(route) ? address.replace(/\/step$/, '') : '/app'
      assert.equal(target(rules, address), expected, address)
    }
  }
  assert.equal(target(rules, '/no-such-page'), undefined)
  assert.equal(target(rules, '/app'), undefined)
})

test('robots.txt allows every public page and blocks app pages in both languages', async () => {
  const blocked = (await lines('public/robots.txt')).filter(line => line.startsWith('Disallow: ')).map(line => line.slice(10))
  for (const base of ['', '/en']) {
    for (const page of PUBLIC) assert.ok(!blocked.some(rule => `${base}${page}`.startsWith(rule)), `${base}${page}`)
    for (const page of ['/dashboard', '/shop', '/premium', '/welcome', '/rooms/1', '/admin/users']) assert.ok(blocked.some(rule => `${base}${page}`.startsWith(rule)), `${base}${page}`)
  }
})

test('only hashed build files get a long immutable cache', async () => {
  const headers = (await readFile('public/_headers', 'utf8')).replace(/\r\n/g, '\n')
  assert.equal(headers, '/static/*\n  Cache-Control: public, max-age=31536000, immutable\n')
  assert.equal(viteConfig.build.assetsDir, 'static')
})

test('public files never share the hashed build directory', async () => {
  await assert.rejects(readFile('public/static'), { code: 'ENOENT' })
})
