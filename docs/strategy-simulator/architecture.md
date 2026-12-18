# Strategy Simulator — архітектура

## 1. Загальний огляд

Модуль **Strategy Simulator** інкапсулює математичну модель розрахунку часу кіл і рендеринг графіку на базі HTML5 Canvas API у межах секції `<section id="strategy">`.

```mermaid
flowchart TD
  subgraph InputControls["Елементи управління UI (css/strategy.css)"]
    LapsSlider["Дистанція (40-70 кіл)"]
    BasePaceInput["Базовий темп"]
    TyreSelector["Stint 1 / Stint 2 (S, M, H)"]
    PitLapSlider["Коло зупинки"]
    IncidentToggle["SC / VSC / None"]
  end

  InputControls --> CalcEngine["Розрахунковий модуль (js/strategy.js)"]
  
  subgraph CalcEngine
    DegradationCalc["Обчислення зносу шин (Soft/Med/Hard)"]
    IncidentCalc["Застосування дельти піт-лейну"]
    Optimizer["Пошук Optimal Pit Window"]
  end

  CalcEngine --> CanvasRenderer["Canvas Graph Renderer"]
  CalcEngine --> SummaryDisplay["Total Time & Optimal Window UI"]
```

## 2. Відповідальність файлів

| Файл | Роль та функції |
|------|-----------------|
| `css/strategy.css` | Стилі для контролів вводу (стилізовані F1 повзунки, селектори шин з фірмовими кольорами: Soft — червоний, Medium — жовтий, Hard — білий), адаптивний контейнер канвасу |
| `js/strategy.js` | Математичні формули деградації шин, симуляційний цикл по колах, алгоритм оптимізації вікна піт-стопу, малювання кривої на `<canvas>` |

## 3. Математичний та алгоритмічний пайплайн

### 3.1. Симуляція часу гонки (`simulateRace`)
1. Створюється масив довжиною `totalLaps`.
2. Для кожного кола $i \in [1, totalLaps]$:
   - Визначається поточний стінт:
     - Якщо $i \le pitLap$, використовується `stint1Compound` та вік $k = i$.
     - Якщо $i > pitLap$, використовується `stint2Compound` та вік $k = i - pitLap$.
   - Обчислюється час чистого кола $T_{clean}(k)$ за відповідною формулою компаунду.
   - Якщо $i == pitLap$, додається дельта піт-лейну $\Delta_{pit}$:
     - Якщо на цьому колі активний VSC $\to +14.0\text{ с}$
     - Якщо активний Full SC $\to +11.0\text{ с}$
     - В інших випадках $\to +22.0\text{ с}$
   - Додається до масиву час кола та акумулюється сумарний час гонки $T_{total}$.

### 3.2. Алгоритм підбору Optimal Pit Window (`findOptimalPitLap`)
- Проводиться ітерація по всіх допустимих колах $p \in [5, totalLaps - 5]$.
- Для кожного $p$ обчислюється $T_{total}(p)$.
- Знаходиться коло $p_{opt}$, де час гонки мінімальний.
- Виводиться рекомендоване вікно: $[p_{opt} - 1, p_{opt} + 1]$.

### 3.3. Рендеринг на `<canvas>`
- Роздільна здатність Canvas масштабується з урахуванням `window.devicePixelRatio` для чіткого рендерингу на Retina/HiDPI екранах.
- Відмальовуються:
  - Сітка координат із мітками секунд та номерів кіл.
  - Лінія деградації темпу (колір змінюється за типом компаунду: Soft — `#e10600`, Medium — `#f59e0b`, Hard — `#ffffff`).
  - Вертикальна пунктирна лінія піт-стопу із маркером інструменту піт-лейну.
  - Затінена зона появи Safety Car / VSC, якщо активна.

## 4. Інтерфейси даних

```typescript
type CompoundType = 'SOFT' | 'MEDIUM' | 'HARD';
type IncidentType = 'NONE' | 'VSC' | 'SC';

interface StrategyParams {
  totalLaps: number;          // 40 - 70
  basePaceSeconds: number;    // e.g. 80.000
  stint1Compound: CompoundType;
  stint2Compound: CompoundType;
  plannedPitLap: number;      // 1 to totalLaps - 1
  incidentType: IncidentType;
  incidentLap: number | null;
}

interface LapSimulationResult {
  lapNumber: number;
  compound: CompoundType;
  lapAge: number;
  lapTimeSeconds: number;
  isPitLap: boolean;
  pitLossSeconds: number;
}

interface StrategySummary {
  lapResults: LapSimulationResult[];
  totalRaceTimeSeconds: number;
  optimalPitLap: number;
}
```


## 5. AI Race Strategist (LLM Flow)

Модуль розширено двома AI-потоками на базі `@google/genai` (каскад `gemini-4-hydrogen` → `gemini-3.5-flash-lite` + детермінований fallback у `backend/src/services/strategyAiFallback.js`):

- **`POST /api/ai/strategy/analyze`** — аналізує `StrategyParams`, підсумкові метрики симуляції та поточний контекст траси/погоди (`f1Service`), повертаючи структурований JSON (`headline`, `confidence`, `verdict`, `risks[]`, `recommendations[]`, `suggestedParams`).
- **`POST /api/ai/strategy/parse-scenario`** — перетворює текстовий опис сценарію (UA/EN) у валідований `StrategyParams` із жорстким обмеженням меж.
- **UI (`AiStrategistPanel.tsx`)** — підтримує перемикач мови `UA / EN`, швидкі пресети сценаріїв, індикатор застарілого аналізу та застосування `suggestedParams` в один клік.
