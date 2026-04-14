import {
  loadCompanies, registerCompany, registerUser, login,
  getProducts, addProductAPI, updateProductAPI, deleteProductAPI,
  getUsers, addUserAPI, deleteUserAPI,
  getAllUsers, updateUserAPI, updateUserRole
} from './api.js';

import { setupPasswordField } from './passwordUI.js';


import {
  showScreen, showMessage, setProfileInfo,
  toggleProfileDropdown, closeAllProfileDropdowns,
  openModal, closeModal, updateStats,
  renderProductsTable, renderUsersTable
} from './ui.js';

let currentUser = null;
let editingProduct = null;

/* =================================
   TERMOS DE USO (MODAL)
================================= */
const termsModal = document.getElementById('termsModal');
const showTermsCompany = document.getElementById('showTermsCompany');
const showTermsUser = document.getElementById('showTermsUser');
const closeTermsModalBtn = document.getElementById('closeTermsModalBtn');
const acceptTermsBtn = document.getElementById('acceptTermsBtn');
const acceptTermsCompany = document.getElementById('acceptTermsCompany');
const acceptTermsUser = document.getElementById('acceptTermsUser');

let currentTermsCheckbox = null;

// Abrir modal de termos - Cadastro de Empresa
showTermsCompany?.addEventListener('click', (e) => {
  e.preventDefault();
  currentTermsCheckbox = acceptTermsCompany;
  termsModal.style.display = 'flex';
  termsModal.setAttribute('aria-hidden', 'false');
});

// Abrir modal de termos - Cadastro de Usuário
showTermsUser?.addEventListener('click', (e) => {
  e.preventDefault();
  currentTermsCheckbox = acceptTermsUser;
  termsModal.style.display = 'flex';
  termsModal.setAttribute('aria-hidden', 'false');
});

// Fechar modal de termos
closeTermsModalBtn?.addEventListener('click', () => {
  termsModal.style.display = 'none';
  termsModal.setAttribute('aria-hidden', 'true');
  currentTermsCheckbox = null;
});

// Aceitar termos e marcar checkbox
acceptTermsBtn?.addEventListener('click', () => {
  if (currentTermsCheckbox) currentTermsCheckbox.checked = true;
  termsModal.style.display = 'none';
  termsModal.setAttribute('aria-hidden', 'true');
  currentTermsCheckbox = null;
});

// Fechar modal ao clicar fora
termsModal?.addEventListener('click', (e) => {
  if (e.target === termsModal) {
    termsModal.style.display = 'none';
    termsModal.setAttribute('aria-hidden', 'true');
    currentTermsCheckbox = null;
  }
});

/* =================================
   INICIALIZAÇÃO
================================= */
document.addEventListener('DOMContentLoaded', async () => {
  wireNavigation();
  wireAdminNavigation();
  wireDevPanelNavigation();
  wireProfileDropdowns();
  wireGlobalClickCloseDropdown();
  wireModalEscAndBackdrop();

  await updateCompanies();

  // 🧩 Ativa os campos de senha interativos
  setupPasswordField('userPassword');     // Cadastro público
  setupPasswordField('newUserPassword');  // Cadastro interno (painel)
  setupPasswordField('loginPassword', { showStrength: false });    // Tela de login

  const saved = localStorage.getItem('currentUser');
  if (saved) {
    currentUser = JSON.parse(saved);
    // Se era DEV e estava em contexto de empresa, volta pra esse contexto
    if (currentUser.role === 'dev' && currentUser.tempDevAccess) {
      await loadDashboard();
      showScreen('dashboardScreen');
      toggleDevReturnUI(true);
    } else if (currentUser.role === 'dev') {
      await loadDevPanel();
    } else {
      await loadDashboard();
      showScreen('dashboardScreen');
    }
  } else {
    showScreen('loginScreen');
  }

  wireForms();
  wireTablesDelegation();
});

