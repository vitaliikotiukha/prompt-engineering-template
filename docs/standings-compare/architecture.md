# Driver Compare & Standings — архітектура

## 1. Загальний огляд

Модуль **Driver Compare & Standings** монтується у секцію `<section id="standings">`. Він поєднує табличний рендеринг результатів сезону з фільтрацією та інтерактивну аналітичну панель порівняння двох пілотів.

```mermaid
flowchart TD
  API["api.js / fallbackData.js"] --> SController["standings.js (Controller)"]
  
  subgraph DataLayer["Локальний кеш даних у пам'яті"]
    DriverList["driversData: Driver[]"]
    TeamList["constructorsData: Constructor[]"]
  end
  
  SController --> DataLayer

  subgraph UIComponents["Компоненти інтерфейсу (css/standings.css)"]
    SearchInput["Пошуковий інпут (FR 4.3)"]
    StandingsTable["Таблиця заліку (FR 4.1)"]
    H2HPanel["Head-to-Head модуль (FR 4.2)"]
  end

  SearchInput -.->|Input event (in-memory)| StandingsTable
  DriverList --> H2HPanel
  DriverList --> StandingsTable
  TeamList --> StandingsTable
```

## 2. Відповідальність файлів

| Файл | Роль та функції |
|------|-----------------|
| `css/standings.css` | Стилізація таблиці чемпіонату (контрастні смуги zebra-striping, фіксований заголовок таблиці, ховери рядків, індикатори позицій), стилі смуг Head-to-Head (двосторонні progress-bars з градієнтом) |
| `js/standings.js` | Збереження сирих даних чемпіонату в пам'яті, логіка сортування колонок (стан `currentSortColumn`, `isAscending`), обробка події `input` для швидкого пошуку, генерація HTML-розмітки карток Head-to-Head |

## 3. Внутрішня логіка та алгоритми

### 3.1. Кеш та стан у пам'яті
При переході на вкладку або під час первинного завантаження викликаються методи `api.getDriverStandings()` та `api.getConstructorStandings()`. Результати зберігаються в замиканні модуля:
```javascript
let rawDrivers = [];
let rawConstructors = [];
let currentFilter = '';
let sortState = { column: 'points', direction: 'desc' };
```

### 3.2. Пайплайн фільтрації та сортування
1. **Фільтрація**:
   ```javascript
   const filtered = rawDrivers.filter(d => 
     d.familyName.toLowerCase().includes(query) ||
     d.constructorName.toLowerCase().includes(query)
   );
   ```
2. **Сортування**:
   Залежно від активної колонки (`position`, `points`, `wins`) виконується числовий або рядковий `Array.prototype.sort()`.
3. **Рендеринг**:
   Оновлюється тільки `<tbody>` таблиці через `innerHTML` або `DocumentFragment` без повторної ініціалізації шапки.

### 3.3. Head-to-Head Comparison Engine
- При виборі значень у `<select id="driver-a">` та `<select id="driver-b">`:
- Витягуються об'єкти двох пілотів.
- Розраховується відсоткове співвідношення для кожної метрики:
  $$\text{Ratio}_A = \frac{\text{Val}_A}{\text{Val}_A + \text{Val}_B} \times 100\%$$
  $$\text{Ratio}_B = 100\% - \text{Ratio}_A$$
- Для метрик, де менше значення краще (наприклад, середня кваліфікаційна позиція), розрахунок інвертується:
  $$\text{Ratio}_A = \frac{\frac{1}{\text{Pos}_A}}{\frac{1}{\text{Pos}_A} + \frac{1}{\text{Pos}_B}} \times 100\%$$
- Смуги заповнюються шириною `style.width = Ratio%` з плавним CSS-переходом (`transition: width 0.3s ease`).

## 4. Інтерфейси даних

```typescript
interface DriverStanding {
  position: number;
  driverId: string;
  code: string;
  givenName: string;
  familyName: string;
  permanentNumber: string;
  constructorId: string;
  constructorName: string;
  points: number;
  wins: number;
  avgGridPosition?: number;
  top10Finishes?: number;
}

interface ConstructorStanding {
  position: number;
  constructorId: string;
  name: string;
  nationality: string;
  points: number;
  wins: number;
}
```

