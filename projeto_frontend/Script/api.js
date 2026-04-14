// ============================
// 🌐 PharmaStock API CONFIG
// ============================
export const API_BASE_URL = 'http://localhost:3000/api';

// ============================
// 🔒 SEGURANÇA - HASH DE SENHAS
// ============================
function hashPassword(password) {
  // Usando SHA256 do CryptoJS (já está carregado no HTML)
  return CryptoJS.SHA256(password).toString();
}

function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  // Remove tags HTML e caracteres perigosos
  return input.replace(/[<>]/g, '').trim();
}

// ============================
// 📊 VALIDAÇÃO DE SENHA
// ============================
export function validatePassword(password) {
  const errors = [];
  
  if (password.length < 8) {
    errors.push('A senha deve ter no mínimo 8 caracteres');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('A senha deve conter pelo menos uma letra maiúscula');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('A senha deve conter pelo menos uma letra minúscula');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('A senha deve conter pelo menos um número');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('A senha deve conter pelo menos um caractere especial (!@#$%^&*...)');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    strength: calculatePasswordStrength(password)
  };
}

function calculatePasswordStrength(password) {
  let strength = 0;
  
  if (password.length >= 8) strength += 20;
  if (password.length >= 12) strength += 20;
  if (/[a-z]/.test(password)) strength += 15;
  if (/[A-Z]/.test(password)) strength += 15;
  if (/[0-9]/.test(password)) strength += 15;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 15;
  
  if (strength <= 40) return { level: 'weak', text: 'Fraca', color: '#e53e3e' };
  if (strength <= 70) return { level: 'medium', text: 'Média', color: '#dd6b20' };
  return { level: 'strong', text: 'Forte', color: '#38a169' };
}

// ============================
// 🛡️ RATE LIMITING (proteção contra brute force)
// ============================
const loginAttempts = {};

function checkRateLimit(identifier) {
  const now = Date.now();
  const key = `login_${identifier}`;
  
  if (!loginAttempts[key]) {
    loginAttempts[key] = { count: 0, firstAttempt: now, blocked: false };
  }
  
  const attempt = loginAttempts[key];
  
  // Se está bloqueado, verifica se já passou 15 minutos
  if (attempt.blocked) {
    const timePassed = now - attempt.firstAttempt;
    if (timePassed > 15 * 60 * 1000) { // 15 minutos
      // Reseta
      attempt.count = 0;
      attempt.blocked = false;
      attempt.firstAttempt = now;
    } else {
      const minutesLeft = Math.ceil((15 * 60 * 1000 - timePassed) / 60000);
      return { 
        allowed: false, 
        message: `Muitas tentativas de login. Tente novamente em ${minutesLeft} minuto(s).` 
      };
    }
  }
  
  // Incrementa contador
  attempt.count++;
  
  // Se passou de 5 tentativas, bloqueia
  if (attempt.count > 5) {
    attempt.blocked = true;
    return { 
      allowed: false, 
      message: 'Muitas tentativas de login. Conta temporariamente bloqueada por 15 minutos.' 
    };
  }
  
  return { allowed: true };
}

function resetRateLimit(identifier) {
  const key = `login_${identifier}`;
  delete loginAttempts[key];
}

// ============================
// 🏢 EMPRESAS
// ============================

// Buscar todas as empresas cadastradas
export async function loadCompanies() {
  const res = await fetch(`${API_BASE_URL}/companies`);
  if (!res.ok) throw new Error(`Falha ao carregar empresas: ${res.status}`);
  return res.json();
}

