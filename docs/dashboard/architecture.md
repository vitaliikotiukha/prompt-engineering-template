# Live Dashboard — архітектура

## 1. Загальний огляд

Модуль **Live Dashboard** розміщується в DOM-контейнері `<section id="dashboard">`. Він відповідає за візуалізацію даних таймінгу етапу, схеми траси та метео/трекової телеметрії.

```mermaid
flowchart TD
  APIClient["api.js / fallbackData.js"] --> DController["dashboard.js (Controller)"]
  
  subgraph DashboardUI["Live Dashboard DOM"]
    TimerWidget["#countdown-timer (Таймер відліку)"]
    TrackWidget["#track-map-container (SVG/Canvas траси)"]
    StatusWidget["#session-status-widget (Телеметрія треку)"]
  end

  DController --> TimerWidget
  DController --> TrackWidget
  DController --> StatusWidget

  TrackWidget -.->|Hover event| Tooltip["#sector-tooltip (Інфо про сектор/DRS)"]
```

## 2. Відповідальність файлів

| Файл | Опис та обов'язки |
|------|-------------------|
| `css/dashboard.css` | Стилізація блоку зворотного відліку з моноширинними цифрами, SVG-контейнера треку, неонових підсвічувань секторів, бейджів прапорів сесії |
| `js/dashboard.js` | Ініціалізація таймера зворотного відліку через `setInterval`, прийом даних з `api.js`, слухачі подій наведення на сектори SVG |

## 3. Внутрішні модулі та логіка

### 3.1. Countdown Timer Engine
- **Метод**: `initCountdown(targetIsoDate)`
- Кожні 1000 мс обчислюється різниця `delta = targetTimestamp - Date.now()`.
- Якщо `delta <= 0` та тривалість сесії в межах 2 годин:
  - Елемент таймера приховується.
  - Активується клас `.session-live` з червоною пульсуючою індикацією «SESSION LIVE».
- Якщо сесія завершилась, завантажується наступна гонка календаря.

### 3.2. Interactive Track Card (SVG Scheme)
- Схема траси рендериться за допомогою вбудованого або динамічного SVG з елементами:
  - `<path class="track-sector sector-1" data-sector="1" ... />`
  - `<path class="track-sector sector-2" data-sector="2" ... />`
  - `<path class="track-sector sector-3" data-sector="3" ... />`
  - `<line class="drs-zone" data-drs="1" ... />`
- Події `mouseenter` та `mouseleave` змінюють SVG-атрибути `stroke` та `stroke-width`, активуючи підсвічування та показуючи позиціонований тултіп.

### 3.3. Track Telemetry Widget
- Віджет отримує статус траси від API/Fallback:
  - `flag`: `GREEN` | `YELLOW` | `VSC` | `SC`
  - `trackTemp`: числове значення у °C
  - `airTemp`: числове значення у °C
- Візуальний стан змінює колір бейджа:
  - `GREEN` -> зелений бордер та фон (`#10b981`)
  - `YELLOW` -> жовтий бордер та фон (`#f59e0b`)
  - `VSC` / `SC` -> помаранчево-жовтий статус із попереджувальним текстом

## 4. Стан даних (Data Contracts)

```typescript
interface NextRaceInfo {
  raceName: string;
  circuitName: string;
  country: string;
  raceDate: string; // ISO 8601 string
  sectors: {
    sector1: { lengthKm: number; avgSpeedKmh: number; keyTurns: string };
    sector2: { lengthKm: number; avgSpeedKmh: number; keyTurns: string };
    sector3: { lengthKm: number; avgSpeedKmh: number; keyTurns: string };
  };
  drsZonesCount: number;
}

interface TrackTelemetry {
  status: 'GREEN' | 'YELLOW' | 'VSC' | 'SC';
  trackTemp: number;
  airTemp: number;
}
```

