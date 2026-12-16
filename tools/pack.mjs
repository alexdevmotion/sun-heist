import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
const assets = {}
for (const dir of ['art', 'type']) {
  for (const file of readdirSync('public/' + dir)) {
    if (file.endsWith('txt')) continue
    const path = dir + '/' + file
    const type = file.endsWith('.woff2') ? 'font/woff2' : 'image/webp'
    assets[path] = 'data:' + type + ';base64,' + readFileSync('public/' + path).toString('base64')
  }
}
const result = await build({
  entryPoints: ['src/main.ts'],
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  write: false,
  bundle: true,
  minify: true,
})
const script = 'const EMBEDDED=' + JSON.stringify(assets) + ';\n' + result.outputFiles[0].text
const licenses = readdirSync('public/type')
  .filter((f) => f.endsWith('.txt'))
  .map((f) => readFileSync('public/type/' + f, 'utf8'))
  .join('\n\n')
const page = readFileSync('index.html', 'utf8').replace(
  /<script type="module".+<\/script>/,
  () =>
    '<script>' +
    script.replaceAll('</script', '<\\/script') +
    '</script>\n<!--\n' +
    licenses.replaceAll('--', '- -') +
    '\n-->',
)
mkdirSync('dist', { recursive: true })
writeFileSync('dist/Sun-Heist.html', page)
console.log('Packed offline game (' + (Buffer.byteLength(page) / 1048576).toFixed(2) + ' MiB)')
