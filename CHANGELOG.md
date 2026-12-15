# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 813 — Quadrinhos: roteiro, quadros e lettering de
  HQs, 100% local (TypeScript no Node 22+, zero dependências).
- Parser de roteiro em texto puro: PAGINA/QUADRO (com quadro grande de
  destaque), descrição livre, FALA, PENSAMENTO, NARRACAO e ONOMATOPEIA.
- Resolvedor de layout de página 800×1100: destaque em largura total,
  quadros em pares, calhas de 16px e alturas proporcionais ao peso.
- Lettering: quebra de texto por estimativa de largura, balões
  elípticos com rabicho (pensamento tracejado com bolhinhas), caixa de
  narração, onomatopeia girada e alerta de balão lotado.
- Exportação da página inteira em SVG com quadros numerados e
  estatísticas (quadros/página, palavras por balão, personagens).
- Interface web "prancheta de desenhista" em 127.0.0.1:8130: papel
  Bristol pautado de azul, régua T, página renderizada, quadros
  clicáveis e editor de roteiro com análise ao vivo.
- CLI: `demo`, `analisar`, `pagina`, `grafico`, `serve`.
