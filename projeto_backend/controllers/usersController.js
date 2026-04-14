const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../database/users.json');

// Função auxiliar para ler o JSON
function lerUsuarios() {
  if (!fs.existsSync(dbPath)) return [];
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

// Função auxiliar para salvar o JSON
function salvarUsuarios(usuarios) {
  fs.writeFileSync(dbPath, JSON.stringify(usuarios, null, 2));
}

// ============================
// LISTAR USUÁRIOS POR EMPRESA
// ============================
exports.listarPorEmpresa = (req, res) => {
  try {
    const companyId = req.params.companyId;
    const usuarios = lerUsuarios();

    const filtrados = usuarios.filter(u => String(u.companyId) === String(companyId));
    res.json(filtrados);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao listar usuários' });
  }
};

// ============================
// CRIAR NOVO USUÁRIO
// ============================
exports.criarUsuario = (req, res) => {
  try {
    const { name, password, role = 'colaborador', companyId } = req.body;

    if (!name || !password || !companyId) {
      return res.status(400).json({ success: false, error: 'Campos obrigatórios ausentes' });
    }

    const usuarios = lerUsuarios();
    const novo = {
      id: Date.now(),
      name,
      password,
      role,
      companyId
    };

    usuarios.push(novo);
    salvarUsuarios(usuarios);

    res.json({ success: true, user: novo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Erro ao criar usuário' });
  }
};

// ============================
// DELETAR USUÁRIO
// ============================
exports.deletarUsuario = (req, res) => {
  try {
    const id = req.params.id;
    let usuarios = lerUsuarios();

    const existe = usuarios.find(u => String(u.id) === String(id));
    if (!existe) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });
    }

    usuarios = usuarios.filter(u => String(u.id) !== String(id));
    salvarUsuarios(usuarios);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Erro ao deletar usuário' });
  }
};
