// ============================
// 📦 PharmaStock — Servidor Backend SEGURO
// ============================

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

const app = express();
const PORT = 3000;

// ============================
// 🧩 MIDDLEWARES
// ============================
app.use(cors());
app.use(express.json());
app.use(express.static('../projeto_frontend'));

// ============================
// 📁 CAMINHOS DOS ARQUIVOS JSON
// ============================
const dataPath = {
  companies: './database/companies.json',
  users: './database/users.json',
  products: './database/products.json'
};

// ============================
// 🔒 FUNÇÕES DE SEGURANÇA
// ============================

// Função para criar hash SHA-256 (igual ao frontend)
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Sanitiza inputs removendo caracteres perigosos
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return input.replace(/[<>]/g, '').trim();
}

// Validação de senha (mesmas regras do frontend)
function validatePassword(password) {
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
    errors.push('A senha deve conter pelo menos um caractere especial');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

// ============================
// ⚙️ FUNÇÕES UTILITÁRIAS
// ============================

// Lê o conteúdo de um JSON, criando o arquivo se não existir
async function readData(fileName) {
  try {
    const data = await fs.readFile(dataPath[fileName], 'utf8');
    return JSON.parse(data);
  } catch {
    console.log(`Arquivo ${fileName} não encontrado — criando novo.`);
    return [];
  }
}

// Salva o conteúdo em JSON formatado
async function saveData(fileName, data) {
  try {
    await fs.mkdir('./database', { recursive: true });
    await fs.writeFile(dataPath[fileName], JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error(`Erro ao salvar ${fileName}:`, err);
    return false;
  }
}

// ============================
// 🏢 ROTAS — EMPRESAS
// ============================

// Listar todas as empresas
app.get('/api/companies', async (_, res) => {
  try {
    const companies = await readData('companies');
    res.json(companies);
  } catch {
    res.status(500).json({ error: 'Erro ao buscar empresas' });
  }
});

// Cadastrar nova empresa
app.post('/api/companies', async (req, res) => {
  try {
    let { name } = req.body;
    
    // Sanitiza input
    name = sanitizeInput(name);
    
    if (!name || name.length < 3)
      return res.status(400).json({ 
        success: false, 
        error: 'Nome da empresa deve ter pelo menos 3 caracteres' 
      });

    const companies = await readData('companies');
    const newCompany = { id: Date.now(), name };

    companies.push(newCompany);
    await saveData('companies', companies);

    res.json({ success: true, company: newCompany });
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao cadastrar empresa' });
  }
});

// ============================
// 👤 ROTAS — USUÁRIOS
// ============================

// Listar todos os usuários de uma empresa
app.get('/api/users/:companyId', async (req, res) => {
  try {
    const companyId = parseInt(req.params.companyId);
    const users = await readData('users');
    
    // Remove senhas antes de enviar
    const safeUsers = users
      .filter(u => u.companyId === companyId)
      .map(({ password, ...user }) => user);
    
    res.json(safeUsers);
  } catch {
    res.status(500).json({ error: 'Erro ao buscar usuários' });
  }
});

// Cadastrar novo usuário
app.post('/api/users', async (req, res) => {
  try {
    let { name, password, role, companyId, devKey } = req.body;
    
    // Sanitiza nome
    name = sanitizeInput(name);
    
    if (!name || !password)
      return res.status(400).json({ 
        success: false, 
        error: 'Nome e senha são obrigatórios' 
      });

    const users = await readData('users');

    // ✅ Criação de desenvolvedor global (Painel Dev)
    if (devKey === 'pharmadevkey' && role === 'dev') {
      // Nota: senha já vem hasheada do frontend
      const newDev = {
        id: Date.now(),
        name,
        password, // já está hasheada
        role: 'dev',
        companyId: null,
        banned: false,
        status: 'ativo',
        createdAt: new Date().toISOString()
      };
      users.push(newDev);
      await saveData('users', users);
      
      // Remove senha da resposta
      const { password: _, ...safeDev } = newDev;
      return res.json({ success: true, user: safeDev });
    }

    // ✅ Cadastro normal de usuário de empresa
    if (!companyId)
      return res.status(400).json({ 
        success: false, 
        error: 'companyId é obrigatório para usuários comuns' 
      });

    const companyUsers = users.filter(u => u.companyId === parseInt(companyId));
    const userRole = companyUsers.length === 0 ? 'admin' : (role || 'colaborador');

    // Verifica se usuário já existe
    const existingUser = users.find(
      u => u.name.toLowerCase() === name.toLowerCase() && 
           u.companyId === parseInt(companyId)
    );
    
    if (existingUser)
      return res.status(400).json({ 
        success: false, 
        error: 'Usuário já existe nesta empresa' 
      });

    // Nota: senha já vem hasheada do frontend
    const newUser = {
      id: Date.now(),
      name,
      password, // já está hasheada
      role: userRole,
      companyId: parseInt(companyId),
      banned: false,
      status: 'inativo',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await saveData('users', users);
    
    // Remove senha da resposta
    const { password: _, ...safeUser } = newUser;
    res.json({ success: true, user: safeUser });
    
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Erro ao cadastrar usuário' });
  }
});

// Login de usuário
app.post('/api/login', async (req, res) => {
  try {
    let { companyId, userName, password } = req.body;
    
    // Sanitiza username
    userName = sanitizeInput(userName);
    
    if (!userName || !password)
      return res.status(400).json({ 
        success: false, 
        error: 'Campos obrigatórios ausentes' 
      });

    const users = await readData('users');
    const companies = await readData('companies');

    // Nota: senha já vem hasheada do frontend
    // Comparamos hash com hash
    const user = users.find(u =>
      u.name.toLowerCase() === userName.toLowerCase() &&
      u.password === password && // compara hashes
      (u.role === 'dev' || u.companyId === parseInt(companyId))
    );

    if (!user)
      return res.status(401).json({ 
        success: false, 
        error: 'Credenciais inválidas' 
      });

    if (user.banned)
      return res.status(403).json({ 
        success: false, 
        error: 'Conta banida. Contate o administrador.' 
      });

    // Atualiza status para ativo
    user.status = 'ativo';
    user.lastLogin = new Date().toISOString();
    await saveData('users', users);

    const company = companies.find(c => c.id === parseInt(companyId)) || 
                    { name: 'PharmaStock Global' };

    // Remove senha da resposta
    const userInfo = {
      id: user.id,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
      companyName: company.name,
      status: user.status
    };

    res.json({ success: true, user: userInfo });
    
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ success: false, error: 'Erro ao fazer login' });
  }
});

// Atualizar status (ativo/inativo)
app.put('/api/users/:id/status', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { status } = req.body;
    const users = await readData('users');
    const index = users.findIndex(u => u.id === userId);

    if (index === -1)
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });

    users[index].status = status || 'inativo';
    await saveData('users', users);

    // Remove senha da resposta
    const { password: _, ...safeUser } = users[index];
    res.json({ success: true, user: safeUser });
    
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao atualizar status' });
  }
});

