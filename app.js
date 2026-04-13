const DEFAULT_CATEGORIES = {
    'Food & Drinks': 500,
    'Transport': 200,
    'Shopping': 300,
    'Entertainment': 200,
    'Bills': 1000,
    'Other': 200
};

let currentUser = null;

let state = {
    expenses: [],
    income: 0,
    initialBalance: 0,
    categoryBudgets: {...DEFAULT_CATEGORIES},
    goals: [],
    onboarded: false,
    currentSection: 'dashboard'
};

function getStorageKey(key) {
    return `z_finance_${currentUser}_${key}`;
}

function loadUserData(username) {
    currentUser = username.trim().toLowerCase();
    
    // Update UI sidebar
    document.getElementById('sidebar-username').innerText = currentUser.charAt(0).toUpperCase() + currentUser.slice(1);
    document.getElementById('sidebar-avatar').innerText = currentUser.charAt(0).toUpperCase();

    // Load state
    state.expenses = JSON.parse(localStorage.getItem(getStorageKey('expenses'))) || [];
    state.income = parseFloat(localStorage.getItem(getStorageKey('income'))) || 0;
    state.initialBalance = parseFloat(localStorage.getItem(getStorageKey('initial_balance'))) || 0;
    state.categoryBudgets = JSON.parse(localStorage.getItem(getStorageKey('category_budgets'))) || {...DEFAULT_CATEGORIES};
    state.goals = JSON.parse(localStorage.getItem(getStorageKey('goals'))) || [];
    state.onboarded = localStorage.getItem(getStorageKey('onboarded')) === 'true';

    // Hide Auth Overlay
    document.getElementById('auth-overlay').classList.remove('active');

    // Handle Onboarding Flow
    if (!state.onboarded) {
        document.getElementById('onboarding-overlay').classList.add('active');
        if (state.income) document.getElementById('ob-income').value = state.income;
    } else {
        document.getElementById('onboarding-overlay').classList.remove('active');
        updateDashboard();
        initChart();
    }
}

function handleLogout() {
    currentUser = null;
    document.getElementById('auth-overlay').classList.add('active');
    document.getElementById('auth-username').value = '';
    
    state = {
        expenses: [],
        income: 0,
        initialBalance: 0,
        categoryBudgets: {...DEFAULT_CATEGORIES},
        goals: [],
        onboarded: false,
        currentSection: 'dashboard'
    };
    
    switchSection('dashboard');
}

// Authentication Forms
document.getElementById('auth-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const uname = document.getElementById('auth-username').value;
    if(uname) {
        loadUserData(uname);
    }
});

document.getElementById('logout-btn')?.addEventListener('click', handleLogout);



function getCurrentMonthExpenses() {
    const now = new Date();
    return state.expenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
    });
}

// Initialize Chart
let expenseChart;

function initChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    const categories = ['Food & Drinks', 'Entertainment', 'Shopping', 'Transport', 'Bills', 'Other'];
    const currentMonthExpenses = getCurrentMonthExpenses();
    const data = categories.map(cat => {
        return currentMonthExpenses
            .filter(exp => exp.category === cat)
            .reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    });

    if (expenseChart) expenseChart.destroy();

    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#00f2fe', '#ff007a', '#7000ff', '#00ff7f', '#ffea00', '#f472b6'
                ],
                hoverBackgroundColor: [
                    '#22d3ee', '#f43f5e', '#8b5cf6', '#34d399', '#fbbf24', '#fbcfe8'
                ],
                borderWidth: 2,
                borderColor: 'rgba(5, 5, 7, 0.5)',
                hoverOffset: 25
            }]
        },
        options: {
            cutout: '75%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#94a3b8',
                        font: { family: 'Outfit', size: 11, weight: '600' },
                        padding: 25,
                        usePointStyle: true
                    }
                }
            },
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    });
}

