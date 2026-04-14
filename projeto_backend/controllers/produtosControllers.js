const pool = require('../db');

// Listar todos os produtos
exports.listarProdutos = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM produtos ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao listar produtos', detalhes: err.message });
  }
};

// Criar produto
exports.criarProduto = async (req, res) => {
  const { nome, quantidade, validade } = req.body;
  if (!nome || quantidade == null || !validade) {
    return res.status(400).json({ error: 'Nome, quantidade e validade são obrigatórios' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO produtos (nome, quantidade, validade) VALUES (?, ?, ?)',
      [nome, quantidade, validade]
    );
    const [produtoCriado] = await pool.query('SELECT * FROM produtos WHERE id = ?', [result.insertId]);
    res.status(201).json({
      mensagem: 'Produto adicionado!',
      produto: produtoCriado[0]
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar produto', detalhes: err.message });
  }
};

// Atualizar produto
exports.atualizarProduto = async (req, res) => {
  const { id } = req.params;
  const { nome, quantidade, validade } = req.body;
  if (!nome || quantidade == null || !validade) {
    return res.status(400).json({ error: 'Nome, quantidade e validade são obrigatórios' });
  }
  try {
    const [result] = await pool.query(
      'UPDATE produtos SET nome=?, quantidade=?, validade=? WHERE id=?',
      [nome, quantidade, validade, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    const [produtoAtualizado] = await pool.query('SELECT * FROM produtos WHERE id=?', [id]);
    res.json({
      mensagem: 'Produto atualizado!',
      produto: produtoAtualizado[0]
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar produto', detalhes: err.message });
  }
};

// Deletar produto
exports.deletarProduto = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM produtos WHERE id=?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    res.json({ mensagem: 'Produto deletado com sucesso' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao deletar produto', detalhes: err.message });
  }
};
