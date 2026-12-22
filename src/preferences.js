// Inlined before styles load so the first paint uses the chosen theme.
'use strict'
{
  const root = document.documentElement
  const alternate = document.currentScript.dataset.alternate
  const other = root.lang === 'en' ? 'zh' : 'en'
  const system = matchMedia('(prefers-color-scheme: dark)')
  const day = 86400

  function readChoice(name) {
    const prefix = 'nontrivial_' + name + '='
    try {
      return document.cookie
        .split(/; */)
        .find((part) => part.startsWith(prefix))
        ?.slice(prefix.length)
    } catch {
      return undefined
    }
  }

  function remember(name, value, seconds) {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    try {
      document.cookie = `nontrivial_${name}=${value}; Path=/; Max-Age=${seconds}; SameSite=Lax${secure}`
    } catch {
      // The controls still work on this page if storage is unavailable.
    }
  }

  function applyLanguage() {
    if (alternate && readChoice('lang') === other) {
      location.replace(alternate + location.search + location.hash)
    }
  }

  // Max-Age handles future visits. The deadline also covers a tab left open overnight.
  let timer
  function applyTheme(choice) {
    clearTimeout(timer)
    const [theme, expires] = (choice || '').split('.')
    const remaining = Number(expires) - Date.now()
    if ((theme === 'dark' || theme === 'light') && remaining > 0 && remaining <= day * 1000) {
      root.dataset.theme = theme
      timer = setTimeout(syncTheme, remaining)
    } else {
      root.dataset.theme = system.matches ? 'dark' : 'light'
    }
  }
  function syncTheme() {
    applyTheme(readChoice('theme'))
  }

  applyLanguage()
  syncTheme()
  system.addEventListener('change', syncTheme)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      applyLanguage()
      syncTheme()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncTheme()
  })

  document.addEventListener('DOMContentLoaded', () => {
    const locale = document.querySelector('.locale')
    const chooseLanguage = (event) => {
      if (!event.defaultPrevented && event.button <= 1) remember('lang', other, 365 * day)
    }
    locale.addEventListener('click', chooseLanguage)
    locale.addEventListener('auxclick', chooseLanguage)
    const syncLink = () => {
      locale.search = location.search
      locale.hash = location.hash
    }
    syncLink()
    window.addEventListener('hashchange', syncLink)

    const toggle = document.querySelector('.theme')
    toggle.hidden = false
    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
      const choice = theme + '.' + (Date.now() + day * 1000)
      remember('theme', choice, day)
      applyTheme(choice)
    })
  })
}
