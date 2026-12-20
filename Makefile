PY ?= python3

.PHONY: all data run verify clean

all: run verify

data:
	$(PY) scripts/fetch_data.py

run:
	$(PY) scripts/run_sql.py

verify:
	$(PY) scripts/verify.py

clean:
	rm -f results/*.csv results/checks/*.csv results/checks/*.md
