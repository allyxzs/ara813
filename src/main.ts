// main.ts — CLI do ARA 813 Quadrinhos.
//
//   bin/ara813 demo                    demonstração determinística
//   bin/ara813 analisar [arquivo]      estatísticas do roteiro (ou da demo)
//   bin/ara813 pagina [arquivo] [--pagina N] [--saida arq.svg]
//                                      exporta a página desenhada em SVG
//   bin/ara813 grafico [arquivo]       miniatura da página demo em SVG
//   bin/ara813 serve [--porta 8130]    prancheta web em 127.0.0.1:8130
//   bin/ara813 --version | --help
//
// TypeScript com type stripping do Node 22+, zero dependências.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  analisarRoteiro,
  estatisticas,
  paginaParaSvg,
  ErroQuadrinhos,
} from "./quadrinhos.ts";
import { ROTEIRO_DEMO, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 813 · Quadrinhos ${VERSAO}
Do roteiro ao balão: a página nasce na prancheta, sem sair da máquina.

Roteiro, quadros e lettering de HQs (TypeScript no Node 22+, zero
dependências): parser de roteiro, layout de quadros, quebra de texto
em balões com rabicho, página exportada em SVG e estatísticas.

Uso:
  ./bin/ara813 demo                  demonstração com roteiro fixo
  ./bin/ara813 analisar [arquivo]    estatísticas (padrão: roteiro da demo)
  ./bin/ara813 pagina [arquivo]      imprime a página 1 em SVG
  ./bin/ara813 pagina roteiro.txt --pagina 2 --saida pagina2.svg
  ./bin/ara813 grafico               imprime assets/grafico.svg
  ./bin/ara813 grafico arq.svg       grava o gráfico em arq.svg
  ./bin/ara813 serve                 prancheta em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara813 serve --porta 8130
  ./bin/ara813 --help                esta ajuda

Formato do roteiro:
  PAGINA 1
  QUADRO 1 grande
  Descrição livre do quadro.
  FALA LIA: texto da fala
  PENSAMENTO LIA: texto do pensamento
  NARRACAO: caixa de narração
  ONOMATOPEIA: BOOM!
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function lerRoteiro(args: string[]): string {
  const arquivo = args.find((a) => !a.startsWith("--") && a !== opcao(args, "--pagina") && a !== opcao(args, "--saida"));
  return arquivo ? readFileSync(arquivo, "utf-8") : ROTEIRO_DEMO;
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
      case "ajuda":
        process.stdout.write(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "versao":
        console.log(`ARA 813 Quadrinhos ${VERSAO}`);
        return 0;
      case "demo":
        process.stdout.write(relatorioDemo());
        return 0;
      case "analisar": {
        const roteiro = analisarRoteiro(lerRoteiro(args));
        const e = estatisticas(roteiro);
        console.log(`Páginas: ${e.paginas} · quadros: ${e.quadros} (${e.quadrosPorPagina.toFixed(1)} por página)`);
        console.log(`Balões: ${e.falas} · palavras: ${e.palavrasTotais} · ${e.palavrasPorBalao.toFixed(1)} palavras por balão`);
        console.log(`Personagens: ${e.personagens.join(", ") || "(nenhum)"}`);
        if (e.baloesLotados.length === 0) {
          console.log("Balões lotados: nenhum — respiro bom para a arte.");
        } else {
          for (const b of e.baloesLotados) {
            console.log(`Balão lotado: página ${b.pagina}, quadro ${b.quadro}, ${b.personagem} — ${b.motivo}`);
          }
        }
        return 0;
      }
      case "pagina": {
        const roteiro = analisarRoteiro(lerRoteiro(args));
        const numero = Number(opcao(args, "--pagina") ?? "1");
        const pagina = roteiro.paginas.find((p) => p.numero === numero) ?? roteiro.paginas[numero - 1];
        if (!pagina) throw new ErroQuadrinhos(`página ${numero} não existe no roteiro`);
        const svg = paginaParaSvg(pagina);
        const saida = opcao(args, "--saida");
        if (saida) {
          writeFileSync(saida, svg);
          console.log(`página ${pagina.numero} gravada em ${saida}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, svg);
          console.log(`gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve":
      case "servir": {
        const porta = Number(opcao(args, "--porta") ?? PORTA_PADRAO);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroQuadrinhos(`porta inválida: ${opcao(args, "--porta")}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}`);
        process.stderr.write(AJUDA);
        return 2;
    }
  } catch (erro) {
    if (erro instanceof ErroQuadrinhos) {
      console.error(`erro: ${erro.message}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
