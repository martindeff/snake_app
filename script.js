// Логика игры "Змейка" для мини‑приложения Telegram

// Ссылки на элементы DOM
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const restartButton = document.getElementById('restartButton');

// Telegram WebApp API
const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

// Конфигурация игры
const cellCount = 15; // количество ячеек по горизонтали и вертикали
const cellSize = canvas.width / cellCount;
let snake;
let direction;
let food;
let score;
let gameInterval;
let gameOver = false;

/**
 * Применяет тему из Telegram, если доступна.
 */
function applyTheme() {
  // Значения по умолчанию
  const defaultTheme = {
    bg_color: '#ffffff',
    text_color: '#222222',
    hint_color: '#999999',
    link_color: '#0088cc',
    button_color: '#0088cc',
    button_text_color: '#ffffff'
  };
  if (!tg) {
    // Нет Telegram API — применяем тему по умолчанию
    document.documentElement.style.setProperty('--bg-color', defaultTheme.bg_color);
    document.documentElement.style.setProperty('--text-color', defaultTheme.text_color);
    document.documentElement.style.setProperty('--accent-color', defaultTheme.button_color);
    document.documentElement.style.setProperty('--canvas-bg', '#f9f9f9');
    return;
  }
  const theme = tg.themeParams || {};
  // Устанавливаем CSS‑переменные
  document.documentElement.style.setProperty('--bg-color', theme.bg_color || defaultTheme.bg_color);
  document.documentElement.style.setProperty('--text-color', theme.text_color || defaultTheme.text_color);
  document.documentElement.style.setProperty('--accent-color', theme.button_color || defaultTheme.button_color);
  // Фоновый цвет поля зависит от темы (немного светлее фона)
  // Если тема темная, выбираем чуть более светлый оттенок
  const bg = theme.bg_color || defaultTheme.bg_color;
  const canvasBg = lightenDarkenColor(bg, tg.colorScheme === 'dark' ? 20 : -10);
  document.documentElement.style.setProperty('--canvas-bg', canvasBg);
}

/**
 * Изменяет яркость цвета на заданную величину. Принимает hex‑строку вида #rrggbb.
 * Сдвиг может быть отрицательным (темнее) или положительным (светлее).
 */
function lightenDarkenColor(col, amt) {
  let usePound = false;
  let color = col;
  if (color[0] === '#') {
    color = color.slice(1);
    usePound = true;
  }
  const num = parseInt(color, 16);
  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0x00ff) + amt;
  let b = (num & 0x0000ff) + amt;
  r = Math.max(Math.min(255, r), 0);
  g = Math.max(Math.min(255, g), 0);
  b = Math.max(Math.min(255, b), 0);
  return (usePound ? '#' : '') + (r << 16 | g << 8 | b).toString(16).padStart(6, '0');
}

/**
 * Инициализирует состояние игры и запускает цикл.
 */
function startGame() {
  // Исходное состояние змейки: длина 3, расположена в центре
  snake = [
    { x: 7, y: 7 },
    { x: 6, y: 7 },
    { x: 5, y: 7 }
  ];
  direction = { x: 1, y: 0 }; // движемся вправо
  score = 0;
  food = randomFoodPosition();
  gameOver = false;
  restartButton.hidden = true;
  scoreElement.textContent = score;

  // Запуск игрового цикла
  if (gameInterval) clearInterval(gameInterval);
  // Скорость змейки: чем меньше интервал, тем быстрее игра
  gameInterval = setInterval(gameLoop, 150);
}

/**
 * Основной игровой цикл. Обновляет состояние, проверяет столкновения, рисует змейку и еду.
 */
function gameLoop() {
  if (gameOver) return;
  update();
  draw();
}

/**
 * Перемещает змейку в направлении direction, обрабатывает съедание еды и столкновения.
 */
function update() {
  // Новая голова
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  // Проверяем столкновения со стенами
  if (head.x < 0 || head.x >= cellCount || head.y < 0 || head.y >= cellCount) {
    endGame();
    return;
  }
  // Проверяем столкновения с собственным хвостом
  for (const segment of snake) {
    if (head.x === segment.x && head.y === segment.y) {
      endGame();
      return;
    }
  }
  // Добавляем новую голову в начало массива
  snake.unshift(head);
  // Проверяем съедена ли еда
  if (head.x === food.x && head.y === food.y) {
    // Увеличиваем счёт и генерируем новую еду
    score++;
    scoreElement.textContent = score;
    food = randomFoodPosition();
    // Даем лёгкую тактильную обратную связь, если доступно
    if (tg && tg.HapticFeedback) {
      tg.HapticFeedback.impactOccurred('light');
    }
  } else {
    // Убираем последний сегмент змейки, если еда не съедена
    snake.pop();
  }
}

/**
 * Отрисовывает поле, змейку и еду.
 */
function draw() {
  // Очищаем холст
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg') || '#f9f9f9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Рисуем еду
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent-color') || '#0088cc';
  ctx.fillRect(food.x * cellSize, food.y * cellSize, cellSize, cellSize);
  // Рисуем змейку
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-color') || '#222222';
  for (const segment of snake) {
    ctx.fillRect(segment.x * cellSize, segment.y * cellSize, cellSize, cellSize);
  }
}

/**
 * Завершает игру: останавливает цикл, показывает сообщение и кнопку перезапуска.
 */
function endGame() {
  gameOver = true;
  clearInterval(gameInterval);
  // Выводим сообщение
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Игра окончена', canvas.width / 2, canvas.height / 2 - 10);
  ctx.font = '16px sans-serif';
  ctx.fillText(`Ваш счёт: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
  restartButton.hidden = false;
  // Тактильная обратная связь для проигрыша
  if (tg && tg.HapticFeedback) {
    tg.HapticFeedback.notificationOccurred('error');
  }
}

/**
 * Генерирует случайную позицию для еды, избегая попадания на тело змейки.
 */
function randomFoodPosition() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * cellCount),
      y: Math.floor(Math.random() * cellCount)
    };
    // Проверяем, совпадает ли позиция с телом змейки
  } while (snake && snake.some(segment => segment.x === pos.x && segment.y === pos.y));
  return pos;
}

/**
 * Обработчик нажатий клавиш для изменения направления.
 */
function handleKeydown(event) {
  const key = event.key;
  // Не позволяем змейке разворачиваться на 180 градусов
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      if (direction.y !== 1) direction = { x: 0, y: -1 };
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      if (direction.y !== -1) direction = { x: 0, y: 1 };
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      if (direction.x !== 1) direction = { x: -1, y: 0 };
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      if (direction.x !== -1) direction = { x: 1, y: 0 };
      break;
    default:
      break;
  }
}

/**
 * При загрузке документа инициализируем тему, вешаем обработчики и запускаем игру.
 */
window.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  // Сообщаем Telegram, что приложение готово
  if (tg) {
    tg.ready();
    tg.expand();
    tg.onEvent('themeChanged', applyTheme);
  }
  // Обработчик клавиш
  window.addEventListener('keydown', handleKeydown);
  restartButton.addEventListener('click', startGame);
  startGame();
});