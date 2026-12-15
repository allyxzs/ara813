// quadrinhos.ts — núcleo do ARA 813 Quadrinhos.
//
// Parser de roteiro de HQ (PAGINA/QUADRO/descrição/FALA/PENSAMENTO/
// NARRACAO/ONOMATOPEIA), resolvedor de layout de quadros na página,
// lettering (quebra de texto em balões com estimativa de largura,
// balão elíptico/retangular com rabicho em SVG), exportação da página
// inteira em SVG e estatísticas de leitura. Zero dependências.

export type TipoFala = "fala" | "pensamento" | "narracao" | "onomatopeia";

export interface Fala {
  tipo: TipoFala;
  personagem: string; // "" para narração/onomatopeia
  texto: string;
}

export interface Quadro {
  numero: number;
  destaque: boolean;
  descricao: string;
  falas: Fala[];
}

export interface PaginaRoteiro {
  numero: number;
  quadros: Quadro[];
}

export interface Roteiro {
  paginas: PaginaRoteiro[];
}

export class ErroQuadrinhos extends Error {}

// Formato do roteiro (texto puro, pt-BR, tolerante a acentos nas chaves):
//
//   PAGINA 1
//   QUADRO 1 [grande]
//   Descrição livre do quadro, uma ou mais linhas.
//   FALA LIA: texto da fala
//   PENSAMENTO LIA: texto do pensamento
//   NARRACAO: texto da caixa de narração
//   ONOMATOPEIA: BOOM!
//
// Linhas começando com # são comentários. "QUADRO 2 grande" ou
// "QUADRO 2 [destaque]" marca quadro de destaque (largura total).
export function analisarRoteiro(texto: string): Roteiro {
  const paginas: PaginaRoteiro[] = [];
  let pagina: PaginaRoteiro | null = null;
  let quadro: Quadro | null = null;

  const garantirPagina = (): PaginaRoteiro => {
    if (!pagina) {
      pagina = { numero: paginas.length + 1, quadros: [] };
      paginas.push(pagina);
    }
    return pagina;
  };

  for (const linhaBruta of texto.split(/\r?\n/)) {
    const linha = linhaBruta.trim();
    if (linha === "" || linha.startsWith("#")) continue;

    const mPagina = linha.match(/^P[ÁA]GINA\s+(\d+)\s*$/i);
    if (mPagina) {
      pagina = { numero: Number(mPagina[1]), quadros: [] };
      paginas.push(pagina);
      quadro = null;
      continue;
    }
    const mQuadro = linha.match(/^QUADRO\s+(\d+)\s*(\[?(grande|destaque|amplo)\]?)?\s*$/i);
    if (mQuadro) {
      quadro = {
        numero: Number(mQuadro[1]),
        destaque: Boolean(mQuadro[2]),
        descricao: "",
        falas: [],
      };
      garantirPagina().quadros.push(quadro);
      continue;
    }
    const mFala = linha.match(/^(FALA|PENSAMENTO)\s+([^:]+):\s*(.+)$/i);
    if (mFala) {
      if (!quadro) throw new ErroQuadrinhos(`fala fora de quadro: "${linha}"`);
      quadro.falas.push({
        tipo: mFala[1].toUpperCase() === "FALA" ? "fala" : "pensamento",
        personagem: mFala[2].trim(),
        texto: mFala[3].trim(),
      });
      continue;
    }
    const mNarracao = linha.match(/^NARRA[ÇC][ÃA]O\s*:\s*(.+)$/i);
    if (mNarracao) {
      if (!quadro) throw new ErroQuadrinhos(`narração fora de quadro: "${linha}"`);
      quadro.falas.push({ tipo: "narracao", personagem: "", texto: mNarracao[1].trim() });
      continue;
    }
    const mOno = linha.match(/^ONOMATOPEIA\s*:\s*(.+)$/i);
    if (mOno) {
      if (!quadro) throw new ErroQuadrinhos(`onomatopeia fora de quadro: "${linha}"`);
      quadro.falas.push({ tipo: "onomatopeia", personagem: "", texto: mOno[1].trim() });
      continue;
    }
    // qualquer outra linha é descrição do quadro atual
    if (!quadro) {
      throw new ErroQuadrinhos(`texto fora de quadro: "${linha}" (comece com PAGINA/QUADRO)`);
    }
    quadro.descricao = quadro.descricao ? `${quadro.descricao} ${linha}` : linha;
  }

  if (paginas.length === 0 || paginas.every((p) => p.quadros.length === 0)) {
    throw new ErroQuadrinhos("roteiro sem quadros: use PAGINA n / QUADRO n");
  }
  return { paginas };
}

