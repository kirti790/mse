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

let expenses = [];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(value);
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "The database request failed.");
  }
  return response.status === 204 ? null : response.json();
}

async function loadSavedData() {
  try {
    const savedData = await requestJson("/api/state");
    expenses = savedData.expenses;
    budgetInput.value = String(savedData.budget);
  } catch (error) {
    console.error("Could not load expense data.", error);
    formMessage.textContent = "Could not connect to the database.";
  }
  render();
}

async function saveBudget() {
  const budget = Number(budgetInput.value);
  if (!Number.isFinite(budget) || budget < 0) return;
  try {
    await requestJson("/api/budget", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ budget })
    });
  } catch (error) {
    console.error("Could not save the budget.", error);
    formMessage.textContent = "Your budget could not be saved.";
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
    deleteButton.addEventListener("click", async () => {
      try {
        await requestJson(`/api/expenses/${encodeURIComponent(expense.id)}`, {
          method: "DELETE"
        });
        expenses = expenses.filter((entry) => entry.id !== expense.id);
        render();
      } catch (error) {
        console.error("Could not delete expense.", error);
        formMessage.textContent = "The expense could not be deleted.";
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

form.addEventListener("submit", async (event) => {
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
    await requestJson("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expense)
    });
    expenses.unshift(expense);
    form.reset();
    render();
    nameInput.focus();
  } catch (error) {
    console.error("Could not add expense.", error);
    formMessage.textContent = "The expense could not be saved.";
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
