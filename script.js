const categoryIcons = {
  Food: "🍽️",
  Transport: "🚲",
  Shopping: "🛍️",
  Bills: "🧾",
  Health: "🌿",
  Other: "✦"
};

const form = document.querySelector("#expense-form");
const nameInput = document.querySelector("#expense-name");
const amountInput = document.querySelector("#expense-amount");
const categoryInput = document.querySelector("#expense-category");
const budgetInput = document.querySelector("#budget");
const expenseList = document.querySelector("#expense-list");
const emptyState = document.querySelector("#empty-state");
const totalSpentElement = document.querySelector("#total-spent");
const remainingElement = document.querySelector("#remaining");
const progressElement = document.querySelector("#progress");
const progressLabel = document.querySelector("#progress-label");
const countElement = document.querySelector("#expense-count");
const formMessage = document.querySelector("#form-message");
const storageKey = "pennywise-state";

let expenses = [];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(value);
}

function saveData(nextExpenses, budget) {
  localStorage.setItem(storageKey, JSON.stringify({ expenses: nextExpenses, budget }));
}

function loadSavedData() {
  try {
    const savedData = localStorage.getItem(storageKey);
    if (savedData) {
      const state = JSON.parse(savedData);
      if (!Array.isArray(state.expenses) || !Number.isFinite(state.budget) || state.budget < 0) {
        throw new Error("Saved expense data is invalid.");
      }
      expenses = state.expenses;
      budgetInput.value = String(state.budget);
    }
  } catch (error) {
    console.error("Could not load saved expense data.", error);
    formMessage.textContent = "Saved expense data could not be loaded from this browser.";
  }
  render();
}

function saveBudget() {
  const budget = Number(budgetInput.value);
  if (!Number.isFinite(budget) || budget < 0) return;
  try {
    saveData(expenses, budget);
  } catch (error) {
    console.error("Could not save the budget.", error);
    formMessage.textContent = "Your budget could not be saved in this browser.";
  }
}

function renderExpenses() {
  expenseList.replaceChildren();

  expenses.forEach((expense) => {
    const item = document.createElement("article");
    item.className = "expense-item";

    const main = document.createElement("div");
    main.className = "expense-main";

    const icon = document.createElement("span");
    icon.className = "category-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = categoryIcons[expense.category];

    const details = document.createElement("div");
    details.className = "expense-details";

    const name = document.createElement("p");
    name.className = "expense-name";
    name.textContent = expense.name;

    const meta = document.createElement("p");
    meta.className = "expense-meta";
    meta.textContent = `${expense.category} · ${expense.date}`;
    details.append(name, meta);
    main.append(icon, details);

    const trailing = document.createElement("div");
    trailing.className = "expense-trailing";

    const amount = document.createElement("p");
    amount.className = "expense-amount";
    amount.textContent = formatCurrency(expense.amount);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${expense.name}`);
    deleteButton.addEventListener("click", () => {
      try {
        const nextExpenses = expenses.filter((entry) => entry.id !== expense.id);
        saveData(nextExpenses, Number(budgetInput.value));
        expenses = nextExpenses;
        render();
      } catch (error) {
        console.error("Could not delete expense.", error);
        formMessage.textContent = "The expense could not be deleted from this browser.";
      }
    });

    trailing.append(amount, deleteButton);
    item.append(main, trailing);
    expenseList.append(item);
  });

  emptyState.hidden = expenses.length > 0;
  countElement.textContent = String(expenses.length);
  document.querySelector("#list-footer").textContent =
    expenses.length > 0 ? "You’re keeping track. Nice work." : "A fresh start. Every day.";
}

function renderSummary() {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const budget = Number(budgetInput.value) || 0;
  const remaining = budget - total;
  const percentUsed = budget > 0 ? Math.min((total / budget) * 100, 100) : (total > 0 ? 100 : 0);

  totalSpentElement.textContent = formatCurrency(total);
  remainingElement.textContent = formatCurrency(remaining);
  remainingElement.setAttribute("aria-live", "polite");
  progressElement.style.width = `${percentUsed}%`;
  progressLabel.textContent = total > budget
    ? `${formatCurrency(Math.abs(remaining))} over budget`
    : budget === 0
      ? "Add a budget to track your limit"
      : `${Math.round(percentUsed)}% of your budget used`;
}

function render() {
  renderExpenses();
  renderSummary();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const name = nameInput.value.trim();
  const amount = Number(amountInput.value);
  if (!name || !Number.isFinite(amount) || amount <= 0) {
    formMessage.textContent = "Enter an expense name and an amount greater than zero.";
    return;
  }

  const expense = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name,
    amount,
    category: categoryInput.value,
    date: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date())
  };

  try {
    const nextExpenses = [expense, ...expenses];
    saveData(nextExpenses, Number(budgetInput.value));
    expenses = nextExpenses;
    form.reset();
    render();
    nameInput.focus();
  } catch (error) {
    console.error("Could not add expense.", error);
    formMessage.textContent = "The expense could not be saved in this browser.";
  }
});

budgetInput.addEventListener("input", () => {
  const budget = Number(budgetInput.value);
  if (budgetInput.value !== "" && Number.isFinite(budget) && budget >= 0) {
    saveBudget();
  }
  renderSummary();
});

document.querySelector("#today").textContent = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric"
}).format(new Date());

loadSavedData();
