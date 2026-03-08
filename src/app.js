// Navigation Logic
const navDashboard = document.getElementById('nav-dashboard');
const navTransactions = document.getElementById('nav-transactions');
const navBudget = document.getElementById('nav-budget');
const linkAllTransactions = document.getElementById('link-all-transactions');

const sections = {
    dashboard: document.getElementById('section-dashboard'),
    transactions: document.getElementById('section-transactions'),
    budget: document.getElementById('section-budget')
};

function switchSection(sectionId) {
    Object.values(sections).forEach(s => {
        if (s) s.classList.remove('active');
    });
    if (sections[sectionId]) sections[sectionId].classList.add('active');

    // Update Nav Icons
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const activeNav = document.getElementById(`nav-${sectionId}`);
    if (activeNav) activeNav.classList.add('active');
}

navDashboard.addEventListener('click', (e) => { e.preventDefault(); switchSection('dashboard'); });
navTransactions.addEventListener('click', (e) => { e.preventDefault(); switchSection('transactions'); });
navBudget.addEventListener('click', (e) => { e.preventDefault(); switchSection('budget'); });
if (linkAllTransactions) {
    linkAllTransactions.addEventListener('click', (e) => { e.preventDefault(); switchSection('transactions'); });
}

async function updateDashboard() {
    const stats = await getDashboardStats();
    const transactions = await getTransactions();

    currentData = { ...stats, transactions };

    // Update UI Stats
    document.getElementById('total-income').innerText = `+${stats.totalIncome.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
    document.getElementById('total-expenses').innerText = `-${stats.totalExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;
    document.getElementById('total-balance').innerText = `${stats.balance.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;

    const budgetUsage = stats.totalIncome > 0 ? (stats.totalExpenses / stats.totalIncome) * 100 : 0;
    document.getElementById('budget-percentage').innerText = `${Math.round(budgetUsage)}%`;
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) progressBar.style.width = `${Math.min(budgetUsage, 100)}%`;
    const spentLabel = document.getElementById('spent-amount-label');
    if (spentLabel) spentLabel.innerText = `${stats.totalExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`;

    updateCharts(stats.categories, stats.totalIncome, stats.totalExpenses);
    renderTransactions(transactions);
    renderLegend(stats.categories, stats.totalExpenses);
}

function updateCharts(categories, income, expenses) {
    const donutLabels = categories.map(c => c.category);
    const donutData = categories.map(c => c.amount);
    const colors = ['#8b5cf6', '#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#f472b6'];

    // Donut Chart
    const donutCtx = document.getElementById('donutChart');
    if (donutCtx) {
        if (donutChart) donutChart.destroy();
        donutChart = new Chart(donutCtx, {
            type: 'doughnut',
            data: {
                labels: donutLabels,
                datasets: [{
                    data: donutData,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverOffset: 10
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
    }

    // Bar Chart
    const barCtx = document.getElementById('barChart');
    if (barCtx) {
        if (barChart) barChart.destroy();
        barChart = new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: ['Einnahmen', 'Ausgaben'],
                datasets: [{
                    data: [income, expenses],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderRadius: 8,
                    barThickness: 40
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        grid: { color: 'rgba(255,255,255,0.05)' },
                        ticks: { color: '#94a3b8', font: { size: 10 } },
                        beginAtZero: true
                    },
                    x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    }
}

function renderLegend(categories, totalExpenses) {
    const container = document.getElementById('category-legend');
    if (!container) return;
    const colors = ['#8b5cf6', '#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#f472b6'];

    container.innerHTML = categories.map((c, i) => {
        const percent = totalExpenses > 0 ? Math.round((c.amount / totalExpenses) * 100) : 0;
        return `
            <div class="legend-item">
                <div class="legend-row">
                    <div class="legend-label">
                        <span class="dot" style="background: ${colors[i % colors.length]}"></span>
                        <span>${c.category}</span>
                    </div>
                    <span class="legend-percent">${percent}%</span>
                </div>
                <div class="legend-bar-bg">
                    <div class="legend-bar-fill" style="width: ${percent}%; background: ${colors[i % colors.length]}"></div>
                </div>
            </div>
        `;
    }).join('');
}

function renderTransactions(list) {
    const dashboardList = document.getElementById('transactions-list-dashboard');
    const fullList = document.getElementById('transactions-list-full');

    const html = (items) => items.map(t => `
        <div class="transaction-item">
            <div class="item-left">
                <div class="item-icon">
                    ${t.type === 'income' ?
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>' :
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12l7 7 7-7"/></svg>'
        }
                </div>
                <div class="item-info">
                    <h4>${t.title}</h4>
                    <p>${t.date} • ${t.category}</p>
                </div>
            </div>
            <div class="item-amount ${t.type === 'income' ? 'income-text' : 'expense-text'}">
                ${t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €
            </div>
        </div>
    `).join('') || '<div class="transaction-item"><span style="color: var(--text-secondary);">Keine Daten vorhanden</span></div>';

    if (dashboardList) dashboardList.innerHTML = html(list.slice(0, 5));
    if (fullList) fullList.innerHTML = html(list);
}

// Modal Logic
const modal = document.getElementById('modal-container');
const addBtn = document.getElementById('add-transaction');
const closeBtn = document.getElementById('close-modal');
const form = document.getElementById('transaction-form');
const typeBtns = document.querySelectorAll('.toggle-btn');
let currentType = 'expense';

if (addBtn) {
    addBtn.addEventListener('click', (e) => {
        e.preventDefault();
        modal.style.display = 'flex';
    });
}

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
}

window.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
});

typeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        typeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentType = btn.dataset.type;
    });
});

if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('form-title').value;
        const amount = parseFloat(document.getElementById('form-amount').value);
        const category = document.getElementById('form-category').value;
        const date = new Date().toLocaleDateString('de-DE');

        if (title && amount) {
            await addTransaction(currentType, title, amount, category, date);
            await updateDashboard();
            modal.style.display = 'none';
            form.reset();
        }
    });
}

const exportBtnDashboard = document.getElementById('export-pdf-dashboard');
if (exportBtnDashboard) {
    exportBtnDashboard.addEventListener('click', async () => {
        const success = await exportToPDF(currentData);
        if (success) {
            alert("Bericht erfolgreich heruntergeladen!");
        }
    });
}

// Initial load
updateDashboard();

