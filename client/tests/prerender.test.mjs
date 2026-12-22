import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { outputFile, pageAssets, pageHtml, sitemap } from '../build/prerenderHtml.mjs'

const shell = await readFile('index.html', 'utf8')
const head = { title: 'Rules & "terms"', tags: [{ tag: 'link', attributes: { rel: 'canonical', href: 'https://hackademy.app/en/terms' } }] }

test('page files match addresses without an extension', () => {
  assert.deepEqual(['/', '/ranking', '/en', '/en/ranking'].map(outputFile), ['index.html', 'ranking.html', 'en.html', 'en/ranking.html'])
})

test('collects scripts and styles of a page with its static imports, once each', () => {
  const manifest = {
    start: { file: 'static/start.js', css: ['static/a.css'], imports: ['shared'], dynamicImports: ['other'] },
    shared: { file: 'static/shared.js', css: ['static/a.css', 'static/b.css'], imports: ['start'] },
    other: { file: 'static/other.js' },
  }
  assert.deepEqual(pageAssets(manifest, ['start']), { scripts: ['static/start.js', 'static/shared.js'], styles: ['static/a.css', 'static/b.css'] })
  const merged = { '_start-abc.js': { file: 'static/start-abc.js', name: 'start' } }
  assert.deepEqual(pageAssets(merged, ['src/start.tsx']).scripts, ['static/start-abc.js'])
  assert.throws(() => pageAssets(manifest, ['missing']), /missing/)
})

test('puts language, escaped head, assets and content into the page', () => {
  const html = pageHtml(shell, { head, language: 'en', content: '<h1>$& Terms</h1>', firstPaint: 'x="</script>"', assets: { scripts: ['static/s.js'], styles: ['static/s.css'] } })
  assert.match(html, /<html lang="en">/)
  assert.match(html, /<title>Rules &amp; &quot;terms&quot;<\/title>/)
  assert.match(html, /<link rel="canonical" href="https:\/\/hackademy\.app\/en\/terms" data-page-head="" \/>/)
  assert.match(html, /<div id="root"><h1>\$& Terms<\/h1><\/div>/)
  assert.match(html, /<link rel="stylesheet" crossorigin href="\/static\/s\.css">/)
  assert.match(html, /<link rel="modulepreload" crossorigin href="\/static\/s\.js">/)
  assert.ok(html.includes('<script>x="<\\/script>"</script>'))
})

test('the app shell has no content or first paint script, and a changed template fails the build', () => {
  const html = pageHtml(shell, { head })
  assert.match(html, /<div id="root"><\/div>/)
  assert.doesNotMatch(html, /data-prerender-hidden/)
  assert.throws(() => pageHtml('<html></html>', { head }), /Expected exactly one/)
})

test('the sitemap lists language versions of each page', () => {
  const xml = sitemap([{ url: 'https://hackademy.app/en', alternates: [{ hreflang: 'pl', href: 'https://hackademy.app/' }, { hreflang: 'en', href: 'https://hackademy.app/en' }] }])
  assert.match(xml, /<loc>https:\/\/hackademy\.app\/en<\/loc>/)
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="pl" href="https:\/\/hackademy\.app\/"\/>/)
})