// Navigation Logic
document.querySelectorAll('.nav-links li').forEach(li => {
    li.addEventListener('click', () => {
        const section = li.getAttribute('data-section');
        switchSection(section);
    });
});

function switchSection(sectionId) {
    // Update State
    state.currentSection = sectionId;
    
    // UI Updates
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
    document.querySelector(`[data-section="${sectionId}"]`).classList.add('active');
    
    // Update Title & Subtitle
    const content = {
        'dashboard': {
            title: 'Finance Dashboard',
            subtitle: 'Track your wealth, spending breakdown, and budget health at a glance.'
        },
        'expenses': {
            title: 'Expense Entry',
            subtitle: 'Log every expense with notes to track your habits. We warn you if you overspend!'
        },
        'ai-advisor': {
            title: 'AI Smart Advisor',
            subtitle: 'Chat with your personal spending bestie for smart tips and savings advice.'
        },
        'goals': {
            title: 'Goal Planner',
            subtitle: 'Set saving goals and let us generate a customized plan to help you reach them faster.'
        },
        'wallet': {
            title: 'Budget Setup',
            subtitle: 'Manage your monthly salary, total money, and individual category limits.'
        }
    };

    document.getElementById('section-title').innerText = content[sectionId].title;
    document.getElementById('section-subtitle').innerText = content[sectionId].subtitle;

    if (sectionId === 'goals') {
        renderGoals();
    }

    if (sectionId === 'wallet') {
        document.getElementById('wallet-total').value = state.initialBalance;
        document.getElementById('wallet-income').value = state.income;
        renderCategoryInputs();
    }

    if (sectionId === 'dashboard') {
        updateDashboard();
        initChart();
    }
}

function renderCategoryInputs() {
    const container = document.getElementById('category-inputs');
    const categories = Object.keys(state.categoryBudgets);
    container.innerHTML = categories.map(cat => `
        <div class="input-group">
            <label>${cat} (₹)</label>
            <input type="number" class="cat-budget-input" data-cat="${cat}" value="${state.categoryBudgets[cat]}" step="0.01" required>
        </div>
    `).join('');
}

// Data Handling

function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    if (!obj) return;
    
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const value = progress * (end - start) + start;
        obj.innerText = `₹${value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

function renderTransactions() {
    const list = document.getElementById('transaction-list');
    const currentMonthExpensesList = getCurrentMonthExpenses();
    if (currentMonthExpensesList.length === 0) {
        list.innerHTML = `<p class="empty-msg">No transactions yet this month. Start spending! (Not too much tho 😉)</p>`;
        return;
    }

    list.innerHTML = currentMonthExpensesList.map(exp => ({ ...exp, originalIndex: state.expenses.indexOf(exp) })).reverse().map(exp => {
        const isHighValue = parseFloat(exp.amount) >= 100;
        return `
            <div class="transaction-item ${isHighValue ? 'high-value' : ''}">
                <div class="t-info">
                    <div class="t-icon">
                        ${getCategoryIcon(exp.category)}
                    </div>
                    <div class="t-details">
                        <h4>${exp.description}</h4>
                        <p>${exp.category} • ${new Date(exp.date).toLocaleDateString()}</p>
                        ${exp.note ? `<p class="t-note">"${exp.note}"</p>` : ''}
                    </div>
                </div>
                <div class="t-actions">
                    <div class="t-amount">-₹${parseFloat(exp.amount).toFixed(2)}</div>
                    <button class="delete-exp-btn" onclick="deleteExpense(${exp.originalIndex})" title="Remove Expense">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    setTimeout(() => {
        if (window.lucide) {
            lucide.createIcons();
        }
    }, 0);
}

// Ensure the deleteExpense function is globally accessible
window.deleteExpense = function(index) {
    if (confirm('Are you sure you want to delete this expense?')) {
        state.expenses.splice(index, 1);
        localStorage.setItem(getStorageKey('expenses'), JSON.stringify(state.expenses));
        showNotification('Expense deleted! 🗑️');
        updateDashboard();
        initChart();
    }
};

