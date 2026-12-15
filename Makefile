.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara813 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara813 demo

grafico:
	./bin/ara813 grafico assets/grafico.svg

serve:
	./bin/ara813 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara813 grafico /tmp/ara813-grafico-check.svg
	diff assets/grafico.svg /tmp/ara813-grafico-check.svg
	./bin/ara813 demo > /dev/null
	./bin/ara813 analisar exemplo/roteiro-exemplo.txt > /dev/null
	./bin/ara813 pagina exemplo/roteiro-exemplo.txt --pagina 2 --saida /tmp/ara813-pagina2.svg

clean:
	rm -rf node_modules dist
