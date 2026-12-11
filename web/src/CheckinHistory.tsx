import { useState } from 'react'
import { CheckinForm } from './CheckinForm'
import { formatWeek } from './dates'
import type { Checkin, Goal } from './db'
import { Sheet } from './Sheet'
import { useBackClose } from './useBackClose'

// Сохранённые чек-ины цели, новые сверху; выбранный открывается для исправления
export function CheckinHistory({ goal, checkins, onClose }: { goal: Goal; checkins: Checkin[]; onClose: () => void }) {
  const close = useBackClose(onClose)
  const [week, setWeek] = useState<string | null>(null)

  return (
    <Sheet onClose={close}>
      {week ? (
        <CheckinForm goal={goal} checkins={checkins} week={week} onSaved={close} />
      ) : (
        <>
          <h2 className="font-semibold">Чек-ины · {goal.title}</h2>
          <div className="mt-3 flex flex-col">
            {checkins.toReversed().map((c) => (
              <button key={c.id} type="button" className="flex items-center gap-2 border-b border-stone-100 py-3 text-left last:border-0" onClick={() => setWeek(c.week)}>
                <span className="flex-1">
                  <span className="text-sm">Неделя {formatWeek(c.week)}</span>
                  {c.note && <span className="block truncate text-xs text-stone-500">{c.note}</span>}
                </span>
                <span className="text-sm text-indigo-600">Изменить</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}
