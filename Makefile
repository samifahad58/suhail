.PHONY: up down build logs migrate seed shell test clean

# -- Docker Commands --
up:
	docker compose up -d
	@echo "CRMS running at http://localhost:5173"
	@echo "API at http://localhost:8000"
	@echo "API Docs at http://localhost:8000/api/docs/"

down:
	docker compose down

build:
	docker compose build --no-cache

logs:
	docker compose logs -f

logs-backend:
	docker compose logs -f backend

logs-frontend:
	docker compose logs -f frontend

# -- Backend Commands --
migrate:
	docker compose exec backend python manage.py migrate

seed:
	docker compose exec backend python manage.py seed_crms_data
	docker compose exec backend python manage.py seed_demo_data
	docker compose exec backend python manage.py seed_policy_templates

shell:
	docker compose exec backend python manage.py shell

createsuperuser:
	docker compose exec backend python manage.py createsuperuser

# -- Testing --
test-backend:
	docker compose exec backend python -m pytest -v

test-frontend:
	docker compose exec frontend npm run test:run

test:
	$(MAKE) test-backend
	$(MAKE) test-frontend

# -- Cleanup --
clean:
	docker compose down -v --remove-orphans
	@echo "Volumes and containers removed"

restart:
	docker compose restart

status:
	docker compose ps
