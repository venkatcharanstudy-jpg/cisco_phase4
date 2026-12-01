const display = document.querySelector('#display');
const expression = document.querySelector('#expression');
const keypad = document.querySelector('.keypad');

let current = '0';
let previous = null;
let operator = null;
let startNewNumber = false;

const symbols = { '+': '+', '-': '\u2212', '*': '\u00d7', '/': '\u00f7' };

function render() {
  display.textContent = current;
  expression.textContent = operator === null ? '\u00a0' : `${previous} ${symbols[operator]}`;
}

function inputNumber(number) {
  if (current === 'Error' || startNewNumber) {
    current = number;
    startNewNumber = false;
  } else if (current === '0') {
    current = number;
  } else if (current.replace('-', '').replace('.', '').length < 12) {
    current += number;
  }
}

function inputDecimal() {
  if (current === 'Error' || startNewNumber) {
    current = '0.';
    startNewNumber = false;
  } else if (!current.includes('.')) {
    current += '.';
  }
}

function calculate() {
  const left = Number(previous);
  const right = Number(current);
  let result;

  switch (operator) {
    case '+': result = left + right; break;
    case '-': result = left - right; break;
    case '*': result = left * right; break;
    case '/': result = right === 0 ? NaN : left / right; break;
    default: return;
  }

  current = Number.isFinite(result) ? String(Number(result.toPrecision(10))) : 'Error';
  previous = null;
  operator = null;
  startNewNumber = true;
}

function chooseOperator(nextOperator) {
  if (current === 'Error') return;
  if (operator !== null && !startNewNumber) calculate();
  if (current === 'Error') return;
  previous = current;
  operator = nextOperator;
  startNewNumber = true;
}

function action(name) {
  if (name === 'clear') {
    current = '0';
    previous = null;
    operator = null;
    startNewNumber = false;
  } else if (name === 'decimal') {
    inputDecimal();
  } else if (name === 'equals' && operator !== null && !startNewNumber) {
    calculate();
  } else if (name === 'sign' && current !== '0' && current !== 'Error') {
    current = current.startsWith('-') ? current.slice(1) : `-${current}`;
  } else if (name === 'backspace' && current !== 'Error' && !startNewNumber) {
    current = current.length > 1 ? current.slice(0, -1) : '0';
    if (current === '-') current = '0';
  }
}

keypad.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.number !== undefined) inputNumber(button.dataset.number);
  else if (button.dataset.operator) chooseOperator(button.dataset.operator);
  else if (button.dataset.action) action(button.dataset.action);
  render();
});

document.addEventListener('keydown', (event) => {
  if (/^[0-9]$/.test(event.key)) inputNumber(event.key);
  else if (Object.hasOwn(symbols, event.key)) chooseOperator(event.key);
  else if (event.key === '.') action('decimal');
  else if (event.key === 'Enter' || event.key === '=') action('equals');
  else if (event.key === 'Backspace') action('backspace');
  else if (event.key === 'Escape' || event.key === 'Delete') action('clear');
  else return;
  event.preventDefault();
  render();
});