/* =================================
   NAVEGAÇÃO
================================= */
function wireNavigation() {
  // Login → cadastros
  document.getElementById('linkRegisterCompany')?.addEventListener('click', e => {
    e.preventDefault(); 
    showScreen('registerCompanyScreen');
  });
  document.getElementById('linkRegisterUser')?.addEventListener('click', e => {
    e.preventDefault(); 
    showScreen('registerUserScreen');
  });

  // Voltar para login
  document.getElementById('backToLoginFromCompany')?.addEventListener('click', () => showScreen('loginScreen'));
  document.getElementById('backToLoginFromUser')?.addEventListener('click', () => showScreen('loginScreen'));

  // Dashboard → Tela de usuários da empresa
  document.getElementById('btnUsersScreen')?.addEventListener('click', async () => {
    if (!verifySession()) return;
    await loadUsersScreen();
    showScreen('usersScreen');
  });

  // Users → Dashboard
  document.getElementById('backToDashboard')?.addEventListener('click', async () => {
    if (!verifySession()) return;
    await loadDashboard();
    showScreen('dashboardScreen');
  });

  // Logout (dos menus)
  document.getElementById('logoutBtn')?.addEventListener('click', logout);
  document.getElementById('logoutBtnUsers')?.addEventListener('click', logout);
  document.getElementById('logoutBtnDev')?.addEventListener('click', logout);
}

/* =================================
   NAVEGAÇÃO - ADMIN (empresa)
================================= */
function wireAdminNavigation() {
  // Abrir painel admin (empresa)
  document.getElementById('btnAdminScreen')?.addEventListener('click', async () => {
    if (!verifySession()) return;
    if (!isAdminOrDev()) {
      showMessage('Acesso negado. Apenas administradores podem acessar o painel.', 'error');
      return;
    }
    await loadAdminScreen();
    showScreen('adminScreen');
  });

  // Voltar ao dashboard
  document.getElementById('backToDashboardFromAdmin')?.addEventListener('click', async () => {
    if (!verifySession()) return;
    await loadDashboard();
    showScreen('dashboardScreen');
  });
}

/* =================================
   NAVEGAÇÃO - DEV (global)
================================= */
function wireDevPanelNavigation() {
  // Aba Empresas
  document.getElementById('tabCompanies')?.addEventListener('click', () => {
    toggleDevTabs('companies');
  });

  // Aba Usuários (globais)
  document.getElementById('tabUsers')?.addEventListener('click', async () => {
    toggleDevTabs('users');
    await loadAllUsers();
  });

  // Botão de sair do Painel Dev
  document.getElementById('exitDevPanelBtn')?.addEventListener('click', () => {
    const modal = document.getElementById('devLogoutModal');
    if (modal) {
      openModal('devLogoutModal');
    } else {
      const ok = confirm('Deseja realmente sair do Painel de Desenvolvedores?');
      if (ok) logout();
    }
  });

  // Botões do modal de saída
  document.getElementById('confirmDevLogoutBtn')?.addEventListener('click', () => {
    closeModal('devLogoutModal');
    logout();
  });
  document.getElementById('cancelDevLogoutBtn')?.addEventListener('click', () => {
    closeModal('devLogoutModal');
  });
  document.getElementById('closeDevLogoutModalBtn')?.addEventListener('click', () => {
    closeModal('devLogoutModal');
  });

  // Botão "Voltar ao Painel de Desenvolvedores"
  document.getElementById('backToDevPanelBtn')?.addEventListener('click', async () => {
    if (!verifySession()) return;
    if (currentUser.role !== 'dev') return;
    delete currentUser.tempDevAccess;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    await loadDevPanel();
    showScreen('devPanelScreen');
    toggleDevReturnUI(false);
  });
}

/* =================================
   DROPDOWN PERFIL / MODAIS
================================= */
function wireProfileDropdowns() {
  // Dashboard
  document.getElementById('profileBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleProfileDropdown('dashboard');
  });
  
  // Users Screen
  document.getElementById('profileBtnUsers')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleProfileDropdown('users');
  });

  // Dev Panel
  document.getElementById('profileBtnDev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleProfileDropdown('dev');
  });
}