function getCategoryIcon(cat) {
    const icons = {
        'Food & Drinks': '🍔',
        'Entertainment': '🎮',
        'Shopping': '🛍️',
        'Transport': '🚗',
        'Bills': '🧾',
        'Other': '✨'
    };
    return icons[cat] || '💰';
}

// Form Handling
let pendingExpense = null;

document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('exp-amount').value);
    const desc = document.getElementById('exp-desc').value;
    const category = document.getElementById('exp-category').value;
    const note = document.getElementById('exp-note').value;

    const newExpense = {
        amount,
        description: desc,
        category,
        note,
        date: new Date().toISOString()
    };

    // Budget Check
    const currentMonthExpenses = getCurrentMonthExpenses();
    const budget = state.categoryBudgets[category];
    const spent = currentMonthExpenses
        .filter(e => e.category === category)
        .reduce((sum, e) => sum + parseFloat(e.amount), 0);

    if (spent + amount > budget) {
        pendingExpense = newExpense;
        const warningModal = document.getElementById('warning-modal');
        document.getElementById('warning-msg').innerText = `Warning: This expense of ₹${amount} will put you over your ₹${budget} ${category} budget. Total spent will reach ₹${(spent + amount).toFixed(2)}.`;
        warningModal.classList.add('active');
        return;
    }

    saveExpense(newExpense);
    e.target.reset();
});

document.getElementById('confirm-expense').addEventListener('click', () => {
    if (pendingExpense) {
        saveExpense(pendingExpense);
        pendingExpense = null;
        document.getElementById('warning-modal').classList.remove('active');
        document.getElementById('expense-form').reset();
    }
});

document.getElementById('cancel-expense').addEventListener('click', () => {
    pendingExpense = null;
    document.getElementById('warning-modal').classList.remove('active');
});

function saveExpense(expense) {
    state.expenses.push(expense);
    localStorage.setItem(getStorageKey('expenses'), JSON.stringify(state.expenses));
    
    // AI Nudge logic
    const moneyAvailable = (state.initialBalance + state.income) - getCurrentMonthExpenses().reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const totalTargetThisMonth = state.goals.reduce((sum, g) => sum + g.monthly, 0);
    
    let nudgeMsg = 'Expense added! 💸';
    if (state.goals.length > 0) {
        if (moneyAvailable < totalTargetThisMonth && moneyAvailable + expense.amount >= totalTargetThisMonth) {
            const firstGoal = state.goals[0];
            nudgeMsg = `Alert: This expense delayed your "${firstGoal.name}" goal! 🚨 You're now short on your monthly target.`;
        } else if (moneyAvailable <= 0 && (moneyAvailable + expense.amount) > 0) {
            nudgeMsg = `Alert: You've completely run out of your savings budget. Goal timelines are paused! 🚨`;
        }
    }
    showNotification(nudgeMsg);

    switchSection('dashboard');
}

// AI Advisor Logic
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendChat = document.getElementById('send-chat');

sendChat.addEventListener('click', handleChat);
chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') handleChat(); });

// --- NEW AI ADVISOR LOGIC ---

// PASTE YOUR GOOGLE GEMINI API KEY HERE
const GEMINI_API_KEY = 'AIzaSyD3SM9gdNFYYdUYnqXBGSHs8P8NCwWV4qU'; 

async function handleChat() {
    const text = chatInput.value.trim();
    if (!text) return;

    // User Message
    appendMessage('user', text);
    chatInput.value = '';

    // Simulate AI Thinking
    const aiMsgId = appendMessage('ai', 'Thinking... 👾', true);
    
    // Call the real Gemini AI API
    const response = await fetchRealAIResponse(text);
    updateAIMessage(aiMsgId, response);
}

