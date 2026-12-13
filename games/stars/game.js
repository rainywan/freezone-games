const numbers = Array.from('12345678')

const feedback = document.querySelector('.feedback')

var Game = function (cols, rows, number_of_bombs, set, usetwemoji) {
  this.number_of_cells = cols * rows
  this.map = document.getElementById('map')
  this.cols = Number(cols)
  this.rows = Number(rows)
  this.number_of_bombs = Number(number_of_bombs)
  this.rate = number_of_bombs / this.number_of_cells

  this.emojiset = set
  this.numbermoji = [this.emojiset[0]].concat(numbers)
  this.usetwemoji = usetwemoji || false

  this.init()
}

Game.prototype.init = function () {
  this.prepareEmoji()

  var that = this
  this.moveIt(true)
  this.map.innerHTML = ''
  var grid_data = this.bomb_array()

  function getIndex (x, y) {
    if (x > that.cols || x <= 0) return -1
    if (y > that.rows || y <= 0) return -1
    return that.cols * (y - 1 ) + x - 1
  }

  var row = document.createElement('div')
  row.setAttribute('role', 'row')
  grid_data.forEach(function (isBomb, i) {
    var cell = document.createElement('span')
    cell.setAttribute('role', 'gridcell')
    var mine = that.mine(isBomb)
    var x = Math.floor((i + 1) % that.cols) || that.cols
    var y = Math.ceil((i + 1) / that.cols)
    var neighbors_cords = [[x, y - 1], [x, y + 1], [x - 1, y - 1], [x - 1, y], [x - 1, y + 1], [x + 1, y - 1], [x + 1, y], [x + 1, y + 1]]
    if(!isBomb) {
      var neighbors = neighbors_cords.map(function (xy) { return grid_data[getIndex(xy[0], xy[1])] })
      mine.mine_count = neighbors.filter(function (neighbor_bomb) { return neighbor_bomb }).length
    }
    mine.classList.add('x' + x, 'y' + y)
    mine.neighbors = neighbors_cords.map(function (xy) { return `.x${xy[0]}.y${xy[1]}` })

    cell.appendChild(mine)
    row.appendChild(cell)
    if (x === that.cols)  {
      that.map.appendChild(row)
      row = document.createElement('div')
      row.setAttribute('role', 'row')
    }
  })

  this.resetMetadata()
  this.bindEvents()
  this.updateBombsLeft()
}

Game.prototype.bindEvents = function () {
  var that = this
  var cells = document.getElementsByClassName('cell')

  Array.prototype.forEach.call(cells, function (target) {
    // clicking on a cell and revealing cell
    target.addEventListener('click', function (evt) {
      if (that.result) return
      if (flagMode && target.isMasked) {
        target.dispatchEvent(new Event('contextmenu'))
        return
      }
      if (!target.isMasked || target.isFlagged) return
      if (document.getElementsByClassName('unmasked').length === 0) {
        that.startTimer()

        if (target.isBomb) {
          that.restart(that.usetwemoji)
          var targetClasses = target.className.replace('unmasked', '')
          document.getElementsByClassName(targetClasses)[0].click()
          return
        }
      }
      if (evt.view) that.moveIt()

      target.reveal()
      that.updateFeedback(target.getAttribute('aria-label'))

      if (target.mine_count === 0 && !target.isBomb) {
        that.revealNeighbors(target)
      }
      that.game()
    })

    // marking a cell as a potential bomb
    target.addEventListener('contextmenu', function (evt) {
      var emoji
      evt.preventDefault()
      if (that.result || !target.isMasked) return
      if (target.isFlagged) {
        target.setAttribute('aria-label','云朵')
        that.updateFeedback('移除小旗')
        emoji = that.emojiset[3].cloneNode()
        target.isFlagged = false
      } else {
        if (document.querySelectorAll('.cell[aria-pressed=true]').length >= that.number_of_bombs) return
        target.setAttribute('aria-label', '插上小旗')
        that.updateFeedback('插上小旗')
        emoji = that.emojiset[2].cloneNode()
        target.isFlagged = true
      }
      target.setAttribute('aria-pressed', String(target.isFlagged))
      target.childNodes[0].remove()
      target.appendChild(emoji)
      that.updateBombsLeft()
    })

  })


}

Game.prototype.game = function () {
  if (this.result) return
  var cells = document.getElementsByClassName('cell')
  var masked = Array.prototype.filter.call(cells, function (cell) {
    return cell.isMasked
  })
  var bombs = Array.prototype.filter.call(cells, function (cell) {
    return cell.isBomb && !cell.isMasked
  })

  if (bombs.length > 0) {
    Array.prototype.forEach.call(masked, function (cell) { cell.reveal() })
    this.result = 'lost'
    this.showMessage()
  } else if (masked.length === this.number_of_bombs) {
    Array.prototype.forEach.call(masked, function (cell) { cell.reveal(true) })
    this.result = 'won'
    this.showMessage()
  }
}

