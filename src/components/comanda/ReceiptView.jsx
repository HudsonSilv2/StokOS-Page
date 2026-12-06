import React from 'react';

const brl = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Recibo não fiscal (usado na tela de sucesso e na prévia).
 * `phone` vem da loja (stores.phone); se não houver, a linha de contato não aparece.
 */
const ReceiptView = ({ data, storeName, phone, showFooter = true }) => (
    <>
        <div className="text-center border-b border-dashed border-black pb-4 mb-4">
            <h2 className="text-xl font-black leading-none mb-1 text-black tracking-tighter">{storeName?.toUpperCase() || 'STOKOS ERP'}</h2>
            <p className="text-[10px] font-black text-black">COMPROVANTE NÃO FISCAL</p>
            <div className="mt-4 text-[10px] font-bold text-black space-y-0.5 text-left border-t border-dashed border-black pt-4">
                <div className="flex justify-between"><span>DATA:</span> <span>{new Date(data.data).toLocaleString('pt-BR')}</span></div>
                <div className="flex justify-between"><span>DOC:</span> <span>{data.comandaId.split('-')[0].toUpperCase()}</span></div>
                <div className="flex justify-between"><span>PGTO:</span> <span>{data.pagamento || 'N/A'}</span></div>
                <div className="flex justify-between font-black"><span>CLIENTE:</span> <span>{data.customerName?.toUpperCase() || 'CONSUMIDOR'}</span></div>
            </div>
        </div>

        <table className="w-full text-left text-[11px] mb-4 text-black">
            <thead>
                <tr className="border-b border-dashed border-black uppercase text-black">
                    <th className="py-1 font-black text-black">Item</th>
                    <th className="py-1 text-center font-black text-black">Qtd</th>
                    <th className="py-1 text-right font-black text-black">Total</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-black">
                {data.items.map((item, idx) => (
                    <tr key={idx}>
                        <td className="py-2 text-[10px] leading-tight pr-2">{item.nome}</td>
                        <td className="py-2 text-center">{item.qtd}</td>
                        <td className="py-2 text-right">R$ {item.total.toFixed(2)}</td>
                    </tr>
                ))}
            </tbody>
        </table>

        <div className="border-t border-dashed border-black pt-4 text-right text-black">
            <div className="space-y-0.5">
                {(data.desconto > 0 || data.acrescimo > 0) && (
                    <div className="text-[10px] flex justify-between font-black text-black">
                        <span>Subtotal:</span>
                        <span>R$ {data.subtotal.toFixed(2)}</span>
                    </div>
                )}
                {data.desconto > 0 && (
                    <div className="text-[10px] flex justify-between font-black text-black">
                        <span>Desconto:</span>
                        <span>- R$ {data.desconto.toFixed(2)}</span>
                    </div>
                )}
                {data.acrescimo > 0 && (
                    <div className="text-[10px] flex justify-between font-black text-black">
                        <span>Acréscimo:</span>
                        <span>+ R$ {data.acrescimo.toFixed(2)}</span>
                    </div>
                )}
            </div>
            <div className="text-base font-black flex justify-between items-end pt-2 text-black mt-2 border-t border-black/10">
                <span className="text-[10px] mb-1">TOTAL:</span>
                <span>{brl(data.total)}</span>
            </div>
        </div>

        {showFooter && (
            <div className="mt-8 pt-4 border-t border-dashed border-black text-center text-[10px] text-black uppercase">
                <p className="font-bold">Agradecemos a preferência!</p>
                <p className="font-black text-black my-2">CONFERIR PRODUTO NA HORA DA COMPRA</p>
                {phone && <p className="font-black text-xs border border-black py-1 px-4 inline-block">CONTATO: {phone}</p>}
                <p className="mt-4 font-bold text-[8px] opacity-50">Gerado via StokOS</p>
            </div>
        )}
    </>
);

export default ReceiptView;
