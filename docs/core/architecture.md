# F1 PitWall Core — архітектура

## 1. Загальний огляд

Архітектура проекту базується на патерні **Single Page Application (SPA)** з використанням чистого сучасного веб-стеку без сторонніх фреймворків:
- **HTML5**: Семантична розмітка з контейнерами для кожного екрану.
- **CSS3**: CSS Grid, Flexbox, Custom Properties (CSS variables) для єдиної темної теми (`F1 Telemetry Dashboard`).
- **Modern Vanilla JavaScript (ES6+)**: Модульна структура (`type="module"`), Canvas API, Fetch API, LocalStorage API.

```mermaid
flowchart TD
  User["Користувач"] --> Router["SPA Router (hash-based)"]
  
  subgraph Screens["Екрани додатку"]
    D["#dashboard: Live Dashboard"]
    S["#strategy: Strategy Simulator"]
    R["#reaction: Start Reaction Test"]
    T["#standings: Driver Compare & Standings"]
  end

  Router --> D
  Router --> S
  Router --> R
  Router --> T

  subgraph Services["Загальні сервіси"]
    APIService["F1 API Client (api.js)"]
    Fallback["Локальне сховище (fallbackData.js)"]
    Storage["LocalStorage Service"]
  end

  D & S & R & T --> Services
  APIService -.->|У разі помилки чи Rate Limit| Fallback
```

## 2. Структура файлів проекту

Відповідно до розділу 4 BRD, структура файлів організована наступним чином:

```plaintext
f1-pitwall/
├── index.html              # Єдина розмітка з навігацією та контейнерами екранів
├── css/
│   ├── main.css            # Загальні змінні кольорів, скидання стилів, шапка та навігація
│   ├── dashboard.css       # Стилі таймера, треку та статусу
│   ├── strategy.css        # Форми параметрів, графік та селектори шин
│   ├── reaction.css        # Стилізація стартових вогнів FIA та блоку результатів
│   └── standings.css       # Таблиці та head-to-head картки
└── js/
    ├── app.js              # Точка входу, роутинг між секціями SPA
    ├── api.js              # Робота з F1 API + механізм Fallback
    ├── fallbackData.js     # Офлайн-моки (календар, турнірна таблиця, пілоти)
    ├── dashboard.js        # Логіка таймера зворотного відліку та карточки траси
    ├── strategy.js         # Математична модель деградації та Canvas-графік
    ├── reaction.js         # Логіка вогнів, таймінгів, фальстартів та localStorage
    └── standings.js        # Рендеринг таблиці та порівняння пілотів
```

## 3. Механізм клієнтської маршрутизації (Router)

- Маршрутизація організована за допомогою `window.location.hash` та слухача події `hashchange`.
- Підтримувані маршрути:
  - `#/dashboard` (або порожній хеш за замовчуванням) — екран дашборду.
  - `#/strategy` — симулятор стратегії.
  - `#/reaction` — тренажер реакції.
  - `#/standings` (або `#/telemetry`) — залік та порівняння гонщиків.
- Перемикання здійснюється приховуванням/відображенням відповідних `<section id="...">` через CSS-клас `.active-section` без знищення стану обчислень в пам'яті.

## 4. Служба даних (Live API + Fallback Pipeline)

```mermaid
sequenceDiagram
  participant Component as UI Модуль (Dashboard / Standings)
  participant API as api.js
  participant External as Formula 1 API (OpenF1 / Jolpica)
  participant Fallback as fallbackData.js

  Component->>API: getNextRace() / getStandings()
  alt Мережа доступна та запит успішний
    API->>External: fetch(endpoint)
    External-->>API: 200 OK (JSON)
    API-->>Component: Нормалізовані дані
  else Помилка мережі (offline) або Rate Limit (429 / 5xx)
    API->>External: fetch(endpoint)
    External-->>API: Error / 429 / Timeout
    API->>Fallback: Читання локальних даних
    Fallback-->>API: Зарезервовані дані (mock data)
    API-->>Component: Дані з міткою [FALLBACK_DATA]
  end
```

### Формат джерела даних (API):
- **Первинне джерело**: Jolpica-F1 API (`https://api.jolpica.com/ergast/f1/current/...`) або OpenF1 API.
- **Резервне сховище (`fallbackData.js`)**: Містить статичні JSON-структури поточного сезону (список трас, календар наступних гран-прі, турнірна таблиця пілотів і конструкторів).
- Прапорець статусу з'єднання відображається у хедері (наприклад, зелений індикатор "LIVE API" або помаранчевий "OFFLINE CACHE").

## 5. Дизайн-система та кольорові токени

Використовується палітра F1 Telemetry:
- **Основний фон**: `#0f1015` (глибокий вугільно-чорний)
- **Фон панелей/карток**: `#181a20` з тонкими рамками `#272a34`
- **F1 Red (акцентний)**: `#e10600`
- **Текст / Основний**: `#ffffff` (контрастний), `#9ca3af` (вторинний сірий)
- **Статусні кольори прапорів**:
  - Green Flag: `#10b981`
  - Yellow Flag: `#f59e0b`
  - Safety Car / VSC: `#eab308`