function appendMessage(role, text, isThinking = false) {
    // FIX: Combine Date.now() with a random string so IDs never clash
    const id = Date.now().toString() + '-' + Math.random().toString(36).substring(2, 9);
    
    const div = document.createElement('div');
    div.className = `message ${role}`;
    div.id = `msg-${id}`;
    
    div.innerHTML = `<div class="msg-bubble">${text}</div>`;
    
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    return id;
}

function updateAIMessage(id, text) {
    const msg = document.getElementById(`msg-${id}`);
    if (msg) {
        msg.querySelector('.msg-bubble').innerHTML = text; // allow bolding/simple formatting
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

async function fetchRealAIResponse(userInput) {
    // 1. Check if user put in the API key
    if (GEMINI_API_KEY === 'AIzaSyD3SM9gdNFYYdUYnqXBGSHs8P8NCwWV4qU') {
        return "Oops! You forgot to paste your Gemini API key in the app.js file! 🛑";
    }

    // 2. Gather the user's live financial context to make the AI smart
    const currentMonthExpensesList = getCurrentMonthExpenses();
    const totalSpent = currentMonthExpensesList.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const balance = state.initialBalance - totalSpent;
    
    // Get over-budget categories
    const overBudgetCats = Object.keys(state.categoryBudgets).filter(cat => {
        const spent = currentMonthExpensesList.filter(e => e.category === cat).reduce((s, e) => s + parseFloat(e.amount), 0);
        return spent > state.categoryBudgets[cat];
    });

    // Format goals
    const goalsContext = state.goals.length > 0 
        ? state.goals.map(g => `Saving for ${g.name}: ₹${g.saved} saved out of ₹${g.target}`).join(' | ') 
        : "No active goals.";

    // 3. Build the prompt. We tell the AI who it is and what the user's data is.
    const systemPrompt = `
    You are the 'Z-Finance Smart Advisor', a helpful, polite, smart and intelligent which helps user with there problems considering their all financial parameters. 
    Keep your answers concise (1-3 sentences max). Use emojis. keep you tone friendly like you are the users friend , use little gen z tone, stay helpful,stay polite and respectfull). 
    Do not use complex markdown, just plain text and emojis. 
    
    Here is the user's LIVE financial data for this month. Use this to give them highly personalized advice:
    - Monthly Income: ₹${state.income}
    - Total Wallet Balance (Budget): ₹${state.initialBalance}
    - Total Spent This Month: ₹${totalSpent}
    - Remaining Balance: ₹${balance}
    - Categories OVER budget: ${overBudgetCats.length > 0 ? overBudgetCats.join(', ') : 'None! Slaying.'}
    - Active Savings Goals: ${goalsContext}
    
    User asks: "${userInput}"
    `;

    // 4. Make the network request to Gemini
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: systemPrompt }] }]
            })
        });

        const data = await response.json();
        
        // Check if we got a valid response
        if (data.candidates && data.candidates.length > 0) {
            // Replace basic markdown bolding with HTML bolding so it renders nicely in your bubble
            let rawText = data.candidates[0].content.parts[0].text;
            return rawText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        } else {
            console.error("API Error Data:", data);
            return "My AI brain just short-circuited. Try asking that again! 😵‍💫";
        }

    } catch (error) {
        console.error("Fetch Error:", error);
        return "Uh oh, I couldn't connect to the internet. Check your wifi, bestie! 📡";
    }
}
// Goal Planner Logic
document.getElementById('calc-goal').addEventListener('click', () => {
    const name = document.getElementById('goal-name').value;
    const target = parseFloat(document.getElementById('goal-target').value);
    const monthly = parseFloat(document.getElementById('goal-monthly').value);
    const savedEl = document.getElementById('goal-saved');
    const initialSaved = savedEl ? parseFloat(savedEl.value) || 0 : 0;

    if (!name || isNaN(target) || isNaN(monthly)) {
        showNotification('Please fill in all goal fields! 🛑');
        return;
    }

    const newGoal = {
        name,
        target,
        monthly,
        saved: initialSaved,
        id: Date.now(),
        date: new Date().toISOString()
    };

    state.goals.push(newGoal);
    localStorage.setItem(getStorageKey('goals'), JSON.stringify(state.goals));
    
    showNotification('Goal locked in! 🎯');
    renderGoals();
    
    const planOutput = document.getElementById('goal-plan-output');
    const planText = document.getElementById('goal-plan-text');
    if (planOutput && planText) {
        const monthsRemaining = monthly > 0 ? Math.ceil(Math.max(0, target - initialSaved) / monthly) : '∞';
        planText.innerText = `To reach ₹${target.toLocaleString()}, save ₹${monthly.toLocaleString()}/mo. At your current rate, you'll hit your goal in ${monthsRemaining} months! 🚀`;
        planOutput.style.display = 'block';
    }
    
    // Reset inputs
    document.getElementById('goal-name').value = '';
    document.getElementById('goal-target').value = '';
    document.getElementById('goal-monthly').value = '';
    if (savedEl) savedEl.value = '';
});

