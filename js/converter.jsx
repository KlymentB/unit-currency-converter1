// React обрано через широке використання, JSX-синтаксис та зручне управління станом через useState
// Компонент ConverterForm — реактивний конвертер валют

const { useState } = React;

// Курси валют (дані з практикуму 6)
const exchangeRatesData = {
  USD: 1, EUR: 0.92, UAH: 41.5, GBP: 0.79, PLN: 4.02
};

// Дочірній компонент — один елемент історії конвертації
function ConversionItem({ record, onRemove }) {
  return (
    <li data-amount={record.amount} className={Number(record.result) > 10000 ? 'big-rate' : ''}>
      {record.amount} {record.from} = {record.result} {record.to}
      <button onClick={() => onRemove(record.id)} style={{marginLeft: '10px', cursor: 'pointer'}}>✕</button>
    </li>
  );
}

// Головний компонент конвертера
function ConverterForm() {
  const [amount, setAmount] = useState('');
  const [fromUnit, setFromUnit] = useState('USD');
  const [toUnit, setToUnit] = useState('UAH');
  const [history, setHistory] = useState([]);

  // Похідне значення result — перераховується автоматично при зміні amount, fromUnit, toUnit
  const numAmount = Number(amount);
  const result = numAmount > 0
    ? ((numAmount / exchangeRatesData[fromUnit]) * exchangeRatesData[toUnit]).toFixed(2)
    : '';

  // Обробник — додати в історію (callback передається в дочірній компонент)
  const handleAddToHistory = () => {
    if (!result) return;
    const newRecord = {
      id: Date.now(),
      amount: numAmount,
      from: fromUnit,
      to: toUnit,
      result: result
    };
    setHistory(prev => [...prev, newRecord]);
  };

  // Callback-prop для видалення з дочірнього компонента — оновлює стан без мутації
  const handleRemove = (id) => {
    setHistory(prev => prev.filter(r => r.id !== id));
  };

  const currencies = Object.keys(exchangeRatesData);

  return (
    <div>
      <div className="form-row">
        <label htmlFor="react-amount">Сума:</label>
        <input
          type="number"
          id="react-amount"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          min="0.01"
          step="0.01"
          placeholder="Введіть суму"
        />
      </div>
      <div className="form-row">
        <label htmlFor="react-from">З валюти:</label>
        <select id="react-from" value={fromUnit} onChange={e => setFromUnit(e.target.value)}>
          {currencies.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label htmlFor="react-to">У валюту:</label>
        <select id="react-to" value={toUnit} onChange={e => setToUnit(e.target.value)}>
          {currencies.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {result && (
        <div className="result-display">
          <strong>{numAmount} {fromUnit} = {result} {toUnit}</strong>
          <button onClick={handleAddToHistory} style={{marginLeft: '10px'}}>Зберегти в історію</button>
        </div>
      )}

      <h3>Історія (React)</h3>
      <ul>
        {history.map(record => (
          <ConversionItem key={record.id} record={record} onRemove={handleRemove} />
        ))}
      </ul>
      <p>Записів: {history.length}</p>
    </div>
  );
}

// Рендер React-компонента в DOM
const root = ReactDOM.createRoot(document.getElementById('converter-root'));
root.render(<ConverterForm />);