function wireGlobalClickCloseDropdown() {
  document.addEventListener('click', (e) => {
    const isInside = e.target.closest?.('.profile-section');
    if (!isInside) closeAllProfileDropdowns();
  });
}

function wireModalEscAndBackdrop() {
  // Fechar modal AddUser clicando fora
  const addUserModal = document.getElementById('addUserModal');
  addUserModal?.addEventListener('click', (e) => {
    if (e.target === addUserModal) closeModal('addUserModal');
  });

  // Fechar modal DevLogout clicando fora
  const devLogoutModal = document.getElementById('devLogoutModal');
  devLogoutModal?.addEventListener('click', (e) => {
    if (e.target === devLogoutModal) closeModal('devLogoutModal');
  });

  // ESC fecha modais
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    
    const addUserEl = document.getElementById('addUserModal');
    if (addUserEl && addUserEl.style.display === 'flex') closeModal('addUserModal');

    const devLogoutEl = document.getElementById('devLogoutModal');
    if (devLogoutEl && devLogoutEl.style.display === 'flex') closeModal('devLogoutModal');

    const termsEl = document.getElementById('termsModal');
    if (termsEl && termsEl.style.display === 'flex') {
      termsEl.style.display = 'none';
      termsEl.setAttribute('aria-hidden', 'true');
      currentTermsCheckbox = null;
    }
  });
}