function generateGoalCheckIn() {
    const totalTargetThisMonth = state.goals.reduce((sum, g) => sum + g.monthly, 0);
    const currentMonthExpensesList = getCurrentMonthExpenses();
    const totalSpent = currentMonthExpensesList.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const moneyAvailable = (state.initialBalance + state.income) - totalSpent;
    
    if (moneyAvailable >= totalTargetThisMonth && moneyAvailable > 0) {
        return { status: 'status-ahead', badge: "Ahead", msg: "You're doing amazing, sweetie! 💅 You have enough funds to meet all your goal contributions this month." };
    } else if (moneyAvailable > 0) {
        return { status: 'status-ontrack', badge: "On Track", msg: `Oof, it's getting tight. 😬 You need ₹${totalTargetThisMonth} for your goals, but only have ₹${moneyAvailable.toFixed(2)} available.` };
    } else {
        return { status: 'status-delayed', badge: "Delayed", msg: "Warning: You're in your flop era for savings this month. 🚨 You've overspent your available balance and won't be able to contribute to your goals unless you find some extra cash!" };
    }
}

window.updateSimulator = (id, newMonthly, target, saved) => {
    document.getElementById(`sim-val-${id}`).innerText = `₹${newMonthly} / mo`;
    const months = Math.ceil(Math.max(0, target - saved) / newMonthly);
    document.getElementById(`sim-res-${id}`).innerText = `Takes ${months} months`;
};

