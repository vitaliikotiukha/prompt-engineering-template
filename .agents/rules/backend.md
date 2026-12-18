---
trigger: glob
description: "Правила розробки бекенду на FastAPI, Pydantic та Python"
globs: "backend/**"
---

# Backend Rules (FastAPI Layered Architecture)

Ці правила є обов'язковими для дотримання при розробці та зміні будь-якого коду в директорії `backend/`.

---

## 1. Стек технологій та інструменти
- **Мова**: Python 3.11+
- **Фреймворк**: FastAPI 0.115+
- **Валідація та DTO**: Pydantic v2
- **Сервер**: Uvicorn
- **Менеджер пакетів**: `uv`
- **Запуск та розробка**:
  ```bash
  uv sync
  uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8001   # Swagger docs: /docs
  ```

---

## 2. 5-шарова архітектура (Strict Layered Pipeline)

Кожна сутність або фіча бекенду повинна бути суворо розділена на 5 шарів. Забороняється пропускати або змішувати рівні відповідальності:

```
[ HTTP Request ]
       ↓
1. routers/        (Ендпоінти, HTTP коди, Depends(get_service))
       ↓
2. services/       (Бізнес-логіка, формули, валідація інваріантів)
       ↓
3. repositories/   (Доступ до даних, читання/запис JSON)
       ↓
4. models/         (Внутрішні сутності з id: str)
       ↕
5. types/          (Зовнішні контракти API: DTOs, Schemas)
```

### 2.1. Шар 1: `app/types/<entity>.py` (DTOs & API Schemas)
- Описує вхідні та вихідні структури даних для API за допомогою Pydantic `BaseModel`.
- Стандарт імен:
  - `<Entity>CreateRequest` — тіло запиту для створення.
  - `<Entity>UpdateRequest` — тіло запиту для оновлення (опціональні поля).
  - `<Entity>Response` — модель відповіді клієнту.
- Всі поля повинні мати чіткі типи, значення за замовчуванням або `Field(..., description=...)`.
- Експортувати створені DTO у `app/types/__init__.py`.

### 2.2. Шар 2: `app/models/<entity>.py` (Domain Entities)
- Представляє внутрішнє представлення сутності для персистентного збереження.
- Обов'язкове поле: `id: str` (UUID або валідний ідентифікатор).
- Обов'язкові часові мітки за потреби: `created_at: str`, `updated_at: str` (ISO 8601).
- Експортувати сутність у `app/models/__init__.py`.

### 2.3. Шар 3: `app/repositories/<entity>_repository.py` (Data Access)
- Відповідає виключно за операції читання/запису у відповідний файл `backend/data/<entity_plural>.json`.
- Використовує функції `load_json_list` та `save_json_list` з `app.utils.json_store`.
- Стандартні методи класу `<Entity>Repository`:
  - `list() -> list[<Entity>]`
  - `get_by_id(id: str) -> Optional[<Entity>]`
  - `create(data: <Entity>) -> <Entity>`
  - `update(id: str, data: dict) -> Optional[<Entity>]`
  - `delete(id: str) -> bool`
- **Заборона**: Репозиторій НЕ повинен містити бізнес-розрахунків (наприклад, формул деградації шин, розрахунку очок, логіки штрафів).

### 2.4. Шар 4: `app/services/<entity>_service.py` (Business Logic)
- Інкапсулює всю прикладну логіку домену (наприклад, модель зносу гуми, штрафи за фальстарт, фільтрацію та порівняння телеметрії F1).
- Приймає репозиторій через конструктор (`__init__(self, repo: <Entity>Repository)`).
- Валідує логічні обмеження (наприклад, мінімальне/максимальне коло піт-стопу, коректність компаундів) перед зверненням до репозиторію.
- У разі помилок повертає `None` або генерує специфічні доменні винятки.

### 2.5. Шар 5: `app/routers/<entity_plural>.py` (FastAPI Endpoints)
- Оголошує ендпоінти: `router = APIRouter(prefix="/api/<entity_plural>", tags=["<entity>"])`.
- Завжди ін'єктує сервіс за допомогою `Depends()` з `app.dependencies`.
- **Сувора заборона**: Роутер ніколи не повинен імпортувати або напряму викликати репозиторій чи `json_store`.
- Повертає правильні HTTP-статуси:
  - `200 OK` — для успішного отримання/оновлення.
  - `201 Created` — для успішного створення нового ресурсу.
  - `204 No Content` — для успішного видалення.
  - `400 Bad Request` / `422 Unprocessable Entity` — для некоректних даних.
  - `404 Not Found` — якщо об'єкт за вказаним `id` відсутній.
- Обов'язкова реєстрація нового роутера в `app/main.py` через `app.include_router(...)`.

---

## 3. Збереження даних у `backend/data/`
1. Кожна сутність зберігається в окремому JSON-файлі (`backend/data/<entities>.json`).
2. Вміст файлу — це завжди валідний JSON-масив: `[...]`.
3. Ніколи не видаляти файли даних та не перезаписувати їх пустими значеннями без явної необхідності.

---

## 4. Контроль якості бекенду
Перед завершенням будь-якої зміни в бекенді обов'язково виконати лінтинг, тайпчекінг, перевірку форматування та цілісності додатку (з директорії `backend/`):
```bash
npm run check
uv run python -c "from app.main import app; print('Backend integrity check passed')"
```
