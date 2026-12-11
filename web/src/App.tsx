import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { CheckinSheet } from './CheckinSheet'
import { dayKey, weekOf } from './dates'
import { db, type Goal } from './db'
import { ErrorToast } from './ErrorToast'
import { GoalCard } from './GoalCard'
import { GoalPage } from './GoalPage'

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
  // Открытая цель: goal — изменяемая, без неё — новая
  const [goalPage, setGoalPage] = useState<{ goal: Goal | undefined } | null>(null)
  const [checkinGoal, setCheckinGoal] = useState<Goal | null>(null)

  if (!goals || !checkins) return null
  const checkinsOf = (goal: Goal) => checkins.filter((c) => c.goalId === goal.id)

  return (
    <>
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Цели</h1>
          {goals.length > 0 && (
            <button type="button" className="rounded-full bg-white px-3 py-1.5 text-sm text-stone-700 shadow-sm" onClick={() => setGoalPage({ goal: undefined })}>
              + Цель
            </button>
          )}
        </div>

        {goals.length === 0 && (
          <div className="mt-8 px-1 text-center">
            <p className="text-stone-600">Цель — направление и 2–4 числа, по которым видно, что она достигнута. Начните с одной.</p>
            <button type="button" className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 font-medium text-white" onClick={() => setGoalPage({ goal: undefined })}>
              Поставить цель
            </button>
          </div>
        )}

        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            checkins={checkinsOf(goal)}
            today={today}
            onCheckin={() => setCheckinGoal(goal)}
            onEdit={() => setGoalPage({ goal })}
          />
        ))}
      </div>

      {goalPage && <GoalPage goal={goalPage.goal} today={today} onClose={() => setGoalPage(null)} />}
      {checkinGoal && <CheckinSheet goal={checkinGoal} checkins={checkinsOf(checkinGoal)} week={weekOf(today)} onClose={() => setCheckinGoal(null)} />}
      <ErrorToast />
    </>
  )
}
