import { addDays, daysBetween, dayKey, formatDay, parseDay, weekOf } from './dates'
import type { Checkin, Goal, KeyResult } from './db'
import { currentValue, elapsed, formatNumber, goalTypes, goalWeeks, progress } from './goals'

type Props = { goal: Goal; checkins: Checkin[]; today: string; onCheckin: () => void; onEdit: () => void }

// Цель на главном экране: где результаты сейчас и где должны быть к сегодняшнему дню, ритм действия и чек-ин
export function GoalCard({ goal, checkins, today, onCheckin, onEdit }: Props) {
  const week = weekOf(today)
  const { first, count } = goalWeeks(goal)
  const weekNumber = daysBetween(first, week) / 7 + 1
  const checkedIn = checkins.some((c) => c.week === week)
  const lastNote = checkins.findLast((c) => c.note)?.note
  const due = elapsed(goal, today)

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <h2 className="font-semibold">{goal.title}</h2>
          <p className="text-xs text-stone-500">
            {goalTypes.find((t) => t.id === goal.type)!.name} · до {formatDay(goal.deadline)} ·{' '}
            {today > goal.deadline ? 'срок прошёл' : `неделя ${weekNumber} из ${count}`}
          </p>
        </div>
        <button type="button" aria-label="Изменить цель" className="-mt-1 -mr-2 flex size-9 items-center justify-center text-stone-400" onClick={onEdit}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {goal.krs.map((kr) => (
          <KrBar key={kr.id} kr={kr} value={currentValue(kr, checkins)} due={due} />
        ))}
      </div>

      <ActionWeeks goal={goal} checkins={checkins} first={first} week={week} />

      {lastNote && <p className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-sm text-indigo-900">Решили: {lastNote}</p>}

      <button
        type="button"
        className={`mt-3 w-full rounded-xl py-2.5 text-sm ${checkedIn ? 'bg-stone-100 text-stone-600' : 'bg-indigo-600 font-medium text-white'}`}
        onClick={onCheckin}
      >
        {checkedIn ? 'Чек-ин недели сделан · изменить' : 'Чек-ин недели'}
      </button>
    </div>
  )
}

// Шкала результата: заполнена до текущего значения, черта — где надо быть сегодня
function KrBar({ kr, value, due }: { kr: KeyResult; value: number; due: number }) {
  const share = progress(kr, value)
  const behind = share < due
  const expected = kr.from + (kr.to - kr.from) * due
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span>{kr.name}</span>
        <span className="shrink-0 tabular-nums">
          {formatNumber(value)} <span className="text-stone-400">из {formatNumber(kr.to)} {kr.unit}</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-2 rounded-full bg-stone-100">
        <div className={`h-full rounded-full ${behind ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(1, Math.max(0, share)) * 100}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 rounded-full bg-stone-900" style={{ left: `${due * 100}%` }} />
      </div>
      <p className={`mt-1 text-xs ${behind ? 'text-amber-700' : 'text-stone-500'}`}>
        {share >= 1 ? 'Достигнуто' : `${behind ? 'Отставание: к сегодня' : 'По графику: к сегодня'} надо ${formatNumber(expected)}`}
      </p>
    </div>
  )
}

// Последние недели действий: выполнен ли план недели по чек-ину. План — из чек-ина той недели
function ActionWeeks({ goal, checkins, first, week }: { goal: Goal; checkins: Checkin[]; first: string; week: string }) {
  const shown = Math.min(12, daysBetween(first, week) / 7 + 1)
  const weeks = Array.from({ length: shown }, (_, i) => dayKey(addDays(parseDay(week), (i - shown + 1) * 7)))
  return (
    <div className="mt-4 flex flex-col gap-2 border-t border-stone-100 pt-3">
      {goal.actions.map((a) => (
        <div key={a.id} className="flex items-center gap-2">
          <span className="flex-1 text-sm">
            {a.name} <span className="whitespace-nowrap text-stone-400">· {a.weekly} в неделю</span>
          </span>
          <div className="flex gap-1">
            {weeks.map((w) => {
              // Действие могло появиться после чек-ина недели: тогда неделя без отметки
              const entry = checkins.find((c) => c.week === w)?.actions[a.id]
              const color = !entry ? (w === week ? 'border border-stone-300' : 'bg-stone-200') : entry.done >= entry.weekly ? 'bg-emerald-600' : 'bg-amber-500'
              return <span key={w} title={entry ? `${entry.done} из ${entry.weekly}` : undefined} className={`size-3 rounded-full ${color}`} />
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
