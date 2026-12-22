import { skyLight } from './art.js'
import { mark } from './mark.js'
import { valley } from './terrain.js'
import { icon } from './icons.js'
import { escape, inline, read } from './markdown.js'

const preferences = read('src/preferences.js')

const date = (post, lang) =>
  new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: lang === 'zh' ? 'numeric' : 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(post.date))

// The root is English. Section and article URLs keep their language prefixes.
export function localizedPath(lang, path = '') {
  if (!path || path === '404.html') return (lang === 'en' ? '' : 'zh/') + path
  return (lang === 'en' ? 'en/' : '') + path
}

export function templates(site, lang) {
  const zh = lang === 'zh',
    other = zh ? 'en' : 'zh'
  const t = (cn, en) => (zh ? cn : en)
  const href = (path) => '/' + localizedPath(lang, path)
  const bio = site[lang]
  const home = t('首页', 'Home')
  const research = t('研究', 'Research')
  const blog = t('博客', 'Blog')
  const insightsTitle = t('顿悟', 'Insights')
  const all = t('全部文章', 'All posts')
  const mins = (post) => t(`${post.minutes} 分钟`, `${post.minutes} min read`)
  const nav = [
    ['', home],
    ['research/', research],
    ['blog/', blog],
    ['insights/', insightsTitle],
  ]
  const ext = (url, text) => `<a href="${escape(url)}">${text}${icon('out')}</a>`

  function page(path, title, description, body, articleArt = null, translated = true) {
    const article = Boolean(articleArt)
    const url = site.url + href(path)
    const { seed, file } = valley(localizedPath(lang, path))
    const alt = '/' + localizedPath(other, translated ? path : 'blog/')
    const pageTitle = title ? `${title} · ${site.name}` : `${site.name} · ${site.nameZh}`
    const theme = t('切换明暗主题', 'Toggle dark mode')
    // Only redirect to an existing translation. A 404 must keep the requested URL.
    const alternate = translated && path !== '404.html' ? ` data-alternate="${alt}"` : ''
    return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escape(pageTitle)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(pageTitle)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/yanbo.webp">
<link rel="canonical" href="${url}">
${
  translated
    ? `<link rel="alternate" hreflang="zh-CN" href="${site.url}/${localizedPath('zh', path)}">
<link rel="alternate" hreflang="en" href="${site.url}/${localizedPath('en', path)}">`
    : ''
}
<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/geist.woff2">
<script${alternate}>${preferences}</script>
${article ? '<link rel="stylesheet" href="/math/katex.min.css">' : ''}
<link rel="stylesheet" href="/style.css">
<script defer src="/site.js"></script>
${
  article
    ? '<link rel="modulepreload" href="/ants.js"><link rel="modulepreload" href="/grove.js"><link rel="modulepreload" href="/clearing.js"><script type="module" src="/trail.js"></script>'
    : `<link rel="modulepreload" href="/states.js">
<link rel="modulepreload" href="/river.js">
<link rel="modulepreload" href="/landscape.js">
<script type="module" src="/flight.js"></script>`
}
</head>
<body id="top"${article ? ' class="in-grove"' : ''}>
${
  article
    ? `<div class="grove" aria-hidden="true">
  <canvas class="bamboo" data-seed="${seed}" data-art="${escape(articleArt)}"></canvas>
  <canvas class="foragers"></canvas>
</div>`
    : `<div class="sky" aria-hidden="true">
  ${skyLight}
  <div class="land"><canvas class="river" data-seed="${seed}"></canvas><noscript><img src="/${file}" alt=""></noscript></div>
  <noscript><img class="still" src="/art/birds.svg" alt=""></noscript>
  <canvas class="birds"></canvas>
</div>`
}
<a class="skip" href="#main">${t('跳至正文', 'Skip to content')}</a>
<header class="mast">
  <a href="${href()}" class="brand" aria-label="${site.site}"><span aria-hidden="true">${mark}</span>${site.site}</a>
  <nav aria-label="${t('网站导航', 'Site navigation')}">
    ${nav.map(([key, label]) => `<a href="${href(key)}"${(key ? path.startsWith(key) : !path) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
    <a class="locale" href="${alt}" lang="${other}" hreflang="${other}" aria-label="${t('English', '切换到中文')}">${t('EN', '中')}</a>
    <button class="theme" aria-label="${theme}" title="${theme}" hidden>${icon('moon')}${icon('sun')}</button>
  </nav>
</header>
<main id="main">${body}</main>
<footer class="wrap foot"><span>© ${new Date().getFullYear()} ${site.name}</span>
  <a class="license" href="https://creativecommons.org/licenses/by-nc-nd/4.0/">CC BY-NC-ND 4.0</a>
  <a href="#top" aria-label="${t('回到顶部', 'Back to top')}">${icon('up')}</a>
</footer>
</body></html>`
  }

  function list(posts) {
    return `<ul class="stories">${posts
      .map(
        (post) => `<li>
      <a class="story" href="${href('blog/')}${post.slug}/">
        <img src="/art/${post.art || 'field'}.svg" alt="" width="220" height="130">
        <span class="story-copy"><strong>${escape(post.title)}</strong><span>${escape(post.deck || post.summary)}</span></span>
        <time datetime="${post.date}">${post.date.replaceAll('-', '.')}</time>
        ${icon('arrow')}
      </a></li>`,
      )
      .join('')}</ul>`
  }
  function index(posts, papers) {
    const labels = {
      email: t('邮箱', 'Email'),
      scholar: 'Google Scholar',
      github: 'GitHub',
      x: 'X',
      linkedin: 'LinkedIn',
      cv: t('简历', 'CV'),
    }
    const featured = site.featured
      .map((slug) => posts.find((post) => post.slug === slug))
      .filter(Boolean)
    const writing = [...featured, ...posts.filter((post) => !featured.includes(post))]
    return page(
      '',
      '',
      bio.bio,
      `<div class="wrap">
      <section class="profile">
        <div class="identity"><h1>${site.name}<span lang="zh">${site.nameZh}</span></h1>
        <p class="role">${inline(bio.position).replace(' · ', '<span class="separator"> · </span>')}</p></div>
        <img class="portrait" alt="${site.name}" width="640" height="640" src="/yanbo.webp" fetchpriority="high">
        <p class="bio">${inline(bio.bio)} <a class="more" href="${href('research/')}">${t('研究方向', 'My research')}${icon('arrow')}</a></p>
        <div class="contact">${Object.entries(site.links)
          .map(
            ([key, url]) =>
              `<a href="${escape(url)}" aria-label="${labels[key]}" title="${labels[key]}">${icon(key)}${key === 'x' ? '' : `<span>${labels[key]}</span>`}</a>`,
          )
          .join('')}</div>
      </section>
      <section class="featured"><div class="section-top"><h2>${t('博客文章', 'Writing')}</h2>
        <a href="${href('blog/')}">${all}${icon('arrow')}</a></div>${list(writing)}</section>
      ${publications(papers)}
    </div>`,
    )
  }

  function archive(posts) {
    return page(
      'blog/',
      blog,
      posts.map((p) => p.title).join(' · '),
      `
      <div class="wrap inside"><div class="section-top"><h1>${blog}</h1></div>
      ${list(posts)}</div>`,
    )
  }

  function insights(notes, selected) {
    const path = (tag) => (tag ? 'insights/' + tag.slug + '/' : 'insights/')
    const items = notes.map(({ id, number, labels, html }) => {
      const link = t(`第 ${number} 则顿悟的链接`, `Permalink to insight ${number}`)
      const tags = labels.map((label) =>
        label === selected
          ? `<span aria-current="page">${escape(label.text)}</span>`
          : `<a rel="tag" href="${href(path(label))}">${escape(label.text)}</a>`,
      )
      return `<article class="insight" id="${id}">
        <a class="insight-number" href="#${id}" aria-label="${link}">${String(number).padStart(2, '0')}</a>
        <div class="prose">${html}</div>
        <footer class="insight-labels">${tags.join('')}</footer>
      </article>`
    })
    const heading = selected
      ? `<h1 class="topic">${escape(selected.text)}</h1><a href="${href('insights/')}">${t('全部顿悟', 'All insights')}</a>`
      : `<h1>${insightsTitle}</h1>`
    return page(
      path(selected),
      selected ? selected.text + ' · ' + insightsTitle : insightsTitle,
      t(
        '章彦博关于智能、复杂性与科学审美的短记。',
        'Short notes by Yanbo Zhang on intelligence, complexity, and scientific taste.',
      ),
      `<div class="wrap inside insights">
        <div class="section-top">${heading}</div>
        <div class="insight-list">${items.join('\n')}</div>
      </div>`,
    )
  }

  function article(post, next) {
    const toc = post.outline.map((s) => `<a href="#${s.id}">${s.title}</a>`).join('')
    const contents = t('目录', 'Contents')
    return page(
      'blog/' + post.slug + '/',
      post.title,
      post.summary,
      `
      <article class="essay">
        <header class="paper-head">
          <a class="back" href="${href('blog/')}">${icon('back')}${all}</a>
          <h1>${escape(post.title)}</h1>
          <p>${escape(post.summary)}</p>
          <dl>
            <div><dt>${t('作者', 'Authors')}</dt><dd>${post.authors.map(escape).join(' · ')}</dd></div>
            <div><dt>${t('发布于', 'Published')}</dt><dd><time datetime="${post.date}">${date(post, lang)}</time></dd></div>
            <div><dt>${t('阅读时间', 'Reading time')}</dt><dd>${mins(post)}</dd></div>
          </dl>
        </header>
        <div class="reader">
          ${
            toc
              ? `<aside class="rail"><div>${contents}</div><nav aria-label="${contents}">${toc}</nav></aside>
            <details class="mobile-toc"><summary>${contents}</summary><nav>${toc}</nav></details>`
              : ''
          }
          <div class="prose">${post.html}</div>
        </div>
        <div class="reading-end">
          ${post.links ? `<div class="resources">${post.links.map((link) => ext(link.url, link.type === 'code' ? t('代码', 'Code') : t('论文', 'Paper'))).join('')}</div>` : ''}
          <a href="${href('blog/')}${next.slug}/"><small>${t('继续阅读', 'Read next')}</small><strong>${escape(next.title)} ${icon('arrow')}</strong></a>
        </div>
      </article>
      <dialog aria-label="${t('查看插图', 'Figure viewer')}"><button aria-label="${t('关闭', 'Close')}">${icon('close')}</button><img alt=""></dialog>`,
      post.art || 'field',
      post.translated,
    )
  }

  function authors(paper) {
    return paper.authors
      .map(
        (a, i) =>
          (a === site.name ? `<b>${site.name}</b>` : escape(a)) + (i < paper.equal ? '*' : ''),
      )
      .join(', ')
  }
  function resources(paper) {
    return `<div class="resources">
      ${paper.arxiv ? ext(paper.arxiv, 'arXiv') : ''}
      ${paper.workshop ? ext(paper.workshop, t('研讨会', 'Workshop')) : ''}
      ${paper.code ? ext(paper.code, t('代码', 'Code')) : ''}
      <a download="${paper.id}.bib" href="/papers/${paper.id}.bib">BibTeX</a></div>`
  }
  function publications(papers) {
    const pubs = t('发表论文', 'Publications')
    const year = (paper) => paper.date.slice(0, 4)
    return `<section id="papers"><div class="section-top"><h2>${pubs}</h2>${ext(site.links.scholar, 'Google Scholar')}</div>
        <ul class="papers">${papers
          .map(
            (p) => `<li>
          <div class="venue">${year(p)}<span>${escape(p.venue)}</span></div>
          <div><h3><a href="${escape(p.paper)}">${escape(p.title)}</a></h3>
          <p>${authors(p)}</p>${resources(p)}</div></li>`,
          )
          .join('')}</ul>
        ${papers.some((p) => p.equal) ? `<small class="contribution">* ${t('共同贡献', 'Equal contribution')}</small>` : ''}</section>`
  }
  function work(papers, overview) {
    const pubs = t('论文', 'Publications')
    const education = t('教育经历', 'Education')
    return page(
      'research/',
      research,
      bio.bio,
      `
      <div class="wrap inside research">
        <div class="section-top"><h1>${research}</h1><a href="#papers">${pubs} ${icon('arrow')}</a></div>
        <div class="overview">${overview}</div>
        ${publications(papers)}
        <section id="education"><div class="section-top"><h2>${education}</h2>${ext(site.links.cv, t('简历', 'CV'))}</div>
          ${bio.education.map(([years, school, degree]) => `<div class="degree"><span>${years}</span><b>${school}</b> ${degree}</div>`).join('')}
        </section>
      </div>`,
    )
  }
  return { index, archive, insights, article, work, page }
}
