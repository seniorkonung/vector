import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { CheckinForm } from './CheckinForm'
import { CheckinHistory } from './CheckinHistory'
import { dayKey } from './dates'
import { db, type Goal } from './db'
import { ErrorToast } from './ErrorToast'
import { GoalCard } from './GoalCard'
import { GoalPage } from './GoalPage'
import { dueWeek } from './goals'

type Tab = 'goals' | 'checkins'

// Сегодняшний день, проверяется раз в минуту: в полночь день и неделя сменяются без перезагрузки
function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey(new Date())), 60_000)
    return () => clearInterval(timer)
  }, [])
  return today
}

export default function App() {
  const today = useToday()
  const goals = useLiveQuery(() => db.goals.orderBy('createdAt').toArray())
  const checkins = useLiveQuery(() => db.checkins.orderBy('week').toArray())
  const [tab, setTab] = useState<Tab>('goals')
  // Открытая цель: goal — изменяемая, без неё — новая
  const [goalPage, setGoalPage] = useState<{ goal: Goal | undefined } | null>(null)
  const [historyGoal, setHistoryGoal] = useState<Goal | null>(null)

  if (!goals || !checkins) return null
  const activeGoals = goals.filter((goal) => goal.status === 'active')
  const inactiveGoals = goals.filter((goal) => goal.status === 'inactive')
  const checkinsOf = (goal: Goal) => checkins.filter((c) => c.goalId === goal.id)
  // Чек-ины, которые пора сделать: по цели — неделя, чьё воскресенье наступило, если её чек-ина ещё нет
  const due = activeGoals.flatMap((goal) => {
    const week = dueWeek(goal, today)
    return week && !checkinsOf(goal).some((c) => c.week === week) ? [{ goal, week }] : []
  })

  const tabClass = (active: boolean) => `rounded-full px-3 py-1.5 text-sm ${active ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'}`

  return (
    <>
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <button type="button" className={tabClass(tab === 'goals')} onClick={() => setTab('goals')}>
            Цели
          </button>
          <button type="button" className={tabClass(tab === 'checkins')} onClick={() => setTab('checkins')}>
            Чек-ины
            {due.length > 0 && <span className="ml-1.5 rounded-full bg-indigo-600 px-1.5 text-xs text-white">{due.length}</span>}
          </button>
          {tab === 'goals' && goals.length > 0 && (
            <button type="button" className="ml-auto rounded-full bg-white px-3 py-1.5 text-sm text-stone-700 shadow-sm" onClick={() => setGoalPage({ goal: undefined })}>
              + Цель
            </button>
          )}
        </div>

        {tab === 'goals' && goals.length === 0 && (
          <div className="mt-8 px-1 text-center">
            <p className="text-stone-600">Цель — направление и числа, по которым видно, что она достигнута. Начните с одной.</p>
            <button type="button" className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 font-medium text-white" onClick={() => setGoalPage({ goal: undefined })}>
              Поставить цель
            </button>
          </div>
        )}

        {tab === 'goals' && goals.length > 0 && activeGoals.length === 0 && (
          <p className="mt-8 px-1 text-center text-stone-500">Активных целей пока нет. Создайте новую или активируйте цель из неактивных.</p>
        )}

        {tab === 'goals' &&
          activeGoals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} checkins={checkinsOf(goal)} today={today} onEdit={() => setGoalPage({ goal })} onHistory={() => setHistoryGoal(goal)} />
          ))}

        {tab === 'goals' && inactiveGoals.length > 0 && (
          <details className="mt-2">
            <summary className="cursor-pointer py-2 text-sm text-stone-500">Неактивные · {inactiveGoals.length}</summary>
            <div className="mt-1 flex flex-col gap-3">
              {inactiveGoals.map((goal) => (
                <GoalCard key={goal.id} goal={goal} checkins={checkinsOf(goal)} today={today} onEdit={() => setGoalPage({ goal })} onHistory={() => setHistoryGoal(goal)} />
              ))}
            </div>
          </details>
        )}

        {tab === 'checkins' && due.length === 0 && (
          <p className="mt-8 px-1 text-center text-stone-500">Заполнять нечего. Чек-ин недели появляется здесь в воскресенье.</p>
        )}

        {tab === 'checkins' &&
          due.map(({ goal, week }) => (
            <CheckinForm key={`${goal.id}:${week}`} goal={goal} checkins={checkinsOf(goal)} week={week} className="rounded-2xl bg-white p-4 shadow-sm" />
          ))}
      </div>

      {historyGoal && <CheckinHistory goal={historyGoal} checkins={checkinsOf(historyGoal)} onClose={() => setHistoryGoal(null)} />}
      {goalPage && <GoalPage goal={goalPage.goal} today={today} onClose={() => setGoalPage(null)} />}
      <ErrorToast />
    </>
  )
}
