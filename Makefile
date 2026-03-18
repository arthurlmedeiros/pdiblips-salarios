.PHONY: lint build test

lint:
	cd ../.. && npm run lint -- --filter=salarios

build:
	cd ../.. && npm run build

test:
	cd ../.. && npm test -- --filter=salarios
