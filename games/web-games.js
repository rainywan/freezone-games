// Shared adapter for mashukui/web-games. Each frame owns its scores and labels.
const scores = new Map()

function t(key, vars = {}) {
  return (labels[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match)
}

document.addEventListener('DOMContentLoaded', () => {
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n)
  for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml)
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle)
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria))
})
