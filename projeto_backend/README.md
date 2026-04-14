# 📦 API de Produtos

API desenvolvida em **Node.js + Express** com integração ao **MySQL**, responsável por gerenciar produtos hospitalares.

## 🚀 Tecnologias Utilizadas
- Node.js  
- Express  
- MySQL2  
- Nodemon (para desenvolvimento)  

---

## 🔗 Endpoints

### 1. Listar todos os produtos  
**GET** `/produtos`  

**Exemplo de resposta**:
```json
[
  {
    "id": 1,
    "nome": "Máscara Cirúrgica",
    "quantidade": 100,
    "validade": "2025-12-31T03:00:00.000Z"
  },
  {
    "id": 2,
    "nome": "Luvas Descartáveis",
    "quantidade": 50,
    "validade": "2025-08-15T03:00:00.000Z"
  }
]
```

---

### 2. Criar um novo produto  
**POST** `/produtos`  

**Body (JSON)**:
```json
{
  "nome": "Álcool em Gel",
  "quantidade": 200,
  "validade": "2026-01-01"
}
```

**Exemplo de resposta**:
```json
{
  "mensagem": "Produto adicionado!",
  "produto": {
    "id": 3,
    "nome": "Álcool em Gel",
    "quantidade": 200,
    "validade": "2026-01-01T03:00:00.000Z"
  }
}
```

---

### 3. Atualizar produto por ID  
**PUT** `/produtos/:id`  

**Body (JSON)**:
```json
{
  "nome": "Álcool em Gel 70%",
  "quantidade": 150,
  "validade": "2026-06-30"
}
```

**Exemplo de resposta**:
```json
{
  "mensagem": "Produto atualizado!",
  "produto": {
    "id": 3,
    "nome": "Álcool em Gel 70%",
    "quantidade": 150,
    "validade": "2026-06-30T03:00:00.000Z"
  }
}
```

---

### 4. Deletar produto por ID  
**DELETE** `/produtos/:id`  

**Exemplo de resposta**:
```json
{
  "mensagem": "Produto deletado com sucesso"
}
```

---

## ⚠️ Regras de Validação
- `nome`, `quantidade` e `validade` são obrigatórios no **POST** e **PUT**.  
- Não é possível atualizar ou deletar um produto inexistente.  
- O campo `quantidade` deve ser um número.  