// ---- Layout de quadros na página ----

export interface Retangulo {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface QuadroPosicionado {
  quadro: Quadro;
  ret: Retangulo;
  linha: number;
}

export const PAGINA_LARGURA = 800;
export const PAGINA_ALTURA = 1100;
const MARGEM = 40;
const CALHA = 16; // gutter entre quadros

// Resolve o layout: quadros de destaque ocupam uma linha inteira;
// os demais entram em pares lado a lado (o último ímpar ocupa a
// linha toda). A altura das linhas é proporcional ao peso
// (destaque 1,6; normal 1) dentro da área útil da página.
export function resolverLayout(pagina: PaginaRoteiro): QuadroPosicionado[] {
  const linhas: Quadro[][] = [];
  let pendentes: Quadro[] = [];
  const fecharPar = () => {
    if (pendentes.length > 0) {
      linhas.push(pendentes);
      pendentes = [];
    }
  };
  for (const q of pagina.quadros) {
    if (q.destaque) {
      fecharPar();
      linhas.push([q]);
    } else {
      pendentes.push(q);
      if (pendentes.length === 2) fecharPar();
    }
  }
  fecharPar();

  const utilL = PAGINA_LARGURA - 2 * MARGEM;
  const utilA = PAGINA_ALTURA - 2 * MARGEM;
  const pesos = linhas.map((l) => (l.length === 1 && l[0].destaque ? 1.6 : 1));
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const alturaLinhas = utilA - CALHA * (linhas.length - 1);

  const posicionados: QuadroPosicionado[] = [];
  let y = MARGEM;
  linhas.forEach((linhaQuadros, indiceLinha) => {
    const altura = (alturaLinhas * pesos[indiceLinha]) / somaPesos;
    const larguraCada =
      linhaQuadros.length === 1 ? utilL : (utilL - CALHA) / 2;
    linhaQuadros.forEach((q, i) => {
      posicionados.push({
        quadro: q,
        linha: indiceLinha,
        ret: {
          x: MARGEM + i * (larguraCada + CALHA),
          y,
          largura: larguraCada,
          altura,
        },
      });
    });
    y += altura + CALHA;
  });
  return posicionados;
}

// ---- Lettering: quebra de texto e balões ----

export const TAMANHO_FONTE = 15;
const LARGURA_CARACTERE = 7.2; // estimativa média em fonte de HQ a 15px
const ALTURA_LINHA = 18;

export function larguraEstimada(texto: string): number {
  return texto.length * LARGURA_CARACTERE;
}

// Quebra o texto em linhas que caibam em larguraMax (estimativa de
// largura por caractere), sem partir palavras — palavra maior que a
// linha fica sozinha e estoura, para o alerta de balão lotado pegar.
export function quebrarTexto(texto: string, larguraMax: number): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    const candidata = atual ? `${atual} ${palavra}` : palavra;
    if (atual && larguraEstimada(candidata) > larguraMax) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = candidata;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length > 0 ? linhas : [""];
}

export interface Balao {
  fala: Fala;
  linhas: string[];
  ret: Retangulo; // caixa do balão
  ancoraX: number; // ponto do rabicho (boca do personagem)
  ancoraY: number;
  palavras: number;
  lotado: boolean;
  motivoLotado: string;
}

export function contarPalavras(texto: string): number {
  return texto.split(/\s+/).filter(Boolean).length;
}

