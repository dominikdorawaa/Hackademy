const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const tag = ({ tag: name, attributes }) =>
  `<${name} ${Object.entries(attributes).map(([key, value]) => `${key}="${escape(value)}"`).join(' ')} data-page-head="" />`

export function outputFile(address) {
  return address === '/' ? 'index.html' : `${address.slice(1)}.html`
}

export function pageAssets(manifest, modules) {
  const seen = new Set()
  const visit = key => {
    if (seen.has(key)) return
    if (!manifest[key]) throw new Error(`Missing build module: ${key}`)
    seen.add(key)
    manifest[key].imports?.forEach(visit)
  }
  const byName = module => Object.keys(manifest).find(key => key.startsWith('_') && manifest[key].name === module.match(/([^/]+)\.\w+$/)?.[1])
  for (const module of modules) visit(manifest[module] ? module : byName(module) ?? module)
  const chunks = [...seen].map(key => manifest[key])
  return { scripts: chunks.map(chunk => chunk.file), styles: [...new Set(chunks.flatMap(chunk => chunk.css ?? []))] }
}

function replaceOnce(html, target, value) {
  if (html.split(target).length !== 2) throw new Error(`Expected exactly one ${target} in index.html`)
  return html.replace(target, () => value)
}

export function pageHtml(shell, { head, language = 'pl', content = '', assets = { scripts: [], styles: [] }, firstPaint = '' }) {
  const isNew = file => !shell.includes(`"/${file}"`)
  const lines = [
    `<title>${escape(head.title)}</title>`,
    ...head.tags.map(tag),
    ...assets.scripts.filter(isNew).map(file => `<link rel="modulepreload" crossorigin href="/${file}">`),
    ...(firstPaint ? ['<style>html[data-prerender-hidden] #root{visibility:hidden}</style>', `<script>${firstPaint.replaceAll('</', '<\\/')}</script>`] : []),
  ]
  let html = replaceOnce(shell, '<title>Hackademy</title>', lines.join('\n    '))
  html = replaceOnce(html, '<html lang="pl">', `<html lang="${language}">`)
  const styles = assets.styles.filter(isNew).map(file => `<link rel="stylesheet" crossorigin href="/${file}">`)
  html = replaceOnce(html, '</head>', [...styles, '</head>'].join('\n    '))
  return replaceOnce(html, '<div id="root"></div>', `<div id="root">${content}</div>`)
}

export function sitemap(pages) {
  const urls = pages.map(({ url, alternates }) => [
    '  <url>',
    `    <loc>${escape(url)}</loc>`,
    ...alternates.map(({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escape(href)}"/>`),
    '  </url>',
  ].join('\n'))
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}
