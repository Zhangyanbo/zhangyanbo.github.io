import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { parse } from 'yaml'
import { read, render, post, addHeadingAliases } from './markdown.js'
import { localizedPath, templates } from './templates.js'
import { initialStates } from './initial.js'
import { panorama, valley } from './terrain.js'
import { flight, prints } from './art.js'
import { logo, favicon } from './mark.js'

const site = parse(read('content/site.yaml'))
const papers = parse(read('content/papers.yaml'))
const { labels, notes: insights } = parse(read('content/insights.yaml'))
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/
const topics = new Map()
for (const [zh, en] of Object.entries(labels)) {
  const slug = en.toLowerCase().replaceAll(' ', '-')
  if (!slugPattern.test(slug) || topics.has(slug))
    throw new Error('Invalid or duplicate topic: ' + slug)
  topics.set(slug, { zh, en })
}
const insightIds = new Set(['top', 'main'])
for (const { id, zh, en, labels: tags } of insights) {
  if (typeof id !== 'string' || !slugPattern.test(id) || insightIds.has(id))
    throw new Error('Invalid or duplicate insight id: ' + id)
  if (!zh?.trim() || !en?.trim()) throw new Error('Missing insight translation: ' + id)
  if (!Array.isArray(tags) || !tags.length || tags.some((label) => !Object.hasOwn(labels, label)))
    throw new Error('Missing or unknown insight label: ' + id)
  insightIds.add(id)
}
const slugs = readdirSync('content/posts', { withFileTypes: true })
  .filter((f) => f.isDirectory())
  .map((f) => f.name)
const hasPost = (slug, lang) => existsSync(`content/posts/${slug}/${lang}.md`)
for (const slug of site.featured) {
  if (!slugs.includes(slug)) throw new Error('No post matches featured slug: ' + slug)
}
const paths = []
const out = process.argv.includes('--preview') ? '.preview' : 'dist'
const write = (file, data) => {
  mkdirSync(dirname(out + '/' + file), { recursive: true })
  writeFileSync(out + '/' + file, data)
}
const output = (path, html) => {
  paths.push(path)
  write(path + 'index.html', html)
}
const copy = (src, dest, filter) => cpSync(src, out + '/' + dest, { recursive: true, filter })

