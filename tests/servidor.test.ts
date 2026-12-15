import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { executar } from "../src/main.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as AddressInfo;
  base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("GET /api/health responde ok", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { ok: boolean; agente: string };
  assert.equal(corpo.ok, true);
  assert.equal(corpo.agente, "ara813");
});

test("GET / serve a prancheta sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Prancheta|prancheta/);
  assert.match(html, /régua|regua-t/);
  assert.doesNotMatch(html, /https?:\/\/cdn/);
});

test("GET /api/demo traz estatísticas e SVG das páginas", async () => {
  const r = await fetch(`${base}/api/demo`);
  const corpo = (await r.json()) as {
    estatisticas: { quadros: number };
    paginas_svg: { svg: string }[];
    roteiro_texto: string;
  };
  assert.equal(corpo.estatisticas.quadros, 6);
  assert.equal(corpo.paginas_svg.length, 2);
  assert.match(corpo.paginas_svg[0].svg, /^<svg/);
  assert.match(corpo.roteiro_texto, /QUADRO 1 grande/);
});

test("POST /api/analisar analisa roteiro próprio e rejeita inválido", async () => {
  const roteiro = "PAGINA 1\nQUADRO 1\nCena de teste.\nFALA ANA: Olá, mundo!\nONOMATOPEIA: POP!\n";
  const r = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ roteiro }),
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { estatisticas: { personagens: string[] } };
  assert.deepEqual(corpo.estatisticas.personagens, ["ANA"]);

  const ruim = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ roteiro: "FALA ANA: sem quadro\n" }),
  });
  assert.equal(ruim.status, 400);
});

test("CLI: demo, analisar, pagina e comando desconhecido", () => {
  assert.equal(executar(["demo"]), 0);
  assert.equal(executar(["analisar"]), 0);
  assert.equal(executar(["--version"]), 0);
  assert.equal(executar(["--help"]), 0);
  assert.equal(executar(["comando-que-nao-existe"]), 2);
});
