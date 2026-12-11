import { useState } from 'react'
import { db, type Checkin, type Goal } from './db'
import { currentValue, parseNumber, toInput } from './goals'
import { Sheet } from './Sheet'
import { useBackClose } from './useBackClose'

// Чек-ин недели: цифры результатов, сколько раз сделано каждое действие и что поменять.
// Поля заполнены чек-ином этой недели, если он уже был, иначе — последними значениями
export function CheckinSheet({ goal, checkins, week, onClose }: { goal: Goal; checkins: Checkin[]; week: string; onClose: () => void }) {
  const close = useBackClose(onClose)
  const existing = checkins.find((c) => c.week === week)
  const [values, setValues] = useState(() => Object.fromEntries(goal.krs.map((kr) => [kr.id, toInput(existing?.values[kr.id] ?? currentValue(kr, checkins))])))
  const [done, setDone] = useState(() => Object.fromEntries(goal.actions.map((a) => [a.id, existing?.actions[a.id] ? String(existing.actions[a.id].done) : ''])))
  const [note, setNote] = useState(existing?.note ?? '')
  // Что решили поменять в прошлый раз: чек-ин начинается с проверки этого решения
  const lastNote = checkins.findLast((c) => c.week < week && c.note)?.note

  const parsed = goal.krs.map((kr) => parseNumber(values[kr.id]))
  const doneCounts = goal.actions.map((a) => (/^\d+$/.test(done[a.id].trim()) ? Number(done[a.id]) : null))
  const valid = parsed.every((v) => v !== null) && doneCounts.every((d) => d !== null)

  async function save() {
    await db.checkins.put({
      id: `${goal.id}:${week}`,
      goalId: goal.id,
      week,
      values: Object.fromEntries(goal.krs.map((kr, i) => [kr.id, parsed[i]!])),
      actions: Object.fromEntries(goal.actions.map((a, i) => [a.id, { done: doneCounts[i]!, weekly: a.weekly }])),
      note: note.trim(),
    })
    close()
  }

  const inputClass = 'w-24 rounded-xl bg-stone-100 px-3 py-2 tabular-nums outline-none'

  return (
    <Sheet onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) void save()
        }}
      >
        <h2 className="font-semibold">Чек-ин недели · {goal.title}</h2>
        {lastNote && <p className="mt-2 rounded-xl bg-indigo-50 px-3 py-2 text-sm text-indigo-900">В прошлый раз решили: {lastNote}</p>}

        <div className="mt-4 flex flex-col gap-2">
          {goal.krs.map((kr) => (
            <label key={kr.id} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{kr.name}</span>
              <input
                inputMode="decimal"
                value={values[kr.id]}
                onChange={(e) => setValues((v) => ({ ...v, [kr.id]: e.target.value }))}
                className={inputClass}
              />
              <span className="w-16 truncate text-sm text-stone-500">{kr.unit}</span>
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 border-t border-stone-100 pt-4">
          {goal.actions.map((a) => (
            <label key={a.id} className="flex items-center gap-2">
              <span className="flex-1 text-sm">
                {a.name}
                <span className="block text-xs text-stone-500">сделано за неделю, план — {a.weekly}</span>
              </span>
              <input
                inputMode="numeric"
                value={done[a.id]}
                placeholder="0"
                onChange={(e) => setDone((d) => ({ ...d, [a.id]: e.target.value }))}
                className={inputClass}
              />
              <span className="w-16" />
            </label>
          ))}
        </div>

        <textarea
          value={note}
          rows={2}
          placeholder="Что поменять на следующей неделе"
          onChange={(e) => setNote(e.target.value)}
          className="mt-4 w-full rounded-xl bg-stone-100 px-3 py-2 outline-none"
        />

        <button type="submit" disabled={!valid} className="mt-3 w-full rounded-xl bg-stone-900 py-2.5 text-white disabled:opacity-30">
          Сохранить
        </button>
      </form>
    </Sheet>
  )
}
