const DB_NAME = 'spendwise_db';

function getInitialData() {
    return {
        transactions: [],
        budgets: {}
    };
}

function loadData() {
    const data = localStorage.getItem(DB_NAME);
    return data ? JSON.parse(data) : getInitialData();
}

function saveData(data) {
    localStorage.setItem(DB_NAME, JSON.stringify(data));
}

export async function addTransaction(type, title, amount, category, date) {
    const data = loadData();
    const newTransaction = {
        id: Date.now(),
        type,
        title,
        amount: parseFloat(amount),
        category,
        date
    };
    data.transactions.unshift(newTransaction);
    saveData(data);
    return newTransaction;
}

export async function getTransactions() {
    const data = loadData();
    return data.transactions;
}

export async function deleteTransaction(id) {
    const data = loadData();
    data.transactions = data.transactions.filter(t => t.id !== id);
    saveData(data);
}

export async function getBudgets() {
    const data = loadData();
    return Object.entries(data.budgets).map(([category, limit_amount]) => ({
        category,
        limit_amount
    }));
}

export async function setBudget(category, limit) {
    const data = loadData();
    data.budgets[category] = parseFloat(limit);
    saveData(data);
}

export async function getDashboardStats() {
    const data = loadData();

    const totalIncome = data.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = data.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const categoryMap = data.transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => {
            acc[t.category] = (acc[t.category] || 0) + t.amount;
            return acc;
        }, {});

    const categories = Object.entries(categoryMap).map(([category, amount]) => ({
        category,
        amount
    }));

    return {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
        categories
    };
}

