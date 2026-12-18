(() => {
  const TX_KEY = "finflow_transactions_v1";
  const BUDGET_KEY = "finflow_budget_v1";
  const CURRENCY_KEY = "finflow_currency_v1";

  const CATEGORIES = {
    expense: ["Food & Dining", "Housing", "Transport", "Software & Cloud", "Utilities", "Shopping", "Health"],
    income: ["Salary", "Freelance", "Investments", "Bonus", "Other"]
  };

  const COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#ec4899", "#14b8a6"];

  const SAMPLE_TX = [
    { id: "tx-1", type: "income", title: "Monthly Salary", amount: 3200, category: "Salary", date: "2026-12-01" },
    { id: "tx-2", type: "income", title: "SaaS Landing Page Freelance", amount: 650, category: "Freelance", date: "2026-12-05" },
    { id: "tx-3", type: "expense", title: "Apartment Rent", amount: 1100, category: "Housing", date: "2026-12-02" },
    { id: "tx-4", type: "expense", title: "Groceries & Coffee", amount: 245.5, category: "Food & Dining", date: "2026-12-07" },
    { id: "tx-5", type: "expense", title: "Cloud VPS & Domain Renewal", amount: 48, category: "Software & Cloud", date: "2026-12-10" },
    { id: "tx-6", type: "expense", title: "Metro Pass & Rideshare", amount: 86, category: "Transport", date: "2026-12-12" },
    { id: "tx-7", type: "expense", title: "Fiber Internet & Electricity", amount: 115, category: "Utilities", date: "2026-12-14" }
  ];

  let transactions = loadTransactions();
  let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 2200;
  let currency = localStorage.getItem(CURRENCY_KEY) || "$";

  const els = {
    currencySelect: document.getElementById("currencySelect"),
    netBalance: document.getElementById("netBalance"),
    savingsRate: document.getElementById("savingsRate"),
    totalIncome: document.getElementById("totalIncome"),
    incomeCount: document.getElementById("incomeCount"),
    totalExpense: document.getElementById("totalExpense"),
    expenseCount: document.getElementById("expenseCount"),
    budgetStatus: document.getElementById("budgetStatus"),
    budgetFill: document.getElementById("budgetFill"),
    editBudgetBtn: document.getElementById("editBudgetBtn"),
    txForm: document.getElementById("txForm"),
    txType: document.getElementById("txType"),
    txTitle: document.getElementById("txTitle"),
    txAmount: document.getElementById("txAmount"),
    txDate: document.getElementById("txDate"),
    txCategory: document.getElementById("txCategory"),
    toggleBtns: document.querySelectorAll(".toggle-btn"),
    donutCanvas: document.getElementById("donutCanvas"),
    chartLegend: document.getElementById("chartLegend"),
    chartTotalLabel: document.getElementById("chartTotalLabel"),
    searchTx: document.getElementById("searchTx"),
    filterType: document.getElementById("filterType"),
    filterCategory: document.getElementById("filterCategory"),
    txTableBody: document.getElementById("txTableBody"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    resetDemoBtn: document.getElementById("resetDemoBtn")
  };

  function loadTransactions() {
    try {
      const raw = localStorage.getItem(TX_KEY);
      if (!raw) return structuredClone(SAMPLE_TX);
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : structuredClone(SAMPLE_TX);
    } catch {
      return structuredClone(SAMPLE_TX);
    }
  }

  function saveTransactions() {
    localStorage.setItem(TX_KEY, JSON.stringify(transactions));
  }

  function fmt(num) {
    return `${currency}${Number(num).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function populateFormCategories(type) {
    els.txCategory.innerHTML = "";
    CATEGORIES[type].forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      els.txCategory.appendChild(opt);
    });
  }

  function populateFilterCategories() {
    const allCats = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];
    els.filterCategory.innerHTML = '<option value="all">All Categories</option>';
    allCats.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      els.filterCategory.appendChild(opt);
    });
  }

  function renderSummary() {
    const incomes = transactions.filter((t) => t.type === "income");
    const expenses = transactions.filter((t) => t.type === "expense");

    const incomeSum = incomes.reduce((acc, t) => acc + t.amount, 0);
    const expenseSum = expenses.reduce((acc, t) => acc + t.amount, 0);
    const balance = incomeSum - expenseSum;
    const savingsPct = incomeSum > 0 ? Math.max(0, Math.round(((incomeSum - expenseSum) / incomeSum) * 100)) : 0;

    els.netBalance.textContent = fmt(balance);
    els.savingsRate.textContent = `Savings rate: ${savingsPct}%`;
    els.totalIncome.textContent = fmt(incomeSum);
    els.incomeCount.textContent = `${incomes.length} entries`;
    els.totalExpense.textContent = fmt(expenseSum);
    els.expenseCount.textContent = `${expenses.length} entries`;

    els.budgetStatus.textContent = `${fmt(expenseSum)} / ${fmt(monthlyBudget)}`;
    const pct = monthlyBudget > 0 ? Math.min(100, (expenseSum / monthlyBudget) * 100) : 0;
    els.budgetFill.style.width = `${pct}%`;
    if (expenseSum > monthlyBudget) {
      els.budgetFill.style.background = "var(--negative)";
    } else if (pct >= 80) {
      els.budgetFill.style.background = "var(--warning)";
    } else {
      els.budgetFill.style.background = "var(--positive)";
    }
  }

  function renderChart() {
    const ctx = els.donutCanvas.getContext("2d");
    const size = els.donutCanvas.width;
    const center = size / 2;
    const radius = size * 0.4;
    const innerRadius = size * 0.24;

    ctx.clearRect(0, 0, size, size);
    els.chartLegend.innerHTML = "";

    const expenses = transactions.filter((t) => t.type === "expense");
    const grouped = {};
    expenses.forEach((t) => {
      grouped[t.category] = (grouped[t.category] || 0) + t.amount;
    });

    const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, val]) => sum + val, 0);
    els.chartTotalLabel.textContent = `Total: ${fmt(total)}`;

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "#233b54";
      ctx.lineWidth = radius - innerRadius;
      ctx.stroke();
      const li = document.createElement("li");
      li.className = "legend-item";
      li.textContent = "No expenses recorded yet.";
      els.chartLegend.appendChild(li);
      return;
    }

    let startAngle = -Math.PI / 2;
    entries.forEach(([cat, val], idx) => {
      const sliceAngle = (val / total) * Math.PI * 2;
      const color = COLORS[idx % COLORS.length];

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      startAngle += sliceAngle;

      const pct = Math.round((val / total) * 100);
      const li = document.createElement("li");
      li.className = "legend-item";
      li.innerHTML = `
        <span class="legend-left">
          <span class="swatch" style="background:${color}"></span>
          <span>${cat}</span>
        </span>
        <strong>${fmt(val)} (${pct}%)</strong>
      `;
      els.chartLegend.appendChild(li);
    });

    ctx.beginPath();
    ctx.arc(center, center, innerRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#0e1c2b";
    ctx.fill();

    ctx.fillStyle = "#ecfeff";
    ctx.font = "bold 14px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Expenses", center, center - 9);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px Inter, sans-serif";
    ctx.fillText(fmt(total), center, center + 10);
  }

  function renderTable() {
    const q = els.searchTx.value.trim().toLowerCase();
    const typeFilter = els.filterType.value;
    const catFilter = els.filterCategory.value;

    const filtered = transactions
      .filter((t) => {
        const matchQ = !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
        const matchType = typeFilter === "all" || t.type === typeFilter;
        const matchCat = catFilter === "all" || t.category === catFilter;
        return matchQ && matchType && matchCat;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    els.txTableBody.innerHTML = "";

    if (filtered.length === 0) {
      const tr = document.createElement("tr");
      tr.innerHTML = '<td colspan="5" class="muted">No matching transactions found.</td>';
      els.txTableBody.appendChild(tr);
      return;
    }

    filtered.forEach((tx) => {
      const tr = document.createElement("tr");
      const sign = tx.type === "income" ? "+" : "-";
      const amtClass = tx.type === "income" ? "amt-income" : "amt-expense";

      tr.innerHTML = `
        <td>${tx.date}</td>
        <td></td>
        <td><span class="cat-badge"></span></td>
        <td class="right ${amtClass}">${sign}${fmt(tx.amount)}</td>
        <td class="right"><button type="button" class="del-btn">Delete</button></td>
      `;
      tr.children[1].textContent = tx.title;
      tr.querySelector(".cat-badge").textContent = tx.category;
      tr.querySelector(".del-btn").addEventListener("click", () => {
        transactions = transactions.filter((item) => item.id !== tx.id);
        saveTransactions();
        renderAll();
      });
      els.txTableBody.appendChild(tr);
    });
  }

  function renderAll() {
    renderSummary();
    renderChart();
    renderTable();
  }

  function bindEvents() {
    els.currencySelect.value = currency;
    els.txDate.value = new Date().toISOString().slice(0, 10);
    populateFormCategories("expense");
    populateFilterCategories();

    els.toggleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        els.toggleBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const type = btn.dataset.type;
        els.txType.value = type;
        populateFormCategories(type);
      });
    });

    els.txForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = parseFloat(els.txAmount.value);
      const title = els.txTitle.value.trim();
      if (!title || !(amount > 0)) return;

      transactions.unshift({
        id: `tx-${Date.now()}`,
        type: els.txType.value,
        title,
        amount,
        category: els.txCategory.value,
        date: els.txDate.value
      });

      saveTransactions();
      els.txTitle.value = "";
      els.txAmount.value = "";
      renderAll();
    });

    els.currencySelect.addEventListener("change", () => {
      currency = els.currencySelect.value;
      localStorage.setItem(CURRENCY_KEY, currency);
      renderAll();
    });

    els.editBudgetBtn.addEventListener("click", () => {
      const next = prompt("Enter monthly budget limit:", String(monthlyBudget));
      if (next === null) return;
      const parsed = Number(next);
      if (parsed > 0) {
        monthlyBudget = parsed;
        localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
        renderAll();
      }
    });

    els.searchTx.addEventListener("input", renderTable);
    els.filterType.addEventListener("change", renderTable);
    els.filterCategory.addEventListener("change", renderTable);

    els.exportCsvBtn.addEventListener("click", () => {
      const rows = [["Date", "Type", "Description", "Category", "Amount"]];
      transactions.forEach((t) => {
        rows.push([
          t.date,
          t.type,
          `"${t.title.replace(/"/g, '""')}"`,
          `"${t.category.replace(/"/g, '""')}"`,
          t.amount.toFixed(2)
        ]);
      });
      const csv = rows.map((r) => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "finflow-transactions.csv";
      a.click();
      URL.revokeObjectURL(url);
    });

    els.resetDemoBtn.addEventListener("click", () => {
      transactions = structuredClone(SAMPLE_TX);
      saveTransactions();
      renderAll();
    });
  }

  bindEvents();
  renderAll();
})();