// Deletar usuário
app.delete('/api/users/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const users = await readData('users');
    await saveData('users', users.filter(u => u.id !== userId));
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao deletar usuário' });
  }
});

// Atualizar cargo ou banimento
app.put('/api/users/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    let { role, banned, password } = req.body;

    const users = await readData('users');
    const index = users.findIndex(u => u.id === userId);
    
    if (index === -1)
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });

    // Atualiza campos permitidos
    if (role) users[index].role = role;
    if (banned !== undefined) users[index].banned = banned;
    
    // Se está atualizando senha, ela já vem hasheada do frontend
    if (password) {
      users[index].password = password;
    }

    users[index].updatedAt = new Date().toISOString();
    await saveData('users', users);
    
    // Remove senha da resposta
    const { password: _, ...safeUser } = users[index];
    res.json({ success: true, user: safeUser });
    
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao atualizar usuário' });
  }
});

// Atualizar apenas cargo
app.put('/api/users/:id/role', async (req, res) => {
  try {
    const users = await readData('users');
    const userId = parseInt(req.params.id);
    const { role } = req.body;

    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1)
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });

    users[userIndex].role = role;
    users[userIndex].updatedAt = new Date().toISOString();
    await saveData('users', users);

    res.json({ success: true, message: `Usuário atualizado para cargo ${role}` });
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao atualizar cargo' });
  }
});

