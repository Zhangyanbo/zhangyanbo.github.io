const mast = document.querySelector('.mast')
const updateMast = () => mast.classList.toggle('at-top', scrollY <= 0)
updateMast()
window.addEventListener('scroll', updateMast, { passive: true })

// Grid places each note in the first free column, preserving source and tab order.
const insights = document.querySelector('.insight-list')
if (insights?.childElementCount > 1) {
  const step = 4
  const notes = [...insights.children]
  const layout = () => {
    if (getComputedStyle(insights).display !== 'grid') return
    const rows = notes.map((note) => Math.ceil(note.getBoundingClientRect().height / step))
    notes.forEach((note, i) => note.style.setProperty('--rows', rows[i]))
    insights.style.setProperty('--row-step', step + 'px')
  }
  layout()
  document.fonts.ready.then(layout)
  window.addEventListener('resize', layout)
}

const dialog = document.querySelector('dialog')
if (dialog && dialog.showModal) {
  document.querySelectorAll('a.zoom').forEach(
    (link) =>
      (link.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        const img = dialog.querySelector('img')
        img.src = link.href
        img.alt = link.querySelector('img').alt
        dialog.showModal()
      }),
  )
  dialog.onclick = () => dialog.close()
}
const entries = [...document.querySelectorAll('.rail a')].map((link) => ({
  link,
  heading: document.getElementById(decodeURIComponent(link.hash.slice(1))),
}))
if (entries.length) {
  const update = () => {
    const threshold = Math.max(mast.offsetHeight + 25, innerHeight * 0.24)
    const active = entries.findLast((e) => e.heading.getBoundingClientRect().top < threshold)
    for (const e of entries) e.link.classList.toggle('active', e === active)
  }
  document.addEventListener('scroll', update, { passive: true })
  update()
}

// Preserve the size of long equations and signal which side scrolls.
const equations = document.querySelectorAll('.katex-display')
if (equations.length) {
  const edges = (el) => {
    const max = el.scrollWidth - el.clientWidth
    el.classList.toggle('has-more', max - el.scrollLeft > 1)
    el.classList.toggle('has-prev', el.scrollLeft > 1)
    if (max > 1) el.tabIndex = 0
    else el.removeAttribute('tabindex')
  }
  const observer = new ResizeObserver((entries) => entries.forEach((e) => edges(e.target)))
  for (const el of equations) {
    observer.observe(el)
    el.addEventListener('scroll', () => edges(el), { passive: true })
  }
  document.fonts.ready.then(() => equations.forEach(edges))
}
