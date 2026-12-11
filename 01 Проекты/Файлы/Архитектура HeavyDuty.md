Пример структуры приложения на **Expo Router**:

```
my-app/
│
├── app/                       # Навигация и экраны
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── calendar.tsx
│   │   ├── statistics.tsx
│   │   └── profile.tsx
│   └── workout/
│       └── [id].tsx
│
├── src/                       # Основной исходный код
│   ├── components/            # UI-компоненты
│   │   ├── ui/
│   │   └── workout/
│   │
│   ├── features/              # Функциональные модули
│   │   ├── workouts/
│   │   ├── exercises/
│   │   └── statistics/
│   │
│   ├── database/              # SQLite
│   ├── stores/                # Zustand
│   ├── hooks/                 # Кастомные хуки
│   ├── utils/                 # Утилиты
│   └── constants/             # Константы
│
├── assets/                    # Изображения, шрифты
│
├── app.json
├── package.json
├── tsconfig.json
├── global.css
└── ...                 # Изображения, шрифты, иконки
```

