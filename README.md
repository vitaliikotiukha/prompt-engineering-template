# 🏎️ F1 PitWall — Telemetry & Strategy Dashboard

Full-stack вебзастосунок, що моделює цифровий робочий простір інженера команди Formula 1: розклад і телеметрія траси, симулятор шинної стратегії з AI-стратегом, тренажер стартової реакції FIA та порівняння пілотів.

## Можливості

- **Live Dashboard** — таймер зворотного відліку до наступного Гран-прі, інтерактивна схема траси із секторами та зонами DRS, статус сесії та телеметрія траси (з автоматичним fallback-кешем при недоступності зовнішнього API).
- **Strategy Simulator & AI Strategist** — нелінійна модель деградації гуми (`SOFT` / `MEDIUM` / `HARD`), моделювання Safety Car та Virtual Safety Car (VSC), графік часу кола, розрахунок оптимального вікна піт-стопу та AI-аналітика стратегії на базі Google Gemini (працює також в офлайн fallback-режимі без API-ключа).
- **Start Reaction Test** — симулятор стартових вогнів FIA (5 червоних вогнів + випадкова затримка згасання), детекція фальстарту, оцінка реакції в мілісекундах та збереження рекорду й історії в `localStorage`.
- **Driver Compare & Standings** — турнірна таблиця пілотів і Кубка конструкторів, сортування, швидкий пошук та Head-to-Head порівняння гонщиків.

## Стек технологій

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Redux Toolkit (RTK Query)
- **Backend:** Node.js, Express, `@google/genai` (Google Gemini API)
- **Інструменти якості:** Oxlint, Prettier, TypeScript (`tsc`)

## Швидкий старт

### Вимоги

- [Node.js](https://nodejs.org/) (рекомендовано v20+)
- `npm`

### 1. Клонування репозиторію

```bash
git clone https://github.com/vitaliikotiukha/prompt-engineering-template.git
cd prompt-engineering-template
```

### 2. Встановлення залежностей

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3. (Опціонально) Налаштування Google Gemini API

AI Strategist працює «з коробки» у локальному fallback-режимі. Щоб увімкнути живі відповіді Google Gemini, скопіюйте `backend/.env.example` у `backend/.env` та додайте свій ключ:

```bash
cp backend/.env.example backend/.env
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Запуск

Запуск фронтенду та бекенду однією командою:

```bash
npm run dev
```

Або на Windows можна використати готові лаунчери:
- `start.ps1` (PowerShell)
- `start.bat` (Command Prompt)

Після запуску сервіси доступні за адресами:
- **Frontend:** http://localhost:5174
- **Backend API:** http://localhost:3000

## Корисні скрипти

| Команда | Опис |
| :--- | :--- |
| `npm run dev` | Запуск backend (`:3000`) і frontend (`:5174`) одночасно |
| `npm run dev:backend` | Запуск лише Express backend |
| `npm run dev:frontend` | Запуск лише Vite frontend |
| `npm run build:frontend` | Продакшн-збірка фронтенду |
| `npm run lint` | Перевірка коду лінтером |
| `npm run typecheck` | Перевірка типів |
| `npm run check` | Повна перевірка (`lint` + `typecheck` + `format:check`) |

## Структура проєкту

```text
├── backend/       # Express API (F1 дані, кеш/fallback, AI Strategist)
├── frontend/      # React + TypeScript + Vite SPA
├── docs/          # BRD, архітектура та тест-кейси по модулях
├── scripts/       # Скрипт спільного запуску dev-середовища
├── start.ps1      # Лаунчер для Windows PowerShell
└── start.bat      # Лаунчер для Windows CMD
```
