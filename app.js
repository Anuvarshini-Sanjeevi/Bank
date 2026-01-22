const users = {
  'RA': {
    pin: '1234',
    name: 'R. A.',
    balance: 25430,
    accountNumber: 'XXXX-1234-5678',
    ifsc: 'FAMB0000123',
    accountType: 'Savings',
    notifications: 3,
    transactions: [
      { date: '2026-01-22 11:30', type: 'Salary Credit', fromTo: 'Employer ABC', amount: 25000, balance: 25430 },
      { date: '2026-01-22 10:45', type: 'Purchase', fromTo: 'Amazon India', amount: -750, balance: 430 },
      { date: '2026-01-21 16:20', type: 'Transfer', fromTo: 'JD', amount: -320, balance: 1180 },
      { date: '2026-01-20 09:15', type: 'ATM Withdrawal', fromTo: 'ATM-00123', amount: -2000, balance: 1500 },
      { date: '2026-01-19 14:30', type: 'Transfer', fromTo: 'SK', amount: 5000, balance: 3500 }
    ]
  }
};

let currentUser = null;

// DOM
const loginPage = document.getElementById('loginPage');
const appContainer = document.getElementById('appContainer');
const loginForm = document.getElementById('loginForm');
const loginCard = document.getElementById('loginCard');
const loginError = document.getElementById('loginError');

const logoutBtn = document.getElementById('logoutBtn');
const menuToggle = document.getElementById('menuToggle');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

const navItems = document.querySelectorAll('.nav-item[data-page]');
const pages = document.querySelectorAll('.page');

const pageTitle = document.getElementById('pageTitle');
const currentUserEl = document.getElementById('currentUser');
const balanceEl = document.getElementById('balance');
const notifBadge = document.getElementById('notifBadge');

const transTableBody = document.getElementById('transTableBody');
const recentActivity = document.getElementById('recentActivity');

const transferForm = document.getElementById('transferForm');
const cancelTransferBtn = document.getElementById('cancelTransferBtn');

const dateFilter = document.getElementById('dateFilter');
const exportBtn = document.getElementById('exportBtn');

const profileNameHeading = document.getElementById('profileNameHeading');
const profileAcc = document.getElementById('profileAcc');
const profileIfsc = document.getElementById('profileIfsc');
const profileType = document.getElementById('profileType');

const loanApplyBtns = document.querySelectorAll('.loanApplyBtn');
const changePinBtn = document.getElementById('changePinBtn');
const enable2faBtn = document.getElementById('enable2faBtn');

// helpers
function formatINR(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

function formatDate(str) {
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function closeSidebar() {
  sidebar.classList.remove('active');
  sidebarOverlay.classList.add('hidden');
}

function showToast(message) {
  const t = document.createElement('div');
  t.className = 'toast success';
  t.textContent = message;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => t.classList.remove('show'), 2600);
  setTimeout(() => t.remove(), 3000);
}

function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 500);
}

// page control
function showPage(pageName) {
  pages.forEach(p => p.classList.remove('active'));
  const target = document.getElementById(pageName);
  if (target) target.classList.add('active');

  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.page === pageName);
  });

  const titles = {
    dashboard: 'Dashboard',
    transfer: 'Transfer Money',
    loans: 'Loans',
    transactions: 'Transactions',
    profile: 'Profile'
  };

  pageTitle.textContent = titles[pageName] || 'Fam Bank';
  closeSidebar();
}

window.showPage = showPage;

// render
function renderTransactions() {
  if (!currentUser) return;
  const user = users[currentUser];

  const max = dateFilter?.value === 'all'
    ? user.transactions.length
    : Math.min(user.transactions.length, Number(dateFilter.value || 7));

  const list = user.transactions.slice(0, max);

  transTableBody.innerHTML = '';
  list.forEach(t => {
    const tr = document.createElement('tr');
    const pos = t.amount > 0;
    tr.innerHTML = `
      <td>${formatDate(t.date)}</td>
      <td>${t.type}</td>
      <td>${t.fromTo || '-'}</td>
      <td style="font-weight:900; color:${pos ? '#16a34a' : '#ef4444'};">
        ${pos ? '+' : '-'}${formatINR(Math.abs(t.amount))}
      </td>
      <td style="font-weight:900; color:#0b1220;">${formatINR(t.balance)}</td>
    `;
    transTableBody.appendChild(tr);
  });
}