/* =================================
   FORMULÁRIOS
================================= */
function wireForms() {
  // LOGIN
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    const loginCard = document.querySelector('.login-card');
    btn.classList.add('loading');

    const loginData = {
      companyId: document.getElementById('loginCompany').value,
      userName: document.getElementById('loginUser').value.trim(),
      password: document.getElementById('loginPassword').value
    };

    if (!loginData.companyId || !loginData.userName || !loginData.password) {
      showMessage('Todos os campos são obrigatórios', 'error');
      shake(loginCard);
      btn.classList.remove('loading');
      return;
    }

    const result = await login(loginData);
    btn.classList.remove('loading');

    if (result.success) {
      currentUser = result.user;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));

      if (currentUser.role === 'dev') {
        await loadDevPanel();
        showScreen('devPanelScreen');
      } else {
        await loadDashboard();
        showScreen('dashboardScreen');
      }

      showMessage('Login realizado com sucesso!');
    } else {
      showMessage(result.error || 'Usuário ou senha incorretos', 'error');
      shake(loginCard);
    }
  });

  // CADASTRO EMPRESA
  document.getElementById('companyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('companyName').value.trim();
    const termsAccepted = document.getElementById('acceptTermsCompany').checked;
    
    if (!name) return showMessage('Nome da empresa é obrigatório', 'error');
    if (!termsAccepted) return showMessage('Você precisa aceitar os termos de uso', 'error');

    const result = await registerCompany(name);
    if (result.success) {
      showMessage('Empresa cadastrada com sucesso!');
      await updateCompanies();
      document.getElementById('companyForm').reset();
      showScreen('loginScreen');
    } else {
      showMessage(result.error || 'Erro ao cadastrar empresa', 'error');
    }
  });

  // CADASTRO USUÁRIO (público)
  document.getElementById('userForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userData = {
      name: document.getElementById('userName').value.trim(),
      password: document.getElementById('userPassword').value,
      companyId: document.getElementById('userCompany').value
    };
    const termsAccepted = document.getElementById('acceptTermsUser').checked;
    
    if (!userData.name || !userData.password || !userData.companyId) {
      showMessage('Todos os campos são obrigatórios', 'error');
      return;
    }
    if (!termsAccepted) {
      showMessage('Você precisa aceitar os termos de uso', 'error');
      return;
    }
    if (userData.password.length < 6) {
      showMessage('A senha deve ter no mínimo 6 caracteres', 'error');
      return;
    }

    const result = await registerUser(userData);
    if (result.success) {
      showMessage('Usuário cadastrado!');
      document.getElementById('userForm').reset();
      showScreen('loginScreen');
    } else {
      showMessage(result.error || 'Erro ao cadastrar usuário', 'error');
    }
  });

  // PRODUTO (add/editar)
  document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!verifySession()) return;

    const data = {
      name: document.getElementById('productName').value.trim(),
      lot: document.getElementById('productLot').value.trim(),
      quantity: parseInt(document.getElementById('productQuantity').value),
      price: parseFloat(document.getElementById('productPrice').value),
      expiry: document.getElementById('productExpiry').value
    };

    if (!data.name || !data.lot || !data.quantity || !data.price || !data.expiry) {
      showMessage('Todos os campos são obrigatórios', 'error');
      return;
    }
    if (data.quantity <= 0 || data.price <= 0) {
      showMessage('Quantidade e valor devem ser maiores que zero', 'error');
      return;
    }

    let ok = false;
    if (editingProduct) {
      ok = await handleUpdateProduct(editingProduct, data);
      if (ok) cancelEdit();
    } else {
      ok = await handleAddProduct(data);
    }

    if (ok) {
      e.target.reset();
      if (verifySession()) await loadDashboard();
    }
  });

  // Cancelar edição de produto
  document.getElementById('cancelEditBtn')?.addEventListener('click', cancelEdit);

  // Modal "Adicionar Usuário" (in-company)
  document.getElementById('addUserForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!verifySession()) return;
    if (!isAdminOrDev()) {
      showMessage('Acesso negado. Apenas administradores podem adicionar usuários.', 'error');
      return;
    }
    const userData = {
      name: document.getElementById('newUserName').value.trim(),
      password: document.getElementById('newUserPassword').value,
      role: document.getElementById('newUserRole').value,
      companyId: currentUser.companyId
    };
    if (!userData.name || !userData.password || !userData.role) {
      showMessage('Todos os campos são obrigatórios', 'error');
      return;
    }
    if (userData.password.length < 6) {
      showMessage('A senha deve ter pelo menos 6 caracteres', 'error');
      return;
    }
    const res = await addUserAPI(userData);
    if (res.success) {
      showMessage('Usuário adicionado com sucesso!');
      document.getElementById('addUserForm').reset();
      closeModal('addUserModal');
      await loadUsersScreen();
    } else {
      showMessage(res.error || 'Erro ao adicionar usuário', 'error');
    }
  });

  // Abertura/fechamento do modal AddUser
  document.getElementById('openAddUserModal')?.addEventListener('click', () => {
    if (!verifySession()) return;
    if (!isAdminOrDev()) {
      showMessage('Acesso negado. Apenas administradores podem adicionar usuários.', 'error');
      return;
    }
    openModal('addUserModal');
  });
  document.getElementById('cancelAddUserBtn')?.addEventListener('click', () => closeModal('addUserModal'));
  document.getElementById('closeAddUserModalBtn')?.addEventListener('click', () => closeModal('addUserModal'));
}

/* =================================
   DELEGAÇÃO NAS TABELAS
================================= */
function wireTablesDelegation() {
  // Produtos
  document.getElementById('productsTable')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = parseInt(btn.dataset.id);
    if (action === 'edit-product') {
      await editProduct(id);
    } else if (action === 'delete-product') {
      await deleteProduct(id);
    }
  });

  // Usuários (da empresa): excluir
  document.getElementById('usersTable')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="delete-user"]');
    if (!btn) return;
    if (!verifySession()) return;

    const userId = parseInt(btn.dataset.userId);
    if (currentUser && currentUser.id === userId) {
      showMessage('Você não pode excluir sua própria conta', 'error');
      return;
    }
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return;

    const res = await deleteUserAPI(userId);
    if (res.success) {
      showMessage('Usuário removido com sucesso!');
      await loadUsersScreen();
    } else {
      showMessage(res.error || 'Erro ao remover usuário', 'error');
    }
  });
}

