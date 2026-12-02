# bubooshka

Backend часть проекта «Домашняя бухгалтерия».

## Стек

- Java 21
- Spring Boot 3.x (Web, Data JPA, Validation)
- PostgreSQL
- Flyway (миграции БД)
- Maven

## Запуск

Требуется работающий PostgreSQL. Параметры подключения задаются переменными окружения:

| Переменная    | По умолчанию                                 |
|---------------|----------------------------------------------|
| `DB_URL`      | `jdbc:postgresql://localhost:5432/bubooshka` |
| `DB_USER`     | `bubooshka`                                  |
| `DB_PASSWORD` | `bubooshka`                                  |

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

Схема создаётся миграциями Flyway (`src/main/resources/db/migration`).

### ER-диаграмма

```mermaid
erDiagram
    CATEGORY ||--o{ CATEGORY : "parent_id"
    CATEGORY ||--o{ EXPENSE : "category_id"
    SHOP |o--o{ EXPENSE : "shop_id"
    PRODUCT ||--o{ EXPENSE : "product_id"

    CATEGORY {
        bigint id PK
        bigint parent_id FK
        varchar name
    }
    SHOP {
        bigint id PK
        varchar name
    }
    PRODUCT {
        bigint id PK
        varchar name
    }
    EXPENSE {
        bigint id PK
        varchar description
        bigint category_id FK
        bigint shop_id FK
        bigint product_id FK
        numeric cost
        numeric quantity
        date date
    }
```

### category — категории расходов

| Поле        | Тип          | Обязательное | Описание                                     |
|-------------|--------------|--------------|----------------------------------------------|
| `id`        | BIGINT       | да (PK)      | Идентификатор, генерируется автоматически    |
| `parent_id` | BIGINT       | нет          | Родительская категория (FK на `category.id`) |
| `name`      | VARCHAR(255) | да           | Название категории                           |

Индекс: `idx_category_parent_id` по `parent_id`.

### shop — магазины

| Поле   | Тип          | Обязательное | Описание                                  |
|--------|--------------|--------------|-------------------------------------------|
| `id`   | BIGINT       | да (PK)      | Идентификатор, генерируется автоматически |
| `name` | VARCHAR(255) | да           | Название магазина                         |

### product — товары

| Поле   | Тип          | Обязательное | Описание                                  |
|--------|--------------|--------------|-------------------------------------------|
| `id`   | BIGINT       | да (PK)      | Идентификатор, генерируется автоматически |
| `name` | VARCHAR(255) | да           | Название товара                           |

### expense — расходы

| Поле          | Тип            | Обязательное | Описание                                                  |
|---------------|----------------|--------------|-----------------------------------------------------------|
| `id`          | BIGINT         | да (PK)      | Идентификатор, генерируется автоматически                 |
| `description` | VARCHAR(1000)  | нет          | Комментарий к расходу                                     |
| `category_id` | BIGINT         | да           | Категория (FK на `category.id`)                           |
| `shop_id`     | BIGINT         | нет          | Магазин (FK на `shop.id`)                                 |
| `product_id`  | BIGINT         | да           | Товар (FK на `product.id`)                                |
| `cost`        | NUMERIC(19, 2) | да           | Цена за единицу (итог = `cost` × `quantity`)              |
| `quantity`    | NUMERIC(19, 3) | да           | Количество                                                |
| `date`        | DATE           | да           | Дата расхода, по умолчанию текущая дата                   |

Индексы: `idx_expense_category_id`, `idx_expense_shop_id`, `idx_expense_product_id`.

## REST API

Формат данных — JSON. Поле `id` в теле запросов `POST` игнорируется, в `PUT /{id}` берётся из пути. Удаление (`DELETE`) не реализовано.

### Пагинация

Все `GET`-списки принимают параметры `page` (с 0), `size` и `sort` (например, `sort=name,asc`). Ответ — страница вида `{"content": [...], "page": {"size": 20, "number": 0, "totalElements": 1, "totalPages": 1}}`.

