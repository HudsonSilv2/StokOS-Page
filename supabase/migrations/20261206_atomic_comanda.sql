-- Migration: venda atômica (Fase 3)
--
-- Antes: o frontend fazia 6 a 10 requests separados para salvar/finalizar uma
-- comanda (upsert comanda, apaga itens, insere itens, lê e grava estoque, nota,
-- caixa). Uma falha no meio deixava dados inconsistentes, e o "lê e grava" do
-- estoque perdia baixas quando duas vendas da mesma peça aconteciam juntas.
--
-- Agora: duas funções, cada uma roda numa única transação (tudo ou nada).
--   * salvar_comanda   -> "Manter na Oficina" (aberta) e "Concluir Serviço" (finalizada)
--   * cancelar_comanda -> cancela comanda aberta e devolve as peças ao estoque
--
-- SECURITY INVOKER: rodam com as permissões do usuário logado, então o RLS
-- existente (store_id = get_user_store_id()) continua valendo em cada tabela.

CREATE OR REPLACE FUNCTION public.salvar_comanda(
    p_comanda_id  uuid,     -- null = nova comanda
    p_status      text,     -- 'aberta' | 'finalizada'
    p_customer_id uuid,
    p_notes       text,
    p_items       jsonb,    -- [{ "part_id": text|null, "service_id": uuid|null, "quantidade": int, "preco_aplicado": numeric }]
    p_discount    numeric,
    p_increment   numeric,
    p_payments    jsonb,    -- [{ "method": text, "amount": numeric }] (só para 'finalizada')
    p_receipt     jsonb,    -- snapshot do recibo montado no frontend (itens com nome)
    p_customer_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_store_id   uuid := public.get_user_store_id();
    v_comanda_id uuid;
    v_old_status text;
    v_subtotal   numeric;
    v_total      numeric;
    v_short_id   text;
    v_nota_id    uuid;
    v_pgtos      text;
    r            record;
BEGIN
    IF v_store_id IS NULL THEN
        RAISE EXCEPTION 'Usuário sem loja vinculada' USING ERRCODE = '42501';
    END IF;
    IF p_status NOT IN ('aberta', 'finalizada') THEN
        RAISE EXCEPTION 'Status inválido: %', p_status;
    END IF;
    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'A comanda não tem itens';
    END IF;

    -- 1. Itens recebidos. Lidos direto do JSON com jsonb_to_recordset
    --    (sem tabela temporária, que exigiria privilégio TEMP para o usuário).
    IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_items) AS x(part_id text, service_id uuid, quantidade int, preco_aplicado numeric) WHERE quantidade IS NULL OR quantidade <= 0) THEN
        RAISE EXCEPTION 'Quantidade inválida em um dos itens';
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_items) AS x(part_id text, service_id uuid, quantidade int, preco_aplicado numeric) WHERE (nullif(part_id, '') IS NULL) = (service_id IS NULL)) THEN
        RAISE EXCEPTION 'Cada item precisa ser uma peça ou um serviço';
    END IF;

    -- 2. Comanda existente: trava a linha e confere se ainda está aberta
    IF p_comanda_id IS NOT NULL THEN
        SELECT status INTO v_old_status
        FROM public.comandas
        WHERE id = p_comanda_id AND store_id = v_store_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Comanda não encontrada';
        END IF;
        IF v_old_status <> 'aberta' THEN
            RAISE EXCEPTION 'Esta comanda já está % e não pode ser alterada', v_old_status;
        END IF;
    END IF;

    -- 3. Delta de estoque por peça = novo - já reservado na comanda.
    --    Calculado no banco (não confia no que o navegador acha que já baixou).
    FOR r IN
        SELECT coalesce(n.part_id, o.part_id) AS part_id,
               coalesce(n.qtd, 0) - coalesce(o.qtd, 0) AS delta
        FROM (SELECT part_id, sum(quantidade) AS qtd
                FROM jsonb_to_recordset(p_items) AS x(part_id text, service_id uuid, quantidade int, preco_aplicado numeric)
               WHERE nullif(part_id, '') IS NOT NULL GROUP BY part_id) n
        FULL JOIN (SELECT part_id, sum(quantidade) AS qtd FROM public.comanda_items
                   WHERE p_comanda_id IS NOT NULL AND comanda_id = p_comanda_id
                     AND part_id IS NOT NULL GROUP BY part_id) o
          ON o.part_id = n.part_id
        ORDER BY 1  -- ordem fixa evita deadlock entre vendas simultâneas
    LOOP
        IF r.delta > 0 THEN
            -- Baixa condicional: só aplica se houver estoque. A linha fica travada
            -- até o fim da transação, então duas vendas não "somem" uma com a outra.
            UPDATE public.parts
               SET quantidade_estoque = quantidade_estoque - r.delta
             WHERE id = r.part_id AND store_id = v_store_id
               AND coalesce(quantidade_estoque, 0) >= r.delta;
            IF NOT FOUND THEN
                RAISE EXCEPTION 'Estoque insuficiente para "%"',
                    coalesce((SELECT nome FROM public.parts WHERE id = r.part_id), 'item')
                    USING ERRCODE = 'P0001', HINT = 'ESTOQUE_INSUFICIENTE';
            END IF;
        ELSIF r.delta < 0 THEN
            UPDATE public.parts
               SET quantidade_estoque = coalesce(quantidade_estoque, 0) - r.delta
             WHERE id = r.part_id AND store_id = v_store_id;
        END IF;
    END LOOP;

    -- 4. Totais calculados no banco
    SELECT coalesce(sum(quantidade * coalesce(preco_aplicado, 0)), 0) INTO v_subtotal
    FROM jsonb_to_recordset(p_items) AS x(part_id text, service_id uuid, quantidade int, preco_aplicado numeric);
    v_total := greatest(0, v_subtotal - coalesce(p_discount, 0) + coalesce(p_increment, 0));

    SELECT string_agg(p->>'method', ', ') INTO v_pgtos
    FROM jsonb_array_elements(coalesce(p_payments, '[]'::jsonb)) AS p;

    -- 5. Comanda
    IF p_comanda_id IS NULL THEN
        INSERT INTO public.comandas (status, total_value, finished_at, metodo_pagamento,
                                     store_id, customer_id, notes)
        VALUES (p_status, v_total,
                CASE WHEN p_status = 'finalizada' THEN now() END,
                CASE WHEN p_status = 'finalizada' THEN coalesce(v_pgtos, '') ELSE 'PENDENTE' END,
                v_store_id, p_customer_id, p_notes)
        RETURNING id INTO v_comanda_id;
    ELSE
        v_comanda_id := p_comanda_id;
        UPDATE public.comandas
           SET status = p_status,
               total_value = v_total,
               finished_at = CASE WHEN p_status = 'finalizada' THEN now() ELSE finished_at END,
               metodo_pagamento = CASE WHEN p_status = 'finalizada' THEN coalesce(v_pgtos, '') ELSE 'PENDENTE' END,
               customer_id = p_customer_id,
               notes = p_notes
         WHERE id = v_comanda_id;
        DELETE FROM public.comanda_items WHERE comanda_id = v_comanda_id;
    END IF;

    INSERT INTO public.comanda_items (comanda_id, part_id, service_id, quantidade, preco_aplicado, store_id)
    SELECT v_comanda_id, nullif(part_id, ''), service_id, quantidade, coalesce(preco_aplicado, 0), v_store_id
    FROM jsonb_to_recordset(p_items) AS x(part_id text, service_id uuid, quantidade int, preco_aplicado numeric);

    -- 6. Financeiro: só quando finalizada
    IF p_status = 'finalizada' THEN
        v_short_id := upper(split_part(v_comanda_id::text, '-', 1));

        INSERT INTO public.notas (comanda_id, conteudo_recibo, store_id, customer_id)
        VALUES (
            v_comanda_id,
            coalesce(p_receipt, '{}'::jsonb) || jsonb_build_object(
                'subtotal', v_subtotal,
                'desconto', coalesce(p_discount, 0),
                'acrescimo', coalesce(p_increment, 0),
                'total', v_total,
                'pagamento', coalesce(v_pgtos, '')),
            v_store_id, p_customer_id)
        RETURNING id INTO v_nota_id;

        -- FIADO e PENDENTE não entram no caixa (mesma regra do frontend antigo)
        INSERT INTO public.cash_flow (store_id, type, amount, description)
        SELECT v_store_id, 'entrada', (p->>'amount')::numeric,
               format('[%s] Venda #%s (%s)', upper(p->>'method'), v_short_id,
                      coalesce(nullif(p_customer_name, ''), 'Consumidor'))
        FROM jsonb_array_elements(coalesce(p_payments, '[]'::jsonb)) AS p
        WHERE upper(p->>'method') NOT IN ('FIADO', 'PENDENTE')
          AND coalesce((p->>'amount')::numeric, 0) > 0;
    END IF;

    RETURN jsonb_build_object(
        'comanda_id', v_comanda_id,
        'nota_id', v_nota_id,
        'subtotal', v_subtotal,
        'total', v_total);
