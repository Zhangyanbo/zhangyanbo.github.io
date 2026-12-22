import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { imageSize } from 'image-size'
import MarkdownIt from 'markdown-it'
import { katex } from '@mdit/plugin-katex'
import footnote from 'markdown-it-footnote'
import hljs from 'highlight.js/lib/core'
import python from 'highlight.js/lib/languages/python'

hljs.registerLanguage('python', python)
const md = new MarkdownIt({
  highlight: (code, language) =>
    hljs.getLanguage(language) ? hljs.highlight(code, { language }).value : '',
})
  .use(katex, { throwOnError: true, logger: () => 'ignore' })
  .use(footnote)

export const escape = md.utils.escapeHtml
export const inline = (text) => md.renderInline(text)
export const read = (path) => readFileSync(path, 'utf8')

md.renderer.rules.heading_open = (tokens, i, options, env, renderer) => {
  const content = tokens[i + 1].content.replaceAll('**', '')
  const id = content
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  const key = id || 'section'
  let unique = key
  for (let n = 2; env.ids.has(unique); n++) unique = key + '-' + n
  env.ids.add(unique)
  tokens[i].attrSet('id', unique)
  if (tokens[i].tag === 'h2') env.outline.push({ id: unique, title: inline(content) })
  return renderer.renderToken(tokens, i, options)
}
md.renderer.rules.footnote_block_open = (_, i, o, env) =>
  `<section class="footnotes"><h2 id="references">${env.references}</h2><ol>`
md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0"><table>'
md.renderer.rules.table_close = () => '</table></div>'
const image = md.renderer.rules.image
md.renderer.rules.image = (tokens, i, options, env, renderer) => {
  const token = tokens[i],
    file = token.attrGet('src')
  if (/^(https?:|\/)/.test(file)) return image(tokens, i, options, env, renderer)
  const { width, height } = imageSize(readFileSync(`content/posts/${env.slug}/${file}`))
  const path = `/posts/${env.slug}/${file}`
  const alt = escape(token.content.replaceAll('*', ''))
  const caption = file.startsWith('cover.')
    ? ''
    : `<figcaption><b>${env.fig} ${++env.count}</b> ${inline(token.content)}</figcaption>`
  return `<figure><a href="${escape(path)}" class="zoom"><img width="${width}" height="${height}" alt="${alt}" loading="lazy" src="${escape(path)}"></a>${caption}</figure>`
}

// Standalone illustrations use semantic figures, without a surrounding paragraph.
md.core.ruler.after('inline', 'figures', ({ tokens }) => {
  for (let i = 1; i < tokens.length - 1; i++) {
    const t = tokens[i]
    if (
      tokens[i - 1].type === 'paragraph_open' &&
      t.children?.length === 1 &&
      t.children[0].type === 'image'
    ) {
      tokens[i - 1].hidden = tokens[i + 1].hidden = true
    }
  }
})

export function render(text, lang, slug) {
  const env = {
    outline: [],
    ids: new Set(),
    slug,
    fig: lang === 'zh' ? '图' : 'Fig.',
    count: 0,
    references: lang === 'zh' ? '参考文献' : 'References',
  }
  const html = md.render(text, env)
  if (html.includes('id="references"'))
    env.outline.push({ id: 'references', title: env.references })
  return { html, outline: env.outline, headings: [...env.ids] }
}

// Parallel articles share a section order, but their translated headings have different IDs.
// Keep both bookmarks usable after a language redirect without changing the local TOC.
export function addHeadingAliases(article, translation) {
  if (!translation || article.headings.length !== translation.headings.length) return
  const aliases = new Map(article.headings.map((id, i) => [id, translation.headings[i]]))
  article.html = article.html.replace(/<h[1-6] id="([^"]+)">/g, (heading, id) => {
    const alias = aliases.get(id)
    if (!alias || article.html.includes(`id="${alias}"`)) return heading
    return heading + `<span id="${escape(alias)}"></span>`
  })
}

export function post(slug, lang) {
  const file = read(`content/posts/${slug}/${lang}.md`)
  const [, front, body] = file.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/)
  const info = parse(front)
  const words = body.match(/[\p{Script=Han}]|[\w-]+/gu)?.length ?? 0
  const minutes = Math.max(1, Math.round(words / (lang === 'zh' ? 330 : 210)))
  return { ...info, slug, minutes, ...render(body, lang, slug) }
}
