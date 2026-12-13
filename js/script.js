// Перевірка підключення скрипта
console.log('script.js підключено');

// API Frankfurter — курси Європейського центробанку
const API_URL = 'https://open.er-api.com/v6/latest/USD';

// Об'єкт курсів валют (базова валюта — USD)
const exchangeRates = {
  USD: 1,
  EUR: 0.92,
  UAH: 41.5,
  GBP: 0.79,
  PLN: 4.02
};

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

// Виклик функцій із реальними даними
displayRates(exchangeRates);

console.log('\n--- Приклади конвертації ---');
classifyConversion(100, 'USD', 'UAH', exchangeRates);
classifyConversion(500, 'EUR', 'UAH', exchangeRates);
classifyConversion(50000, 'UAH', 'USD', exchangeRates);
classifyConversion(1000, 'USD', 'EUR', exchangeRates);

console.log('\n--- Пряме використання стрілкової функції convert ---');
const result = convert(250, exchangeRates.UAH);
console.log(`convert(250, ${exchangeRates.UAH}) = ${result.toFixed(2)} UAH`);

// === DOM-маніпуляції (Практикум 7) ===

// Вибір контейнера для списку курсів
const listContainer = document.querySelector('#rates-list');

// Програмне видалення статичного прикладу
const staticExample = listContainer.querySelector('li');
if (staticExample) {
  staticExample.remove();
  console.log('Статичний приклад видалено програмно');
}

// Функція рендеру списку валют у DOM
function renderRates(rates) {
  const threshold = 10;

  for (const [currency, rate] of Object.entries(rates)) {
    // Створення елемента li для кожної валюти
    const li = document.createElement('li');

    // Створення вкладених елементів
    const nameSpan = document.createElement('span');
    nameSpan.textContent = currency;
    nameSpan.style.fontWeight = '600';

    const rateSpan = document.createElement('span');
    rateSpan.textContent = `: ${rate}`;

    li.appendChild(nameSpan);
    li.appendChild(rateSpan);

    // Встановлення data-атрибута
    li.dataset.rate = rate;

    // Умовний клас: big-rate, якщо курс перевищує поріг
    if (rate > threshold) {
      li.classList.add('big-rate');
    }

    // Додавання елемента у контейнер
    listContainer.append(li);
  }

  // Оновлення підсумкового елемента
  const ratesCount = document.querySelector('#rates-count');
  const totalCurrencies = Object.keys(rates).length;
  ratesCount.textContent = `Валют у списку: ${totalCurrencies}`;
  console.log(`Відрендерено ${totalCurrencies} валют у DOM`);
}

// Виклик функції рендеру з реальними даними
renderRates(exchangeRates);

// === Обробка форм і подій (Практикум 8) ===
// Ручний рендер форми конвертера замінено React-компонентом ConverterForm (практикум 10)
// Vanilla-форму (#converter-form) залишено для порівняння підходів; обробники нижче досі активні.

// Масив історії конвертацій
const conversionHistory = [];

// Отримання форми
const form = document.querySelector('#converter-form');

// Отримання поля суми
const amountInput = document.querySelector('#amount');

// Обробник input на полі суми — кастомна валідація додатної суми
amountInput.addEventListener('input', (e) => {
  if (Number(e.target.value) <= 0) {
    e.target.setCustomValidity('Сума має бути додатною');
  } else {
    e.target.setCustomValidity('');
  }
});

// Обробник submit — конвертує, додає запис в історію та показує результат
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const amount = Number(amountInput.value);
  const fromCurrency = document.querySelector('#from-currency').value;
  const toCurrency = document.querySelector('#to-currency').value;
  const fromRate = exchangeRates[fromCurrency];
  const toRate = exchangeRates[toCurrency];
  const result = (amount / fromRate) * toRate;
  const record = {
    amount, from: fromCurrency, to: toCurrency,
    result: result.toFixed(2),
    date: new Date().toLocaleString('uk-UA')
  };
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
  addItem(dbRecord).then(() => {
    return getAllItems();
  }).then(items => {
    items.sort((a, b) => b.timestamp - a.timestamp);
    renderHistoryFromDB(items.slice(0, 10));
  }).catch(e => console.error('Помилка збереження в IndexedDB:', e));

  // Показати результат
  document.querySelector('#conversion-result').textContent =
    `${amount} ${fromCurrency} = ${result.toFixed(2)} ${toCurrency}`;
  form.reset();
  console.log('Конвертацію додано в історію:', record);
});

// Обробники change на select — миттєвий перерахунок без сабміту
document.querySelector('#from-currency').addEventListener('change', autoConvert);
document.querySelector('#to-currency').addEventListener('change', autoConvert);

