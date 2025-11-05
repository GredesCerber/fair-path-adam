# Card Manager UI Screenshots & Walkthrough

## Interface Overview

### 1. Main Page (`/admin/cards`)

**Header Section:**

```
┌─────────────────────────────────────────────────────────────┐
│ Менеджер карточек                                           │
│ Создавайте и просматривайте карточки ситуаций.              │
└─────────────────────────────────────────────────────────────┘
```

**Action Bar:**

```
┌─────────────────────────────────────────────────────────────┐
│ [Создать новую карточку] [Все (Локаль)▼] [Все (Категория)▼] │
└─────────────────────────────────────────────────────────────┘
```

### 2. Card Creation Form

When you click "Создать новую карточку", a form appears:

```
┌─────────────────────────────────────────────────────────────┐
│ Создать карточку                                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ Заголовок:        [_____________________________]            │
│ Локаль:           [ru ▼]                                     │
│                                                              │
│ Категория:        [Честность ▼]                              │
│ Сложность:        [1   ]                                     │
│                                                              │
│ Описание ситуации:                                           │
│ [________________________________________________]           │
│ [________________________________________________]           │
│ [________________________________________________]           │
│ [________________________________________________]           │
│                                                              │
│ Ссылка на изображение:                                       │
│ [https://example.com/image.jpg___________________]           │
│                                                              │
│ Теги (через запятую):                                        │
│ [школа, команда__________________________________]           │
│                                                              │
│ Влияние:                                                     │
│ Честность:        [3   ]                                     │
│ Справедливость:   [1   ]                                     │
│ Ответственность:  [1   ]                                     │
│                                                              │
│ [Создать карточку] [Отмена]                                  │
└─────────────────────────────────────────────────────────────┘
```

### 3. Card List View

```
┌─────────────────────────────────────────────────────────────┐
│ Существующие карточки                                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Честное признание         [ru] [Честность] [Сложность: 1]│ │
│ │                                                          │ │
│ │ Ты случайно разбил школьный проект команды. Как честно   │ │
│ │ рассказать об этом и сохранить доверие?                  │ │
│ │                                                          │ │
│ │ Честность: 3 | Справедливость: 1 | Ответственность: 1   │ │
│ │ Теги: school, teamwork                                   │ │
│ │                                          [Ред.] [Удал.]  │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Справедливое разделение   [ru] [Справедливость] [Слож: 2]│ │
│ │                                                          │ │
│ │ В волонтёрском проекте не все участники выполняют задачи.│ │
│ │ Как распределить обязанности справедливо?                │ │
│ │                                                          │ │
│ │ Честность: 1 | Справедливость: 3 | Ответственность: 2   │ │
│ │ Теги: community, volunteering                            │ │
│ │                                          [Ред.] [Удал.]  │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4. Card with Image

When a card has an imageUrl:

```
┌─────────────────────────────────────────────────────────────┐
│ Честное признание         [ru] [Честность] [Сложность: 1]  │
│                                                              │
│ Ты случайно разбил школьный проект команды...                │
│                                                              │
│ ┌──────────────┐                                             │
│ │              │  (Image preview)                            │
│ │   [IMAGE]    │  max-width: 256px                           │
│ │              │  height: 128px                              │
│ └──────────────┘                                             │
│                                                              │
│ Честность: 3 | Справедливость: 1 | Ответственность: 1      │
│ Теги: school, teamwork                                       │
│                                          [Ред.] [Удал.]     │
└─────────────────────────────────────────────────────────────┘
```

### 5. Filter Dropdowns

**Locale Filter:**

```
[Все (Локаль) ▼]
  ├─ Все
  ├─ ru
  └─ kz
```

**Category Filter:**

```
[Все (Категория) ▼]
  ├─ Все
  ├─ Честность
  ├─ Справедливость
  └─ Ответственность
```

### 6. Edit Mode

When editing, the same form appears but with:

- Pre-filled values from the existing card
- Button text changes to "Обновить карточку"
- Header shows "Обновить карточку" instead of "Создать карточку"

### 7. Success/Error Messages

**Success:**

```
┌─────────────────────────────────────────────────────────────┐
│ ✓ Карточка создана                                          │
└─────────────────────────────────────────────────────────────┘
```

**Error:**

```
┌─────────────────────────────────────────────────────────────┐
│ ✗ Не удалось создать карточку: missing_required_fields      │
└─────────────────────────────────────────────────────────────┘
```

### 8. Delete Confirmation

```
┌─────────────────────────────────────────────────────────────┐
│ Вы уверены, что хотите удалить эту карточку?                │
│                                                              │
│                           [Отмена] [Удалить]                 │
└─────────────────────────────────────────────────────────────┘
```

## Color Scheme

The interface uses Tailwind CSS with the following colors:

- **Primary Actions:** Blue (bg-blue-600, hover:bg-blue-700)
- **Edit Button:** Yellow (bg-yellow-500, hover:bg-yellow-600)
- **Delete Button:** Red (bg-red-500, hover:bg-red-600)
- **Success Messages:** Green (bg-green-50, text-green-800)
- **Error Messages:** Red (bg-red-50, text-red-800)
- **Badges:**
  - Locale: Blue (bg-blue-100, text-blue-800)
  - Category: Green (bg-green-100, text-green-800)
  - Difficulty: Purple (bg-purple-100, text-purple-800)

## Responsive Design

The interface is responsive:

- **Desktop:** Two-column grid for form fields
- **Mobile:** Single column layout
- **Cards:** Stack vertically on all screen sizes
- **Buttons:** Remain accessible on small screens

## User Flow

### Creating a Card

1. Click "Создать новую карточку"
2. Fill in required fields (title, body, locale, category)
3. Optionally add image URL, tags, impact scores
4. Click "Создать карточку"
5. See success message
6. Card appears in the list

### Editing a Card

1. Find card in list
2. Click "Редактировать" button
3. Form appears with pre-filled data
4. Modify desired fields
5. Click "Обновить карточку"
6. See success message
7. Card updates in the list

### Deleting a Card

1. Find card in list
2. Click "Удалить" button
3. Confirm in dialog
4. See success message
5. Card disappears from list

### Filtering Cards

1. Select locale from dropdown (or "Все")
2. Select category from dropdown (or "Все")
3. List automatically updates to show matching cards

## Accessibility Features

- All form inputs have labels
- Buttons have clear text
- Success/error messages are prominent
- Confirmation dialogs prevent accidental deletion
- Responsive design works on all devices

## Navigation

The card manager is accessible from:

- Main navigation bar (when logged in)
- Direct URL: `/admin/cards`
- Link text: "Карточки" (in Russian) or "Карталар" (in Kazakh)
