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

// Еженедельное действие: то, что пользователь полностью контролирует, и сколько раз в неделю его сделать
export type Action = {
  id: string
  name: string
  weekly: number
}

// Цель: направление, ключевые результаты и еженедельные действия; срок — с дня start до deadline
export type Goal = {
  id: string
  title: string
  type: GoalType
  status: 'active' | 'inactive'
  start: string
  deadline: string
  krs: KeyResult[]
  actions: Action[]
  createdAt: number
}

// Чек-ин недели: значения ключевых результатов и сделанное по действиям — по их id, и что поменять.
// План действия хранится в чек-ине: изменение плана не меняет оценку прошлых недель.
// На неделю один чек-ин, повторный исправляет его, поэтому id — цель и понедельник недели
export type Checkin = {
  id: string
  goalId: string
  week: string
  values: Record<string, number>
  actions: Record<string, { done: number; weekly: number }>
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

// Одно действие цели стало списком, а сделанное в чек-ине — записью по действиям с планом той недели
db.version(2)
  .stores({
    goals: 'id, createdAt',
    checkins: 'id, goalId, week',
  })
  .upgrade(async (tx) => {
    const actions: Record<string, Action> = {}
    await tx
      .table('goals')
      .toCollection()
      .modify((goal) => {
        actions[goal.id] = { id: crypto.randomUUID(), ...goal.action }
        goal.actions = [actions[goal.id]]
        delete goal.action
      })
    await tx
      .table('checkins')
      .toCollection()
      .modify((checkin) => {
        const action = actions[checkin.goalId]
        checkin.actions = { [action.id]: { done: checkin.actionDone, weekly: action.weekly } }
        delete checkin.actionDone
      })
  })

db.version(3)
  .stores({
    goals: 'id, createdAt',
    checkins: 'id, goalId, week',
  })
  .upgrade((tx) => tx.table('goals').toCollection().modify({ status: 'active' }))

export async function deleteGoal(id: string) {
  await db.transaction('rw', db.goals, db.checkins, async () => {
    await db.checkins.where('goalId').equals(id).delete()
    await db.goals.delete(id)
  })
}
