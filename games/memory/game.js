const cardsArray = ['🐼', '🦊', '🐵', '🐸', '🐥', '🐳'].map(name => ({ name }));

const gameGrid = cardsArray
  .concat(cardsArray)
  .sort(() => 0.5 - Math.random());

let firstGuess = '';
let secondGuess = '';
let count = 0;
let previousTarget = null;
let delay = 1200;

const game = document.getElementById('game');
const grid = document.createElement('section');
grid.setAttribute('class', 'grid');
game.appendChild(grid);

gameGrid.forEach(item => {
  const { name } = item;

  const card = document.createElement('button');
  card.setAttribute('aria-label', '翻牌');
  card.classList.add('card');
  card.dataset.name = name;

  const front = document.createElement('div');
  front.classList.add('front');

  const back = document.createElement('div');
  back.classList.add('back');
  front.textContent = "?";
  back.textContent = name;

  grid.appendChild(card);
  card.appendChild(front);
  card.appendChild(back);
});

const match = () => {
  const selected = document.querySelectorAll('.selected');
  selected.forEach(card => {
    card.classList.add('match');
    card.disabled = true;
  });
  const pairs = grid.querySelectorAll('.match').length / 2;
  document.querySelector('output').textContent = pairs === cardsArray.length ? '🏆 全部找到了！' : '⭐ ' + pairs + ' / 6';
  if (pairs === cardsArray.length) notifyGame('game-result', 'win');
};

const resetGuesses = () => {
  firstGuess = '';
  secondGuess = '';
  count = 0;
  previousTarget = null;

  var selected = document.querySelectorAll('.selected');
  selected.forEach(card => {
    card.classList.remove('selected');
    if (!card.disabled) card.setAttribute('aria-label', '翻牌');
  });
};

grid.addEventListener('click', event => {

  const clicked = event.target.closest('.card');

  if (
    !clicked ||
    clicked === previousTarget ||
    clicked.classList.contains('selected') ||
    clicked.classList.contains('match')
  ) {
    return;
  }

  if (count < 2) {
    clicked.setAttribute('aria-label', clicked.dataset.name);
    count++;
    if (count === 1) {
      firstGuess = clicked.dataset.name;
      clicked.classList.add('selected');
    } else {
      secondGuess = clicked.dataset.name;
      clicked.classList.add('selected');
    }

    if (firstGuess && secondGuess) {
      if (firstGuess === secondGuess) {
        setTimeout(match, delay);
      }
      setTimeout(resetGuesses, delay);
    }
    previousTarget = clicked;
  }

});