### Эндпоинты

| Метод | Путь                | Описание                          | Успех |
|-------|---------------------|-----------------------------------|-------|
| GET   | `/test`             | Проверка работоспособности        | 200   |
| GET   | `/categories`       | Список категорий (с пагинацией)   | 200   |
| POST  | `/categories`       | Создать категорию                 | 201   |
| PUT   | `/categories/{id}`  | Обновить категорию                | 200   |
| GET   | `/shops`            | Список магазинов (с пагинацией)   | 200   |
| POST  | `/shops`            | Создать магазин                   | 201   |
| PUT   | `/shops/{id}`       | Обновить магазин                  | 200   |
| GET   | `/products`         | Список товаров (с пагинацией)     | 200   |
| POST  | `/products`         | Создать товар                     | 201   |
| PUT   | `/products/{id}`    | Обновить товар                    | 200   |
| GET   | `/expenses`         | Список расходов (фильтры, пагинация) | 200 |
| GET   | `/expenses/total`   | Сумма расходов (`cost` × `quantity`) с фильтрами | 200 |
| POST  | `/expenses`         | Создать расход                    | 201   |
| PUT   | `/expenses/{id}`    | Обновить расход                   | 200   |

### Фильтры `GET /expenses`

Все параметры необязательные и комбинируются.

| Параметр     | Тип                   | Описание                    |
|--------------|-----------------------|-----------------------------|
| `dateFrom`   | дата `yyyy-MM-dd`     | Расходы с этой даты         |
| `dateTo`     | дата `yyyy-MM-dd`     | Расходы по эту дату         |
| `categoryId` | число                 | Идентификатор категории     |
| `shopId`     | число                 | Идентификатор магазина      |
| `productId`  | число                 | Идентификатор товара        |

### Сумма расходов `GET /expenses/total`

Принимает те же параметры, что и список расходов (`dateFrom`, `dateTo`, `categoryId`, `shopId`, `productId`); все они необязательные и комбинируются, поэтому можно посчитать сумму за период, по товару, магазину, категории или по любому их сочетанию. Возвращает сумму `cost` × `quantity`; если подходящих расходов нет, вернётся `0`.

В отличие от фильтра списка `GET /expenses` (точное совпадение), `categoryId` здесь учитывает подкатегории: в сумму входят расходы указанной категории и всех её потомков. Если категории с таким `id` нет, вернётся 404.

Пример:

```bash
curl "http://localhost:8080/expenses/total?dateFrom=2026-11-01&dateTo=2026-11-30&categoryId=1"
# {"total": 1234.50}
```

### Тела запросов

`/categories`:

```json
{ "parentId": null, "name": "Продукты" }
```

`/shops` и `/products`:

```json
{ "name": "Пятёрочка" }
```

`/expenses`:

```json
{
  "date": "2026-12-02",
  "description": "Покупка к ужину",
  "categoryId": 1,
  "shopId": 1,
  "productId": 1,
  "cost": 89.90,
  "quantity": 2.000
}
```

Правила валидации:

- `name` — обязателен, не пустой, до 255 символов;
- `date`, `categoryId`, `productId`, `cost`, `quantity` в расходе обязательны;
- `cost` ≥ 0, `quantity` > 0;
- `description` — до 1000 символов; `shopId` необязателен.

### Формат ошибок

Ошибки возвращаются в формате `ProblemDetail` (RFC 9457):

| Код | Когда                                                       |
|-----|-------------------------------------------------------------|
| 400 | Ошибка валидации, некорректный JSON или параметры           |
| 404 | Запись не найдена                                           |
| 409 | Нарушение целостности данных (например, несуществующая связь) |
| 500 | Непредвиденная ошибка (без технических деталей)             |

Пример ответа 400:

```json
{
  "title": "Bad request",
  "status": 400,
  "detail": "Validation failed",
  "errors": { "name": "must not be blank" }
}
```
