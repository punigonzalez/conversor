(() => {
  const STORAGE_KEY = "conversor.v1";

  let state = load();
  let view = "convert";
  let sourceCode = "BRL";
  let sourceAmount = null;

  const ratesEl = document.getElementById("rates");
  const navBtn = document.getElementById("nav-btn");
  const main = document.getElementById("main");

  navBtn.addEventListener("click", () => {
    view = view === "convert" ? "manage" : "convert";
    render();
  });

  main.addEventListener("input", (event) => {
    const target = event.target;
    if (target.classList.contains("amount")) onAmountInput(target);
    else if (target.classList.contains("rate")) onRateInput(target);
    else if (target.id === "new-code") {
      target.value = target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
    }
  });

  main.addEventListener("focusin", (event) => {
    const target = event.target;
    if (!target.classList) return;
    if (target.classList.contains("amount")) prepareAmountInput(target);
    else if (target.classList.contains("rate") && !target.disabled && target.value) {
      setTimeout(() => {
        if (document.activeElement === target) target.select();
      }, 0);
    }
  });

  main.addEventListener("focusout", (event) => {
    const target = event.target;
    if (target.classList.contains("amount")) finishAmountInput(target);
    else if (target.classList.contains("rate")) finishRateInput(target);
  });

  main.addEventListener("change", (event) => {
    if (event.target.dataset.action === "visible") toggleVisible(event.target);
  });

  main.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "add-btn") addCurrency();
    if (button.dataset.action === "delete") confirmDelete(button);
  });

  main.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.classList.contains("amount")) {
      event.target.blur();
    }
  });

  render();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  function render() {
    ensureSource();
    ratesEl.textContent = ratesLine();
    if (view === "manage") {
      navBtn.textContent = "Volver";
      main.innerHTML = manageHTML();
      return;
    }
    navBtn.textContent = "Monedas";
    main.innerHTML = converterHTML();
    fillConverter();
  }

  function converterHTML() {
    return state.currencies
      .filter((currency) => currency.visible)
      .map((currency) => {
        const editable = currency.ratePerUsd > 0;
        return `<label class="card">
          <span class="meta"><span class="code">${esc(currency.code)}</span><span class="name">${esc(currency.name)}</span></span>
          <input class="amount" data-code="${esc(currency.code)}" inputmode="decimal" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${editable ? "0,00" : "Falta cotización"}" ${editable ? "" : "disabled"}>
        </label>`;
      })
      .join("");
  }

  function manageHTML() {
    const cards = state.currencies
      .map((currency) => {
        if (currency.locked) {
          return `<article class="card">
            <div class="meta"><span class="code">USD</span><span class="name">${esc(currency.name)}</span></div>
            <label class="field"><span>Unidades por 1 dólar</span><input class="rate" value="1" disabled></label>
            <p class="locked-note">El dólar es la referencia y siempre vale 1.</p>
          </article>`;
        }
        const rate = currency.ratePerUsd > 0 ? formatRateEditable(currency.ratePerUsd) : "";
        return `<article class="card">
          <div class="meta"><span class="code">${esc(currency.code)}</span><span class="name">${esc(currency.name)}</span></div>
          <label class="field"><span>Unidades por 1 dólar</span>
            <input class="rate" data-code="${esc(currency.code)}" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(rate)}">
          </label>
          <div class="row-actions">
            <label class="check"><input type="checkbox" data-action="visible" data-code="${esc(currency.code)}" ${currency.visible ? "checked" : ""}> Mostrar en el conversor</label>
            <button type="button" class="delete" data-action="delete" data-code="${esc(currency.code)}">Borrar</button>
          </div>
        </article>`;
      })
      .join("");

    return `<section>
      <h2>Cotizaciones</h2>
      <p class="help">Cuántas unidades equivalen a 1 dólar. Se guardan solas en este celular. Escribí 1700, no 1.700. El decimal va con coma o punto.</p>
      ${cards}
    </section>
    <section class="add">
      <h2>Agregar moneda</h2>
      <label class="field"><span>Código</span><input class="text" id="new-code" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="EUR"></label>
      <label class="field"><span>Nombre</span><input class="text" id="new-name" maxlength="40" autocomplete="off" placeholder="Euro"></label>
      <label class="field"><span>Unidades por 1 dólar</span><input class="text" id="new-rate" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="0,92"></label>
      <p id="add-error" class="error" hidden></p>
      <button type="button" class="btn wide" id="add-btn">Agregar</button>
    </section>`;
  }

  function fillConverter() {
    const map = conversionMap(sourceCode, sourceAmount);
    for (const currency of state.currencies) {
      if (!currency.visible) continue;
      const input = amountInput(currency.code);
      if (!input || input.disabled) continue;
      if (sourceAmount == null) {
        input.value = "";
        continue;
      }
      if (currency.code === sourceCode) input.value = formatEditable(sourceAmount);
      else input.value = map[currency.code] == null ? "" : formatPretty(map[currency.code]);
    }
  }

  function onAmountInput(input) {
    restrictNumericInput(input);
    sourceCode = input.dataset.code;
    const parsed = parseAmount(input.value);
    if (parsed.value == null) {
      if (parsed.empty) {
        sourceAmount = null;
        applyAmounts(sourceCode, null);
      }
      return;
    }
    sourceAmount = parsed.value;
    applyAmounts(sourceCode, parsed.value);
  }

  function prepareAmountInput(input) {
    if (input.disabled) return;
    const hadValue = input.value.trim() !== "";
    const code = input.dataset.code;

    if (code !== sourceCode) {
      const previousInput = amountInput(sourceCode);
      const previousParsed = previousInput ? parseAmount(previousInput.value) : {};
      const previousAmount = previousParsed.value != null ? previousParsed.value : sourceAmount;
      if (previousInput && previousAmount != null) previousInput.value = formatPretty(previousAmount);
      const map = conversionMap(sourceCode, previousAmount);
      sourceCode = code;
      sourceAmount = map[code] != null ? map[code] : null;
      input.value = sourceAmount == null ? "" : formatEditable(sourceAmount);
    } else {
      const parsed = parseAmount(input.value);
      if (parsed.value != null) {
        const editable = formatEditable(parsed.value);
        if (input.value !== editable) input.value = editable;
      }
    }

    if (hadValue) {
      setTimeout(() => {
        if (document.activeElement === input) input.select();
      }, 0);
    }
  }

  function finishAmountInput(input) {
    if (input.dataset.code !== sourceCode || input.disabled) return;
    const parsed = parseAmount(input.value);
    input.value = parsed.value == null ? "" : formatPretty(parsed.value);
  }

  function onRateInput(input) {
    restrictNumericInput(input);
    const currency = find(input.dataset.code);
    if (!currency || currency.locked) return;
    const parsed = parseAmount(input.value);
    if (!(parsed.value > 0)) return;
    currency.ratePerUsd = parsed.value;
    save();
    ratesEl.textContent = ratesLine();
  }

  function finishRateInput(input) {
    const currency = find(input.dataset.code);
    if (!currency || currency.locked) return;
    const parsed = parseAmount(input.value);
    if (parsed.value > 0) {
      currency.ratePerUsd = parsed.value;
      save();
      input.value = formatRateEditable(parsed.value);
    } else if (currency.ratePerUsd > 0) {
      input.value = formatRateEditable(currency.ratePerUsd);
    } else {
      input.value = "";
    }
    ratesEl.textContent = ratesLine();
  }

  function applyAmounts(code, amount) {
    const map = conversionMap(code, amount);
    for (const currency of state.currencies) {
      if (!currency.visible || currency.code === code) continue;
      const input = amountInput(currency.code);
      if (!input || input.disabled) continue;
      input.value = amount == null || map[currency.code] == null ? "" : formatPretty(map[currency.code]);
    }
  }

  function toggleVisible(input) {
    const currency = find(input.dataset.code);
    if (!currency || currency.locked) {
      input.checked = true;
      return;
    }
    currency.visible = input.checked;
    save();
    ratesEl.textContent = ratesLine();
  }

  function confirmDelete(button) {
    if (button.dataset.confirm !== "yes") {
      main.querySelectorAll(".delete[data-confirm='yes']").forEach((other) => {
        other.dataset.confirm = "no";
        other.textContent = "Borrar";
      });
      button.dataset.confirm = "yes";
      button.textContent = "Confirmar";
      return;
    }
    const code = button.dataset.code;
    state.currencies = state.currencies.filter((currency) => currency.code !== code || currency.locked);
    if (sourceCode === code) sourceAmount = null;
    save();
    render();
  }

  function addCurrency() {
    const codeInput = document.getElementById("new-code");
    const nameInput = document.getElementById("new-name");
    const rateInput = document.getElementById("new-rate");
    const error = document.getElementById("add-error");
    const code = codeInput.value.trim();
    const name = nameInput.value.trim();
    const parsed = parseAmount(rateInput.value);

    const fail = (message) => {
      error.hidden = false;
      error.textContent = message;
    };

    if (!/^[A-Z]{3,6}$/.test(code)) {
      fail("El código tiene que tener de 3 a 6 letras.");
      return;
    }
    if (find(code)) {
      fail("Esa moneda ya existe.");
      return;
    }
    if (!name) {
      fail("Poné un nombre.");
      return;
    }
    if (!(parsed.value > 0)) {
      fail("La cotización tiene que ser mayor que cero.");
      return;
    }

    state.currencies.push({
      code,
      name: name.slice(0, 40),
      ratePerUsd: parsed.value,
      visible: true,
    });
    save();
    render();
  }

  function ensureSource() {
    const visible = state.currencies.filter((currency) => currency.visible && currency.ratePerUsd > 0);
    if (visible.some((currency) => currency.code === sourceCode)) return;
    const next = visible[0];
    if (!next) return;
    const previous = find(sourceCode);
    if (sourceAmount != null && previous && previous.ratePerUsd > 0) {
      sourceAmount = (sourceAmount / previous.ratePerUsd) * next.ratePerUsd;
    } else {
      sourceAmount = null;
    }
    sourceCode = next.code;
  }

  function conversionMap(code, amount) {
    const source = find(code);
    const map = {};
    if (!source || !(source.ratePerUsd > 0) || amount == null) return map;
    const usd = amount / source.ratePerUsd;
    for (const currency of state.currencies) {
      if (!currency.visible || currency.code === code || !(currency.ratePerUsd > 0)) continue;
      map[currency.code] = usd * currency.ratePerUsd;
    }
    return map;
  }

  function ratesLine() {
    const parts = state.currencies
      .filter((currency) => currency.visible && currency.code !== "USD" && currency.ratePerUsd > 0)
      .map((currency) => `${formatRatePretty(currency.ratePerUsd)} ${spoken(currency)}`);
    if (!parts.length) return "Cargá la cotización de cada moneda.";
    return `1 dólar = ${parts.join(" = ")}`;
  }

  function spoken(currency) {
    if (currency.code === "BRL") return "reales";
    if (currency.code === "ARS") return "pesos";
    return currency.name;
  }

  function amountInput(code) {
    return main.querySelector(`.amount[data-code="${CSS.escape(code)}"]`);
  }

  function find(code) {
    return state.currencies.find((currency) => currency.code === code);
  }

  function restrictNumericInput(input) {
    const next = input.value.replace(/[^\d.,]/g, "");
    if (next === input.value) return;
    input.value = next;
    const end = next.length;
    input.setSelectionRange(end, end);
  }

  function parseAmount(raw) {
    const compact = String(raw ?? "").replace(/[\s\u00a0\u202f]/g, "");
    if (compact === "") return { empty: true };
    const text = compact.replace(/[^\d.,]/g, "");
    if (text === "" || text === "," || text === ".") return { empty: true };

    const comma = text.lastIndexOf(",");
    const dot = text.lastIndexOf(".");
    let normalized;
    if (comma === -1 && dot === -1) {
      normalized = text;
    } else {
      const index = Math.max(comma, dot);
      const intPart = text.slice(0, index).replace(/[.,]/g, "");
      const decPart = text.slice(index + 1).replace(/[.,]/g, "");
      normalized = `${intPart || "0"}${decPart ? `.${decPart}` : ""}`;
    }

    const value = Number(normalized);
    if (!Number.isFinite(value) || value < 0) return { invalid: true };
    return { value };
  }

  function roundTo(value, digits) {
    const factor = 10 ** digits;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  function formatEditable(value) {
    return roundTo(value, 2).toFixed(2).replace(".", ",");
  }

  function formatPretty(value) {
    return new Intl.NumberFormat("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(roundTo(value, 2));
  }

  function formatRateEditable(value) {
    return String(roundTo(value, 4)).replace(".", ",");
  }

  function formatRatePretty(value) {
    return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 4 }).format(value);
  }

  function defaultState() {
    return {
      currencies: [
        { code: "BRL", name: "Real", ratePerUsd: 5.57, visible: true },
        { code: "USD", name: "Dólar", ratePerUsd: 1, visible: true, locked: true },
        { code: "ARS", name: "Peso argentino", ratePerUsd: 1700, visible: true },
      ],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const data = JSON.parse(raw);
      const currencies = normalize(data.currencies);
      return currencies.length ? { currencies } : defaultState();
    } catch (error) {
      return defaultState();
    }
  }

  function normalize(list) {
    if (!Array.isArray(list)) return [];
    const currencies = [];
    const seen = new Set();
    for (const item of list) {
      if (!item || typeof item.code !== "string") continue;
      const code = item.code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
      if (code.length < 3 || seen.has(code)) continue;
      seen.add(code);
      const locked = code === "USD";
      const rate = Number(item.ratePerUsd);
      const name = typeof item.name === "string" ? item.name.trim().slice(0, 40) : "";
      currencies.push({
        code,
        name: name || (locked ? "Dólar" : code),
        ratePerUsd: locked ? 1 : Number.isFinite(rate) && rate > 0 ? rate : null,
        visible: locked ? true : item.visible !== false,
        ...(locked ? { locked: true } : {}),
      });
    }
    if (!seen.has("USD")) {
      currencies.splice(Math.min(1, currencies.length), 0, {
        code: "USD",
        name: "Dólar",
        ratePerUsd: 1,
        visible: true,
        locked: true,
      });
    }
    return currencies;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ currencies: state.currencies }));
    } catch (error) {
      // Si el navegador bloquea el almacenamiento, la sesión igual convierte.
    }
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