/* =================================
   DASHBOARD / USERS (empresa)
================================= */
async function loadDashboard() {
  if (!verifySession()) return;

  setProfileInfo(currentUser, 'dashboard');
  const products = await getProducts(currentUser.companyId);
  updateStats(products);
  renderProductsTable(products);

  // Mostra/esconde botão "Voltar ao Painel Dev" no dashboard
  toggleDevReturnUI(!!currentUser?.tempDevAccess);
}

async function loadUsersScreen() {
  if (!verifySession()) return;
  setProfileInfo(currentUser, 'users');

  const adminActions = document.getElementById('adminActions');
  if (adminActions) adminActions.style.display = isAdminOrDev() ? 'block' : 'none';

  const users = await getUsers(currentUser.companyId);
  renderUsersTable(users, currentUser);
}

/* =================================
   PRODUTOS - Ações
================================= */
async function handleAddProduct(data) {
  const result = await addProductAPI({ ...data, companyId: currentUser.companyId });
  if (result.success) {
    showMessage('Produto adicionado com sucesso!');
    return true;
  }
  showMessage(result.error || 'Erro ao adicionar produto', 'error');
  return false;
}

async function handleUpdateProduct(productId, data) {
  const result = await updateProductAPI(productId, data);
  if (result.success) {
    showMessage('Produto atualizado com sucesso!');
    return true;
  }
  showMessage(result.error || 'Erro ao atualizar produto', 'error');
  return false;
}

async function editProduct(productId) {
  if (!verifySession()) return;
  const list = await getProducts(currentUser.companyId);
  const p = list.find(x => x.id === productId);
  if (!p) return showMessage('Produto não encontrado', 'error');

  editingProduct = productId;
  setInput('productName', p.name);
  setInput('productLot', p.lot);
  setInput('productQuantity', p.quantity);
  setInput('productPrice', p.price);
  setInput('productExpiry', p.expiry);

  document.getElementById('productSubmitBtn').textContent = 'Atualizar Produto';
  document.getElementById('cancelEditBtn').style.display = 'inline-block';
  document.getElementById('productForm')?.scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
  editingProduct = null;
  document.getElementById('productForm')?.reset();
  document.getElementById('productSubmitBtn').textContent = 'Adicionar Produto';
  document.getElementById('cancelEditBtn').style.display = 'none';
}

async function deleteProduct(productId) {
  if (!verifySession()) return;
  if (!confirm('Tem certeza que deseja excluir este produto?')) return;
  const res = await deleteProductAPI(productId);
  if (res.success) {
    showMessage('Produto excluído com sucesso!');
    await loadDashboard();
  } else {
    showMessage(res.error || 'Erro ao excluir produto', 'error');
  }
}

/* =================================
   EMPRESAS / SESSÃO
================================= */
async function updateCompanies() {
  try {
    const companies = await loadCompanies();
    const selects = ['loginCompany', 'userCompany']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    for (const select of selects) {
      select.innerHTML = '<option value="">Selecione uma empresa</option>';
      companies.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        select.appendChild(opt);
      });
    }
  } catch (err) {
    console.error(err);
    showMessage('Erro ao carregar empresas', 'error');
  }
}

function logout() {
  currentUser = null;
  editingProduct = null;
  localStorage.removeItem('currentUser');
  document.getElementById('loginForm')?.reset();
  showScreen('loginScreen');
  showMessage('Sessão encerrada.');
}

/* =================================
   HELPERS
================================= */
function verifySession() {
  if (!currentUser) {
    showMessage('Sessão expirada. Faça login novamente.', 'error');
    showScreen('loginScreen');
    return false;
  }
  return true;
}

function isAdminOrDev() {
  return currentUser && (currentUser.role === 'admin' || currentUser.role === 'dev');
}

function setInput(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function shake(el) {
  if (!el) return;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 500);
}

