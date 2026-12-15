# ARA 813 — Quadrinhos

![Demonstração do ARA 813: o lápis contorna o quadro de destaque e o BOMM! surge na página](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 813: balão de fala com HQ! dentro de um quadro numerado">

**Do roteiro ao balão: a página nasce na prancheta, sem sair da máquina.**

Roteiro, quadros e lettering de HQs numa ferramenta **100% local e
privada**: parser de roteiro em texto puro, resolvedor de layout de
quadros na página, lettering com quebra de texto em balões (rabicho
incluído), exportação da página inteira em SVG e estatísticas de leitura
com alerta de balão lotado. TypeScript no Node 22+ (type stripping),
zero dependências, nada sai da sua máquina.

![A prancheta do desenhista: folha Bristol pautada de azul com a página da demo, régua T, lápis e nanquim](assets/print.png)

## O que ele faz

- **Parser de roteiro** — texto puro e legível: `PAGINA`, `QUADRO`
  (com `grande` para quadro de destaque), descrição livre, `FALA`,
  `PENSAMENTO`, `NARRACAO` e `ONOMATOPEIA`. Aceita acentos nas chaves
  (`PÁGINA`, `NARRAÇÃO`) e comentários com `#`.
- **Layout de página** — página 800×1100, margem 40, calha de 16:
  quadros de destaque ocupam a largura total com altura maior, os
  demais entram em pares lado a lado (o ímpar final fecha a linha).
- **Lettering** — quebra de texto por estimativa de largura de
  caractere, balões elípticos com rabicho apontando para o personagem
  (alternando o lado na ordem de leitura), pensamento tracejado com
  bolhinhas, caixa de narração e onomatopeia girada.
- **Alerta de balão lotado** — mais de 25 palavras, mais de 5 linhas ou
  mais de 35% da área do quadro: o letterista avisa antes de você
  desenhar.
- **Exportação SVG** — a página inteira desenhada: quadros numerados,
  descrição como legenda discreta, balões e onomatopeias. Pronta para
  abrir no navegador ou importar no seu editor de desenho.

## Demonstração (valores conferidos)

`./bin/ara813 demo` lê o roteiro fixo da demo (o mesmo de
`exemplo/roteiro-exemplo.txt`): Lia e Theo investigando um sino que não
veio da torre. Saída real:

```
Roteiro: 2 páginas · 6 quadros (3.0 por página) · personagens: LIA, THEO
Lettering: 8 balões · 47 palavras · 5.9 palavras por balão
Balões lotados: nenhum — respiro bom para a arte.

Layout da página 1 (800×1100, margem 40, calha 16):
  quadro 1 (destaque): x=40 y=40 720×439
  quadro 2: x=40 y=495 352×274
  quadro 3: x=408 y=495 352×274
  quadro 4: x=40 y=786 720×274
```

![Página 1 da demo em miniatura: quadros numerados, balões com rabicho e o BOMM!](assets/grafico.svg)

## Formato do roteiro

```text
PAGINA 1
QUADRO 1 grande
Plano aberto: a cidade acorda sob neblina, sino da torre ao fundo.
NARRACAO: Naquela manhã, a neblina guardava um segredo.
ONOMATOPEIA: BOMM!

QUADRO 2
Lia aperta o cachecol e encara a ponte.
FALA LIA: Você ouviu isso também?
PENSAMENTO LIA: Não era só o sino...
```

## Como rodar

Requer Node 22.18+ (type stripping nativo, sem build).

```sh
./bin/ara813 demo                                   # demonstração determinística
./bin/ara813 serve                                  # prancheta em http://127.0.0.1:8130
./bin/ara813 analisar exemplo/roteiro-exemplo.txt   # estatísticas do roteiro
./bin/ara813 pagina exemplo/roteiro-exemplo.txt --pagina 2 --saida pagina2.svg
./bin/ara813 grafico                                # regenera assets/grafico.svg
./bin/ara813 --help
```

Sem arquivo, `analisar` e `pagina` usam o roteiro da demo.

## Interface web — a prancheta

`./bin/ara813 serve` abre, **só em 127.0.0.1:8130**, a prancheta do
desenhista: folha de papel Bristol pautada de azul sobre a madeira,
régua T encostada, lápis e potinho de nanquim. A página é renderizada
em SVG pela API local (troque entre as páginas, baixe o SVG), os quadros
são clicáveis e mostram descrição e falas, e o editor de roteiro
reanalisa e redesenha na hora. HTML/CSS/JS inline, sem CDN e sem fonte
externa.

## API JSON (local)

| Rota | O que devolve |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara813",...}` |
| `GET /api/demo` | roteiro da demo, estatísticas e SVG das páginas |
| `POST /api/analisar` | `{"roteiro":"..."}` → estatísticas + SVG das páginas |

## Testes

```sh
make test    # node --test (16 testes: parser, layout, lettering, SVG, servidor e CLI)
make check   # testes + grafico byte a byte + demo/analisar/pagina
```

Os testes cobrem o parser (acentos, erros), o layout (destaque, pares,
nada vaza da página), a quebra de texto, rabichos e lados alternados,
detecção de balão lotado, estatísticas da demo, SVG determinístico e as
rotas HTTP.

## Privacidade

Tudo roda na sua máquina: o servidor escuta apenas em `127.0.0.1`, não há
rede externa, telemetria nem dependências. Seu roteiro não sai da
prancheta.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
