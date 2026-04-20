class QuantumFinance {
    constructor() {
        this.transactions = JSON.parse(localStorage.getItem('quantum-transactions')) || [];
        this.currentFilter = 'all';
        this.currentSection = 'dashboard';
        this.charts = {};
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadTransactions();
        this.updateDashboard();
        this.setCurrentDate();
        this.renderCharts();
    }

    setupEventListeners() {
        // Навигация
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchSection(item.dataset.section);
            });
        });

        // Кнопки добавления операции
        document.getElementById('addTransactionBtn').addEventListener('click', () => {
            this.openModal();
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal();
        });

        // Форма операции
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTransaction();
        });

        // Селектор типа операции
        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('type').value = btn.dataset.type;
            });
        });

        // Фильтры операций
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentFilter = btn.dataset.filter;
                this.loadTransactions();
            });
        });

        // Поиск
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchTransactions(e.target.value);
        });

        // Экспорт
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        // Закрытие модального окна по клику вне его
        document.getElementById('transactionModal').addEventListener('click', (e) => {
            if (e.target.id === 'transactionModal') {
                this.closeModal();
            }
        });
    }

    switchSection(section) {
        // Обновляем навигацию
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Скрываем все секции
        document.querySelectorAll('.content-section').forEach(sec => {
            sec.style.display = 'none';
        });

        // Показываем нужную секцию
        if (section === 'dashboard') {
            this.showSection('dashboard');
            this.updateDashboard();
        } else {
            this.showSection(section);
            if (section === 'analytics') {
                setTimeout(() => this.renderCharts(), 100);
            }
        }

        this.currentSection = section;
    }

    showSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            section.style.display = 'block';
        }
    }

    openModal() {
        document.getElementById('transactionModal').classList.add('active');
    }

    closeModal() {
        document.getElementById('transactionModal').classList.remove('active');
        document.getElementById('transactionForm').reset();
        this.setCurrentDate();
        // Сбрасываем тип на доход
        document.querySelectorAll('.type-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('.type-btn.income').classList.add('active');
        document.getElementById('type').value = 'income';
    }

    setCurrentDate() {
        const now = new Date();
        const localDateTime = now.toISOString().slice(0, 16);
        document.getElementById('date').value = localDateTime;
    }

    addTransaction() {
        const description = document.getElementById('description').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value;
        const date = document.getElementById('date').value;

        if (!description || !amount || !type || !category || !date) {
            this.showNotification('Заполните все поля', 'error');
            return;
        }

        const transaction = {
            id: Date.now(),
            description,
            amount: type === 'income' ? amount : -amount,
            type,
            category,
            date: new Date(date).toISOString(),
            timestamp: new Date(date).getTime()
        };

        this.transactions.push(transaction);
        this.saveTransactions();
        this.loadTransactions();
        this.updateDashboard();
        this.closeModal();

        this.showNotification('Операция успешно добавлена!', 'success');
    }

    deleteTransaction(id) {
        if (confirm('Вы уверены, что хотите удалить эту операцию?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveTransactions();
            this.loadTransactions();
            this.updateDashboard();
            this.showNotification('Операция удалена', 'warning');
        }
    }

    loadTransactions() {
        const container = document.getElementById('transactionsList');
        if (!container) return;

        container.innerHTML = '';

        let filteredTransactions = this.transactions;

        if (this.currentFilter === 'income') {
            filteredTransactions = this.transactions.filter(t => t.type === 'income');
        } else if (this.currentFilter === 'expense') {
            filteredTransactions = this.transactions.filter(t => t.type === 'expense');
        }

        // Сортировка по дате (новые сверху)
        filteredTransactions.sort((a, b) => b.timestamp - a.timestamp);

        if (filteredTransactions.length === 0) {
            container.innerHTML = `
                <div class="transaction-row" style="grid-template-columns: 1fr; text-align: center; color: var(--gray); padding: 40px;">
                    Нет операций для отображения
                </div>
            `;
            return;
        }

        filteredTransactions.forEach(transaction => {
            const row = document.createElement('div');
            row.className = 'transaction-row';
            
            const amountClass = transaction.type === 'income' ? 'income' : 'expense';
            const amountSign = transaction.type === 'income' ? '+' : '-';
            const amount = Math.abs(transaction.amount).toFixed(2);
            
            const date = new Date(transaction.date).toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            row.innerHTML = `
                <div class="transaction-desc">
                    <div class="transaction-title">${this.escapeHtml(transaction.description)}</div>
                    <div class="transaction-meta">ID: ${transaction.id}</div>
                </div>
                <div class="transaction-category">${this.getCategoryName(transaction.category)}</div>
                <div class="transaction-date">${date}</div>
                <div class="transaction-amount ${amountClass}">${amountSign}${amount} ₽</div>
                <button class="action-btn" onclick="app.deleteTransaction(${transaction.id})" title="Удалить">
                    <i class='bx bx-trash'></i>
                </button>
            `;

            container.appendChild(row);
        });
    }

    searchTransactions(query) {
        const searchTerm = query.toLowerCase();
        const rows = document.querySelectorAll('.transaction-row');
        
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? 'grid' : 'none';
        });
    }

    updateDashboard() {
        const totalBalance = this.transactions.reduce((sum, t) => sum + t.amount, 0);
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);

        // Обновляем элементы если они существуют
        const balanceElement = document.getElementById('totalBalance');
        const incomeElement = document.getElementById('totalIncome');
        const expenseElement = document.getElementById('totalExpense');
        const transactionsElement = document.getElementById('totalTransactions');

        if (balanceElement) balanceElement.textContent = `${totalBalance.toFixed(2)} ₽`;
        if (incomeElement) incomeElement.textContent = `${totalIncome.toFixed(2)} ₽`;
        if (expenseElement) expenseElement.textContent = `${totalExpense.toFixed(2)} ₽`;
        if (transactionsElement) transactionsElement.textContent = this.transactions.length;

        // Обновляем тренд баланса
        const trendElement = document.querySelector('.stat-trend');
        if (trendElement) {
            if (totalBalance >= 0) {
                trendElement.className = 'stat-trend positive';
                trendElement.innerHTML = '<i class=\'bx bx-up-arrow-alt\'></i>';
            } else {
                trendElement.className = 'stat-trend negative';
                trendElement.innerHTML = '<i class=\'bx bx-down-arrow-alt\'></i>';
            }
        }
    }

    renderCharts() {
        this.renderCategoryChart();
        this.renderMonthlyChart();
    }

    renderCategoryChart() {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;

        // Очищаем предыдущий график
        if (this.charts.category) {
            this.charts.category.destroy();
        }

        const categoryData = this.calculateCategoryData();
        
        if (Object.keys(categoryData).length === 0) {
            ctx.innerHTML = '<p style="padding: 20px; text-align: center; color: var(--gray);">Добавьте операции для построения графиков</p>';
            return;
        }

        ctx.innerHTML = '<canvas></canvas>';
        const canvas = ctx.querySelector('canvas');

        this.charts.category = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: Object.keys(categoryData),
                datasets: [{
                    data: Object.values(categoryData),
                    backgroundColor: [
                        '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
                        '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#64748b'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#f8fafc',
                            font: {
                                size: 11
                            }
                        }
                    }
                }
            }
        });
    }

    renderMonthlyChart() {
        const ctx = document.getElementById('monthlyChart');
        if (!ctx) return;

        if (this.charts.monthly) {
            this.charts.monthly.destroy();
        }

        const monthlyData = this.calculateMonthlyData();
        
        if (Object.keys(monthlyData).length === 0) {
            ctx.innerHTML = '<p style="padding: 20px; text-align: center; color: var(--gray);">Добавьте операции для построения графиков</p>';
            return;
        }

        ctx.innerHTML = '<canvas></canvas>';
        const canvas = ctx.querySelector('canvas');

        const months = Object.keys(monthlyData);
        const incomeData = months.map(month => monthlyData[month].income);
        const expenseData = months.map(month => monthlyData[month].expense);

        this.charts.monthly = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'Доходы',
                        data: incomeData,
                        backgroundColor: '#10b981',
                        borderColor: '#10b981',
                        borderWidth: 0
                    },
                    {
                        label: 'Расходы',
                        data: expenseData,
                        backgroundColor: '#ef4444',
                        borderColor: '#ef4444',
                        borderWidth: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)'
                        },
                        ticks: {
                            color: '#f8fafc'
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)'
                        },
                        ticks: {
                            color: '#f8fafc'
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: '#f8fafc'
                        }
                    }
                }
            }
        });
    }

    calculateCategoryData() {
        const data = {};
        this.transactions.forEach(transaction => {
            const categoryName = this.getCategoryName(transaction.category);
            const amount = Math.abs(transaction.amount);
            
            if (!data[categoryName]) {
                data[categoryName] = 0;
            }
            data[categoryName] += amount;
        });
        return data;
    }

    calculateMonthlyData() {
        const data = {};
        this.transactions.forEach(transaction => {
            const date = new Date(transaction.date);
            const monthKey = date.toLocaleDateString('ru-RU', { year: 'numeric', month: 'short' });
            
            if (!data[monthKey]) {
                data[monthKey] = { income: 0, expense: 0 };
            }
            
            if (transaction.type === 'income') {
                data[monthKey].income += transaction.amount;
            } else {
                data[monthKey].expense += Math.abs(transaction.amount);
            }
        });
        return data;
    }

    getCategoryName(category) {
        const categories = {
            'salary': 'Зарплата',
            'freelance': 'Фриланс',
            'investment': 'Инвестиции',
            'other_income': 'Другой доход',
            'food': 'Еда',
            'transport': 'Транспорт',
            'entertainment': 'Развлечения',
            'utilities': 'Коммунальные',
            'health': 'Здоровье',
            'other_expense': 'Другие расходы'
        };
        return categories[category] || category;
    }

    exportData() {
        const data = JSON.stringify(this.transactions, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quantum-finance-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('Данные экспортированы', 'success');
    }

    showNotification(message, type = 'success') {
        // Удаляем существующие уведомления
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        // Показываем уведомление
        setTimeout(() => notification.classList.add('show'), 100);

        // Скрываем через 3 секунды
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    saveTransactions() {
        localStorage.setItem('quantum-transactions', JSON.stringify(this.transactions));
    }
}

// Инициализация приложения когда DOM загружен
document.addEventListener('DOMContentLoaded', () => {
    window.app = new QuantumFinance();
});

// Добавляем обработчик ошибок
window.addEventListener('error', (e) => {
    console.error('Application error:', e.error);
});