/* =================================
   ADMIN SCREEN (empresa)
================================= */
async function loadAdminScreen() {
  if (!verifySession() || !isAdminOrDev()) return;

  const users = await getUsers(currentUser.companyId);
  const tableBody = document.querySelector('#adminUsersTable tbody');
  if (!tableBody) return;

  tableBody.innerHTML = '';

  users.forEach(u => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.role}</td>
      <td>${u.banned ? '🚫 Banido' : '✅ Ativo'}</td>
      <td class="action-buttons">
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${u.id}" aria-label="Excluir usuário ${u.name}">Excluir</button>
        ${u.banned
          ? `<button class="btn btn-sm btn-success" data-action="unban" data-id="${u.id}" aria-label="Desbanir usuário ${u.name}">Desbanir</button>`
          : `<button class="btn btn-sm btn-warning" data-action="ban" data-id="${u.id}" aria-label="Banir usuário ${u.name}">Banir</button>`}
      </td>
    `;
    tableBody.appendChild(row);
  });

  // Delegação de ações
  tableBody.onclick = async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = parseInt(btn.dataset.id);

    if (action === 'delete') {
      if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
      const res = await deleteUserAPI(id);
      showMessage(res.success ? 'Usuário excluído com sucesso' : (res.error || 'Erro ao excluir'), res.success ? 'success' : 'error');
      await loadAdminScreen();
    } else if (action === 'ban') {
      await banUser(id, true);
    } else if (action === 'unban') {
      await banUser(id, false);
    }
  };
}

async function banUser(userId, ban) {
  const res = await updateUserAPI(userId, { banned: ban });
  if (res.success) {
    showMessage(ban ? 'Usuário banido com sucesso.' : 'Usuário desbanido.', 'success');
    await loadAdminScreen();
  } else {
    showMessage(res.error || 'Erro ao alterar status do usuário.', 'error');
  }
}

/* =================================
   PAINEL DE DESENVOLVEDORES (global)
================================= */
async function loadDevPanel() {
  if (!verifySession() || currentUser.role !== 'dev') return;

  // Define perfil no painel dev
  setProfileInfo(currentUser, 'dev');

  showScreen('devPanelScreen');
  showMessage('Bem-vindo ao Painel de Desenvolvedores PharmaStock 👑');

  // Começa na aba Empresas
  toggleDevTabs('companies');

  // Carrega tabela de empresas
  const tableBody = document.querySelector('#devCompaniesTable tbody');
  if (!tableBody) return;

  tableBody.innerHTML = '<tr><td colspan="3">Carregando empresas...</td></tr>';

  try {
    const companies = await loadCompanies();
    if (!companies.length) {
      tableBody.innerHTML = '<tr><td colspan="3">Nenhuma empresa cadastrada.</td></tr>';
      return;
    }

    tableBody.innerHTML = '';
    companies.forEach(c => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${c.id}</td>
        <td>${c.name}</td>
        <td>
          <button class="btn btn-sm" data-action="enter" data-id="${c.id}" aria-label="Entrar na empresa ${c.name}">Entrar</button>
        </td>
      `;
      tableBody.appendChild(row);
    });

    tableBody.onclick = async (e) => {
      const btn = e.target.closest('button[data-action="enter"]');
      if (!btn) return;
      const companyId = parseInt(btn.dataset.id);
      await enterCompanyAsDev(companyId);
    };
  } catch (err) {
    console.error(err);
    tableBody.innerHTML = '<tr><td colspan="3">Erro ao carregar empresas.</td></tr>';
  }
}

function toggleDevTabs(which) {
  const tabCompaniesBtn = document.getElementById('tabCompanies');
  const tabUsersBtn = document.getElementById('tabUsers');
  const companiesTab = document.getElementById('companiesTab');
  const usersTab = document.getElementById('usersTab');

  if (which === 'companies') {
    tabCompaniesBtn?.classList.add('active');
    tabUsersBtn?.classList.remove('active');
    companiesTab?.classList.add('active');
    usersTab?.classList.remove('active');
  } else {
    tabUsersBtn?.classList.add('active');
    tabCompaniesBtn?.classList.remove('active');
    usersTab?.classList.add('active');
    companiesTab?.classList.remove('active');
  }
}

