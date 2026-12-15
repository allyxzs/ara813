// servidor.ts — HTTP local do ARA 813, só em 127.0.0.1:8130.
// Rotas: UI da prancheta, /api/health, /api/demo e /api/analisar
// (POST com o roteiro em JSON; devolve estatísticas + SVG das páginas).

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import {
  analisarRoteiro,
  estatisticas,
  paginaParaSvg,
  ErroQuadrinhos,
} from "./quadrinhos.ts";
import type { Roteiro } from "./quadrinhos.ts";
import { ROTEIRO_DEMO } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";

export const PORTA_PADRAO = 8130;
const LIMITE_CORPO = 256 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(corpo);
}

function erroJson(res: ServerResponse, status: number, mensagem: string): void {
  responderJson(res, status, { ok: false, erro: mensagem });
}

export function pacoteRoteiro(texto: string, roteiro: Roteiro) {
  return {
    ok: true,
    roteiro_texto: texto,
    roteiro,
    estatisticas: estatisticas(roteiro),
    paginas_svg: roteiro.paginas.map((p) => ({
      numero: p.numero,
      svg: paginaParaSvg(p, 520),
    })),
  };
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroQuadrinhos("roteiro grande demais");
    pedacos.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(pedacos).toString("utf-8")) as Record<string, unknown>;
  } catch {
    throw new ErroQuadrinhos("JSON inválido no corpo da requisição");
  }
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (req.method === "GET" && url.pathname === "/") {
        const html = paginaHtml();
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "content-security-policy":
            "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'self'",
        });
        res.end(html);
      } else if (req.method === "GET" && url.pathname === "/api/health") {
        responderJson(res, 200, { ok: true, agente: "ara813", nome: "Quadrinhos", versao: "1.0.0" });
      } else if (req.method === "GET" && url.pathname === "/api/demo") {
        responderJson(res, 200, pacoteRoteiro(ROTEIRO_DEMO, analisarRoteiro(ROTEIRO_DEMO)));
      } else if (req.method === "POST" && url.pathname === "/api/analisar") {
        const corpo = await lerJson(req);
        const texto = corpo.roteiro;
        if (typeof texto !== "string" || texto.trim() === "") {
          erroJson(res, 400, "envie {\"roteiro\": \"...\"} com o texto do roteiro");
          return;
        }
        responderJson(res, 200, pacoteRoteiro(texto, analisarRoteiro(texto)));
      } else {
        erroJson(res, 404, "rota não encontrada");
      }
    } catch (erro) {
      if (erro instanceof ErroQuadrinhos) {
        erroJson(res, 400, erro.message);
      } else {
        erroJson(res, 500, "erro interno");
      }
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(
      `ARA 813 — prancheta aberta em http://127.0.0.1:${porta} (só nesta máquina; Ctrl+C guarda o nanquim)`,
    );
  });
  return servidor;
}