// Функція миттєвого перерахунку за поточними значеннями полів
function autoConvert() {
  const amount = Number(amountInput.value);
  if (!amount || amount <= 0) return;
  const from = document.querySelector('#from-currency').value;
  const to = document.querySelector('#to-currency').value;
  const result = (amount / exchangeRates[from]) * exchangeRates[to];
  document.querySelector('#conversion-result').textContent =
    `${amount} ${from} = ${result.toFixed(2)} ${to}`;
}

// Рендер історії (за принципом практикуму 7)
function renderHistory() {
  const historyList = document.querySelector('#history-list');
  historyList.innerHTML = '';
  for (const record of conversionHistory) {
    const li = document.createElement('li');
    li.textContent = `${record.date}: ${record.amount} ${record.from} = ${record.result} ${record.to}`;
    li.dataset.amount = record.amount;
    if (Number(record.result) > 10000) li.classList.add('big-rate');
    historyList.append(li);
  }
  document.querySelector('#history-count').textContent =
    `Записів: ${conversionHistory.length}`;
}

// === Сховище даних: localStorage та IndexedDB (Практикум 11) ===

// Ініціалізація: міграція та завантаження даних з IndexedDB
async function initHistory() {
  try {
    await migrateFromLocalStorage();
    const items = await getAllItems();
    // Сортування за timestamp, показ останніх 10
    items.sort((a, b) => b.timestamp - a.timestamp);
    const last10 = items.slice(0, 10);
    renderHistoryFromDB(last10);
    // Якщо записів немає — показати порожній графік
    if (last10.length === 0) {
      updateChartStatic([]);
    }
    console.log('Історію завантажено з IndexedDB:', items.length, 'записів');
  } catch (e) {
    console.error('IndexedDB недоступна:', e);
    document.querySelector('#api-error').textContent = 'Сховище даних недоступне. Можливо, ви у приватному режимі.';
    document.querySelector('#api-error').hidden = false;
    // Fallback: завантажити з localStorage
    const items = loadFromLocalStorage();
    renderHistoryFromDB(items.slice(-10));
  }
}

// Рендер історії з БД (останні 10 записів)
function renderHistoryFromDB(items) {
  const historyList = document.querySelector('#history-list');
  if (!historyList) return;
  historyList.innerHTML = '';
  for (const record of items) {
    const li = document.createElement('li');
    const date = new Date(record.timestamp).toLocaleString('uk-UA');
    li.textContent = `${date}: ${record.amount} ${record.from} = ${record.result} ${record.to}`;
    li.dataset.amount = record.amount;
    if (Number(record.result) > 10000) li.classList.add('big-rate');
    historyList.append(li);
  }
  document.querySelector('#history-count').textContent = `Записів: ${items.length}`;

  // Оновити Canvas-графік з реальними даними
  const chartValues = items.map(r => parseFloat(r.result)).reverse();
  startChartAnimation(chartValues);
}

// === Асинхронні запити до API (Практикум 9) ===

// Асинхронний запит курсів валют з ExchangeRate API
// https://open.er-api.com/ (підтримує UAH, без ключа, з CORS)
async function loadRates() {
  const loadingEl = document.querySelector('#loading-indicator');
  const errorEl = document.querySelector('#api-error');
  const refreshBtn = document.querySelector('#refresh-rates');
  const ratesList = document.querySelector('#api-rates-list');
  const infoEl = document.querySelector('#api-rates-info');

  // Показати стан завантаження
  loadingEl.hidden = false;
  errorEl.hidden = true;
  refreshBtn.disabled = true;

  try {
    // Виконати fetch
    const response = await fetch(API_URL);

    // Перевірити HTTP-статус
    if (!response.ok) {
      if (response.status === 422) {
        throw new Error('Перевірте код валюти');
      }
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
      const li = document.createElement('li');
      li.textContent = `${currency}: ${rate}`;
      li.dataset.rate = rate;
      if (rate > 10) li.classList.add('big-rate');
      ratesList.append(li);
    }
    infoEl.textContent = `Базова валюта: ${data.base_code} | Оновлено: ${data.time_last_update_utc.split(' ').slice(0, 4).join(' ')}`;

  } catch (error) {
    // Обробити помилку — зрозуміле повідомлення для користувача
    console.error('Помилка завантаження курсів:', error);
    errorEl.textContent = error.message === 'Failed to fetch'
      ? 'Не вдалося з\'єднатися з сервером. Перевірте інтернет-з\'єднання.'
      : error.message;
    errorEl.hidden = false;
  } finally {
    // Вимкнути індикатор завантаження
    loadingEl.hidden = true;
    refreshBtn.disabled = false;
  }
}

// Обробник кнопки «Оновити курси»
document.querySelector('#refresh-rates').addEventListener('click', loadRates);

// Завантажити курси при відкритті сторінки
loadRates();

// Ініціалізувати історію зі сховища (міграція + завантаження з IndexedDB)
initHistory();
