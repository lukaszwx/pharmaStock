const express = require('express');
const router = express.Router();
const usersController = require('../controllers/usersController');

// ROTAS DE USUÁRIOS
router.get('/:companyId', usersController.listarPorEmpresa); // lista usuários de uma empresa
router.post('/', usersController.criarUsuario);               // cria novo usuário
router.delete('/:id', usersController.deletarUsuario);        // deleta usuário

module.exports = router;
