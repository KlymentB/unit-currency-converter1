// === SPA-роутер на основі hash-навігації ===

/**
 * Таблиця маршрутів (не менше трьох, один з параметром :id)
 * Кожен маршрут містить патерн та view-функцію
 */
const routes = [
  { path: '/',           view: viewConverter },
  { path: '/history',    view: viewHistory },
  { path: '/history/:id', view: viewDetail },
];

/**
 * Зіставити поточний шлях із патернами маршрутів
 * Витягує параметри (наприклад, :id → { id: "3" })
 * @param {string} path — поточний хеш-шлях
 * @returns {{ route: object, params: object } | null}
 */
function matchRoute(path) {
  for (const route of routes) {
    const paramNames = [];
    // Перетворити патерн у регулярний вираз: /history/:id → /history/([^/]+)
    const regexStr = route.path.replace(/:([^/]+)/g, (_, name) => {
      paramNames.push(name);
      return '([^/]+)';
    });
    const regex = new RegExp('^' + regexStr + '$');
    const match = path.match(regex);

    if (match) {
      const params = {};
      paramNames.forEach((name, i) => {
        params[name] = match[i + 1];
      });
      return { route, params };
    }
  }
  return null;
}

/**
 * View: головна сторінка — форма конвертації
 * Відтворює форму, підвантажує курси з API, ініціалізує canvas-графік
 */
async function viewConverter() {
  const app = document.querySelector('#app');
  app.innerHTML = `
    <section class="converter-section">
      <h2>Конвертер валют</h2>
      <form id="converter-form">
        <div class="form-group">
          <label for="amount">Сума:</label>
          <input type="number" id="amount" name="amount" min="0.01" step="0.01" required placeholder="Введіть суму">
        </div>
        <div class="form-group">
          <label for="fromCurrency">З валюти:</label>
          <select id="fromCurrency" name="fromCurrency">
            <option value="USD">USD — Долар США</option>
            <option value="EUR">EUR — Євро</option>
            <option value="UAH" selected>UAH — Гривня</option>
            <option value="GBP">GBP — Фунт стерлінгів</option>
            <option value="PLN">PLN — Злотий</option>
          </select>
        </div>
        <div class="form-group">
          <label for="toCurrency">В валюту:</label>
          <select id="toCurrency" name="toCurrency">
            <option value="USD" selected>USD — Долар США</option>
            <option value="EUR">EUR — Євро</option>
            <option value="UAH">UAH — Гривня</option>
            <option value="GBP">GBP — Фунт стерлінгів</option>
            <option value="PLN">PLN — Злотий</option>
          </select>
        </div>
        <button type="submit">Конвертувати</button>
      </form>
      <div id="result-display" hidden>
        <p id="conversion-result"></p>
      </div>
      <p id="api-error" class="error-message" hidden></p>
      <div id="rates-section">
        <h3>Поточні курси <button id="refresh-rates" type="button">Оновити курси</button></h3>
        <div id="rates-list"></div>
        <p id="loading-indicator" class="loading" hidden>Завантаження курсів...</p>
      </div>
    </section>
  `;

  // Переініціалізувати обробники форми та завантажити курси
  initConverterPage();
}

/**
 * View: сторінка історії — список усіх конвертацій зі сховища IndexedDB
 */
async function viewHistory() {
  const app = document.querySelector('#app');
  app.innerHTML = `
    <section class="history-section">
      <h2>Історія конвертацій</h2>
      <ul id="history-list"></ul>
      <canvas id="history-chart" width="600" height="200"></canvas>
      <p id="history-count"></p>
    </section>
  `;

  try {
    const items = await getAllItems();
    items.sort((a, b) => b.timestamp - a.timestamp);
    const historyList = document.querySelector('#history-list');

    if (items.length === 0) {
      historyList.innerHTML = '<li>Історія порожня. Виконайте конвертацію.</li>';
      updateChartStatic([]);
      document.querySelector('#history-count').textContent = 'Записів: 0';
      return;
    }

    for (const record of items) {
      const li = document.createElement('li');
      const date = new Date(record.timestamp).toLocaleString('uk-UA');
      // Посилання на деталі з data-link
      li.innerHTML = `<a href="#/history/${record.id}" data-link>${date}: ${record.amount} ${record.from} = ${record.result} ${record.to}</a>`;
      historyList.append(li);
    }

    document.querySelector('#history-count').textContent = `Записів: ${items.length}`;

    // Анімувати Canvas-графік
    const chartValues = items.map(r => parseFloat(r.result)).reverse();
    startChartAnimation(chartValues.slice(-10));
  } catch (e) {
    console.error('Помилка завантаження історії:', e);
  }
}

