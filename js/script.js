// Перевірка підключення скрипта
console.log('script.js підключено');

// API ExchangeRate — курси валют (підтримує UAH, без ключа, з CORS)
const API_URL = 'https://open.er-api.com/v6/latest/USD';

// URL локального Express-сервера (альтернатива зовнішньому API_URL, Практикум 14)
const LOCAL_API_URL = '/api/rates';
// Щоб використати локальний сервер — викликати loadLocalRates() замість loadRates()
// у initConverterPage() і запустити: cd server && npm install && node server.js

// Об'єкт курсів валют (базова валюта — USD)
const exchangeRates = {
  USD: 1,
  EUR: 0.92,
  UAH: 41.5,
  GBP: 0.79,
  PLN: 4.02
};

// === Демонстрація роботи з даними (Практикум 6, лише консоль) ===

// Функція виведення всіх курсів у консоль через цикл for...of
function displayRates(rates) {
  console.log('--- Курси валют (базова: 1 USD) ---');
  let count = 0;
  for (const key of Object.keys(rates)) {
    console.log(`${key}: ${rates[key]}`);
    count++;
  }
  console.log(`Загалом валют: ${count}`);
}

// Стрілкова функція конвертації: приймає суму та курс, повертає результат
const convert = (amount, rate) => amount * rate;

// Функція класифікації результату конвертації за порогом
function classifyConversion(amount, fromCurrency, toCurrency, rates) {
  const threshold = 10000;
  const rateFrom = rates[fromCurrency];
  const rateTo = rates[toCurrency];

  if (!rateFrom || !rateTo) {
    console.log(`Помилка: невідома валюта (${fromCurrency} або ${toCurrency})`);
    return;
  }

  // Конвертація через базову валюту (USD)
  const amountInBase = amount / rateFrom;
  const result = convert(amountInBase, rateTo);

  // Умовна класифікація: перевірка порогу «велика сума»
  const classification = result > threshold
    ? 'велика сума (перевищує поріг 10 000)'
    : 'звичайна сума';

  console.log(`${amount} ${fromCurrency} = ${result.toFixed(2)} ${toCurrency} — ${classification}`);
  return result;
}

// Виклик демо-функцій із реальними даними (вивід у консоль)
displayRates(exchangeRates);

console.log('\n--- Приклади конвертації ---');
classifyConversion(100, 'USD', 'UAH', exchangeRates);
classifyConversion(500, 'EUR', 'UAH', exchangeRates);
classifyConversion(50000, 'UAH', 'USD', exchangeRates);
classifyConversion(1000, 'USD', 'EUR', exchangeRates);

console.log('\n--- Пряме використання стрілкової функції convert ---');
const result = convert(250, exchangeRates.UAH);
console.log(`convert(250, ${exchangeRates.UAH}) = ${result.toFixed(2)} UAH`);

// Масив історії конвертацій (дублюється в localStorage)
const conversionHistory = [];

// === Асинхронний запит курсів з API (Практикум 9) ===

// Асинхронний запит курсів валют з ExchangeRate API
// https://open.er-api.com/ — адаптовано під SPA-розмітку view-функції viewConverter
async function loadRates() {
  const loadingEl = document.querySelector('#loading-indicator');
  const errorEl = document.querySelector('#api-error');
  const refreshBtn = document.querySelector('#refresh-rates');
  const ratesList = document.querySelector('#rates-list');

  // Якщо розмітки конвертера немає на поточному маршруті — вийти
  if (!ratesList) return;

  // Показати стан завантаження
  if (loadingEl) loadingEl.hidden = false;
  if (errorEl) errorEl.hidden = true;
  if (refreshBtn) refreshBtn.disabled = true;

  try {
    // Виконати fetch
    const response = await fetch(API_URL);

    // Перевірити HTTP-статус
    if (!response.ok) {
      throw new Error(`Помилка сервера: ${response.status}`);
    }

    // Розібрати JSON
    const data = await response.json();
    console.log('API відповідь:', data);

    // Перевірити статус відповіді API (ExchangeRate API повертає result: 'success')
    if (data.result !== 'success') {
      throw new Error('API повернув помилку запиту курсів');
    }

    // Відфільтрувати лише потрібні валюти (+ базова)
    const neededCurrencies = ['EUR', 'UAH', 'GBP', 'PLN'];
    const filteredRates = { [data.base_code]: 1 };
    for (const cur of neededCurrencies) {
      if (data.rates[cur]) {
        filteredRates[cur] = data.rates[cur];
      }
    }

    // Оновити exchangeRates даними з API
    for (const [currency, rate] of Object.entries(filteredRates)) {
      exchangeRates[currency] = rate;
    }

    // Вивести дані в DOM (рендер за принципом практикуму 7)
    ratesList.innerHTML = '';
    for (const [currency, rate] of Object.entries(filteredRates)) {
      const item = document.createElement('span');
      item.className = 'rate-item';
      item.textContent = `${currency}: ${rate}`;
      item.dataset.rate = rate;
      if (rate > 10) item.classList.add('big-rate');
      ratesList.append(item);
    }
  } catch (error) {
    // Обробити помилку — зрозуміле повідомлення для користувача
    console.error('Помилка завантаження курсів:', error);
    if (errorEl) {
      errorEl.textContent = error.message === 'Failed to fetch'
        ? 'Не вдалося з\'єднатися з сервером. Перевірте інтернет-з\'єднання.'
        : error.message;
      errorEl.hidden = false;
    }
  } finally {
    // Вимкнути індикатор завантаження
    if (loadingEl) loadingEl.hidden = true;
    if (refreshBtn) refreshBtn.disabled = false;
  }
}