// Posiciona os balões de um quadro: falas/pensamentos empilham do topo
// alternando esquerda/direita (ordem de leitura), narração vira caixa
// no topo, onomatopeia fica no centro. Balão lotado: >25 palavras,
// >5 linhas ou área >35% do quadro.
export function posicionarBaloes(pos: QuadroPosicionado): Balao[] {
  const { ret } = pos;
  const baloes: Balao[] = [];
  let yCursor = ret.y + 12;
  let lado = 0;
  for (const fala of pos.quadro.falas) {
    if (fala.tipo === "onomatopeia") {
      baloes.push({
        fala,
        linhas: [fala.texto],
        ret: { x: ret.x, y: ret.y + ret.altura / 2 - 24, largura: ret.largura, altura: 48 },
        ancoraX: ret.x + ret.largura / 2,
        ancoraY: ret.y + ret.altura / 2,
        palavras: contarPalavras(fala.texto),
        lotado: false,
        motivoLotado: "",
      });
      continue;
    }
    const larguraMaxTexto = Math.min(ret.largura - 56, 240);
    const linhas = quebrarTexto(fala.texto, larguraMaxTexto);
    const larguraTexto = Math.max(...linhas.map(larguraEstimada));
    const larguraBalao = Math.min(larguraTexto + 36, ret.largura - 20);
    const alturaBalao = linhas.length * ALTURA_LINHA + 24;
    let x: number;
    if (fala.tipo === "narracao") {
      x = ret.x + 10;
    } else {
      x = lado % 2 === 0 ? ret.x + 12 : ret.x + ret.largura - larguraBalao - 12;
      lado++;
    }
    const balao: Balao = {
      fala,
      linhas,
      ret: { x, y: yCursor, largura: larguraBalao, altura: alturaBalao },
      ancoraX: x + larguraBalao / 2 + (x < ret.x + ret.largura / 2 ? 30 : -30),
      ancoraY: Math.min(yCursor + alturaBalao + 52, ret.y + ret.altura - 18),
      palavras: contarPalavras(fala.texto),
      lotado: false,
      motivoLotado: "",
    };
    const motivos: string[] = [];
    if (balao.palavras > 25) motivos.push(`${balao.palavras} palavras (máx. recomendado 25)`);
    if (linhas.length > 5) motivos.push(`${linhas.length} linhas (máx. recomendado 5)`);
    const fracaoArea = (larguraBalao * alturaBalao) / (ret.largura * ret.altura);
    if (fracaoArea > 0.35) motivos.push(`ocupa ${Math.round(fracaoArea * 100)}% do quadro`);
    balao.lotado = motivos.length > 0;
    balao.motivoLotado = motivos.join("; ");
    baloes.push(balao);
    yCursor += alturaBalao + 10;
  }
  return baloes;
}

// ---- Estatísticas ----

export interface Estatisticas {
  paginas: number;
  quadros: number;
  quadrosPorPagina: number;
  falas: number;
  palavrasTotais: number;
  palavrasPorBalao: number;
  baloesLotados: { pagina: number; quadro: number; personagem: string; motivo: string }[];
  personagens: string[];
}

export function estatisticas(roteiro: Roteiro): Estatisticas {
  let quadros = 0;
  let falas = 0;
  let palavras = 0;
  const lotados: Estatisticas["baloesLotados"] = [];
  const personagens = new Set<string>();
  for (const pagina of roteiro.paginas) {
    quadros += pagina.quadros.length;
    for (const pos of resolverLayout(pagina)) {
      for (const balao of posicionarBaloes(pos)) {
        if (balao.fala.tipo === "onomatopeia") continue;
        falas++;
        palavras += balao.palavras;
        if (balao.fala.personagem) personagens.add(balao.fala.personagem);
        if (balao.lotado) {
          lotados.push({
            pagina: pagina.numero,
            quadro: pos.quadro.numero,
            personagem: balao.fala.personagem || "(narração)",
            motivo: balao.motivoLotado,
          });
        }
      }
    }
  }
  return {
    paginas: roteiro.paginas.length,
    quadros,
    quadrosPorPagina: quadros / roteiro.paginas.length,
    falas,
    palavrasTotais: palavras,
    palavrasPorBalao: falas > 0 ? palavras / falas : 0,
    baloesLotados: lotados,
    personagens: [...personagens].sort(),
  };
}

// ---- Exportação da página em SVG ----

