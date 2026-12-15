// demo.ts — roteiro fixo da demonstração do ARA 813 (determinístico,
// offline). O mesmo texto vive em exemplo/roteiro-exemplo.txt.

import { analisarRoteiro, estatisticas, resolverLayout } from "./quadrinhos.ts";
import type { Estatisticas, Roteiro } from "./quadrinhos.ts";

export const ROTEIRO_DEMO = `# ARA 813 — roteiro de demonstração
PAGINA 1
QUADRO 1 grande
Plano aberto: a cidade acorda sob neblina, sino da torre ao fundo.
NARRACAO: Naquela manhã, a neblina guardava um segredo.
ONOMATOPEIA: BOMM!

QUADRO 2
Lia aperta o cachecol e encara a ponte.
FALA LIA: Você ouviu isso também?
PENSAMENTO LIA: Não era só o sino...

QUADRO 3
Theo surge de bicicleta, freando na calçada molhada.
FALA THEO: Ouvi. E não veio da torre.
ONOMATOPEIA: SKREEE

QUADRO 4
Close: pegadas enormes e molhadas cruzam a praça.
FALA LIA: Então a gente segue as pegadas.
FALA THEO: Eu levo a lanterna. Você leva a coragem.

PAGINA 2
QUADRO 1
A dupla entra no beco estreito entre a padaria e o sebo.
NARRACAO: O beco cheirava a chuva e papel velho.

QUADRO 2 grande
Revelação: um robô gigante e enferrujado dorme encostado no muro, coberto de musgo.
FALA THEO: Ele... está roncando?
ONOMATOPEIA: ZZZ... CLANC!
`;

export interface ResumoDemo {
  roteiro: Roteiro;
  estatisticas: Estatisticas;
  layoutPagina1: { quadro: number; destaque: boolean; x: number; y: number; largura: number; altura: number }[];
}

export function executarDemo(): ResumoDemo {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  return {
    roteiro,
    estatisticas: estatisticas(roteiro),
    layoutPagina1: resolverLayout(roteiro.paginas[0]).map((pos) => ({
      quadro: pos.quadro.numero,
      destaque: pos.quadro.destaque,
      x: Math.round(pos.ret.x),
      y: Math.round(pos.ret.y),
      largura: Math.round(pos.ret.largura),
      altura: Math.round(pos.ret.altura),
    })),
  };
}

export function relatorioDemo(): string {
  const { roteiro, estatisticas: e, layoutPagina1 } = executarDemo();
  const linhas: string[] = [
    "ARA 813 — Quadrinhos · página de demonstração na prancheta",
    "Roteiro, quadros e lettering de HQs — 100% local, roteiro fixo.",
    "",
    `Roteiro: ${e.paginas} páginas · ${e.quadros} quadros (${e.quadrosPorPagina.toFixed(1)} por página) · personagens: ${e.personagens.join(", ")}`,
    `Lettering: ${e.falas} balões · ${e.palavrasTotais} palavras · ${e.palavrasPorBalao.toFixed(1)} palavras por balão`,
    e.baloesLotados.length === 0
      ? "Balões lotados: nenhum — respiro bom para a arte."
      : `Balões lotados: ${e.baloesLotados.map((b) => `pág. ${b.pagina} quadro ${b.quadro} (${b.motivo})`).join("; ")}`,
    "",
    "Layout da página 1 (800×1100, margem 40, calha 16):",
    ...layoutPagina1.map(
      (q) =>
        `  quadro ${q.quadro}${q.destaque ? " (destaque)" : ""}: x=${q.x} y=${q.y} ${q.largura}×${q.altura}`,
    ),
    "",
    "Estrutura lida pelo parser:",
  ];
  for (const pagina of roteiro.paginas) {
    linhas.push(`  página ${pagina.numero}: ${pagina.quadros.length} quadros`);
    for (const quadro of pagina.quadros) {
      const tipos = quadro.falas.map((f) => f.tipo).join(", ") || "sem falas";
      linhas.push(`    quadro ${quadro.numero}${quadro.destaque ? " [grande]" : ""}: ${tipos}`);
    }
  }
  linhas.push(
    "",
    "Exporte a página desenhada com: ./bin/ara813 pagina",
    "Analise o seu roteiro com:    ./bin/ara813 analisar meu-roteiro.txt",
  );
  return linhas.join("\n") + "\n";
}
