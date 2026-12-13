// === Canvas міні-графік історії конвертацій ===

// Ідентифікатор анімації для cancelAnimationFrame
let chartAnimationId = null;

// Поточний прогрес анімації (0..1)
let animationProgress = 0;

// Час початку анімації
let animationStart = null;

// Тривалість анімації в мс
const ANIMATION_DURATION = 1000;

// Дані для відображення (масив чисел — результати конвертацій)
let chartData = [];

// Прапорець, чи анімація активна
let isAnimating = false;

/**
 * Отримати Canvas 2D-контекст
 */
function getChartContext() {
  const canvas = document.querySelector('#history-chart');
  if (!canvas) return null;
  return canvas.getContext('2d');
}

/**
 * Відмалювати один кадр графіка з урахуванням прогресу анімації
 * @param {CanvasRenderingContext2D} ctx — 2D-контекст
 * @param {number[]} data — масив значень результатів
 * @param {number} progress — прогрес анімації від 0 до 1
 */
function drawChart(ctx, data, progress) {
  const canvas = ctx.canvas;
  const W = canvas.width;
  const H = canvas.height;
  const padding = { top: 30, right: 20, bottom: 40, left: 60 };

  // Очистити canvas
  ctx.clearRect(0, 0, W, H);

  // Якщо даних немає — показати повідомлення
  if (data.length === 0) {
    ctx.fillStyle = '#999';
    ctx.font = '14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Виконайте конвертацію для відображення графіка', W / 2, H / 2);
    return;
  }

  const chartW = W - padding.left - padding.right;
  const chartH = H - padding.top - padding.bottom;

  // Визначити межі даних
  const maxVal = Math.max(...data);
  const minVal = Math.min(...data);
  const range = maxVal - minVal || 1;

  // Заголовок
  ctx.fillStyle = '#1a5276';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Історія конвертацій (останні значення)', W / 2, 18);

  // Вісь Y — лінії сітки та підписи
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#666';
  ctx.font = '11px Inter, sans-serif';
  ctx.textAlign = 'right';

  const gridLines = 4;
  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + (chartH / gridLines) * i;
    const val = maxVal - (range / gridLines) * i;

    // Лінія сітки
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(W - padding.right, y);
    ctx.stroke();

    // Підпис значення
    ctx.fillText(val.toFixed(1), padding.left - 5, y + 4);
  }

  // Обчислити координати точок
  const points = data.map((val, i) => {
    const x = padding.left + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padding.top + chartH - ((val - minVal) / range) * chartH;
    return { x, y };
  });

  // Визначити скільки точок показувати (анімація зліва направо)
  const visibleCount = Math.ceil(points.length * progress);
  const visiblePoints = points.slice(0, visibleCount);

  // Анімувати останню видиму точку (плавне з'єднання)
  if (visibleCount > 1 && visibleCount <= points.length) {
    const fraction = (points.length * progress) - (visibleCount - 1);
    const last = visiblePoints[visiblePoints.length - 1];
    const prev = visiblePoints[visiblePoints.length - 2];
    if (fraction < 1) {
      last.x = prev.x + (last.x - prev.x) * fraction;
      last.y = prev.y + (last.y - prev.y) * fraction;
    }
  }

  if (visiblePoints.length > 0) {
    // Заливка під лінією (градієнт)
    const gradient = ctx.createLinearGradient(0, padding.top, 0, H - padding.bottom);
    gradient.addColorStop(0, 'rgba(26, 82, 118, 0.3)');
    gradient.addColorStop(1, 'rgba(26, 82, 118, 0.02)');

    ctx.beginPath();
    ctx.moveTo(visiblePoints[0].x, H - padding.bottom);
    for (const p of visiblePoints) {
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(visiblePoints[visiblePoints.length - 1].x, H - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Лінія графіка
    ctx.beginPath();
    ctx.moveTo(visiblePoints[0].x, visiblePoints[0].y);
    for (let i = 1; i < visiblePoints.length; i++) {
      ctx.lineTo(visiblePoints[i].x, visiblePoints[i].y);
    }
    ctx.strokeStyle = '#1a5276';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Точки (кружечки)
    for (const p of visiblePoints) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#1a5276';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Підписи по осі X (номери конвертацій)
  ctx.fillStyle = '#666';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < visiblePoints.length; i++) {
    ctx.fillText(`#${i + 1}`, visiblePoints[i].x, H - padding.bottom + 15);
  }
}

/**
 * Цикл анімації через requestAnimationFrame
 * @param {number} timestamp — час кадру
 */
function animateChart(timestamp) {
  if (!animationStart) animationStart = timestamp;

  const elapsed = timestamp - animationStart;
  animationProgress = Math.min(elapsed / ANIMATION_DURATION, 1);

  // Easing (ease-out)
  const easedProgress = 1 - Math.pow(1 - animationProgress, 3);

  const ctx = getChartContext();
  if (ctx) {
    drawChart(ctx, chartData, easedProgress);
  }

  if (animationProgress < 1) {
    chartAnimationId = requestAnimationFrame(animateChart);
  } else {
    isAnimating = false;
    chartAnimationId = null;
  }
}

/**
 * Запустити анімацію графіка з новими даними
 * @param {number[]} data — масив значень результатів конвертацій
 */
function startChartAnimation(data) {
  // Зупинити попередню анімацію
  if (chartAnimationId) {
    cancelAnimationFrame(chartAnimationId);
  }

  chartData = data;
  animationProgress = 0;
  animationStart = null;
  isAnimating = true;

  chartAnimationId = requestAnimationFrame(animateChart);
}

/**
 * Оновити графік без анімації (статичне відображення)
 * @param {number[]} data — масив значень
 */
function updateChartStatic(data) {
  chartData = data;
  const ctx = getChartContext();
  if (ctx) {
    drawChart(ctx, chartData, 1);
  }
}

/**
 * Зупинити анімацію при виході зі сторінки
 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && chartAnimationId) {
    cancelAnimationFrame(chartAnimationId);
    chartAnimationId = null;
    isAnimating = false;
    // Відмалювати фінальний стан
    const ctx = getChartContext();
    if (ctx) drawChart(ctx, chartData, 1);
  }
});
