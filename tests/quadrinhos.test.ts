import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  analisarRoteiro,
  resolverLayout,
  quebrarTexto,
  larguraEstimada,
  posicionarBaloes,
  estatisticas,
  paginaParaSvg,
  ErroQuadrinhos,
  PAGINA_LARGURA,
  PAGINA_ALTURA,
} from "../src/quadrinhos.ts";
import { ROTEIRO_DEMO, executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("parser lê páginas, quadros, destaque e tipos de fala", () => {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  assert.equal(roteiro.paginas.length, 2);
  assert.equal(roteiro.paginas[0].quadros.length, 4);
  assert.equal(roteiro.paginas[1].quadros.length, 2);
  assert.equal(roteiro.paginas[0].quadros[0].destaque, true);
  assert.equal(roteiro.paginas[0].quadros[1].destaque, false);
  const tipos = roteiro.paginas[0].quadros[0].falas.map((f) => f.tipo);
  assert.deepEqual(tipos, ["narracao", "onomatopeia"]);
  const fala = roteiro.paginas[0].quadros[1].falas[0];
  assert.equal(fala.personagem, "LIA");
  assert.match(roteiro.paginas[0].quadros[0].descricao, /neblina/);
});

test("parser aceita acentos nas chaves e comentários", () => {
  const roteiro = analisarRoteiro(
    "# comentário\nPÁGINA 1\nQUADRO 1 [destaque]\nCena.\nNARRAÇÃO: Era uma vez.\nFALA ANA: Oi!\n",
  );
  assert.equal(roteiro.paginas[0].quadros[0].destaque, true);
  assert.equal(roteiro.paginas[0].quadros[0].falas[0].tipo, "narracao");
});

test("parser rejeita fala fora de quadro e roteiro vazio", () => {
  assert.throws(() => analisarRoteiro("FALA LIA: oi\n"), ErroQuadrinhos);
  assert.throws(() => analisarRoteiro("# só comentário\n"), ErroQuadrinhos);
  assert.throws(() => analisarRoteiro("texto solto\n"), ErroQuadrinhos);
});

test("layout: destaque ocupa a largura toda, pares dividem a linha", () => {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  const layout = resolverLayout(roteiro.paginas[0]);
  assert.equal(layout.length, 4);
  assert.equal(layout[0].ret.largura, PAGINA_LARGURA - 80);
  assert.equal(layout[1].ret.largura, layout[2].ret.largura);
  assert.ok(layout[2].ret.x > layout[1].ret.x);
  // último quadro ímpar ocupa a linha toda
  assert.equal(layout[3].ret.largura, PAGINA_LARGURA - 80);
  // nada vaza da página
  for (const pos of layout) {
    assert.ok(pos.ret.x >= 40 && pos.ret.y >= 40);
    assert.ok(pos.ret.x + pos.ret.largura <= PAGINA_LARGURA - 40 + 0.01);
    assert.ok(pos.ret.y + pos.ret.altura <= PAGINA_ALTURA - 40 + 0.01);
  }
  // destaque é mais alto que linha normal
  assert.ok(layout[0].ret.altura > layout[1].ret.altura);
});

test("quebra de texto respeita a largura estimada", () => {
  const linhas = quebrarTexto("a neblina guardava um segredo enorme naquela manhã fria", 120);
  assert.ok(linhas.length >= 3);
  for (const linha of linhas) {
    assert.ok(larguraEstimada(linha) <= 120, `linha larga demais: ${linha}`);
  }
  assert.deepEqual(quebrarTexto("BOOM!", 200), ["BOOM!"]);
});

test("balões: rabicho aponta para baixo e alterna o lado", () => {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  const layout = resolverLayout(roteiro.paginas[0]);
  const baloes = posicionarBaloes(layout[3]); // quadro 4: duas falas
  assert.equal(baloes.length, 2);
  assert.ok(baloes[0].ret.x < baloes[1].ret.x, "segunda fala vai para a direita");
  for (const b of baloes) {
    assert.ok(b.ancoraY > b.ret.y + b.ret.altura, "rabicho desce até o personagem");
    assert.equal(b.lotado, false);
  }
});

test("balão lotado é detectado por palavras e linhas", () => {
  const textoLongo = Array.from({ length: 40 }, (_, i) => `palavra${i}`).join(" ");
  const roteiro = analisarRoteiro(`PAGINA 1\nQUADRO 1\nCena.\nFALA LIA: ${textoLongo}\n`);
  const e = estatisticas(roteiro);
  assert.equal(e.baloesLotados.length, 1);
  assert.match(e.baloesLotados[0].motivo, /palavras/);
});

test("estatísticas da demo conferem", () => {
  const e = estatisticas(analisarRoteiro(ROTEIRO_DEMO));
  assert.equal(e.paginas, 2);
  assert.equal(e.quadros, 6);
  assert.equal(e.quadrosPorPagina, 3);
  assert.deepEqual(e.personagens, ["LIA", "THEO"]);
  assert.equal(e.baloesLotados.length, 0);
  assert.ok(e.palavrasPorBalao > 3 && e.palavrasPorBalao < 12);
});

test("página em SVG tem quadros numerados, balões e onomatopeia", () => {
  const roteiro = analisarRoteiro(ROTEIRO_DEMO);
  const svg = paginaParaSvg(roteiro.paginas[0]);
  assert.ok(svg.startsWith("<svg"));
  assert.match(svg, /BOMM!/);
  assert.match(svg, /Você ouviu/);
  assert.match(svg, /<ellipse/);
  assert.match(svg, /<polygon/); // rabicho
  assert.match(svg, /página 1/);
  // determinístico
  assert.equal(svg, paginaParaSvg(roteiro.paginas[0]));
});

test("grafico é a miniatura determinística da página 1", () => {
  const a = gerarGrafico();
  assert.equal(a, gerarGrafico());
  assert.match(a, /width="520"/);
  assert.match(a, /SKREEE/);
});

test("demo é determinística e o exemplo é o mesmo roteiro", () => {
  assert.equal(relatorioDemo(), relatorioDemo());
  const exemplo = readFileSync(new URL("../exemplo/roteiro-exemplo.txt", import.meta.url), "utf-8");
  assert.equal(exemplo, ROTEIRO_DEMO);
  const resumo = executarDemo();
  assert.equal(resumo.layoutPagina1.length, 4);
  assert.equal(resumo.layoutPagina1[0].largura, 720);
});