// Registrar nova empresa
export async function registerCompany(name) {
  const sanitizedName = sanitizeInput(name);
  
  if (!sanitizedName || sanitizedName.length < 3) {
    return { success: false, error: 'Nome da empresa deve ter pelo menos 3 caracteres' };
  }
  
  const res = await fetch(`${API_BASE_URL}/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: sanitizedName })
  });
  return res.json();
}

// ============================
// 👤 USUÁRIOS
// ============================

// Registrar novo usuário
export async function registerUser(userData) {
  try {
    const { name, password, companyId } = userData;
    
    // Sanitiza inputs
    const sanitizedName = sanitizeInput(name);
    
    // Valida senha
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return { 
        success: false, 
        error: passwordValidation.errors[0] // Mostra o primeiro erro
      };
    }
    
    // Hash da senha
    const hashedPassword = hashPassword(password);
    
    const res = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: sanitizedName,
        password: hashedPassword,
        companyId,
        role: 'colaborador'
      })
    });
    
    return res.json();
  } catch (err) {
    console.error(err);
    return { success: false, error: 'Erro ao cadastrar usuário' };
  }
}

// Login de usuário
export async function login(loginData) {
  try {
    const { companyId, userName, password } = loginData;
    
    // Sanitiza inputs
    const sanitizedUserName = sanitizeInput(userName);
    
    // Verifica rate limiting
    const rateLimitCheck = checkRateLimit(`${companyId}_${sanitizedUserName}`);
    if (!rateLimitCheck.allowed) {
      return { success: false, error: rateLimitCheck.message };
    }
    
    // Hash da senha fornecida
    const hashedPassword = hashPassword(password);
    
    // Envia para o backend
    const res = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId,
        userName: sanitizedUserName,
        password: hashedPassword
      })
    });
    
    const result = await res.json();
    
    if (!result.success) {
      const attempts = loginAttempts[`login_${companyId}_${sanitizedUserName}`];
      return { 
        success: false, 
        error: result.error || 'Usuário ou senha incorretos',
        remainingAttempts: attempts ? 6 - attempts.count : 5
      };
    }
    
    // Reset rate limit após login bem-sucedido
    resetRateLimit(`${companyId}_${sanitizedUserName}`);
    
    return result;
  } catch (err) {
    console.error(err);
    return { success: false, error: 'Erro ao fazer login' };
  }
}

// Buscar usuários de uma empresa
export async function getUsers(companyId) {
  const res = await fetch(`${API_BASE_URL}/users/${companyId}`);
  if (!res.ok) throw new Error(`Falha ao carregar usuários: ${res.status}`);
  return res.json();
}

// Adicionar novo usuário (painel admin)
export async function addUserAPI(userData) {
  try {
    const { name, password, role, companyId } = userData;
    
    // Sanitiza inputs
    const sanitizedName = sanitizeInput(name);
    
    // Valida senha
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return { 
        success: false, 
        error: passwordValidation.errors[0]
      };
    }
    
    // Hash da senha
    const hashedPassword = hashPassword(password);
    
    const res = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: sanitizedName,
        password: hashedPassword,
        role,
        companyId
      })
    });
    
    return res.json();
  } catch (err) {
    console.error(err);
    return { success: false, error: 'Erro ao adicionar usuário' };
  }
}

// Atualizar status do usuário (ativo/inativo)
export async function updateUserStatus(userId, status) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  return res.json();
}

// Atualizar dados gerais do usuário (banimento, cargo etc.)
export async function updateUserAPI(id, data) {
  try {
    // Se está atualizando senha, valida e faz hash
    if (data.password) {
      const passwordValidation = validatePassword(data.password);
      if (!passwordValidation.isValid) {
        return { 
          success: false, 
          error: passwordValidation.errors[0]
        };
      }
      data.password = hashPassword(data.password);
    }
    
    // Sanitiza nome se fornecido
    if (data.name) {
      data.name = sanitizeInput(data.name);
    }
    
    const res = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  } catch (err) {
    console.error(err);
    return { success: false, error: 'Erro na atualização do usuário' };
  }
}

// Excluir usuário
export async function deleteUserAPI(userId) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}`, { method: 'DELETE' });
  return res.json();
}

// Função de banimento/desbanimento
export async function banUserAPI(userId, ban = true) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ banned: ban })
  });
  return res.json();
}

// Atualizar cargo (admin/dev/usuário)
export async function updateUserRole(userId, role) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}/role`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role })
  });
  return res.json();
}

// Buscar todos os usuários do sistema (Painel Dev)
export async function getAllUsers() {
  const res = await fetch(`${API_BASE_URL}/all-users`);
  if (!res.ok) throw new Error('Erro ao buscar usuários');
  return res.json();
}

// ============================
// 💊 PRODUTOS
// ============================

// Buscar produtos de uma empresa
export async function getProducts(companyId) {
  const res = await fetch(`${API_BASE_URL}/products/${companyId}`);
  if (!res.ok) throw new Error(`Falha ao carregar produtos: ${res.status}`);
  return res.json();
}

// Adicionar produto
export async function addProductAPI(productData) {
  // Sanitiza inputs de texto
  const sanitizedData = {
    ...productData,
    name: sanitizeInput(productData.name),
    lot: sanitizeInput(productData.lot)
  };
  
  const res = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sanitizedData)
  });
  return res.json();
}

// Atualizar produto
export async function updateProductAPI(productId, productData) {
  // Sanitiza inputs de texto
  const sanitizedData = {
    ...productData,
    name: sanitizeInput(productData.name),
    lot: sanitizeInput(productData.lot)
  };
  
  const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sanitizedData)
  });
  return res.json();
}

// Excluir produto
export async function deleteProductAPI(productId) {
  const res = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: 'DELETE'
  });
  return res.json();
}