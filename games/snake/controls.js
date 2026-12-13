const field = document.querySelector('#game-area')
const pause = document.querySelector('[data-key="32"]')
const board = new SNAKE.Board({
  boardContainer: field, width: 340, height: 360, startCol: 8, startRow: 8,
  onPauseToggle(paused) { pause.textContent = paused ? '继续' : '暂停' },
  onWin() { notifyGame('game-result', 'win') },
  onDeath() { notifyGame('game-result', 'lose') },
})
board.setBoardState(BOARD_READY)
document.addEventListener('keydown', event => {
  if (event.target === document.body && event.key.startsWith('Arrow')) {
    event.preventDefault()
    board.simulateKeyPress(event.keyCode)
  }
})
function fit() {
  field.style.zoom = Math.min((innerWidth - 12) / 340, (innerHeight - 140) / 360, 2)
}
fit()
window.addEventListener('resize', fit)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && board.getBoardState() === BOARD_IN_PLAY) board.setPaused(true)
})
document.querySelectorAll('[data-key]').forEach(button => {
  button.onclick = () => {
    field.focus()
    board.simulateKeyPress(Number(button.dataset.key))
  }
})
let start
field.onpointerdown = e => { start = e }
field.onpointercancel = () => { start = null }
field.onpointerup = e => {
  if (!start) return
  const x = e.clientX - start.clientX, y = e.clientY - start.clientY
  start = null
  if (Math.max(Math.abs(x), Math.abs(y)) > 16) {
    board.simulateKeyPress(Math.abs(x) > Math.abs(y) ? (x > 0 ? 39 : 37) : (y > 0 ? 40 : 38))
  }
}
