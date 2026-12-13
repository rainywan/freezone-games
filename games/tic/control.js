// Native DOM bindings for the upstream AI and State classes.
const cells = document.querySelectorAll('.cell')
const messages = {
  human: '❌ 轮到你啦', robot: '⭕ 电脑在想…',
  won: '🏆 你赢啦！', lost: '⭕ 电脑连成了三个', draw: '🤝 平局'
}
const ui = {
  switchViewTo(turn) {
    document.querySelector('output').textContent = messages[turn]
    const result = { won: 'win', lost: 'lose', draw: 'draw' }[turn]
    if (result) notifyGame('game-result', result)
  },
  insertAt(index, symbol) {
    cells[index].textContent = symbol === 'X' ? '❌' : '⭕'
    cells[index].disabled = true
  },
}

const ai = new AI('novice')
const game = new Game(ai)
ai.plays(game)
game.start()

cells.forEach((cell, index) => {
  cell.onclick = () => {
    if (game.status !== 'running' || game.currentState.turn !== 'X' || cell.disabled) return
    const next = new State(game.currentState)
    next.board[index] = 'X'
    ui.insertAt(index, 'X')
    next.advanceTurn()
    game.advanceTo(next)
  }
})
