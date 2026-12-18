---
trigger: glob
description: "Правила розробки фронтенду на React 19, TypeScript, RTK Query та Tailwind CSS"
globs: "frontend/**"
---

# Frontend Rules (React 19 + TypeScript + RTK Query)

Ці правила є обов'язковими для дотримання при розробці та зміні будь-якого коду в директорії `frontend/`.

---

## 1. Стек технологій та інструменти
- **Фреймворк**: React 19 (SPA на базі Vite 8)
- **Мова**: TypeScript (~6.0, strict mode)
- **Керування станом та API**: Redux Toolkit (RTK Query + UI Slices)
- **Стилізація**: Tailwind CSS v4 + Radix UI primitives (`shadcn/ui` style)
- **Іконки**: `lucide-react`
- **Лінтер, тайпчекер, форматер та збірка**:
  ```bash
  npm run dev          # Локальний сервер на порту 5174 (API proxy: http://localhost:8001/api)
  npm run lint         # Type-aware лінтинг через oxlint + oxlint-tsgolint (0 warnings, 0 errors)
  npm run typecheck    # Сувора перевірка типів через tsc -b (strict: true)
  npm run format       # Автоформатування через Prettier (перевірка: npm run format:check)
  npm run check        # Повний цикл перевірок (lint + typecheck + format:check)
  npm run build        # Повна компіляція типів через tsc -b та збірка через vite build
  ```

---

## 2. Структура директорій (Feature-First)

Усі файли організовуються за модульним принципом відповідно до фіч додатку:

```
frontend/src/
├── components/
│   └── ui/                     # Загальні базові компоненти (button, card, dialog, input, label, textarea)
├── features/
│   ├── items/                  # Реалізація фічі Items (ItemsPage, ItemFormDialog тощо)
│   ├── dashboard/              # F1 Live Dashboard (Countdown, Track Map, Weather/Flags)
│   ├── strategy/               # F1 Strategy Simulator (Degradation canvas, compounds, pit delta)
│   ├── reaction/               # F1 Reaction Test (5 FIA red lights, jumpstart detection, rating)
│   └── standings/              # F1 Standings & Compare (Leaderboards, head-to-head metrics)
├── lib/
│   ├── config.ts               # Глобальні конфігурації (API_BASE_URL)
│   └── utils.ts                # Утиліта cn() для об'єднання Tailwind-класів
├── store/
│   ├── api/                    # RTK Query API сервіси (*Api.ts)
│   ├── slices/                 # Redux Toolkit UI слайси (*Slice.ts)
│   └── store.ts                # Конфігурація кореневого Redux Store
└── types/                      # Глобальні TypeScript інтерфейси (*.ts)
```

---

## 3. Робота з API та керування станом

### 3.1. RTK Query (`src/store/api/<feature>Api.ts`)
1. **Створення сервісу**: Використовувати `createApi` та `fetchBaseQuery({ baseUrl: API_BASE_URL })`.
2. **Кешування та теги**:
   - Обов'язково декларувати `tagTypes: ['<Feature>']`.
   - Запити на отримання (`list`, `getById`) повинні позначатися `providesTags`.
   - Мутації на зміну даних (`create`, `update`, `delete`) повинні скидати кеш через `invalidatesTags`.
3. **Реєстрація у Store**:
   - Обов'язково підключати редьюсер `[featureApi.reducerPath]: featureApi.reducer` у `src/store/store.ts`.
   - Обов'язково додавати `featureApi.middleware` до `getDefaultMiddleware().concat(...)`.

### 3.2. Redux UI Slices (`src/store/slices/<feature>Slice.ts`)
- Використовувати слайси виключно для клієнтського UI-стану:
  - Активна вкладка навігації (наприклад, `#dashboard`, `#strategy`, `#reaction`, `#telemetry`).
  - Тимчасовий стан полів калькулятора, що не надсилається на сервер щосекунди.
  - Стан модальних вікон і локальних фільтрів.

---

## 4. Стандарти коду та TypeScript

1. **Заборона `any`**:
   - Тип `any` категорично заборонений. Використовуйте суворі інтерфейси, юніон-типи або `unknown` з наступними type-guards.
   - Усі типи даних з бекенду повинні бути зафіксовані у `src/types/<feature>.ts` та синхронізовані з Pydantic DTO.
2. **Типізація компонентів**:
   - Кожен компонент повинен мати явний інтерфейс `interface <ComponentName>Props { ... }`.
3. **Стилізація**:
   - Стилі задаються лише через класи Tailwind CSS v4.
   - Для об'єднання умовних класів завжди використовувати `cn(...)` з `src/lib/utils.ts`.
4. **Іконки**:
   - Усі іконки імпортуються виключно з пакету `lucide-react`.

---

## 5. Контроль якості фронтенду
Перед завершенням завдання завжди виконувати:
```bash
npm run check
npm run build
```
Збірка та перевірки не повинні містити жодних помилок TypeScript (`tsc -b`), попереджень чи помилок `oxlint`, або відхилень від форматування `prettier`.
