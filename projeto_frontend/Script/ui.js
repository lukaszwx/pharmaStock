// Script/ui.js

// ============================
// UI BÁSICA / NAVEGAÇÃO
// ============================
export function showScreen(screenId) {
  const allScreens = document.querySelectorAll('.screen');

  allScreens.forEach(s => {
    s.classList.remove('active');
    s.style.opacity = '0';
  });

  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    setTimeout(() => { target.style.opacity = '1'; }, 50); // transição suave
  }
}

export function showMessage(message, type = 'success') {
  // Cria container de notificações se não existir
  let container = document.getElementById('notificationContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'notificationContainer';
    container.className = 'notification-container';
    document.body.appendChild(container);
  }

  // Cria a notificação
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  
  // Ícone baseado no tipo
  const icon = type === 'success' ? '✅' 
             : type === 'error' ? '❌' 
             : type === 'info' ? 'ℹ️' 
             : '⚠️';
  
  notification.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 20px;">${icon}</span>
      <span style="flex: 1;">${message}</span>
    </div>
  `;

  container.appendChild(notification);

  // Remove após 4 segundos com animação
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

// ============================
// PERFIL / CABEÇALHO
// ============================
export function setProfileInfo(user, context = 'dashboard') {
  const name = user?.name || 'Usuário';
  const company = user?.companyName || 'Empresa';
  const initial = name.charAt(0).toUpperCase();

  if (context === 'dashboard') {
    setText('currentCompanyName', company);
    setText('dropdownUserName', name);
    setText('dropdownCompanyName', company);
    setText('userInitial', initial);
  } else if (context === 'users') {
    setText('currentCompanyNameUsers', company);
    setText('dropdownUserNameUsers', name);
    setText('dropdownCompanyNameUsers', company);
    setText('userInitialUsers', initial);
  } else if (context === 'dev') {
    setText('dropdownUserNameDev', name);
    setText('dropdownCompanyNameDev', 'Desenvolvedor');
    setText('userInitialDev', initial);
  }
}

export function toggleProfileDropdown(which = 'dashboard') {
  let id = 'profileDropdown';
  
  if (which === 'users') {
    id = 'profileDropdownUsers';
  } else if (which === 'dev') {
    id = 'profileDropdownDev';
  }
  
  const dd = document.getElementById(id);
  if (dd) {
    const isActive = dd.classList.contains('active');
    
    // Fecha todos os dropdowns
    closeAllProfileDropdowns();
    
    // Abre o selecionado (toggle)
    if (!isActive) {
      dd.classList.add('active');
      dd.setAttribute('aria-hidden', 'false');
      dd.style.zIndex = '10000';
    }
  }
}

export function closeAllProfileDropdowns() {
  document.querySelectorAll('.profile-dropdown').forEach(dd => {
    dd.classList.remove('active');
    dd.setAttribute('aria-hidden', 'true');
  });
}

// ============================
// MODAL
// ============================
export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  
  el.style.display = 'flex';
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  
  // Foca no primeiro input ou botão do modal
  setTimeout(() => {
    const focusable = el.querySelector('input, button, select, textarea');
    if (focusable) focusable.focus();
  }, 100);
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  
  el.style.display = 'none';
  el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = 'auto';
  
  // Reseta formulário se houver
  const form = el.querySelector('form');
  if (form) form.reset();
}

// ============================
// LOADING OVERLAY
// ============================
export function showLoading(message = 'Carregando...') {
  let overlay = document.getElementById('loadingOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'loadingOverlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="spinner"></div>
      <p>${message}</p>
    `;
    document.body.appendChild(overlay);
  }
  overlay.style.display = 'flex';
}

export function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.style.display = 'none';
  }
}

// ============================
// ESTATÍSTICAS / TABELAS
// ============================
export function updateStats(products) {
  const today = new Date();
  const in30 = new Date(today);
  in30.setDate(today.getDate() + 30);

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + (p.quantity * p.price), 0);
  const expired = products.filter(p => new Date(p.expiry) < today).length;
  const expiringSoon = products.filter(p => {
    const d = new Date(p.expiry);
    return d >= today && d <= in30;
  }).length;

  setText('totalProducts', totalProducts);
  setText('totalValue', totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  setText('expiredCount', expired);
  setText('expiringSoonCount', expiringSoon);
}