/**
 * View: сторінка деталей однієї конвертації за id
 * Маршрут /history/:id — знаходить запис за id в IndexedDB
 * @param {object} params — { id: "3" }
 */
async function viewDetail(params) {
  const app = document.querySelector('#app');
  const id = parseInt(params.id);

  try {
    const items = await getAllItems();
    const record = items.find(item => item.id === id);

    if (!record) {
      app.innerHTML = `
        <section class="detail-section">
          <h2>Запис не знайдено</h2>
          <p>Конвертація з id=${id} не існує в базі даних.</p>
          <a href="#/" data-link>← Повернутися на головну</a>
        </section>
      `;
      return;
    }

    const date = new Date(record.timestamp).toLocaleString('uk-UA');
    app.innerHTML = `
      <section class="detail-section">
        <h2>Деталі конвертації #${record.id}</h2>
        <table class="detail-table">
          <tr><th>ID</th><td>${record.id}</td></tr>
          <tr><th>З валюти (from)</th><td>${record.from}</td></tr>
          <tr><th>В валюту (to)</th><td>${record.to}</td></tr>
          <tr><th>Сума (amount)</th><td>${record.amount}</td></tr>
          <tr><th>Результат (result)</th><td>${record.result}</td></tr>
          <tr><th>Час (timestamp)</th><td>${date}</td></tr>
        </table>
        <a href="#/history" data-link>← Назад до історії</a>
      </section>
    `;
  } catch (e) {
    console.error('Помилка завантаження деталей:', e);
    app.innerHTML = '<p class="error-message">Помилка завантаження даних</p>';
  }
}

/**
 * Сторінка 404 — невідомий маршрут
 */
function viewNotFound() {
  const app = document.querySelector('#app');
  app.innerHTML = `
    <section class="not-found-section">
      <h2>404 — Сторінку не знайдено</h2>
      <p>Такого маршруту не існує.</p>
      <a href="#/" data-link>← Повернутися на головну</a>
    </section>
  `;
}

/**
 * Навігація до нового маршруту (зміна хешу)
 * @param {string} path — шлях, наприклад "/history"
 */
function navigate(path) {
  window.location.hash = path;
}

/**
 * Головний роутер: зчитує хеш, знаходить маршрут, викликає view
 */
async function router() {
  // Отримати шлях з хешу (без #), за замовчуванням "/"
  const hash = window.location.hash.slice(1) || '/';
  console.log('Навігація:', hash);

  const matched = matchRoute(hash);

  if (matched) {
    await matched.route.view(matched.params);
  } else {
    viewNotFound();
  }

  // Оновити активне посилання в навігації
  document.querySelectorAll('nav a[data-link]').forEach(link => {
    const linkPath = link.getAttribute('href').slice(1); // без #
    link.classList.toggle('active', linkPath === hash || (hash.startsWith(linkPath) && linkPath !== '/'));
    if (linkPath === '/' && hash === '/') link.classList.add('active');
  });
}

/**
 * Перехоплення кліків на data-link посиланнях (клієнтська навігація)
 */
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-link]');
  if (link) {
    e.preventDefault();
    const href = link.getAttribute('href');
    if (href.startsWith('#')) {
      window.location.hash = href.slice(1);
    }
  }
});

/**
 * Обробник hashchange — кнопки "назад"/"вперед" браузера
 */
window.addEventListener('hashchange', router);

/**
 * Запуск роутера при завантаженні сторінки
 */
window.addEventListener('DOMContentLoaded', () => {
  // Якщо хеш порожній — встановити кореневий
  if (!window.location.hash) {
    window.location.hash = '#/';
  } else {
    router();
  }
});
