# 📦 StokOS - Advanced Inventory Management

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.1.0-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/React-18.3-cyan?style=for-the-badge" alt="React">
  <img src="https://img.shields.io/badge/Supabase-Backend-green?style=for-the-badge" alt="Supabase">
</p>

<p align="center">
  ERP completo para gestão de estoque, vendas, controle de caixa e emissão de recibos — otimizado para mobile.
</p>

---

## 🆕 O Que Há de Novo na v4.1.0

### 📊 Dashboard Analítico & BI
- **Análise por Período:** Filtros para Hoje, Semana, Mês e Período Personalizado na aba Finanças.
- **KPIs Automáticos:** Cálculo em tempo real de **Ticket Médio**, **Maior Venda** e **Total de Itens** vendidos.
- **Rankings Profissionais:** 🥇 Top 5 Peças mais vendidas e Top 5 Clientes por faturamento.
- **Gráfico de Faturamento Diário:** Visualização de progresso por dia do mês selecionado.

### 📱 Mobile UI/UX 2.0
- **Scroll de Filtros:** Navegação horizontal suave para seleção de períodos em telas pequenas.
- **Grid de Pagamentos:** Cards de métodos organizados em 2 colunas para melhor aproveitamento de espaço em mobile.
- **KPIs Responsivos:** Ajuste automático de fontes e empilhamento para máxima legibilidade no celular.

---

## 📑 Histórico de Versões

### v4.0.0
- **Pagamento Dividido Inteligente:** Alocação manual de valores por método (sem divisão 50/50 automática).
- **Impressão Térmica Nativa:** Botão de impressão com CSS isolado para recibos físicos.
- **Single Source of Truth:** Uso exclusivo da tabela `cash_flow`. Bug de caixa duplicado resolvido.
- **Módulo `utils.js`:** Centralização de formatters e geradores para redução de código duplicado.

### v3.5.0
- **Checkout Multi-Step (POS):** Fluxo em 2 passos (Seleção → Pagamento).
- **Identidade Visual Premium:** Redesign do Dashboard com gradientes e tipografia moderna.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Motivo |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Componentização, performance e HMR. |
| **Estilização** | Tailwind CSS v4 | Estilização responsiva baseada em tokens. |
| **Backend/DB** | Supabase (PostgreSQL) | Banco relacional, RLS e autenticação. |
| **Ícones** | Lucide React | Ícones vetoriais modernos e leves. |
| **Captura de Imagem** | html-to-image | Conversão de recibos em PNG. |

---

## 📊 Fluxos Acadêmicos

### 🔄 Fluxo de Venda (Checkout POS)
```mermaid
graph TD
    A[Início: Carrinho] --> B{Possui Itens?}
    B -- Sim --> D[Passo 1: Seleção de Pagamento]
    D --> E{Múltiplas Formas?}
    E -- Sim --> F[Alocação de Valores por Método]
    E -- Não --> G[Passo 2: Identificação do Cliente]
    F --> G
    G --> H[Finalizar Venda]
    H --> I[Criar NF + cash_flow + Baixa de Estoque]
    I --> J[Gerar Cupom Imutável]
```
