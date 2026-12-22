import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { parse } from 'yaml'
import { read, render, post, escape } from './markdown.js'
import { localizedPath, templates } from './templates.js'
import { initialStates } from './initial.js'
import { panorama, valley } from './terrain.js'
import { flight, prints } from './art.js'
import { logo, favicon } from './mark.js'

const site = parse(read('content/site.yaml'))
const papers = parse(read('content/papers.yaml'))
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
copy('content/papers', 'papers', (file) => !file.endsWith('.DS_Store'))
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

function feed(root, posts) {
  const base = site.url + '/' + root + 'blog/'
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${site.site} · ${site.name}</title>
<link>${base}</link><description>${site.name} · ${site.nameZh}</description>
${posts
  .map(
    (p) => `<item><title>${escape(p.title)}</title><link>${base}${p.slug}/</link>
<guid>${base}${p.slug}/</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate>
<description>${escape(p.summary)}</description></item>`,
  )
  .join('\n')}
</channel></rss>`
}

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

for (const lang of ['zh', 'en']) {
  const root = lang === 'zh' ? '' : 'en/'
  const ui = templates(site, lang)
  const posts = slugs
    .filter((s) => hasPost(s, lang))
    .map((slug) => ({
      ...post(slug, lang),
      translated: hasPost(slug, lang === 'zh' ? 'en' : 'zh'),
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
  const overview = render(read(`content/research.${lang}.md`), lang).html
  const home = localizedPath(lang)
  output(home, ui.index(posts, papers))
  const sectionStart = paths.length
  output(root + 'blog/', ui.archive(posts))
  output(root + 'research/', ui.work(papers, overview))
  posts.forEach((p, i) =>
    output(root + 'blog/' + p.slug + '/', ui.article(p, posts[(i + 1) % posts.length])),
  )
  for (const paper of papers) output(root + 'publication/' + paper.id + '/', ui.publication(paper))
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
    'publication/': 'research/#papers',
    'publication/page/1/': 'research/#papers',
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
  for (const type of ['', 'article/', 'article-journal/', 'paper-conference/'])
    aliases['publication_types/' + type] = 'research/#papers'
  for (const [from, to] of Object.entries(aliases)) {
    if (/^(tags|project|publication_types)\//.test(from)) aliases[from + 'page/1/'] = to
  }
  for (const [from, to] of Object.entries(aliases)) redirect(root + from, '/' + localizedPath(lang, to))
  // Both the user site and a legacy project Pages deployment can serve these files.
  const variants = lang === 'zh' ? ['zh/', 'Zhangyanbo/zh/', 'Zhangyanbo/'] : ['Zhangyanbo/en/']
  for (const base of variants) {
    if (base !== home) redirect(base, base === 'Zhangyanbo/' ? '/' : '/' + home)
    for (const path of paths.slice(sectionStart)) redirect(base + path.slice(root.length), '/' + path)
    for (const [from, to] of Object.entries(aliases))
      redirect(base + from, '/' + localizedPath(lang, to))
    for (const p of papers)
      copy('content/papers/' + p.id + '.bib', base + 'publication/' + p.id + '/cite.bib')
  }
  for (const base of [root, ...variants]) {
    copy('static/cv.pdf', base + 'uploads/resume.pdf')
    for (const name of ['index.xml', 'blog/index.xml']) write(base + name, feed(root, posts))
  }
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
  `Built ${paths.length} pages in ${out}/ (${slugs.length} posts, ${papers.length} publications).`,
)