function renderGoals() {
    const list = document.getElementById('active-goals-list');
    const aiSummaryCard = document.getElementById('ai-goal-summary-card');
    const aiSummaryText = document.getElementById('ai-goal-summary-text');

    if (state.goals.length === 0) {
        list.innerHTML = `<p class="empty-msg">No active goals. Set one to start your wealth journey!</p>`;
        if(aiSummaryCard) aiSummaryCard.style.display = 'none';
        return;
    }

    if(aiSummaryCard) {
        aiSummaryCard.style.display = 'block';
        const checkin = generateGoalCheckIn();
        const badge = document.getElementById('ai-goal-status');
        if(badge) {
            badge.className = `status-badge ${checkin.status}`;
            badge.innerText = checkin.badge;
        }
        aiSummaryText.innerHTML = checkin.msg;
    }

    list.innerHTML = state.goals.map(goal => {
        const currentMonthExpensesList = getCurrentMonthExpenses();
        const totalSpent = currentMonthExpensesList.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
        const totalOtherGoalsMonthly = state.goals.filter(g => g.id !== goal.id).reduce((sum, g) => sum + g.monthly, 0);
        const maxAvailableForThisGoal = Math.max(0, (state.initialBalance + state.income) - totalSpent - totalOtherGoalsMonthly);
        
        const effectiveMonthly = Math.min(goal.monthly, maxAvailableForThisGoal);
        
        let monthsRemaining;
        if (effectiveMonthly <= 0) {
            monthsRemaining = "∞";
        } else {
            monthsRemaining = Math.ceil(Math.max(0, goal.target - goal.saved) / effectiveMonthly);
        }

        const percent = Math.min((goal.saved / goal.target) * 100, 100);
        
        return `
            <div class="goal-item-card glass">
                <div class="goal-header">
                    <h4>${goal.name}</h4>
                    <span class="goal-months">${monthsRemaining} months left</span>
                </div>
                <div class="goal-stats">
                    <span id="goal-stat-${goal.id}">₹${goal.saved.toLocaleString()} saved</span>
                    <span>Target: ₹${goal.target.toLocaleString()}</span>
                </div>
                
                <div class="goal-timeline">
                    <div class="timeline-track">
                        <div class="timeline-progress animate-progress" style="width: ${percent}%"></div>
                    </div>
                    <div class="timeline-markers">
                        <span>Start</span>
                        <span>Now</span>
                        <span>Goal Hit</span>
                    </div>
                </div>

                <div class="goal-simulator">
                    <label>
                        <span>What if I save more?</span>
                        <span class="sim-label-val" id="sim-val-${goal.id}">₹${goal.monthly} / mo</span>
                    </label>
                    <input type="range" 
                           min="10" 
                           max="${Math.max(goal.target, goal.monthly * 2, 100)}" 
                           step="10" 
                           value="${goal.monthly}" 
                           oninput="updateSimulator(${goal.id}, this.value, ${goal.target}, ${goal.saved})">
                    <div class="sim-result" id="sim-res-${goal.id}">
                        Takes ${Math.ceil(Math.max(0, goal.target - goal.saved) / goal.monthly)} months
                    </div>
                </div>

                <div class="goal-footer">
                    <button class="btn-small" onclick="contributeToGoal(${goal.id})">Add ₹100</button>
                    <button class="btn-small secondary" onclick="removeGoal(${goal.id})">Remove</button>
                </div>
            </div>
        `;
    }).join('');

    // Trigger count up animations after DOM updates
    setTimeout(() => {
        state.goals.forEach(g => {
            animateValue(`goal-stat-${g.id}`, 0, g.saved, 1000);
        });
    }, 50);
}

window.contributeToGoal = (id) => {
    const goal = state.goals.find(g => g.id === id);
    if (goal) {
        goal.saved += 100;
        localStorage.setItem(getStorageKey('goals'), JSON.stringify(state.goals));
        renderGoals();
        updateDashboard();
        showNotification(`+₹100 to ${goal.name}! 💰`);
    }
};

window.removeGoal = (id) => {
    state.goals = state.goals.filter(g => g.id !== id);
    localStorage.setItem(getStorageKey('goals'), JSON.stringify(state.goals));
    renderGoals();
};

// Wallet Handling
document.getElementById('wallet-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const total = parseFloat(document.getElementById('wallet-total').value);
    const income = parseFloat(document.getElementById('wallet-income').value);

    state.initialBalance = total;
    state.income = income;
    
    // Save categories
    const catInputs = document.querySelectorAll('.cat-budget-input');
    catInputs.forEach(input => {
        state.categoryBudgets[input.getAttribute('data-cat')] = parseFloat(input.value);
    });

    localStorage.setItem(getStorageKey('initial_balance'), total);
    localStorage.setItem(getStorageKey('income'), income);
    localStorage.setItem(getStorageKey('category_budgets'), JSON.stringify(state.categoryBudgets));
    
    showNotification('Configuration saved! 💎');
    switchSection('dashboard');
});

// Utils
function showNotification(msg) {
    const n = document.getElementById('notification');
    n.innerText = msg;
    n.classList.add('show');
    setTimeout(() => n.classList.remove('show'), 3000);
}

