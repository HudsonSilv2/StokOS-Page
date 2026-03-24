# 📦 StokOS | Gestão Inteligente de Stock

<p align="center">
  <img src="https://img.shields.io/badge/Status-Em%20Desenvolvimento-amber?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-1.0.0-stone?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/Licença-MIT-green?style=for-the-badge" alt="Licença">
</p>

<p align="center">
  <strong>Uma Single Page Application (SPA) moderna, leve e responsiva para controlo total de inventário.</strong>
  <br />
  Sincronização em tempo real, interface intuitiva e foco em UX.
</p>

---

## 📑 Índice
- [✨ Funcionalidades](#-funcionalidades)
- [🛠️ Stack Tecnológica](#️-stack-tecnológica)
- [📱 Interface](#-interface)
- [🚀 Instalação e Execução](#-instalação-e-execução)
- [⚙️ Configuração do Firebase](#️-configuração-do-firebase)
- [📂 Estrutura do Projeto](#-estrutura-do-projeto)
- [🚧 Roadmap de Evolução](#-roadmap-de-evolução)
- [📄 Licença](#-licença)

---

## ✨ Funcionalidades

### 📊 Dashboard Estratégico
Visão consolidada do seu negócio com métricas de total de produtos, volume em stock e diversidade de categorias, tudo atualizado via `onSnapshot`.

### ⚠️ Inteligência de Inventário
* **Alertas de Stock Baixo:** Identificação visual imediata para itens abaixo do limite de segurança.
* **Gestão CRUD Completa:** Adição, edição e remoção de produtos com campos detalhados (SKU, Categoria, Unidade, etc.).
* **Segurança de Dados:** Modais de confirmação personalizados para evitar exclusões acidentais.

### 🔎 Filtros e Busca
* Pesquisa global por Nome ou SKU em tempo real.
* Filtros rápidos por categoria e estado de stock (Crítico/Ok).

### ☁️ Cloud Native
Integração total com **Firebase Firestore**, garantindo que os seus dados estão seguros e acessíveis de qualquer lugar, em qualquer dispositivo.

---

## 🛠️ Stack Tecnológica

O **StokOS** utiliza tecnologias de ponta para garantir performance e baixo consumo de recursos:

| Camada | Tecnologia | Utilização |
| :--- | :--- | :--- |
| **Frontend** | Vanilla JavaScript (ES6+) | Lógica da aplicação e manipulação do DOM. |
| **Estilização** | Tailwind CSS | Interface moderna com paleta *Stone & Amber*. |
| **Backend/DB** | Firebase Firestore | Base de Dados NoSQL e Sync em tempo real. |
| **Ícones** | FontAwesome 6 | Elementos visuais e UI. |
| **Tipografia** | Google Fonts (Outfit) | Leitura clara e moderna. |

---

## 📱 Interface

> [!TIP]
> **Mobile First:** O sistema é totalmente adaptável. Em dispositivos móveis, o menu lateral converte-se num sistema *slide-in* intuitivo.

| Desktop Preview | Mobile Preview |
| :---: | :---: |
| <img src="https://github.com/user-attachments/assets/a362bcfa-85fb-455d-be0a-96d380add3e3" width="100%" alt="Desktop View"> | <img src="https://github.com/user-attachments/assets/62a78dcd-9e36-413e-b6c4-6d7dbed69642" width="100%" alt="Mobile View"> |
---

## 🚀 Instalação e Execução

O projeto foi desenhado para ser estático. Não necessita de compiladores ou servidores complexos.

### 1. Clonar o Repositório
```bash
git clone [https://github.com/seu-utilizador/stokos.git](https://github.com/seu-utilizador/stokos.git)
cd stokos
