const replay = document.querySelector('button')
const cards = [...document.querySelectorAll('nav a')]

if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
  const voice = window.speechSynthesis
  let session = 0
  function stop() {
    session++
    voice.cancel()
    for (const card of cards) card.removeAttribute('data-reading')
  }
  function read() {
    stop()
    const current = session
    function say(index) {
      if (current !== session || index === cards.length) return
      const card = cards[index]
      const line = new SpeechSynthesisUtterance(card ? card.lastChild.textContent + '。' : '今天玩什么？')
      line.lang = 'zh-CN'
      line.onstart = () => {
        if (current !== session || !card) return
        card.setAttribute('data-reading', '')
        card.scrollIntoView({ block: 'nearest' })
      }
      line.onend = () => {
        if (current !== session) return
        card?.removeAttribute('data-reading')
        say(index + 1)
      }
      line.onerror = () => { if (current === session) stop() }
      voice.speak(line)
    }
    say(-1)
  }
  replay.hidden = false
  replay.addEventListener('click', read)
  window.addEventListener('pagehide', stop)
  read()
}
