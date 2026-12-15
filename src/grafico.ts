// grafico.ts — assets/grafico.svg: a página 1 da demo em miniatura
// (quadros numerados, balões com rabicho, onomatopeia), gerada pelo
// próprio código TS a partir do roteiro fixo. Determinístico.

import { analisarRoteiro, paginaParaSvg } from "./quadrinhos.ts";
import { ROTEIRO_DEMO } from "./demo.ts";

export function gerarGrafico(): string {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  return paginaParaSvg(roteiro.paginas[0], 520);
}
