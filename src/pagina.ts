// pagina.ts — a PRANCHETA DE DESENHISTA: folha de papel Bristol
// pautada de azul claro sobre a prancheta de madeira, régua T encostada
// na lateral, lápis e nanquim ao lado. A página da HQ é renderizada em
// SVG pela API local e os quadros são clicáveis (mostram descrição e
// falas). Sem CDN, sem fonte externa.

export function paginaHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 813 — Quadrinhos · Prancheta</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#26221a;
    background: repeating-linear-gradient(90deg,#8a6238 0 90px,#7d5730 90px 180px,#8a6238 180px 270px); min-height:100vh; }
  .prancheta { max-width:1180px; margin:0 auto; padding:20px 18px 44px; position:relative; }
  /* régua T encostada */
  .regua-t { position:absolute; left:6px; top:120px; width:26px; height:640px;
    background:linear-gradient(90deg,#d9c9a3,#b8a276); border:1.5px solid #8a7648; border-radius:3px;
    box-shadow:3px 4px 8px rgba(0,0,0,.35); }
  .regua-t::before { content:""; position:absolute; top:-14px; left:-52px; width:130px; height:30px;
    background:linear-gradient(#e6d8b4,#c4ac7c); border:1.5px solid #8a7648; border-radius:3px; }
  .regua-t i { display:block; height:1px; background:#8a7648; margin:19px 3px 0 12px; }
  .folha { margin-left:64px; background:#fdfaf2; border-radius:2px; padding:22px 26px 26px;
    box-shadow:0 14px 30px rgba(0,0,0,.45); transform:rotate(-.35deg);
    background-image:linear-gradient(rgba(120,165,220,.20) 1px,transparent 1px),
                     linear-gradient(90deg,rgba(120,165,220,.20) 1px,transparent 1px);
    background-size:26px 26px; }
  .cabecalho { display:flex; align-items:flex-start; gap:16px; flex-wrap:wrap; }
  h1 { margin:0; font-size:30px; letter-spacing:1px; }
  h1 .caneta { color:#1c3d6e; }
  .slogan { margin:2px 0 0; font-style:italic; color:#5c5546; }
  .ferramentas { margin-left:auto; display:flex; gap:14px; align-items:flex-end; }
  .lapis { width:150px; height:11px; border-radius:2px; transform:rotate(-24deg);
    background:linear-gradient(90deg,#e8b13a 0 82%,#e8d3ae 82% 94%,#333 94%); box-shadow:2px 3px 5px rgba(0,0,0,.3); }
  .nanquim { width:44px; height:52px; background:linear-gradient(#2b2b2b,#101010); border-radius:6px 6px 4px 4px;
    color:#f3e9d2; font-size:9px; text-align:center; padding-top:20px; letter-spacing:1px; box-shadow:2px 3px 5px rgba(0,0,0,.35); }
  .grade { display:grid; grid-template-columns:minmax(300px,520px) 1fr; gap:24px; margin-top:18px; }
  @media (max-width:860px){ .grade{grid-template-columns:1fr;} .folha{margin-left:0;} .regua-t{display:none;} }
  .pagina-svg { border:2px solid #26221a; background:#fdfaf2; box-shadow:4px 5px 0 rgba(38,34,26,.18); }
  .pagina-svg svg { display:block; width:100%; height:auto; }
  .controles { display:flex; gap:8px; flex-wrap:wrap; margin:12px 0; align-items:center; }
  button { font-family:inherit; cursor:pointer; border:2px solid #26221a; border-radius:3px;
    background:#1c3d6e; color:#fdfaf2; padding:6px 14px; font-size:14px; box-shadow:2px 2px 0 #26221a; }
  button:hover { background:#26508f; }
  button.secundario { background:#fdfaf2; color:#26221a; }
  h2 { font-size:18px; margin:6px 0 8px; border-bottom:2px solid #26221a; padding-bottom:4px; }
  .quadros-lista { display:flex; flex-direction:column; gap:8px; }
  .cartao-quadro { text-align:left; background:rgba(255,255,255,.75); border:1.5px solid #b9ac8d;
    border-radius:3px; padding:9px 12px; color:#26221a; box-shadow:none; font-size:13.5px; }
  .cartao-quadro:hover { background:#fff; border-color:#1c3d6e; }
  .cartao-quadro.ativo { border-color:#b03a2e; background:#fff7e8; }
  .cartao-quadro b { font-variant:small-caps; letter-spacing:.5px; }
  .cartao-quadro .desc { color:#5c5546; font-style:italic; display:block; margin-top:2px; }
  #detalhe { margin-top:12px; background:#fdf3c8; border:1.5px dashed #8a7648; padding:10px 12px;
    font-size:14px; display:none; white-space:pre-line; }
  textarea { width:100%; min-height:210px; font-family:"Courier New",monospace; font-size:13px;
    border:1.5px solid #8a7648; border-radius:3px; padding:10px; background:rgba(255,255,255,.85);
    background-image:linear-gradient(rgba(120,165,220,.25) 1px,transparent 1px); background-size:100% 21px; line-height:21px; }
  #estatisticas { font-size:14.5px; background:rgba(255,255,255,.75); border:1.5px solid #b9ac8d;
    border-radius:3px; padding:10px 12px; white-space:pre-line; }
  footer { text-align:center; color:#f3e2c2; font-size:12.5px; margin-top:24px; font-style:italic; text-shadow:0 1px 2px rgba(0,0,0,.5); }
</style>
</head>
<body>
<div class="prancheta">
  <div class="regua-t" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div class="folha">
    <div class="cabecalho">
      <div>
        <h1>ARA 813 · <span class="caneta">Quadrinhos</span></h1>
        <p class="slogan">Do roteiro ao balão: a página nasce na prancheta, sem sair da máquina.</p>
      </div>
      <div class="ferramentas" aria-hidden="true">
        <div class="lapis"></div>
        <div class="nanquim">NANQUIM</div>
      </div>
    </div>

    <div class="grade">
      <section>
        <h2>Página renderizada</h2>
        <div class="pagina-svg" id="pagina-svg">carregando a página da demo…</div>
        <div class="controles">
          <button id="btn-pag1">Página 1</button>
          <button id="btn-pag2" class="secundario">Página 2</button>
          <button id="btn-baixar" class="secundario">Baixar SVG</button>
        </div>
        <div id="estatisticas">carregando estatísticas…</div>
      </section>

      <section>
        <h2>Quadros — clique para inspecionar</h2>
        <div class="quadros-lista" id="quadros-lista"></div>
        <div id="detalhe"></div>

        <h2 style="margin-top:22px">Seu roteiro</h2>
        <p style="font-size:13.5px;color:#5c5546;margin:0 0 8px">
          Formato: <code>PAGINA 1</code>, <code>QUADRO 1 grande</code>, descrição livre,
          <code>FALA LIA: …</code>, <code>PENSAMENTO LIA: …</code>, <code>NARRACAO: …</code>,
          <code>ONOMATOPEIA: BOOM!</code></p>
        <textarea id="roteiro" spellcheck="false"></textarea>
        <div class="controles">
          <button id="btn-analisar">Analisar e desenhar</button>
          <button id="btn-demo" class="secundario">Voltar à demo</button>
        </div>
      </section>
    </div>
  </div>
  <footer>ARA 813 · ferramenta local e privada — nenhum roteiro sai desta máquina (127.0.0.1:8130).</footer>
</div>
<script>
const $ = id => document.getElementById(id);
let dados = null;      // resposta de /api/demo ou /api/analisar
let paginaAtual = 1;

async function carregarDemo(){
  const r = await fetch("/api/demo");
  dados = await r.json();
  $("roteiro").value = dados.roteiro_texto;
  mostrar(1);
}
function mostrar(numero){
  paginaAtual = numero;
  const pagina = dados.paginas_svg[numero - 1];
  $("pagina-svg").innerHTML = pagina ? pagina.svg : "página inexistente";
  const e = dados.estatisticas;
  $("estatisticas").textContent =
    e.paginas + " páginas · " + e.quadros + " quadros (" + e.quadrosPorPagina.toFixed(1) + "/página)\\n" +
    e.falas + " balões · " + e.palavrasTotais + " palavras · " + e.palavrasPorBalao.toFixed(1) + " palavras/balão\\n" +
    (e.baloesLotados.length === 0
      ? "Balões lotados: nenhum — respiro bom para a arte."
      : "Balões lotados: " + e.baloesLotados.map(b => "pág. " + b.pagina + " quadro " + b.quadro + " (" + b.motivo + ")").join("; "));
  const roteiro = dados.roteiro;
  const pg = roteiro.paginas[numero - 1];
  $("quadros-lista").innerHTML = "";
  $("detalhe").style.display = "none";
  if (!pg) return;
  pg.quadros.forEach(q => {
    const b = document.createElement("button");
    b.className = "cartao-quadro";
    b.innerHTML = "<b>Quadro " + q.numero + (q.destaque ? " · grande" : "") + "</b> — " +
      q.falas.length + " balão(ões)<span class='desc'>" + q.descricao + "</span>";
    b.onclick = () => {
      document.querySelectorAll(".cartao-quadro").forEach(c => c.classList.remove("ativo"));
      b.classList.add("ativo");
      const linhas = q.falas.map(f =>
        f.tipo === "fala" ? f.personagem + ": “" + f.texto + "”" :
        f.tipo === "pensamento" ? "(" + f.personagem + " pensa) “" + f.texto + "”" :
        f.tipo === "narracao" ? "[narração] " + f.texto : "«" + f.texto + "»");
      const caixa = $("detalhe");
      caixa.style.display = "block";
      caixa.textContent = "Quadro " + q.numero + (q.destaque ? " (destaque, largura total)" : "") +
        "\\n" + q.descricao + (linhas.length ? "\\n\\n" + linhas.join("\\n") : "\\n\\n(sem falas — quadro silencioso)");
    };
    $("quadros-lista").appendChild(b);
  });
}
$("btn-pag1").onclick = () => mostrar(1);
$("btn-pag2").onclick = () => mostrar(2);
$("btn-baixar").onclick = () => {
  const pagina = dados.paginas_svg[paginaAtual - 1];
  if (!pagina) return;
  const blob = new Blob([pagina.svg], {type:"image/svg+xml"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ara813-pagina-" + paginaAtual + ".svg";
  a.click();
  URL.revokeObjectURL(a.href);
};
$("btn-analisar").onclick = async () => {
  const r = await fetch("/api/analisar", {method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({roteiro: $("roteiro").value})});
  const d = await r.json();
  if (!r.ok) { $("estatisticas").textContent = "Erro no roteiro: " + (d.erro || r.status); return; }
  dados = d;
  mostrar(1);
};
$("btn-demo").onclick = carregarDemo;
carregarDemo();
</script>
</body>
</html>
`;
}