const states = initialStates()
rmSync(out, { force: true, recursive: true })
copy('static/', '', (file) => !file.endsWith('.DS_Store'))
for (const { id } of papers) copy('content/papers/' + id + '.bib', 'papers/' + id + '.bib')
copy('content/posts', 'posts', (file) => !file.endsWith('.md') && !file.endsWith('.DS_Store'))
copy('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'geist.woff2')
copy('node_modules/@fontsource-variable/geist/LICENSE', 'geist-license.txt')
copy('node_modules/katex/dist/fonts', 'math/fonts')
copy('node_modules/katex/dist/katex.min.css', 'math/katex.min.css')
copy('node_modules/katex/LICENSE', 'math/license.txt')
write('.nojekyll', '')
write('states.js', states)
write('mark.svg', logo)
write('favicon.svg', favicon)
write('art/birds.svg', flight())
for (const [key, svg] of Object.entries(prints())) write('art/' + key + '.svg', svg)

function redirect(from, to) {
  write(
    from + 'index.html',
    `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="robots" content="noindex"><title>${site.name}</title>
<link rel="canonical" href="${site.url}${to}">
<script>const url=new URL('${to}',location.origin);url.search=location.search;if(!url.hash)url.hash=location.hash;location.replace(url.href)</script>
<meta http-equiv="refresh" content="0;url=${to}"><a href="${to}">${site.name}</a></html>`,
  )
}

const articles = { zh: [], en: [] }
for (const slug of slugs) {
  const zh = hasPost(slug, 'zh') && post(slug, 'zh')
  const en = hasPost(slug, 'en') && post(slug, 'en')
  for (const [article, translation, lang] of [
    [zh, en, 'zh'],
    [en, zh, 'en'],
  ]) {
    if (!article) continue
    addHeadingAliases(article, translation)
    articles[lang].push({ ...article, translated: Boolean(translation) })
  }
}
for (const lang of ['zh', 'en']) {
  const root = lang === 'zh' ? '' : 'en/'
  const ui = templates(site, lang)
  const posts = articles[lang].sort((a, b) => b.date.localeCompare(a.date))
  const overview = render(read(`content/research.${lang}.md`), lang).html
  const tags = new Map()
  for (const [slug, topic] of topics) tags.set(topic.zh, { slug, text: topic[lang] })
  const notes = insights.map((note, i) => ({
    id: note.id,
    number: i + 1,
    labels: note.labels.map((label) => tags.get(label)),
    html: render(note[lang], lang).html.trim(),
  }))
  const home = localizedPath(lang)
  output(home, ui.index(posts, papers))
  const sectionStart = paths.length
  output(root + 'blog/', ui.archive(posts))
  output(root + 'insights/', ui.insights(notes))
  for (const tag of tags.values()) {
    const matches = notes.filter((note) => note.labels.includes(tag))
    if (matches.length) output(root + 'insights/' + tag.slug + '/', ui.insights(matches, tag))
  }
  output(root + 'research/', ui.work(papers, overview))
  posts.forEach((p, i) =>
    output(root + 'blog/' + p.slug + '/', ui.article(p, posts[(i + 1) % posts.length])),
  )
  write(
    localizedPath(lang, '404.html'),
    ui.page(
      '404.html',
      '404',
      'Page not found',
      `
    <div class="wrap inside"><h1>404</h1><p>没有找到这个页面。 Page not found.</p>
    <a href="/zh/">回到首页</a> · <a href="/">Home</a></div>`,
    ),
  )

  const aliases = {
    'experience/': 'research/#education',
    'projects/': 'research/',
    'project/': 'research/',
    'blog/page/1/': 'blog/',
    'tags/': 'blog/',
    'author/yanbo-zhang/': '',
  }
  for (const post of posts)
    for (const tag of post.tags || []) {
      aliases['tags/' + tag.toLowerCase().replaceAll(' ', '-') + '/'] = 'blog/'
    }
  // Retired taxonomy, pagination and starter-project URLs can still be bookmarked.
  for (const tag of [
    'ai4science',
    'artificial-life',
    'cellular-control',
    'chaos',
    'covid19',
    'dynamical-systems',
    'evolutionary-algorithms',
    'llm',
    'macrostates',
    'natural-language-processing',
    'pandemic-response',
    'review',
  ])
    aliases['tags/' + tag + '/'] = 'research/#papers'
  for (const tag of ['hugo', 'wowchemy', 'markdown']) aliases['tags/' + tag + '/'] = 'research/'
  for (const name of ['pandas', 'pytorch', 'scikit']) aliases['project/' + name + '/'] = 'research/'
  for (const [from, to] of Object.entries(aliases)) {
    if (/^(tags|project)\//.test(from)) aliases[from + 'page/1/'] = to
  }
  for (const [from, to] of Object.entries(aliases))
    redirect(root + from, '/' + localizedPath(lang, to))
  // Both the user site and a legacy project Pages deployment can serve these files.
  const variants = lang === 'zh' ? ['zh/', 'Zhangyanbo/zh/', 'Zhangyanbo/'] : ['Zhangyanbo/en/']
  for (const base of variants) {
    if (base !== home) redirect(base, base === 'Zhangyanbo/' ? '/' : '/' + home)
    for (const path of paths.slice(sectionStart))
      redirect(base + path.slice(root.length), '/' + path)
    for (const [from, to] of Object.entries(aliases))
      redirect(base + from, '/' + localizedPath(lang, to))
  }
  for (const base of [root, ...variants]) copy('static/cv.pdf', base + 'uploads/resume.pdf')
}
redirect('en/', '/')
for (const route of [...paths, '404.html', 'zh/404.html']) {
  if (/^(en\/)?blog\/[^/]+\/$/.test(route)) continue
  const { seed, file } = valley(route)
  write(file, panorama(seed))
}
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `<url><loc>${site.url}/${p}</loc></url>`).join('\n')}
</urlset>`,
)
write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + site.url + '/sitemap.xml\n')
console.log(
  `Built ${paths.length} pages in ${out}/ (${slugs.length} articles, ${insights.length} insights, ${papers.length} publications).`,
)