// === Локальний Express API (Практикум 14) ===

// Завантаження курсів із локального сервера (/api/rates).
// Адаптовано: exchangeRates — const (мутуємо властивості), рендер — у #rates-list.
async function loadLocalRates() {
  const ratesList = document.querySelector('#rates-list');
  const errorEl = document.querySelector('#api-error');
  try {
    const response = await fetch(LOCAL_API_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    console.log('Локальний API відповідь:', data);

    // Оновити exchangeRates даними з локального сервера
    for (const [currency, rate] of Object.entries(data.rates)) {
      exchangeRates[currency] = rate;
    }

    // Рендер у #rates-list
    if (ratesList) {
      ratesList.innerHTML = '';
      for (const [currency, rate] of Object.entries(data.rates)) {
        const item = document.createElement('span');
        item.className = 'rate-item';
        item.textContent = `${currency}: ${rate}`;
        item.dataset.rate = rate;
        if (rate > 10) item.classList.add('big-rate');
        ratesList.append(item);
      }
    }
  } catch (error) {
    console.error('Помилка локального API:', error);
    if (errorEl) {
      errorEl.textContent = 'Локальний сервер недоступний';
      errorEl.hidden = false;
    }
  }
}

// === Ініціалізація сторінки конвертера (Практикум 13) ===

// Ручний рендер форми перенесено у view-функцію viewConverter (router.js).
// initConverterPage() навішує обробники на щойно відрендерену форму та завантажує курси.
function initConverterPage() {
  const form = document.querySelector('#converter-form');
  if (!form) return;

  const amountInput = document.querySelector('#amount');

  // Обробник input — кастомна валідація додатної суми
  amountInput.addEventListener('input', (e) => {
    if (Number(e.target.value) <= 0) {
      e.target.setCustomValidity('Сума має бути додатною');
    } else {
      e.target.setCustomValidity('');
    }
  });

  // Обробник submit — конвертує, показує результат і зберігає в сховищах
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const amount = Number(amountInput.value);
    const fromCurrency = document.querySelector('#fromCurrency').value;
    const toCurrency = document.querySelector('#toCurrency').value;
    const fromRate = exchangeRates[fromCurrency];
    const toRate = exchangeRates[toCurrency];
    const converted = (amount / fromRate) * toRate;

    const record = {
      amount,
      from: fromCurrency,
      to: toCurrency,
      result: converted.toFixed(2),
      date: new Date().toLocaleString('uk-UA')
    };

    // Показати результат
    const resultDisplay = document.querySelector('#result-display');
    document.querySelector('#conversion-result').textContent =
      `${amount} ${fromCurrency} = ${converted.toFixed(2)} ${toCurrency}`;
    if (resultDisplay) resultDisplay.hidden = false;

    // Зберегти в localStorage
    conversionHistory.push(record);
    saveToLocalStorage(conversionHistory);

    // Зберегти в IndexedDB
    const dbRecord = {
      from: record.from,
      to: record.to,
      amount: record.amount,
      result: record.result,
      timestamp: Date.now()
    };
    try {
      await addItem(dbRecord);
      console.log('Конвертацію збережено в IndexedDB:', dbRecord);
    } catch (err) {
      console.error('Помилка збереження в IndexedDB:', err);
    }

    form.reset();
  });

  // Завантажити курси з API
  loadRates();

  // Обробник кнопки «Оновити курси»
  const refreshBtn = document.querySelector('#refresh-rates');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadRates);
  }
}