// Initial Boot
window.onload = () => {
    document.getElementById('auth-overlay').classList.add('active');
    
    // Background Glow Tracking
    const glow = document.getElementById('bg-glow');
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX;
        const y = e.clientY;
        glow.style.transform = `translate(${x}px, ${y}px)`;
    });

    // Initialize Lucide
    lucide.createIcons();
};

// Onboarding Handler
document.getElementById('onboarding-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const income = parseFloat(document.getElementById('ob-income').value);

    state.income = income;
    state.onboarded = true;

    localStorage.setItem(getStorageKey('income'), income);
    localStorage.setItem(getStorageKey('onboarded'), 'true');

    document.getElementById('onboarding-overlay').classList.remove('active');
    showNotification('Welcome aboard! 🚀');
    updateDashboard();
    initChart();
});

function updateDashboard() {
    const currentMonthExpenses = getCurrentMonthExpenses();
    const totalSpent = currentMonthExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const totalSaved = state.goals.reduce((sum, g) => sum + g.saved, 0);
    const balance = (state.initialBalance + state.income) - totalSpent - totalSaved;

    animateValue('net-balance', 0, balance, 1000);
    animateValue('spent-val', 0, totalSpent, 1000);
    animateValue('saved-val', 0, totalSaved, 1000);
    
    // Toggle Goals visibility
    const goalsRow = document.getElementById('goals-stat-row');
    if (goalsRow) {
        goalsRow.style.display = state.goals.length > 0 ? 'flex' : 'none';
    }
    
    const totalCategoryBudget = Object.values(state.categoryBudgets).reduce((sum, val) => sum + parseFloat(val), 0);
    document.getElementById('budget-val').innerText = `₹${totalCategoryBudget.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})}`;
    
    // Overall Progress
    const percent = totalCategoryBudget > 0 ? (totalSpent / totalCategoryBudget) * 100 : 0;
    const barWidth = Math.min(percent, 100);
    const progress = document.getElementById('budget-progress');
    progress.style.width = `${barWidth}%`;
    
    if (percent > 100) {
        progress.style.background = 'linear-gradient(to right, #ff007a, #ff4d4d)';
        document.getElementById('spent-val').classList.add('warning-text');
    } else {
        progress.style.background = 'linear-gradient(to right, var(--accent-primary), var(--accent-secondary))';
        document.getElementById('spent-val').classList.remove('warning-text');
    }

    document.getElementById('progress-desc').innerText = `${percent.toFixed(1)}% of monthly budget used`;

    renderCategoryProgress();
    renderTransactions();
}

function renderCategoryProgress() {
    const container = document.querySelector('.stats-container');
    let list = container.querySelector('.category-progress-list');
    
    if (!list) {
        list = document.createElement('div');
        list.className = 'category-progress-list';
        container.appendChild(list);
    }

    const categories = Object.keys(state.categoryBudgets);
    const currentMonthExpenses = getCurrentMonthExpenses();
    list.innerHTML = categories.map(cat => {
        const budget = state.categoryBudgets[cat];
        const spent = currentMonthExpenses
            .filter(e => e.category === cat)
            .reduce((sum, e) => sum + parseFloat(e.amount), 0);
        const percent = Math.min((spent / budget) * 100, 100);
        const isOver = spent > budget;

        return `
            <div class="cat-row">
                <div class="cat-info">
                    <span class="cat-name">${cat}</span>
                    <span class="cat-stats ${isOver ? 'warning-text' : ''}">₹${spent.toFixed(0)} / ₹${budget}</span>
                </div>
                <div class="progress-bar-container" style="height: 4px; background: rgba(255,255,255,0.03)">
                    <div class="progress-bar" style="width: ${percent}%; background: ${isOver ? 'var(--accent-secondary)' : 'var(--accent-primary)'}"></div>
                </div>
            </div>
        `;
    }).join('');
}
