# 💊 PharmaStock

Sistema completo de **gestão de estoque farmacêutico**, desenvolvido para facilitar o controle de produtos, entradas, saídas e validade de medicamentos.  
Feito com foco em **organização, desempenho e colaboração em equipe**.

---

## 🧭 Sumário
- [📘 Sobre o projeto](#-sobre-o-projeto)
- [⚙️ Tecnologias utilizadas](#️-tecnologias-utilizadas)
- [🚀 Como rodar o projeto](#-como-rodar-o-projeto)
- [🧩 Comandos Git (para colaborar)](#-comandos-git-para-colaborar)
- [📁 Estrutura do projeto](#-estrutura-do-projeto)
- [💡 Boas práticas de equipe](#-boas-práticas-de-equipe)
- [👥 Contribuidores](#-contribuidores)

---

## 📘 Sobre o projeto

O **PharmaStock** é uma aplicação moderna criada para auxiliar farmácias e laboratórios no controle de seus estoques, garantindo:
- 📦 Registro completo de produtos, fornecedores e categorias  (desenvolvimento) 
- 🔄 Controle de entrada, saída e validade dos itens  
- 📊 Relatórios de movimentação e histórico de produtos  (desenvolvimento) 
- 👥 Multiusuários com permissões diferenciadas (desenvolvimento) 
- 🖥️ Interface web responsiva e moderna

---

## ⚙️ Tecnologias utilizadas

| Tipo | Ferramenta |
|------|-------------|
| 💻 Backend | Node.js + Express |
| 🎨 Frontend | HTML, CSS, JavaScript |
| 🗄️ Banco de Dados | JSON / Quick.db |
| 🔐 Variáveis de ambiente | dotenv |
| ⚡ Gerenciador de pacotes | npm |
| 🧰 Framework CSS | Bootstrap 5 |
| 🔄 Versionamento | Git + GitHub |

---

## 🚀 Como rodar o projeto

### 🔹 1. Clonar o repositório
git clone https://github.com/jjoaonxx/pharmastock-main.git
cd pharmastock-main

### 🔹 2. Instalar as dependências
npm install

### 🔹 3. Criar o arquivo .env
Crie um arquivo chamado .env na raiz do projeto e adicione:
PORT=3000
DB_PATH=./database/db.json

### 🔹 4. Rodar o servidor local
Para rodar o projeto normalmente:
npm start
Ou, durante o desenvolvimento (com reinício automático):
npm run dev

### 💡 Depois disso, abra no navegador:
👉 http://localhost:3000


---

💡 Boas práticas de equipe

✅ Sempre crie uma branch antes de alterar algo
✅ Não faça push direto na main
✅ Use commits curtos e claros
✅ Sempre execute git pull antes de iniciar
✅ Nomeie as branches de forma padronizada:

Tipo	Exemplo
✨ Nova funcionalidade	feature/tela-de-login
🐛 Correção de bug	fix/erro-autenticacao
⚡ Correção urgente	hotfix/falha-critica

---
## 👥 Contribuidores
| Nome                | Função                              | GitHub                                     |
| ------------------- | ----------------------------------- | ----------------------------------------   |
| João Alberto | 💻 Dev Frontend + BackEnd           | [@lukaszwx](https://github.com/lukaszwx) |

