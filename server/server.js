const express = require('express');
const path = require('path');
const ratesData = require('./data/rates.json');

const app = express();
const PORT = 3000;

// Роздача статичних файлів клієнтського застосунку (клієнт лежить на рівень вище цієї папки)
app.use(express.static(path.join(__dirname, '..')));

// --- API ендпоінти ---

/**
 * GET /api/rates
 * Повертає повний об'єкт курсів валют (список)
 * Якщо передано query-параметри from, to, amount — обчислює конвертацію на сервері
 */
app.get('/api/rates', (req, res) => {
  const { from, to, amount } = req.query;

  // Якщо є query-параметри — режим конвертації
  if (from && to) {
    const fromRate = ratesData.rates[from.toUpperCase()];
    const toRate = ratesData.rates[to.toUpperCase()];

    if (!fromRate) {
      return res.status(404).json({
        error: `Валюту "${from}" не знайдено`,
        available: Object.keys(ratesData.rates)
      });
    }
    if (!toRate) {
      return res.status(404).json({
        error: `Валюту "${to}" не знайдено`,
        available: Object.keys(ratesData.rates)
      });
    }

    const sum = parseFloat(amount) || 1;
    // Конвертація через базову валюту (USD)
    const result = (sum / fromRate) * toRate;

    return res.json({
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      amount: sum,
      result: parseFloat(result.toFixed(2)),
      rate: parseFloat((toRate / fromRate).toFixed(6)),
      base: ratesData.base,
      last_updated: ratesData.last_updated
    });
  }

  // Без параметрів — повний список курсів
  res.json(ratesData);
});

/**
 * GET /api/rates/:id
 * Повертає курс конкретної валюти за її кодом (наприклад, /api/rates/UAH)
 * Якщо валюту не знайдено — повертає 404
 */
app.get('/api/rates/:id', (req, res) => {
  const currencyCode = req.params.id.toUpperCase();
  const rate = ratesData.rates[currencyCode];

  if (!rate) {
    return res.status(404).json({
      error: `Валюту "${currencyCode}" не знайдено`,
      available: Object.keys(ratesData.rates)
    });
  }

  res.json({
    currency: currencyCode,
    rate: rate,
    base: ratesData.base,
    last_updated: ratesData.last_updated
  });
});

/**
 * Обробка неіснуючих API-маршрутів — 404
 */
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'Ендпоінт не знайдено',
    path: req.originalUrl
  });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`);
  console.log(`API курсів: http://localhost:${PORT}/api/rates`);
  console.log(`Конвертація: http://localhost:${PORT}/api/rates?from=USD&to=UAH&amount=100`);
});
