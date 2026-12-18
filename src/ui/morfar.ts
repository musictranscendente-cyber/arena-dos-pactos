// Redesenho sem piscar: em vez de trocar todo o HTML (o que recria imagens e vídeos e deixa a tela
// preta por um instante no celular), compara o HTML novo com o que já está na tela e muda só o que mudou.

function mesmoTipo(a: Node, b: Node): boolean {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  // vídeo com outra fonte: troca o elemento inteiro (mudar o src de um vídeo na tela pisca branco/play no Android)
  if (a.nodeName === 'VIDEO') return (a as Element).getAttribute('src') === (b as Element).getAttribute('src');
  return true;
}

function atualizar(a: Node, b: Node): void {
  if (a.nodeType !== Node.ELEMENT_NODE) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  const ea = a as Element, eb = b as Element;
  for (const at of [...ea.attributes]) if (!eb.hasAttribute(at.name)) ea.removeAttribute(at.name);
  for (const at of [...eb.attributes]) if (ea.getAttribute(at.name) !== at.value) {
    ea.setAttribute(at.name, at.value);
    // campo de texto: o valor mostrado só muda pela propriedade
    if (at.name === 'value' && ea instanceof HTMLInputElement) ea.value = at.value;
  }
  filhos(ea, eb);
}

function filhos(a: Node, b: Node): void {
  const na = [...a.childNodes], nb = [...b.childNodes];
  nb.forEach((y, i) => {
    const x = na[i];
    if (!x) a.appendChild(y);
    else if (mesmoTipo(x, y)) atualizar(x, y);
    else a.replaceChild(y, x);
  });
  for (let i = nb.length; i < na.length; i++) a.removeChild(na[i]);
}

/** Põe `html` dentro de `alvo` mexendo só no que mudou. */
export function morfar(alvo: Element, html: string): void {
  // avisos rápidos (somem sozinhos) não fazem parte do HTML novo: ficam na tela
  const avisos = [...alvo.querySelectorAll(':scope > .hub-aviso')];
  avisos.forEach(a => a.remove());
  const novo = document.createElement('div');
  novo.innerHTML = html;
  filhos(alvo, novo);
  avisos.forEach(a => alvo.appendChild(a));
}
