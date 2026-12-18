# Start Reaction Test — архітектура

## 1. Загальний огляд

Модуль **Start Reaction Test** розташовується в межах контейнера `<section id="reaction">`. Він працює за принципом **скінченного автомата станів (Finite State Machine, FSM)**, керуючи анімацією світлофора, заміром часу високої точності (`performance.now()`) та збереженням історії в `localStorage`.

```mermaid
stateDiagram-v2
  [*] --> IDLE: Завантаження екрану
  IDLE --> SEQUENCE: Клік "START"
  SEQUENCE --> WAITING_OUT: Усі 5 вогнів увімкнені (t = 5000 мс)
  
  SEQUENCE --> JUMPSTART: Клік / Space під час загоряння
  WAITING_OUT --> JUMPSTART: Клік / Space до згасання (під час рандомної паузи)
  
  WAITING_OUT --> LIGHTS_OUT: Випадковий таймер (800-2500 мс) спрацював
  LIGHTS_OUT --> FINISHED: Клік / Space після згасання
  
  JUMPSTART --> IDLE: Клік "RESET" або "RETRY"
  FINISHED --> IDLE: Клік "TRY AGAIN"
```

## 2. Відповідальність файлів

| Файл | Роль та функції |
|------|-----------------|
| `css/reaction.css` | Стилізація корпусу стартового світлофора FIA (чорний матовий металевий корпус, червоні LED-індикатори у неактивному/активному стані з неоновим свіченням `box-shadow`), візуальні flash-ефекти успіху та фальстарту, таблиця рекордів |
| `js/reaction.js` | Реалізація кінцевого автомата станів (FSM), таймери `setTimeout`, замір часу через `performance.now()`, обробники подій `mousedown` та `keydown` (Space), робота з `localStorage` |

## 3. Внутрішні компоненти та алгоритми

### 3.1. Кінцевий автомат станів (FSM)
Стани автомата:
1. `IDLE` — очікування натискання користувачем кнопки старту.
2. `SEQUENCE` — послідовне увімкнення 5 червоних вогнів через кожні 1000 мс.
3. `HOLD` (або `WAITING_OUT`) — всі вогні світяться; запущено випадковий таймер $T_{delay} = \text{random}(800, 2500)$ мс.
4. `LIGHTS_OUT` — вогні вимкнено; зафіксовано початковий часовий штамп: `lightsOutTimestamp = performance.now()`.
5. `FINISHED` — користувач відреагував: `reactionTime = performance.now() - lightsOutTimestamp`.
6. `JUMPSTART` — користувач відреагував у станах `SEQUENCE` або `HOLD`.

### 3.2. Обробка подій клавіатури та миші
- Для клавіші Space:
  ```javascript
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && activeRoute === '#reaction') {
      e.preventDefault(); // Запобігаємо скролу сторінки
      handleReactionInput();
    }
  });
  ```
- Для кліку миші слухач прив'язується до всієї зони тестувального блоку.

### 3.3. Сховище `localStorage`
- Ключ у сховищі: `f1_pitwall_reaction_history`
- Формат збереженого об'єкта:
  ```typescript
  interface ReactionRecord {
    id: string;
    timestamp: number;       // Date.now()
    reactionTimeMs: number;  // e.g. 214
    category: 'ELITE' | 'PRO' | 'NORMAL' | 'LATE';
  }

  interface ReactionStorageSchema {
    bestScoreMs: number | null;
    recentAttempts: ReactionRecord[]; // Максимум 5 останніх записів
  }
  ```

### 3.4. Оцінка швидкості реакції
- `< 200 ms` $\to$ Клас: `ELITE` (Рівень пілота F1)
- `200 - 260 ms` $\to$ Клас: `PRO` (Відмінна реакція)
- `260 - 340 ms` $\to$ Клас: `NORMAL` (Середня реакція водія)
- `> 340 ms` $\to$ Клас: `LATE` (Запізнілий старт)