function escaparXml(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function svgBalao(balao: Balao): string {
  const { ret, fala } = balao;
  const cx = ret.x + ret.largura / 2;
  const cy = ret.y + ret.altura / 2;
  const partes: string[] = [];
  if (fala.tipo === "onomatopeia") {
    partes.push(
      `<text x="${cx.toFixed(1)}" y="${(cy + 16).toFixed(1)}" font-family="Verdana,sans-serif" font-size="44" font-weight="bold" fill="#b03a2e" stroke="#2b2b2b" stroke-width="1.2" text-anchor="middle" transform="rotate(-6 ${cx.toFixed(1)} ${cy.toFixed(1)})">${escaparXml(fala.texto)}</text>`,
    );
    return partes.join("\n");
  }
  if (fala.tipo === "narracao") {
    partes.push(
      `<rect x="${ret.x.toFixed(1)}" y="${ret.y.toFixed(1)}" width="${ret.largura.toFixed(1)}" height="${ret.altura.toFixed(1)}" fill="#fdf3c8" stroke="#2b2b2b" stroke-width="2"/>`,
    );
  } else {
    // rabicho: triângulo da borda do balão até a boca do personagem
    const baseX = cx + (balao.ancoraX > cx ? 14 : -14);
    partes.push(
      `<polygon points="${baseX.toFixed(1)},${(ret.y + ret.altura - 4).toFixed(1)} ${(baseX + (balao.ancoraX > cx ? -22 : 22)).toFixed(1)},${(ret.y + ret.altura - 10).toFixed(1)} ${balao.ancoraX.toFixed(1)},${balao.ancoraY.toFixed(1)}" fill="#ffffff" stroke="#2b2b2b" stroke-width="2"/>`,
    );
    if (fala.tipo === "pensamento") {
      // balão de pensamento: elipse com bolhinhas no rabicho
      partes.push(
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(ret.largura / 2).toFixed(1)}" ry="${(ret.altura / 2).toFixed(1)}" fill="#ffffff" stroke="#2b2b2b" stroke-width="2" stroke-dasharray="5 4"/>`,
      );
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const bx = cx + (balao.ancoraX - cx) * t;
        const by = ret.y + ret.altura + (balao.ancoraY - (ret.y + ret.altura)) * t;
        partes.push(
          `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${(7 - i * 1.6).toFixed(1)}" fill="#ffffff" stroke="#2b2b2b" stroke-width="1.6"/>`,
        );
      }
    } else {
      partes.push(
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(ret.largura / 2).toFixed(1)}" ry="${(ret.altura / 2).toFixed(1)}" fill="#ffffff" stroke="#2b2b2b" stroke-width="2"/>`,
      );
    }
  }
  const inicioY = cy - ((balao.linhas.length - 1) * ALTURA_LINHA) / 2 + 5;
  balao.linhas.forEach((linha, i) => {
    partes.push(
      `<text x="${cx.toFixed(1)}" y="${(inicioY + i * ALTURA_LINHA).toFixed(1)}" font-family="Verdana,sans-serif" font-size="${TAMANHO_FONTE}" fill="#1a1a1a" text-anchor="middle">${escaparXml(linha)}</text>`,
    );
  });
  return partes.join("\n");
}

// Página inteira em SVG: quadros numerados, descrição como legenda
// discreta no rodapé do quadro, balões com rabicho e onomatopeias.
export function paginaParaSvg(pagina: PaginaRoteiro, larguraSaida = PAGINA_LARGURA): string {
  const escala = larguraSaida / PAGINA_LARGURA;
  const alturaSaida = Math.round(PAGINA_ALTURA * escala);
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${larguraSaida}" height="${alturaSaida}" viewBox="0 0 ${PAGINA_LARGURA} ${PAGINA_ALTURA}">`,
    `<rect width="${PAGINA_LARGURA}" height="${PAGINA_ALTURA}" fill="#fdfaf2"/>`,
  ];
  for (const pos of resolverLayout(pagina)) {
    const { ret, quadro } = pos;
    partes.push(
      `<rect x="${ret.x.toFixed(1)}" y="${ret.y.toFixed(1)}" width="${ret.largura.toFixed(1)}" height="${ret.altura.toFixed(1)}" fill="#ffffff" stroke="#1a1a1a" stroke-width="3"/>`,
    );
    // número do quadro no canto
    partes.push(
      `<circle cx="${(ret.x + 18).toFixed(1)}" cy="${(ret.y + 18).toFixed(1)}" r="12" fill="#1a1a1a"/>`,
      `<text x="${(ret.x + 18).toFixed(1)}" y="${(ret.y + 23).toFixed(1)}" font-family="Verdana,sans-serif" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">${quadro.numero}</text>`,
    );
    if (quadro.descricao) {
      const linhasDesc = quebrarTexto(quadro.descricao, ret.largura - 28).slice(0, 2);
      linhasDesc.forEach((linha, i) => {
        partes.push(
          `<text x="${(ret.x + 14).toFixed(1)}" y="${(ret.y + ret.altura - 12 - (linhasDesc.length - 1 - i) * 15).toFixed(1)}" font-family="Georgia,serif" font-size="12" font-style="italic" fill="#7a7264">${escaparXml(linha)}</text>`,
        );
      });
    }
    for (const balao of posicionarBaloes(pos)) {
      partes.push(svgBalao(balao));
    }
  }
  partes.push(
    `<text x="${PAGINA_LARGURA / 2}" y="${PAGINA_ALTURA - 12}" font-family="Georgia,serif" font-size="13" fill="#7a7264" text-anchor="middle">— página ${pagina.numero} —</text>`,
    "</svg>",
  );
  return partes.join("\n") + "\n";
}
