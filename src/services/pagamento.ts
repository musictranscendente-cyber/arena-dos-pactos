// Compra de Gemas com dinheiro (Google Play Billing). Só existe no app da Play Store; no site e no APK avisa onde comprar.
// Fluxo de cada compra: a Play cobra → o jogo entrega as Gemas (uma vez só por compra) → "consome" a compra na Play
// (assim o pacote pode ser comprado de novo). Se o app fechar no meio, ao abrir de novo as compras pendentes são entregues.
// Pagamento pendente (ex.: boleto): as Gemas só chegam quando a Play confirmar o pagamento.
import { Capacitor } from '@capacitor/core';
import { idConta } from './nuvem';

export interface Pacote { id: string; gemas: number; bonus: number; preco: string }

/** Pacotes de Gemas (os IDs são os mesmos cadastrados no Play Console e não podem mudar). Preço padrão só para exibir fora da Play. */
export const PACOTES: readonly Pacote[] = [
  { id: 'gemas_100', gemas: 100, bonus: 0, preco: 'R$ 4,90' },
  { id: 'gemas_550', gemas: 550, bonus: 10, preco: 'R$ 19,90' },
  { id: 'gemas_1200', gemas: 1200, bonus: 20, preco: 'R$ 39,90' },
  { id: 'gemas_2600', gemas: 2600, bonus: 30, preco: 'R$ 79,90' },
];

const NA_PLAY = Capacitor.isNativePlatform() && import.meta.env.VITE_LOJA === 'play';
const ENTREGUES = 'arena-dos-pactos:compras-entregues';
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export type SituacaoPagamento = 'fora' | 'carregando' | 'pronto' | 'indisponivel';
let situacao: SituacaoPagamento = NA_PLAY ? 'carregando' : 'fora';
/** Preço de cada pacote como a Play mostra (já na moeda do jogador). */
const precos = new Map<string, string>();
let entregar: (gemas: number) => void = () => {};

export const situacaoPagamento = () => situacao;
export const precoDe = (p: Pacote) => precos.get(p.id) ?? p.preco;
export const pacoteDisponivel = (p: Pacote) => situacao === 'pronto' && precos.has(p.id);

const plugin = () => import('@capgo/native-purchases');

function lerEntregues(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(ENTREGUES) ?? '[]') as string[]); } catch { return new Set(); }
}
function marcarEntregue(token: string): void {
  try {
    const s = lerEntregues(); s.add(token);
    localStorage.setItem(ENTREGUES, JSON.stringify([...s].slice(-200)));
  } catch { /* sem armazenamento */ }
}

/** Anota a venda no Supabase (tabela "compras", ver supabase/compras.sql) para você acompanhar e ajudar quem reclamar. */
function anotarVenda(t: { produto: string; gemas: number; token: string; pedido?: string }): void {
  if (!URL || !CHAVE) return;
  void fetch(`${URL}/rest/v1/compras`, {
    method: 'POST', keepalive: true,
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json', Prefer: 'return=minimal,resolution=ignore-duplicates' },
    body: JSON.stringify({ token: t.token, produto: t.produto, gemas: t.gemas, pedido: t.pedido ?? null, conta: idConta() }),
  }).catch(() => { /* sem internet: a compra já foi entregue no jogo */ });
}

interface CompraPlay { productIdentifier: string; purchaseToken?: string; purchaseState?: string; orderId?: string }

/** Entrega as Gemas de uma compra (só uma vez) e consome a compra na Play. */
async function processar(t: CompraPlay): Promise<'ok' | 'pendente' | 'erro'> {
  if (t.purchaseState !== undefined && t.purchaseState !== '1') return 'pendente';
  const pac = PACOTES.find(p => p.id === t.productIdentifier);
  if (!pac || !t.purchaseToken) return 'erro';
  if (!lerEntregues().has(t.purchaseToken)) {
    entregar(pac.gemas);
    marcarEntregue(t.purchaseToken);
    anotarVenda({ produto: pac.id, gemas: pac.gemas, token: t.purchaseToken, pedido: t.orderId });
  }
  // consumir = confirmar a compra na Play e liberar o pacote para comprar de novo (se falhar, tenta na próxima abertura)
  const { NativePurchases } = await plugin();
  await NativePurchases.consumePurchase({ purchaseToken: t.purchaseToken }).catch(() => undefined);
  return 'ok';
}

/**
 * Liga os pagamentos: confere se a Play aceita compras, busca os preços e entrega compras que ficaram pela metade.
 * `aoEntregar` soma as Gemas no progresso e salva.
 */
export async function iniciarPagamentos(aoEntregar: (gemas: number) => void): Promise<void> {
  entregar = aoEntregar;
  if (!NA_PLAY) return;
  try {
    const { NativePurchases, PURCHASE_TYPE } = await plugin();
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) { situacao = 'indisponivel'; return; }
    const { products } = await NativePurchases.getProducts({ productIdentifiers: PACOTES.map(p => p.id), productType: PURCHASE_TYPE.INAPP });
    for (const p of products) precos.set(p.identifier, p.priceString);
    situacao = 'pronto';
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
    for (const c of purchases) await processar(c);
  } catch {
    situacao = precos.size ? 'pronto' : 'indisponivel';
  }
}

export type ResultadoCompra = 'ok' | 'pendente' | 'cancelada' | 'erro';

/** Abre a tela de pagamento da Play para o pacote. */
export async function comprarPacote(id: string): Promise<ResultadoCompra> {
  if (!NA_PLAY) return 'erro';
  try {
    const { NativePurchases, PURCHASE_TYPE } = await plugin();
    const conta = idConta();
    const t = await NativePurchases.purchaseProduct({
      productIdentifier: id, productType: PURCHASE_TYPE.INAPP, quantity: 1,
      isConsumable: false, autoAcknowledgePurchases: false,
      ...(conta ? { appAccountToken: conta } : {}),
    });
    return await processar(t);
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? e).toLowerCase();
    return /cancel/.test(msg) ? 'cancelada' : 'erro';
  }
}
