# Items — архітектура (повний стек)

## Огляд архітектури

Функціональність `items` реалізована як наскрізний вертикальний слайс (Full-stack Vertical Slice), що поєднує клієнтську частину на **React 19 + Redux Toolkit** та серверний шар на **FastAPI + Pydantic v2**.

```mermaid
flowchart TD
  subgraph Frontend["Клієнт (React 19 + TypeScript)"]
    UI["ItemsPage / ItemFormDialog"]
    RTK["RTK Query (itemsApi)"]
    AppSlice["UI State (appSlice)"]
    UI <--> RTK
    UI <--> AppSlice
  end

  subgraph Backend["Сервер (FastAPI)"]
    Router["Router (/api/items)"]
    Service["ItemService"]
    Repo["ItemRepository"]
    JSON["backend/data/items.json"]
    
    Router --> Service
    Service --> Repo
    Repo --> JSON
  end

  RTK -- "HTTP REST (JSON)" --> Router
```

## Структура шарів

### Клієнтська частина (Frontend)

| Область | Файл | Роль |
|---------|------|------|
| Сторінка | `frontend/src/features/items/ItemsPage.tsx` | Відображення списку, стан порожнього списку, помилки |
| Форма | `frontend/src/features/items/ItemFormDialog.tsx` | Модальне вікно створення та редагування |
| API шар | `frontend/src/store/api/itemsApi.ts` | RTK Query ендпоінти, теги інвалідації кешу |
| UI стан | `frontend/src/store/slices/appSlice.ts` | Керування режимом діалогу (`create` \| `edit`) та ID елемента |
| Типи | `frontend/src/types/item.ts` | Інтерфейси DTO та сутності `Item` |

### Серверна частина (Backend)

| Шар | Файл | Відповідальність |
|-----|------|-------------------|
| Router | `backend/app/routers/items.py` | HTTP маршрутизація, статус-коди, інжекція сервісу |
| Service | `backend/app/services/item_service.py` | Бізнес-логіка, генерація винятків `ItemNotFoundError` |
| Repository | `backend/app/repositories/item_repository.py` | Читання/запис у файл `items.json`, ізоляція роботи з файлом |
| Models | `backend/app/models/item.py` | Pydantic v2 схеми валідації (`ItemCreate`, `ItemUpdate`, `ItemInDb`) |
| Types | `backend/app/types/item.py` | Псевдоніми типів домену (`ItemId`) |

## Потік даних (Data Flow)

```mermaid
sequenceDiagram
  participant User as Користувач
  participant UI as ItemsPage / Dialog
  participant RTK as RTK Query (itemsApi)
  participant API as FastAPI Router
  participant Svc as ItemService
  participant Repo as ItemRepository
  participant DB as items.json

  User->>UI: Введення даних та збереження
  UI->>RTK: mutate (createItem / updateItem)
  RTK->>API: POST/PATCH /api/items
  API->>Svc: create_item()
  Svc->>Repo: save()
  Repo->>DB: Запис у JSON-масив
  DB-->>Repo: Підтвердження
  Repo-->>Svc: Збережений Item
  Svc-->>API: DTO
  API-->>RTK: 201 Created / 200 OK
  RTK-->>UI: Оновлений кеш (invalidatesTags)
  UI-->>User: Оновлений список у реальному часі
```

## REST API специфікація

| Метод | Шлях | Статус успіху | Призначення |
|-------|------|---------------|-------------|
| GET | `/api/items` | `200 OK` | Отримати повний список елементів |
| GET | `/api/items/{id}` | `200 OK` | Отримати один елемент за ID (або `404`) |
| POST | `/api/items` | `201 Created` | Створити новий елемент |
| PATCH | `/api/items/{id}` | `200 OK` | Оновити існуючий елемент |
| DELETE | `/api/items/{id}` | `204 No Content` | Видалити елемент за ID |

