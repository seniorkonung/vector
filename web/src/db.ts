import Dexie, { type EntityTable } from 'dexie'

// «Обучение» — осваивается новое и измеряется рост навыка; «Результат» — навык есть, измеряются деньги, клиенты, аудитория
export type GoalType = 'learning' | 'result'

// Ключевой результат: число, которое должно дойти от from до to; цель может быть и меньше исходного
export type KeyResult = {
  id: string
  name: string
  unit: string
  from: number
  to: number
}

// Цель: направление, 2–4 ключевых результата и еженедельное действие; срок — с дня start до deadline
export type Goal = {
  id: string
  title: string
  type: GoalType
  start: string
  deadline: string
  krs: KeyResult[]
  action: { name: string; weekly: number }
  createdAt: number
}

// Чек-ин недели: значения ключевых результатов по их id, сколько раз сделано действие и что поменять.
// На неделю один чек-ин, повторный исправляет его, поэтому id — цель и понедельник недели
export type Checkin = {
  id: string
  goalId: string
  week: string
  values: Record<string, number>
  actionDone: number
  note: string
}

export const db = new Dexie('vector') as Dexie & {
  goals: EntityTable<Goal, 'id'>
  checkins: EntityTable<Checkin, 'id'>
}

db.version(1).stores({
  goals: 'id, createdAt',
  checkins: 'id, goalId, week',
})

export async function deleteGoal(id: string) {
  await db.transaction('rw', db.goals, db.checkins, async () => {
    await db.checkins.where('goalId').equals(id).delete()
    await db.goals.delete(id)
  })
}