function renderRecentActivity() {
  if (!currentUser) return;
  const user = users[currentUser];
  const list = user.transactions.slice(0, 2);

  recentActivity.innerHTML = '';
  list.forEach(t => {
    const pos = t.amount > 0;
    const item = document.createElement('div');
    item.className = 'activity-item';
    item.innerHTML = `
      <div class="activity-icon ${pos ? 'green' : 'red'}">
        <i class="fas ${pos ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
      </div>
      <div class="activity-details">
        <div class="activity-title">${t.type}</div>
        <div class="activity-time">${formatDate(t.date)}</div>
      </div>
      <div class="activity-amount ${pos ? 'green' : 'red'}">
        ${pos ? '+' : '-'}${formatINR(Math.abs(t.amount))}
      </div>
    `;
    recentActivity.appendChild(item);
  });
}

function renderUser() {
  if (!currentUser) return;
  const user = users[currentUser];

  currentUserEl.textContent = user.name;
  balanceEl.textContent = formatINR(user.balance);

  notifBadge.textContent = String(user.notifications || 0);
  notifBadge.style.display = (user.notifications || 0) > 0 ? 'flex' : 'none';

  profileNameHeading.textContent = user.name;
  profileAcc.textContent = user.accountNumber;
  profileIfsc.textContent = user.ifsc;
  profileType.textContent = user.accountType || 'Savings';

  renderTransactions();
  renderRecentActivity();
}

// login / logout
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.toUpperCase().trim();
  const pin = document.getElementById('pin').value.trim();

  if (users[username] && users[username].pin === pin) {
    currentUser = username;

    // IMPORTANT: remove login from layout (no blank screen)
    loginPage.classList.remove('active');     // now login container becomes display:none (CSS fix)
    appContainer.classList.remove('hidden');

    renderUser();
    showPage('dashboard');

    loginError.textContent = '';
    loginForm.reset();
    window.scrollTo(0, 0);
  } else {
    loginError.textContent = '❌ Invalid credentials';
    shake(loginCard);
  }
});

logoutBtn.addEventListener('click', (e) => {
  e.preventDefault();
  currentUser = null;

  appContainer.classList.add('hidden');
  loginPage.classList.add('active');  // becomes display:flex again

  loginForm.reset();
  loginError.textContent = '';
  closeSidebar();
  window.scrollTo(0, 0);
});

// sidebar controls
menuToggle.addEventListener('click', () => {
  sidebar.classList.add('active');
  sidebarOverlay.classList.remove('hidden');
});

sidebarToggle.addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);

// nav
navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    showPage(item.dataset.page);
  });
});

// transfer demo
transferForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const toU = document.getElementById('toUsername').value.toUpperCase().trim();
  const amt = Number(document.getElementById('amount').value);

  if (!toU || !amt) return;

  showToast(`✅ ${formatINR(amt)} sent to ${toU} (Demo)`);
  transferForm.reset();
  showPage('dashboard');
});

cancelTransferBtn?.addEventListener('click', () => {
  transferForm?.reset();
  showPage('dashboard');
});

// loans demo
loanApplyBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    showToast('📄 Loan application submitted (Demo)');
  });
});

// profile demo buttons
changePinBtn?.addEventListener('click', () => showToast('🔒 Change PIN (Demo)'));
enable2faBtn?.addEventListener('click', () => showToast('✅ 2FA Enabled (Demo)'));

// filter + export demo
dateFilter?.addEventListener('change', () => renderTransactions());
exportBtn?.addEventListener('click', () => showToast('📥 Exported CSV (Demo)'));

// ESC closes sidebar
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSidebar();
});