export function renderProductsTable(products) {
  const div = document.getElementById('productsTable');
  if (!div) return;

  if (!products || products.length === 0) {
    div.innerHTML = `
      <div class="empty-state" style="text-align:center;padding:40px;color:#718096;">
        <i class="fas fa-box-open" style="font-size:48px;margin-bottom:15px;opacity:0.5;"></i>
        <p style="font-size:18px;font-weight:500;margin-bottom:10px;">Nenhum produto cadastrado</p>
        <small style="font-size:14px;">Adicione produtos usando o formulário acima</small>
      </div>
    `;
    return;
  }

  const today = new Date();
  const in30 = new Date(); 
  in30.setDate(today.getDate() + 30);

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Nome</th>
          <th>Lote</th>
          <th>Qtd</th>
          <th>Valor Unit.</th>
          <th>Vencimento</th>
          <th>Valor Total</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
  `;

  for (const p of products) {
    const expiry = new Date(p.expiry);
    const isExpired = expiry < today;
    const isSoon = !isExpired && expiry <= in30;
    const total = p.quantity * p.price;

    // Estilo da linha baseado na validade
    let rowStyle = '';
    let statusBadge = '';
    
    if (isExpired) {
      rowStyle = 'background-color: #fed7d7;';
      statusBadge = '<span style="color:#e53e3e;font-weight:500;">⚠️ Vencido</span>';
    } else if (isSoon) {
      rowStyle = 'background-color: #fef5e7;';
      statusBadge = '<span style="color:#dd6b20;font-weight:500;">⏰ Vence em breve</span>';
    }

    html += `
      <tr style="${rowStyle}">
        <td>
          <strong>${p.name}</strong>
          ${statusBadge ? `<br><small>${statusBadge}</small>` : ''}
        </td>
        <td>${p.lot}</td>
        <td><span style="font-weight:500;">${p.quantity}</span></td>
        <td>${p.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
        <td>${expiry.toLocaleDateString('pt-BR')}</td>
        <td><strong>${total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></td>
        <td class="action-buttons">
          <button 
            class="btn btn-sm btn-success" 
            data-action="edit-product" 
            data-id="${p.id}"
            aria-label="Editar produto ${p.name}"
            title="Editar produto">
            <i class="fas fa-edit"></i> Editar
          </button>
          <button 
            class="btn btn-sm btn-danger" 
            data-action="delete-product" 
            data-id="${p.id}"
            aria-label="Excluir produto ${p.name}"
            title="Excluir produto">
            <i class="fas fa-trash"></i> Excluir
          </button>
        </td>
      </tr>
    `;
  }

  html += '</tbody></table>';
  div.innerHTML = html;
}

export function renderUsersTable(users, currentUser) {
  const target = document.getElementById('usersTable');
  if (!target) return;

  if (!users || users.length === 0) {
    target.innerHTML = `
      <div class="empty-state" style="text-align:center;padding:40px;color:#718096;">
        <i class="fas fa-users" style="font-size:48px;margin-bottom:15px;opacity:0.5;"></i>
        <p style="font-size:18px;font-weight:500;margin-bottom:10px;">Nenhum usuário encontrado</p>
        <small style="font-size:14px;">Adicione usuários usando o botão acima</small>
      </div>
    `;
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Usuário</th>
          <th>Cargo</th>
          <th>Status</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
  `;

  for (const user of users) {
    const isSelf = currentUser && user.id === currentUser.id;
    const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U';

    // Define cor do cargo
    let roleColor = '#667eea';
    let roleIcon = 'fa-user';
    
    if (user.role === 'admin') {
      roleColor = '#e53e3e';
      roleIcon = 'fa-user-shield';
    } else if (user.role === 'gerente') {
      roleColor = '#dd6b20';
      roleIcon = 'fa-user-tie';
    } else if (user.role === 'colaborador') {
      roleColor = '#38a169';
      roleIcon = 'fa-user';
    }

    html += `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:40px;height:40px;border-radius:50%;
                        background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);
                        display:flex;align-items:center;justify-content:center;
                        color:#fff;font-weight:bold;font-size:16px;
                        box-shadow:0 2px 8px rgba(102,126,234,0.3);">
              ${initial}
            </div>
            <div>
              <div style="font-weight:600;font-size:15px;color:#4a5568;">${user.name || 'Nome não definido'}</div>
              ${isSelf ? '<small style="color:#667eea;font-weight:500;"><i class="fas fa-check-circle"></i> Você</small>' : ''}
            </div>
          </div>
        </td>
        <td>
          <span style="display:inline-flex;align-items:center;gap:6px;
                       padding:6px 12px;border-radius:20px;font-size:13px;
                       font-weight:500;background-color:${roleColor}20;color:${roleColor};">
            <i class="fas ${roleIcon}"></i>
            ${user.role || 'Admin'}
          </span>
        </td>
        <td>
          <span style="display:inline-flex;align-items:center;gap:5px;
                       padding:6px 12px;border-radius:20px;font-size:12px;
                       font-weight:500;background:#f0fff4;color:#22543d;">
            <i class="fas fa-circle" style="font-size:8px;"></i> Ativo
          </span>
        </td>
        <td class="action-buttons">
          <button 
            class="btn btn-danger btn-sm"
            data-action="delete-user"
            data-user-id="${user.id}"
            ${isSelf ? 'disabled style="opacity:.5;cursor:not-allowed;"' : ''}
            title="${isSelf ? 'Você não pode excluir sua própria conta' : 'Excluir usuário'}"
            aria-label="Excluir usuário ${user.name}">
            <i class="fas fa-trash"></i> Excluir
          </button>
        </td>
      </tr>
    `;
  }

  html += '</tbody></table>';
  target.innerHTML = html;
}

// ============================
// TABELA DE EMPRESAS (DEV PANEL)
// ============================
export function renderCompaniesTable(companies) {
  const tbody = document.querySelector('#devCompaniesTable tbody');
  if (!tbody) return;

  if (!companies || companies.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" style="text-align:center;padding:40px;color:#718096;">
          <i class="fas fa-building" style="font-size:48px;margin-bottom:15px;opacity:0.5;display:block;"></i>
          <p style="font-size:16px;">Nenhuma empresa cadastrada</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = '';
  
  companies.forEach(c => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>#${c.id}</strong></td>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <i class="fas fa-building" style="color:#667eea;font-size:20px;"></i>
          <span style="font-weight:500;font-size:15px;">${c.name}</span>
        </div>
      </td>
      <td>
        <button 
          class="btn btn-sm" 
          data-action="enter" 
          data-id="${c.id}" 
          aria-label="Entrar na empresa ${c.name}"
          title="Gerenciar empresa">
          <i class="fas fa-sign-in-alt"></i> Entrar
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// ============================
// TABELA DE USUÁRIOS GLOBAIS (DEV PANEL)
// ============================
export function renderGlobalUsersTable(users) {
  const tbody = document.querySelector('#devUsersTable tbody');
  if (!tbody) return;

  if (!users || users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:40px;color:#718096;">
          <i class="fas fa-users" style="font-size:48px;margin-bottom:15px;opacity:0.5;display:block;"></i>
          <p style="font-size:16px;">Nenhum usuário encontrado</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = '';

  users.forEach(u => {
    const row = document.createElement('tr');
    
    // Define cor do cargo
    let roleColor = '#667eea';
    if (u.role === 'admin') roleColor = '#e53e3e';
    else if (u.role === 'gerente') roleColor = '#dd6b20';
    else if (u.role === 'dev') roleColor = '#764ba2';

    row.innerHTML = `
      <td><strong>#${u.id}</strong></td>
      <td>${u.name}</td>
      <td>
        <span style="display:inline-flex;align-items:center;gap:6px;
                     padding:6px 12px;border-radius:20px;font-size:13px;
                     font-weight:500;background-color:${roleColor}20;color:${roleColor};">
          ${u.role || 'user'}
        </span>
      </td>
      <td>${u.companyName || '-'}</td>
      <td>
        <span style="display:inline-flex;align-items:center;gap:5px;
                     padding:6px 12px;border-radius:20px;font-size:12px;
                     font-weight:500;background:#f0fff4;color:#22543d;">
          <i class="fas fa-circle" style="font-size:8px;"></i> ${u.status || 'Ativo'}
        </span>
      </td>
      <td class="action-buttons">
        <button 
          class="btn btn-sm btn-warning" 
          data-action="promote" 
          data-id="${u.id}" 
          aria-label="Tornar ${u.name} desenvolvedor"
          title="Promover a desenvolvedor">
          <i class="fas fa-crown"></i> Tornar Dev
        </button>
        <button 
          class="btn btn-sm btn-danger" 
          data-action="delete" 
          data-id="${u.id}" 
          aria-label="Excluir usuário ${u.name}"
          title="Excluir usuário">
          <i class="fas fa-trash"></i> Excluir
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// ============================
// ANIMAÇÕES E TRANSIÇÕES
// ============================
export function fadeIn(element, duration = 300) {
  element.style.opacity = '0';
  element.style.display = 'block';
  
  let start = null;
  
  function animate(timestamp) {
    if (!start) start = timestamp;
    const progress = timestamp - start;
    
    element.style.opacity = Math.min(progress / duration, 1);
    
    if (progress < duration) {
      requestAnimationFrame(animate);
    }
  }
  
  requestAnimationFrame(animate);
}

export function fadeOut(element, duration = 300) {
  let start = null;
  
  function animate(timestamp) {
    if (!start) start = timestamp;
    const progress = timestamp - start;
    
    element.style.opacity = Math.max(1 - (progress / duration), 0);
    
    if (progress < duration) {
      requestAnimationFrame(animate);
    } else {
      element.style.display = 'none';
    }
  }
  
  requestAnimationFrame(animate);
}

// ============================
// Helpers internos
// ============================
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

// Adiciona animação de slideOut para notificações no CSS
if (!document.getElementById('notification-animations')) {
  const style = document.createElement('style');
  style.id = 'notification-animations';
  style.textContent = `
    @keyframes slideOutRight {
      from { 
        transform: translateX(0); 
        opacity: 1; 
      }
      to { 
        transform: translateX(400px); 
        opacity: 0; 
      }
    }
  `;
  document.head.appendChild(style);
}