Game.prototype.restart = function (usetwemoji) {
  clearInterval(this.timer)
  this.result = false
  this.timer = false
  this.usetwemoji = usetwemoji
  this.init()
}

Game.prototype.resetMetadata = function () {
  document.getElementById('timer').textContent = '0.00'
  document.querySelector('.wrapper').classList.remove('won', 'lost')
  document.querySelector('.result-emoji').textContent = ''

}

Game.prototype.startTimer = function () {
  if (this.timer) return
  this.startTime = new Date()
  this.timer = setInterval(function () {
    document.getElementById('timer').textContent = ((new Date() - game.startTime) / 1000).toFixed(2)
  }, 100)
}

Game.prototype.mine = function (bomb) {
  var that = this
  var base = document.createElement('button')
  base.type = 'button'
  base.setAttribute('aria-label', '云朵')
  base.className = 'cell'
  base.appendChild(this.emojiset[3].cloneNode())
  base.isMasked = true
  if (bomb) base.isBomb = true
  base.reveal = function (won) {
    var emoji = base.isBomb ? (won ? that.emojiset[2] : that.emojiset[1]) : that.numbermoji[base.mine_count]
    var text = base.isBomb ? (won ? "找到星星" : "星星") : (base.mine_count === 0 ? "空格" : base.mine_count + " 颗星在周围")
    this.removeAttribute('aria-pressed')
    this.childNodes[0].remove()
    this.setAttribute('aria-label', text)
    this.appendChild(emoji.cloneNode())
    this.isMasked = false
    this.classList.add('unmasked')
  }
  return base
}

Game.prototype.revealNeighbors = function (mine) {
  var neighbors = document.querySelectorAll(mine.neighbors)
  for(var i = 0; i < neighbors.length; i++) {
    if (neighbors[i].isMasked && !neighbors[i].isFlagged) {
      neighbors[i].reveal()

      if (neighbors[i].mine_count === 0 && !neighbors[i].isBomb) {
        this.revealNeighbors(neighbors[i])
      }
    }
  }
}

Game.prototype.prepareEmoji = function () {
  var that = this
  function makeEmojiElement (emoji) {
    return document.createTextNode(emoji.data || emoji)
  }

  this.emojiset = this.emojiset.map(makeEmojiElement)
  this.numbermoji = this.numbermoji.map(makeEmojiElement)
}

Game.prototype.bomb_array = function () {
  var chance = Math.floor(this.rate * this.number_of_cells)
  var arr = []
  for (var i = 0; i < chance; i++) {
    arr.push(true)
  }
  for (var n = 0; n < (this.number_of_cells - chance); n++) {
    arr.push(false)
  }
  return this.shuffle(arr)
}

Game.prototype.shuffle = function (array) {
  var currentIndex = array.length, temporaryValue, randomIndex
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex)
    currentIndex -= 1
    temporaryValue = array[currentIndex]
    array[currentIndex] = array[randomIndex]
    array[randomIndex] = temporaryValue
  }
  return array
}

Game.prototype.moveIt = function (zero) {
  zero ? this.moves = 0 : this.moves++
  document.getElementById('moves').textContent = this.moves
}

Game.prototype.updateBombsLeft = function () {
  var flagged = Array.prototype.filter.call(document.getElementsByClassName('cell'), function (target) { return target.isFlagged })
  document.getElementById('bombs-left').textContent = `${this.number_of_bombs - flagged.length}/${this.number_of_bombs}`
}

Game.prototype.updateFeedback = function (text) {
  feedback.textContent = text
  // Toggle period to force voiceover to read out the same content
  if (this.feedbackToggle) feedback.textContent += "."
  this.feedbackToggle = !this.feedbackToggle
}

Game.prototype.showMessage = function () {
  clearInterval(this.timer)
  var seconds = ((new Date() - this.startTime) / 1000).toFixed(2)
  var winner = this.result === 'won'
  var emoji = winner ? '🏆 全部找到了！' : '⭐ 碰到星星啦'
  this.updateFeedback(winner ? "全找到了！" : "碰到星星啦")
  document.querySelector('.wrapper').classList.add(this.result)
  document.getElementById('timer').textContent = seconds
  document.getElementById('result').textContent = emoji
  notifyGame('game-result', winner ? 'win' : 'lose')
}


let flagMode = false
const flagButton = document.getElementById('flag')
flagButton.onclick = () => {
  flagMode = !flagMode
  flagButton.setAttribute('aria-pressed', String(flagMode))
  flagButton.textContent = flagMode ? '🚩 插旗中' : '🚩 插旗'
}
const game = new Game(6, 6, 5, ['·', '⭐', '🚩', '☁️'], false)
