import { addTransaction, getTransactions, deleteTransaction, getDashboardStats } from "./db.js";
import { exportToPDF } from "./export.js";

// Chart instances
let categoryChart = null;
let comparisonChart = null;

// Modal Elements
const modal = document.getElementById('modal-backdrop');
const transactionForm = document.getElementById('transaction-form');
const btnAddSidebar = document.getElementById('btn-add-transaction-sidebar');
const btnCancel = document.getElementById('btn-cancel');
const typeIncome = document.getElementById('type-income');
const typeExpense = document.getElementById('type-expense');
const hiddenType = document.getElementById('field-type');

// UI Elements
const feed = document.getElementById('transaction-feed');
const btnExport = document.getElementById('btn-export-pdf');

// Initialize
async function init() {
  await updateUI();

  // Event Listeners
  btnAddSidebar.addEventListener('click', openModal);
  btnCancel.addEventListener('click', closeModal);
  typeIncome.addEventListener('click', () => setType('income'));
  typeExpense.addEventListener('click', () => setType('expense'));

  transactionForm.addEventListener('submit', handleFormSubmit);
  btnExport.addEventListener('click', handleExport);

  // Set default date
  document.getElementById('field-date').value = new Date().toISOString().split('T')[0];
}

async function updateUI() {
  const stats = await getDashboardStats();
  const transactions = await getTransactions();

  // Stats Table Header
  document.getElementById('stat-income').textContent = `+${stats.totalIncome.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
  document.getElementById('stat-expenses').textContent = `-${stats.totalExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
  document.getElementById('stat-balance').textContent = `${stats.balance.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;

  // Progress Bar (Screenshot shows 2200€ limit)
  const limit = 2200;
  const usage = (stats.totalExpenses / limit) * 100;

  document.getElementById('spent-amount').textContent = `${stats.totalExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
  document.getElementById('progress-percentage').textContent = `${Math.round(usage)}%`;
  document.getElementById('progress-bar-fill').style.width = `${Math.min(usage, 100)}%`;

  // Charts
  renderCharts(stats);

  // Feed
  renderFeed(transactions);
}

function renderCharts(stats) {
  const catCtx = document.getElementById('categoryCharts').getContext('2d');
  const compCtx = document.getElementById('comparisonChart').getContext('2d');

  // Donut Chart
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(catCtx, {
    type: 'doughnut',
    data: {
      labels: stats.categories.map(c => c.category),
      datasets: [{
        data: stats.categories.map(c => c.amount),
        backgroundColor: ['#8b5cf6', '#a78bfa', '#10b981', '#f87171', '#fbbf24', '#3b82f6'],
        borderWidth: 0,
        hoverOffset: 15
      }]
    },
    options: {
      cutout: '75%',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      }
    }
  });

  // Custom Legend Rendering (Screenshot style)
  const legend = document.getElementById('category-legend');
  legend.innerHTML = '';

  const colors = ['#8b5cf6', '#a78bfa', '#10b981', '#f87171', '#fbbf24', '#3b82f6'];
  const totalSpent = stats.totalExpenses || 1;

  stats.categories.forEach((cat, i) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    const percent = Math.round((cat.amount / totalSpent) * 100);

    item.innerHTML = `
        <div class="legend-row">
            <div class="legend-label">
                <span class="dot" style="background: ${colors[i % colors.length]}"></span>
                <span>${cat.category}</span>
            </div>
            <span class="legend-percent">${percent}%</span>
        </div>
        <div class="legend-bar-bg">
            <div class="legend-bar-fill" style="width: ${percent}%; background: ${colors[i % colors.length]}"></div>
        </div>
    `;
    legend.appendChild(item);
  });

  // Bar Chart
  if (comparisonChart) comparisonChart.destroy();
  comparisonChart = new Chart(compCtx, {
    type: 'bar',
    data: {
      labels: ['Einnahmen', 'Ausgaben'],
      datasets: [{
        data: [stats.totalIncome, stats.totalExpenses],
        backgroundColor: ['#10b981', '#f87171'],
        borderRadius: 8,
        barThickness: 45
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#94a3b8', font: { size: 10 } }
        },
        x: {
          grid: { display: false },
          ticks: { color: '#94a3b8', font: { size: 11 } }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderFeed(list) {
  if (list.length === 0) {
    feed.innerHTML = `<div style="text-align: center; color: var(--text-secondary); padding: 40px;">Keine Transaktionen gefunden.</div>`;
    return;
  }

  feed.innerHTML = list.slice(0, 5).map(t => `
        <div class="transaction-item" ondblclick="window.removeUIEntry(${t.id})">
            <div class="item-left">
                <div class="item-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        ${t.type === 'income' ? '<path d="m7 7 10 10M17 7v10H7"/>' : '<path d="M12 19V5M5 12l7 7 7-7"/>'}
                    </svg>
                </div>
                <div class="item-info">
                    <h4>${t.title}</h4>
                    <p>${new Date(t.date).toLocaleDateString('de-DE')} • ${t.category}</p>
                </div>
            </div>
            <div class="item-amount ${t.type === 'income' ? 'income-text' : 'expense-text'}">
                ${t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €
            </div>
        </div>
    `).join('');
}

window.removeUIEntry = async (id) => {
  if (confirm("Transaktion wirklich löschen?")) {
    await deleteTransaction(id);
    await updateUI();
  }
}

function openModal() {
  modal.style.display = 'flex';
}

function closeModal() {
  modal.style.display = 'none';
  transactionForm.reset();
  setType('expense');
  document.getElementById('field-date').value = new Date().toISOString().split('T')[0];
}

function setType(type) {
  hiddenType.value = type;
  if (type === 'income') {
    typeIncome.classList.add('active');
    typeExpense.classList.remove('active');
  } else {
    typeExpense.classList.add('active');
    typeIncome.classList.remove('active');
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const type = hiddenType.value;
  const title = document.getElementById('field-title').value;
  const amount = parseFloat(document.getElementById('field-amount').value);
  const category = document.getElementById('field-category').value;
  const date = document.getElementById('field-date').value;

  await addTransaction(type, title, amount, category, date);
  closeModal();
  await updateUI();
}

async function handleExport() {
  const stats = await getDashboardStats();
  const transactions = await getTransactions();

  // Add canvas as dataURL to stats for PDF
  const chartCanvas = document.getElementById('categoryCharts');
  const chartImage = chartCanvas.toDataURL('image/png');

  const success = await exportToPDF({
    totalIncome: stats.totalIncome,
    totalExpenses: stats.totalExpenses,
    balance: stats.balance,
    transactions: transactions,
    chartImage: chartImage
  });
}

init();