/* ============ Usuários globais (Dev) ============ */
async function loadAllUsers() {
  if (!verifySession() || currentUser.role !== 'dev') return;

  const tbody = document.querySelector('#devUsersTable tbody');
  const searchInput = document.getElementById('searchUserInput');
  
  if (!tbody) return;
  
  tbody.innerHTML = '<tr><td colspan="6">Carregando usuários...</td></tr>';

  try {
    const users = await getAllUsers();
    renderGlobalUsers(users);

    // Filtro
    const onInput = () => {
      const term = (searchInput?.value || '').toLowerCase();
      const filtered = users.filter(u =>
        u.name?.toLowerCase().includes(term) ||
        u.role?.toLowerCase().includes(term) ||
        (u.companyName || '').toLowerCase().includes(term)
      );
      renderGlobalUsers(filtered);
    };

    // Evita múltiplos handlers duplicados
    if (searchInput) searchInput.oninput = onInput;
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="6">Erro ao carregar usuários.</td></tr>';
  }
}

function renderGlobalUsers(users) {
  const tbody = document.querySelector('#devUsersTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (!users.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum usuário encontrado.</td></tr>';
    return;
  }

  users.forEach(u => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.role}</td>
      <td>${u.companyName || '-'}</td>
      <td>${u.status || 'inativo'}</td>
      <td class="action-buttons">
        <button class="btn btn-sm btn-warning" data-action="promote" data-id="${u.id}" aria-label="Tornar ${u.name} desenvolvedor">Tornar Dev</button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${u.id}" aria-label="Excluir usuário ${u.name}">Excluir</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  tbody.onclick = async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const id = parseInt(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === 'promote') {
      await promoteUserToDev(id);
    } else if (action === 'delete') {
      if (!confirm('Excluir este usuário?')) return;
      const res = await deleteUserAPI(id);
      showMessage(res.success ? 'Usuário excluído' : (res.error || 'Erro ao excluir'), res.success ? 'success' : 'error');
      await loadAllUsers();
    }
  };
}

async function promoteUserToDev(userId) {
  const confirmPromote = confirm('Deseja promover este usuário a DEV?');
  if (!confirmPromote) return;

  try {
    const res = await updateUserRole(userId, 'dev');
    if (res.success) {
      showMessage('Usuário promovido a DEV com sucesso 👑', 'success');
      await loadAllUsers();
    } else {
      showMessage(res.error || 'Erro ao promover usuário.', 'error');
    }
  } catch (err) {
    console.error(err);
    showMessage('Erro ao promover usuário.', 'error');
  }
}

/* ============ Entrar em empresa como Dev ============ */
async function enterCompanyAsDev(companyId) {
  if (!verifySession()) return;
  if (currentUser.role !== 'dev') return;

  const companies = await loadCompanies();
  const company = companies.find(c => c.id === companyId);
  if (!company) return showMessage('Empresa não encontrada.', 'error');

  // Contexto temporário
  currentUser.companyId = company.id;
  currentUser.companyName = company.name;
  currentUser.tempDevAccess = true; // habilita botão "Voltar ao Painel Dev"
  localStorage.setItem('currentUser', JSON.stringify(currentUser));

  showMessage(`Gerenciando empresa: ${company.name}`);
  await loadDashboard();
  showScreen('dashboardScreen');
  toggleDevReturnUI(true);
}

/* =================================
   UI AUXILIAR
================================= */
function toggleDevReturnUI(show) {
  // Mostra/esconde botão "Voltar ao Painel de Desenvolvedores" se existir
  const btn = document.getElementById('backToDevPanelBtn');
  if (btn) btn.style.display = show ? 'inline-flex' : 'none';
}