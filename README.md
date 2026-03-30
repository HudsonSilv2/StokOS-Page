# 📦 StokOS - ERP Dashboard & Inventory Manager

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.1.0-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/Stack-React_|_Tailwind_|_Supabase-purple?style=for-the-badge" alt="Stack">
  <img src="https://img.shields.io/badge/UX-Mobile_First-orange?style=for-the-badge" alt="UX">
</p>

O **StokOS** é uma solução completa de PDV (Ponto de Venda) e Gestão de Estoque desenvolvida especificamente para o segmento de moto peças e varejo técnico. Focado em velocidade, precisão financeira e experiência mobile excepcional.

---

## 🚀 Funcionalidades Principais

### � Checkout POS (Ponto de Venda)
- **Venda em 2 Passos:** Fluxo otimizado para fechar vendas em segundos.
- **Pagamento Múltiplo:** Divida uma única venda entre Dinheiro, PIX, Cartão (Crédito/Débito) e Fiado com alocação manual de valores.
- **Identificação de Cliente:** Histórico de compras integrado ao checkout.

### 📊 Dashboard & BI (Business Intelligence)
- **Analytics em Tempo Real:** Ticket Médio, Maior Venda e Volume de Itens.
- **Rankings de Performance:** Veja quem são seus **Top 5 Clientes** e quais são seus **Top 5 Produtos** por faturamento.
- **Faturamento Diário:** Gráfico visual de entradas por dia do mês.
- **Filtros Flexíveis:** Visualize dados de hoje, da semana, do mês ou de períodos personalizados.

### 🏷️ Gestão de Estoque
- **Catálogo Inteligente:** Filtros por Marca, Categoria e Fornecedor.
- **Lista de Reposição:** Gera automaticamente lista de itens abaixo do estoque mínimo com exportação para CSV.
- **Audit Log:** Rastro completo de todas as alterações manuais no estoque.

### 🧾 Documentação & Comprovantes
- **Recibo Digital:** Geração automática de comprovantes em PNG.
- **Impressão Térmica:** Suporte nativo para impressoras de 58mm/80mm (ESC/POS).
- **Histórico Imutável:** Todas as notas geradas ficam salvas para consulta e re-impressão em segundos.

---

## � Guia de Uso (Wiki)

### 1. Realizando uma Venda Composta
1. Vá para a aba **Início/Comandas**.
2. Adicione as peças ao carrinho.
3. No Checkout, selecione as formas de pagamento (ex: Dinheiro e PIX).
4. Insira os valores exatos recebidos em cada campo. O sistema validará se a soma bate com o total.
5. Digite o nome do cliente e clique em **Concluir Venda**.

### 2. Consultando o Analytics
1. Acesse **Configurações > Aba Finanças**.
2. Escolha o período desejado (Hoje, Mês, etc.).
3. Os cards de KPI e os Rankings de "Mais Vendidos" serão atualizados instantaneamente.
4. Use o gráfico diário para identificar os dias de maior movimento na loja.

### 3. Ajustando o Estoque
1. Vá em **Configurações > Aba Geral**.
2. Adicione as Categorias, Marcas e Fornecedores que sua loja utiliza.
3. No **Estoque**, adicione os produtos vinculando-os a essas informações.
4. Defina o **Estoque Mínimo** para que o sistema te avise quando precisar comprar mais peças.

---

## 🛠️ Detalhes Técnicos

### Estrutura de Tabelas (Supabase)
- `parts`: Catálogo de produtos e níveis de estoque.
- `cash_flow`: A fonte da verdade financeira (entradas e saídas).
- `notas`: Histórico de recibos gerados em JSONB.
- `comandas`: Registro de ordens de serviço/vendas.
- `stores`: Suporte nativo para multi-loja.
- `audit_logs`: Registro de segurança e ações críticas.

### Stack
- **Frontend:** React + Vite
- **Estilizacão:** Tailwind CSS v4 (Mobile First)
- **Backend:** Supabase (PostgreSQL)
- **Biblioteca de Imagem:** html-to-image
- **Iconografia:** Lucide React

---

## ⚙️ Configuração Local

1. Clone o repositório.
2. Instale as dependências: `npm install`
3. Configure o arquivo `.env` com suas credenciais do Supabase:
   ```env
   VITE_SUPABASE_URL=seu_url
   VITE_SUPABASE_ANON_KEY=sua_key
   ```
4. Inicie o servidor de desenvolvimento: `npm run dev`

---

## 📈 Roadmap de Evolução
- [ ] Integração com Leitor de Código de Barras.
- [ ] Módulo de Ordens de Serviço (Oficina).
- [ ] Relatórios de Lucratividade Bruta vs Líquida.
- [ ] Backup Automático em Cloud.

---
© 2026 StokOS ERP - Soluções para Moto Peças.
