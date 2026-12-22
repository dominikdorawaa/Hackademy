import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { build as bundle } from 'esbuild'
import { build } from 'vite'
import { outputFile, pageAssets, pageHtml, sitemap } from './prerenderHtml.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const server = join(root, 'dist-ssr')

/** Clerk only needs a well formed key here. The pages do not contain it. */
const PLACEHOLDER_KEY = `pk_test_${Buffer.from('clerk.example.com$').toString('base64')}`

/** Pages loaded on demand, whose styles must be in the static file as well. */
const LAZY_PAGES = { '/ranking': 'src/pages/RankingPage.tsx' }

/** The language is fixed when page modules load, so each language runs in its own thread. */
async function renderLanguage(language) {
  const { load } = await import(pathToFileURL(join(server, 'prerenderEntry.js')))
  const { alternates, pageHead, PUBLIC_PAGES, renderPage } = await load(language)
  const pages = []
  for (const path of Object.keys(PUBLIC_PAGES)) {
    const url = alternates(path).find(version => version.hreflang === language).href
    pages.push({ path, language, url, alternates: alternates(path), head: pageHead(path), content: await renderPage(path, PLACEHOLDER_KEY) })
  }
  return { pages, appHead: pageHead('/dashboard') }
}

function renderInThread(language) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { language }, env: { ...process.env, NODE_ENV: 'production' } })
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', code => reject(new Error(`Prerendering ${language} stopped with code ${code}`)))
  })
}

async function main() {
  await build({ root, logLevel: 'warn', build: { ssr: 'src/prerenderEntry.ts', outDir: server, emptyOutDir: true, manifest: false, copyPublicDir: false } })
  const [shell, manifest, script, polish, english] = await Promise.all([
    readFile(join(dist, 'index.html'), 'utf8'),
    readFile(join(dist, '.vite/manifest.json'), 'utf8').then(JSON.parse),
    bundle({ entryPoints: [join(root, 'src/firstPaintEntry.ts')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false }),
    renderInThread('pl'),
    renderInThread('en'),
  ])
  const firstPaint = script.outputFiles[0].text.trim()
  const pages = [...polish.pages, ...english.pages]
  const write = async (file, content) => {
    await mkdir(dirname(join(dist, file)), { recursive: true })
    await writeFile(join(dist, file), content)
  }
  await Promise.all(pages.map(({ path, language, url, head, content }) => {
    const modules = ['src/start.tsx', ...(language === 'en' ? ['src/i18n/en/index.ts'] : []), ...(LAZY_PAGES[path] ? [LAZY_PAGES[path]] : [])]
    return write(outputFile(new URL(url).pathname), pageHtml(shell, { head, language, content, firstPaint, assets: pageAssets(manifest, modules) }))
  }))
  const app = pageHtml(shell, { head: polish.appHead })
  await write('app.html', app)
  await write('404.html', app)
  await write('sitemap.xml', sitemap(pages))
  await rm(join(dist, '.vite'), { recursive: true })
  await rm(server, { recursive: true })
  console.log(`Prerendered ${pages.length} pages.`)
}

if (isMainThread) await main()
else parentPort.postMessage(await renderLanguage(workerData.language))
