// Only the parent speaks and reports errors. No moves or board data cross the frame.
// FreeZone supplies its origin in the fragment when embedding from another site.
// The fragment stays in the browser. Same-site embeds need no configuration.
const parentOrigin = new URLSearchParams(location.hash.slice(1)).get('parent')
const targetOrigin = /^https?:\/\/[^/?#@]+$/.test(parentOrigin) && URL.canParse(parentOrigin)
  ? new URL(parentOrigin).origin : location.origin

function notifyGame(type, detail) {
  if (parent !== window) parent.postMessage({ type, detail }, targetOrigin)
}

window.addEventListener('error', event => {
  const path = event.target?.getAttribute?.('src') || event.target?.getAttribute?.('href')
  notifyGame('game-error', path ? '资源未加载 ' + path : event.message + ' (line ' + event.lineno + ')')
}, true)
window.addEventListener('unhandledrejection', event => notifyGame('game-error', String(event.reason)))
window.addEventListener('load', () => notifyGame('game-ready'))
