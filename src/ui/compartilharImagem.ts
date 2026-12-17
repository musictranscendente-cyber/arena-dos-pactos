// Compartilhar uma conquista com imagem (subiu de liga, tirou uma lendária): desenha um cartão 1080×1080
// com a arte, o título e o código de convite, e abre o compartilhar do celular (WhatsApp, Instagram...).
import { Capacitor } from '@capacitor/core';
import logoUrl from './img/logo.webp';

const LINK_PLAY = 'https://play.google.com/store/apps/details?id=com.cosmiccitadel.game';

/** Link da Play Store; com código, o convite vai junto (o app preenche sozinho ao abrir pela primeira vez). */
export const linkConvite = (codigo?: string) => (codigo ? `${LINK_PLAY}&referrer=${encodeURIComponent(`convite=${codigo}`)}` : LINK_PLAY);

function carregar(src: string): Promise<HTMLImageElement | null> {
  return new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
}

/** Texto em várias linhas, centralizado, cabendo na largura. */
function escrever(c: CanvasRenderingContext2D, txt: string, y: number, max: number, alt: number): number {
  const palavras = txt.split(' ');
  let linha = '';
  const linhas: string[] = [];
  for (const p of palavras) {
    const t = linha ? `${linha} ${p}` : p;
    if (c.measureText(t).width > max && linha) { linhas.push(linha); linha = p; } else linha = t;
  }
  if (linha) linhas.push(linha);
  linhas.forEach((l, i) => c.fillText(l, 540, y + i * alt));
  return y + linhas.length * alt;
}

/** Desenha o cartão da conquista e devolve como PNG (base64, sem o prefixo). */
export async function desenharConquista(o: { arte: string; titulo: string; sub: string; rodape: string; cor?: string }): Promise<string> {
  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1080;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(540, 420, 80, 540, 540, 760);
  g.addColorStop(0, o.cor ?? '#6a3ad0'); g.addColorStop(.55, '#2a1466'); g.addColorStop(1, '#0b0620');
  c.fillStyle = g; c.fillRect(0, 0, 1080, 1080);
  // estrelinhas
  c.fillStyle = '#ffffffaa';
  for (let i = 0; i < 90; i++) { const x = (i * 397) % 1080, y = (i * 251) % 1080, r = (i % 3) + 1; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // moldura dourada
  c.strokeStyle = '#f6d27a'; c.lineWidth = 14; c.strokeRect(28, 28, 1024, 1024);
  const [logo, arte] = await Promise.all([carregar(logoUrl), carregar(o.arte)]);
  if (logo) { const w = 420, h = w * logo.height / logo.width; c.drawImage(logo, 540 - w / 2, 56, w, h); }
  if (arte) {
    const max = 420, k = Math.min(max / arte.width, max / arte.height), w = arte.width * k, h = arte.height * k;
    c.shadowColor = '#ffcf6a'; c.shadowBlur = 50;
    c.drawImage(arte, 540 - w / 2, 290 + (max - h) / 2, w, h);
    c.shadowBlur = 0;
  }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffe29a'; c.font = 'bold 66px Georgia, serif';
  c.shadowColor = '#000'; c.shadowBlur = 12;
  let y = escrever(c, o.titulo, 790, 960, 70);
  c.fillStyle = '#ffffff'; c.font = '600 40px Georgia, serif';
  y = escrever(c, o.sub, y + 6, 960, 48);
  c.fillStyle = '#d9cff7'; c.font = '34px Georgia, serif';
  escrever(c, o.rodape, Math.max(y + 8, 980), 960, 40);
  return cv.toDataURL('image/png').split(',')[1];
}

/** Abre o compartilhar com a imagem e o texto (no navegador sem suporte a imagem, compartilha só o texto). */
export async function compartilharImagem(png: string, titulo: string, texto: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      const f = await Filesystem.writeFile({ path: `conquista-${Date.now()}.png`, data: png, directory: Directory.Cache });
      await Share.share({ title: titulo, text: texto, files: [f.uri], dialogTitle: titulo });
      return true;
    }
    const bin = Uint8Array.from(atob(png), ch => ch.charCodeAt(0));
    const arquivo = new File([bin], 'cosmic-citadel.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ title: titulo, text: texto, files: [arquivo] }); return true; }
    if (navigator.share) { await navigator.share({ title: titulo, text: texto }); return true; }
    return !!window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  } catch { return false; }
}
