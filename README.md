# Kazan Events

Веб-приложение для просмотра мероприятий города Казани.

Проект разработан в рамках лабораторной работы №5 по DevOps.

## Возможности приложения

- Просмотр опубликованных мероприятий.
- Поиск мероприятий по названию.
- Фильтрация по жанрам.
- Фильтрация по районам Казани.
- Фильтрация по дате.
- Фильтрация по максимальной стоимости.
- Просмотр подробной информации о мероприятии.
- Отображение статистики каталога.

## Используемые технологии

- HTML5
- CSS3
- JavaScript
- NGINX
- Docker
- Docker Compose
- FastAPI
- PostgreSQL
- PostGIS

## Архитектура

Приложение состоит из трёх Docker-сервисов:

1. db — PostgreSQL с расширением PostGIS.
2. backend — готовый сервер Kazan Events.
3. frontend — NGINX, который раздаёт интерфейс
   и перенаправляет API-запросы на Backend.

Все сервисы подключены к общей сети app-network.

Данные PostgreSQL сохраняются в Docker volume
postgres_data.

## Требования

Для запуска необходимы:

- Docker Desktop
- Docker Compose

## Запуск приложения

Откройте терминал в корневой папке проекта.

Выполните:

```bash
docker compose up -d
```

Docker автоматически загрузит необходимые образы
и запустит все сервисы.

## Адреса приложения

Главная страница:

http://localhost:8080

Документация Swagger:

http://localhost:8080/docs

Проверка состояния Backend:

http://localhost:8080/health/ready

## Остановка приложения

```bash
docker compose down
```

Для остановки с удалением сохранённых данных:

```bash
docker compose down -v
```

## API

Frontend использует REST API с префиксом:

/api/v1

Основные используемые маршруты:

- GET /api/v1/events
- GET /api/v1/meta/genres
- GET /api/v1/meta/districts
- GET /api/v1/dataset/summary

## Автор

Solo-max
