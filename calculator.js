(() => {
  const display = document.getElementById('display');
  const calcBox = document.getElementById('calcBox');
  const convertBox = document.getElementById('convertBox');
  const btnCalcMode = document.getElementById('btnCalcMode');
  const btnConvertMode = document.getElementById('btnConvertMode');

  let currentExpression = "";

  // ==================== MODE SWITCH ====================
  btnCalcMode.addEventListener('click', () => {
    calcBox.classList.remove('hidden');
    convertBox.classList.add('hidden');
    btnCalcMode.classList.add('bg-blue-500', 'text-white');
    btnConvertMode.classList.remove('bg-blue-500', 'text-white');
  });

  btnConvertMode.addEventListener('click', () => {
    calcBox.classList.add('hidden');
    convertBox.classList.remove('hidden');
    btnConvertMode.classList.add('bg-blue-500', 'text-white');
    btnCalcMode.classList.remove('bg-blue-500', 'text-white');
  });

  // ==================== DISPLAY ====================
  function updateDisplay() {
    display.textContent = currentExpression || "0";
  }

  function clearAll() {
    currentExpression = "";
    updateDisplay();
  }

  function calculateResult() {
    try {
      if (!currentExpression.trim()) return;
      const sanitized = currentExpression
        .replace(/[^0-9+\-*/().^%]/g, "")
        .replace(/\^/g, "**");
      const result = new Function(`return (${sanitized})`)();
      if (isNaN(result) || !isFinite(result)) throw new Error();
      currentExpression = result.toString();
      updateDisplay();
    } catch {
      display.textContent = "Error";
      currentExpression = "";
    }
  }

  // ==================== UNIVERSAL CLICK HANDLER ====================
  document.addEventListener("click", (e) => {
    const target = e.target.closest(".btn");
    if (!target) return;

    e.preventDefault(); // stop default button behavior

    // Get clean button value
    const value = target.dataset.value?.trim() || target.textContent.trim();

    switch (value) {
      case "C":
        clearAll();
        break;
      case "=":
        calculateResult();
        break;
      default:
        currentExpression += value;
        updateDisplay();
    }
  });

  // ==================== KEYBOARD SUPPORT ====================
  document.addEventListener('keydown', (e) => {
    const key = e.key;

    if (/[\d+\-*/^().%]/.test(key)) {
      currentExpression += key;
      updateDisplay();
    } else if (key === "Enter" || key === "=") {
      e.preventDefault();
      calculateResult();
    } else if (key === "Backspace") {
      currentExpression = currentExpression.slice(0, -1);
      updateDisplay();
    } else if (key === "Escape") {
      clearAll();
    }
  });

  // ==================== CONVERTER SECTION ====================
  const category = document.getElementById('convertCategory');
  const fromUnit = document.getElementById('fromUnit');
  const toUnit = document.getElementById('toUnit');
  const input = document.getElementById('convertInput');
  const result = document.getElementById('convertResult');

  const units = {
    length: { meter: 1, kilometer: 0.001, centimeter: 100, inch: 39.37, foot: 3.281 },
    weight: { gram: 1, kilogram: 0.001, pound: 0.002205, ounce: 0.0353 },
    temperature: { celsius: "celsius", fahrenheit: "fahrenheit", kelvin: "kelvin" },
  };

  function populateUnits(cat) {
    fromUnit.innerHTML = "";
    toUnit.innerHTML = "";
    Object.keys(units[cat]).forEach((u) => {
      const opt = `<option value="${u}">${u}</option>`;
      fromUnit.innerHTML += opt;
      toUnit.innerHTML += opt;
    });
  }

  category.addEventListener("change", () => populateUnits(category.value));
  populateUnits("length");

  input.addEventListener("input", convert);
  fromUnit.addEventListener("change", convert);
  toUnit.addEventListener("change", convert);
  category.addEventListener("change", convert);

  function convert() {
    const val = parseFloat(input.value);
    if (isNaN(val)) {
      result.textContent = "Result: -";
      return;
    }

    const cat = category.value;
    const from = fromUnit.value;
    const to = toUnit.value;

    let output;
    if (cat === "temperature") {
      output = convertTemp(val, from, to);
    } else {
      output = val * (units[cat][to] / units[cat][from]);
    }
    result.textContent = `Result: ${output.toFixed(4)} ${to}`;
  }

  function convertTemp(value, from, to) {
    if (from === to) return value;
    let celsius;
    if (from === "fahrenheit") celsius = (value - 32) * (5 / 9);
    else if (from === "kelvin") celsius = value - 273.15;
    else celsius = value;

    if (to === "fahrenheit") return celsius * (9 / 5) + 32;
    if (to === "kelvin") return celsius + 273.15;
    return celsius;
  }
})();
