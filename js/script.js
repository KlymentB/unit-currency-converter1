// Перевірка підключення скрипта
console.log('script.js підключено');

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