END;
$$;

CREATE OR REPLACE FUNCTION public.cancelar_comanda(p_comanda_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_store_id uuid := public.get_user_store_id();
    v_status   text;
BEGIN
    IF v_store_id IS NULL THEN
        RAISE EXCEPTION 'Usuário sem loja vinculada' USING ERRCODE = '42501';
    END IF;

    SELECT status INTO v_status
    FROM public.comandas
    WHERE id = p_comanda_id AND store_id = v_store_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comanda não encontrada';
    END IF;
    IF v_status <> 'aberta' THEN
        RAISE EXCEPTION 'Só é possível cancelar comandas abertas (status atual: %)', v_status;
    END IF;

    -- Devolve ao estoque o que estava reservado na comanda
    UPDATE public.parts p
       SET quantidade_estoque = coalesce(p.quantidade_estoque, 0) + ci.qtd
      FROM (SELECT part_id, sum(quantidade) AS qtd
              FROM public.comanda_items
             WHERE comanda_id = p_comanda_id AND part_id IS NOT NULL
             GROUP BY part_id) ci
     WHERE p.id = ci.part_id AND p.store_id = v_store_id;

    UPDATE public.comandas
       SET status = 'cancelada',
           total_value = 0,
           notes = btrim('[CANCELADA] ' || coalesce(notes, ''))
     WHERE id = p_comanda_id;
END;
$$;

-- Só usuários logados chamam as funções (o RLS ainda filtra por loja).
REVOKE EXECUTE ON FUNCTION public.salvar_comanda(uuid, text, uuid, text, jsonb, numeric, numeric, jsonb, jsonb, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.cancelar_comanda(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.salvar_comanda(uuid, text, uuid, text, jsonb, numeric, numeric, jsonb, jsonb, text) TO authenticated;
GRANT  EXECUTE ON FUNCTION public.cancelar_comanda(uuid) TO authenticated;
