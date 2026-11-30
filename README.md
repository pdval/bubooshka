# bubooshka-back

Backend часть проекта «Домашняя бухгалтерия».

## Стек

- Java 21
- Spring Boot 3.x (Web, Data JPA)
- PostgreSQL
- Flyway (миграции БД)
- Maven

## Запуск

Требуется работающий PostgreSQL. Параметры подключения задаются переменными окружения:

| Переменная    | По умолчанию                               |
|---------------|--------------------------------------------|
| `DB_URL`      | `jdbc:postgresql://localhost:5432/bubooshka` |
| `DB_USER`     | `bubooshka`                                |
| `DB_PASSWORD` | `bubooshka`                                |

```bash
mvn spring-boot:run
```

Приложение стартует на порту 8080. Миграции Flyway применяются автоматически при старте.

## Проверка

```bash
curl http://localhost:8080/test
# {"status":"ok"}
```

## Тесты

```bash
mvn test
```

## Структура БД

`category` — категории расходов с иерархией (`parent_id` ссылается на `id`), индекс по `parent_id`.
