import { addDays, dayKey, daysBetween, parseDay, weekEnd, weekOf } from './dates'
import type { Checkin, Goal, GoalType, KeyResult } from './db'

export const goalTypes: { id: GoalType; name: string; hint: string; krExamples: string[]; actionExample: string }[] = [
  {
    id: 'learning',
    name: 'Обучение',
    hint: 'Осваиваю новое — измеряю рост навыка',
    krExamples: ['Законченных анимаций в портфолио: 0 → 6 шт.', 'Оценка наставника: 3 → 7 баллов из 10'],
    actionExample: 'Анимаций-упражнений — 3 в неделю',
  },
  {
    id: 'result',
    name: 'Результат',
    hint: 'Навык уже есть — измеряю деньги, клиентов, аудиторию',
    krExamples: ['Доход с проектов в месяц: 0 → 50 тыс. ₽', 'Платящих клиентов: 0 → 5'],
    actionExample: 'Откликов на заказы — 10 в неделю',
  },
]

// Число из поля ввода: запятая или точка; пустое и нечисловое — null
export function parseNumber(s: string) {
  const n = Number(s.trim().replace(',', '.'))
  return s.trim() !== '' && Number.isFinite(n) ? n : null
}

// Число для поля ввода: без пробелов между разрядами, иначе parseNumber его не прочтёт
export const toInput = (n: number) => String(n).replace('.', ',')

const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
export const formatNumber = (n: number) => numberFormat.format(n)

// Первые слова задач: они описывают, что сделать, а не что изменится
const taskVerbs = ['сделать', 'написать', 'запустить', 'создать', 'закончить', 'завершить', 'пройти', 'купить', 'настроить', 'подготовить', 'разработать', 'оформить', 'изучить', 'начать']

// Почему ключевой результат не годится; undefined — годится
export function krProblem(name: string, from: number | null, to: number | null) {
  if (!name.trim()) return 'Нужно название'
  if (taskVerbs.includes(name.trim().split(/\s+/)[0].toLowerCase())) return 'Похоже на задачу. Какое число изменится, когда она будет сделана?'
  if (from === null || to === null) return 'Нужны два числа: сколько сейчас и сколько надо'
  if (from === to) return 'Цель совпадает с тем, что есть сейчас'
  if (Math.min(from, to) === 0 && Math.max(from, to) === 1) return 'Это задача: она либо сделана, либо нет. Результат — число, которое растёт'
}

// Текущее значение — из последнего чек-ина, где оно записано; до первого — исходное. Чек-ины — по возрастанию недели
export function currentValue(kr: KeyResult, checkins: Checkin[]) {
  return checkins.findLast((c) => kr.id in c.values)?.values[kr.id] ?? kr.from
}

// Доля пути от исходного значения к цели
export function progress(kr: KeyResult, value: number) {
  return (value - kr.from) / (kr.to - kr.from)
}

// Доля срока, прошедшая к дню: настолько же должен быть пройден путь каждого результата
export function elapsed(goal: Goal, today: string) {
  return Math.min(1, Math.max(0, daysBetween(goal.start, today) / daysBetween(goal.start, goal.deadline)))
}

// Недели цели по понедельникам: с первой полной недели до недели срока. Неделя, начатая не с понедельника,
// не считается: сделанное за её остаток сравнивалось бы с планом целой недели
export function goalWeeks(goal: Goal) {
  const startWeek = weekOf(goal.start)
  const first = startWeek === goal.start ? startWeek : dayKey(addDays(parseDay(startWeek), 7))
  const count = daysBetween(first, weekOf(goal.deadline)) / 7 + 1
  return { first, count }
}

// Неделя, чек-ин которой пора сделать: последняя неделя цели, чьё воскресенье уже наступило.
// Пропущенные раньше недели не возвращаются: прошлые значения результатов задним числом не восстановить
export function dueWeek(goal: Goal, today: string) {
  const { first, count } = goalWeeks(goal)
  const last = dayKey(addDays(parseDay(first), (count - 1) * 7))
  const current = weekOf(today)
  const week = weekEnd(current) <= today ? current : dayKey(addDays(parseDay(current), -7))
  const due = week < last ? week : last
  return due >= first ? due : undefined
}