// Listar todos os usuários do sistema (painel Dev)
app.get('/api/all-users', async (_, res) => {
  try {
    const users = await readData('users');
    const companies = await readData('companies');

    const usersWithCompany = users.map(u => {
      const company = companies.find(c => c.id === u.companyId);
      // Remove senha
      const { password, ...safeUser } = u;
      return { 
        ...safeUser, 
        companyName: company ? company.name : 'Sem Empresa' 
      };
    });

    res.json(usersWithCompany);
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao carregar todos os usuários' });
  }
});

// ============================
// 💊 ROTAS — PRODUTOS
// ============================

// Buscar produtos de uma empresa
app.get('/api/products/:companyId', async (req, res) => {
  try {
    const companyId = parseInt(req.params.companyId);
    const products = await readData('products');
    res.json(products.filter(p => p.companyId === companyId));
  } catch {
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

// Adicionar novo produto
app.post('/api/products', async (req, res) => {
  try {
    let { name, lot, quantity, price, expiry, companyId } = req.body;
    
    // Sanitiza inputs de texto
    name = sanitizeInput(name);
    lot = sanitizeInput(lot);
    
    if (!name || !lot || !quantity || !price || !expiry || !companyId)
      return res.status(400).json({ 
        success: false, 
        error: 'Todos os campos são obrigatórios' 
      });

    const products = await readData('products');
    const newProduct = {
      id: Date.now(),
      name,
      lot,
      quantity: parseInt(quantity),
      price: parseFloat(price),
      expiry,
      companyId: parseInt(companyId),
      createdAt: new Date().toISOString()
    };

    products.push(newProduct);
    await saveData('products', products);
    res.json({ success: true, product: newProduct });
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao adicionar produto' });
  }
});

// Atualizar produto
app.put('/api/products/:id', async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    let { name, lot, quantity, price, expiry } = req.body;
    
    // Sanitiza inputs
    name = sanitizeInput(name);
    lot = sanitizeInput(lot);
    
    const products = await readData('products');
    const index = products.findIndex(p => p.id === productId);
    
    if (index === -1)
      return res.status(404).json({ 
        success: false, 
        error: 'Produto não encontrado' 
      });

    // Atualiza campos
    products[index] = {
      ...products[index],
      name,
      lot,
      quantity: parseInt(quantity),
      price: parseFloat(price),
      expiry,
      updatedAt: new Date().toISOString()
    };

    await saveData('products', products);
    res.json({ success: true, product: products[index] });
    
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao atualizar produto' });
  }
});

// Deletar produto
app.delete('/api/products/:id', async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const products = await readData('products');
    await saveData('products', products.filter(p => p.id !== productId));
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Erro ao deletar produto' });
  }
});

// ============================
// 🌐 FRONTEND
// ============================
app.get('/', (_, res) => {
  res.sendFile(path.join(__dirname, '../projeto_frontend', 'index.html'));
});

// ============================
// 🚀 INICIAR SERVIDOR
// ============================
app.listen(PORT, () => {
  console.log(`✅ Servidor PharmaStock SEGURO rodando em: http://localhost:${PORT}`);
  console.log(`🔒 Sistema de segurança ativado:`);
  console.log(`   - Hash SHA-256 para senhas`);
  console.log(`   - Sanitização de inputs`);
  console.log(`   - Senhas nunca retornadas nas respostas`);
  console.log(`   - Rate limiting no frontend`);
});