import { useState } from 'react'
import { addDays, dayKey, parseDay } from './dates'
import { db, deleteGoal, type Goal, type GoalType } from './db'
import { goalTypes, krProblem, parseNumber, toInput } from './goals'
import { useBackClose } from './useBackClose'

type KrDraft = { id: string; name: string; unit: string; from: string; to: string }
type ActionDraft = { id: string; name: string; weekly: string }

const emptyKr = (): KrDraft => ({ id: crypto.randomUUID(), name: '', unit: '', from: '', to: '' })
const emptyAction = (): ActionDraft => ({ id: crypto.randomUUID(), name: '', weekly: '' })

// Сколько раз в неделю: целое больше нуля, иначе null
const weeklyCount = (s: string) => (/^\d+$/.test(s.trim()) && Number(s) > 0 ? Number(s) : null)

// Новая цель или изменение существующей: сохраняется всё разом
export function GoalPage({ goal, today, onClose }: { goal: Goal | undefined; today: string; onClose: () => void }) {
  const close = useBackClose(onClose)
  const [title, setTitle] = useState(goal?.title ?? '')
  const [type, setType] = useState<GoalType>(goal?.type ?? 'learning')
  const [status, setStatus] = useState<Goal['status']>(goal?.status ?? 'active')
  const [start, setStart] = useState(goal?.start ?? today)
  // По умолчанию — 12 недель: успеть заметный результат и не потерять ритм
  const [deadline, setDeadline] = useState(goal?.deadline ?? dayKey(addDays(parseDay(today), 84)))
  const [krs, setKrs] = useState<KrDraft[]>(
    () => goal?.krs.map((kr) => ({ ...kr, from: toInput(kr.from), to: toInput(kr.to) })) ?? [emptyKr()],
  )
  const [actions, setActions] = useState<ActionDraft[]>(() => goal?.actions.map((a) => ({ ...a, weekly: String(a.weekly) })) ?? [emptyAction()])

  const problems = krs.map((kr) => krProblem(kr.name, parseNumber(kr.from), parseNumber(kr.to)))
  const valid =
    title.trim() !== '' && start !== '' && deadline > start && problems.every((p) => !p) && actions.every((a) => a.name.trim() !== '' && weeklyCount(a.weekly) !== null)
  const typeInfo = goalTypes.find((t) => t.id === type)!

  async function save() {
    await db.goals.put({
      id: goal?.id ?? crypto.randomUUID(),
      title: title.trim(),
      type,
      status,
      start,
      deadline,
      krs: krs.map((kr) => ({ id: kr.id, name: kr.name.trim(), unit: kr.unit.trim(), from: parseNumber(kr.from)!, to: parseNumber(kr.to)! })),
      actions: actions.map((a) => ({ id: a.id, name: a.name.trim(), weekly: weeklyCount(a.weekly)! })),
      createdAt: goal?.createdAt ?? Date.now(),
    })
    close()
  }

  async function remove() {
    if (!window.confirm(`Удалить цель «${goal!.title}» вместе со всеми чек-инами?`)) return
    await deleteGoal(goal!.id)
    close()
  }

  const update = (id: string, patch: Partial<KrDraft>) => setKrs((all) => all.map((kr) => (kr.id === id ? { ...kr, ...patch } : kr)))
  const updateAction = (id: string, patch: Partial<ActionDraft>) => setActions((all) => all.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  const inputClass = 'min-w-0 rounded-xl bg-white px-3 py-2 shadow-sm outline-none'
  const headingClass = 'mt-6 mb-2 text-xs text-stone-500'
  const addClass = 'mt-3 rounded-full border border-dashed border-stone-300 px-3 py-1.5 text-sm text-stone-500'

  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-stone-50">
      <div className="mx-auto max-w-xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-stone-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <button type="button" className="text-sm text-stone-500" onClick={close}>
            Отмена
          </button>
          <h2 className="font-semibold">{goal ? 'Цель' : 'Новая цель'}</h2>
          <button type="button" className="text-sm font-medium text-indigo-600 disabled:text-stone-300" disabled={!valid} onClick={() => void save()}>
            Сохранить
          </button>
        </div>

        <h3 className="mb-2 text-xs text-stone-500">Направление</h3>
        <input value={title} placeholder="Например, научиться анимации" onChange={(e) => setTitle(e.target.value)} className={`${inputClass} w-full`} />

        <h3 className={headingClass}>Тип</h3>
        <div className="flex gap-1.5">
          {goalTypes.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rounded-full px-3 py-1.5 text-sm ${type === t.id ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 shadow-sm'}`}
              onClick={() => setType(t.id)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <p className="mt-1.5 px-1 text-sm text-stone-500">{typeInfo.hint}</p>

        <h3 className={headingClass}>Статус</h3>
        <div className="flex gap-1.5">
          {([['active', 'Активная'], ['inactive', 'Неактивная']] as const).map(([value, name]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              className={`rounded-full px-3 py-1.5 text-sm ${status === value ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 shadow-sm'}`}
              onClick={() => setStatus(value)}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="mt-1.5 px-1 text-sm text-stone-500">Неактивные цели не требуют чек-инов.</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-xs text-stone-500">
            Начало
            <input type="date" value={start} max={deadline || undefined} onChange={(e) => setStart(e.target.value)} className={`${inputClass} text-base text-stone-900`} />
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-xs text-stone-500">
            Срок
            <input type="date" value={deadline} min={start ? dayKey(addDays(parseDay(start), 1)) : undefined} onChange={(e) => setDeadline(e.target.value)} className={`${inputClass} text-base text-stone-900`} />
          </label>
        </div>

        <h3 className={headingClass}>Ключевые результаты — числа, по которым видно, что цель достигнута</h3>
        <p className="mb-3 px-1 text-sm text-stone-500">Например: {typeInfo.krExamples.join('; ')}</p>
        <div className="flex flex-col gap-3">
          {krs.map((kr, i) => {
            // У пустой строки причина не показывается: и так видно, что её надо заполнить
            const touched = kr.name || kr.from || kr.to || kr.unit
            return (
              <div key={kr.id} className="rounded-2xl bg-white p-3 shadow-sm">
                <div className="flex gap-2">
                  <input
                    value={kr.name}
                    placeholder="Что измеряется"
                    onChange={(e) => update(kr.id, { name: e.target.value })}
                    className="min-w-0 flex-1 rounded-xl bg-stone-100 px-3 py-2 outline-none"
                  />
                  {krs.length > 1 && (
                    <button type="button" aria-label="Убрать результат" className="px-2 text-stone-400" onClick={() => setKrs((all) => all.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    aria-label="Сейчас"
                    inputMode="decimal"
                    value={kr.from}
                    placeholder="Сейчас"
                    onChange={(e) => update(kr.id, { from: e.target.value })}
                    className="w-20 rounded-xl bg-stone-100 px-3 py-2 tabular-nums outline-none"
                  />
                  <span className="text-stone-400">→</span>
                  <input
                    aria-label="Цель"
                    inputMode="decimal"
                    value={kr.to}
                    placeholder="Надо"
                    onChange={(e) => update(kr.id, { to: e.target.value })}
                    className="w-20 rounded-xl bg-stone-100 px-3 py-2 tabular-nums outline-none"
                  />
                  <input
                    value={kr.unit}
                    placeholder="Единица, если нужна"
                    onChange={(e) => update(kr.id, { unit: e.target.value })}
                    className="min-w-0 flex-1 rounded-xl bg-stone-100 px-3 py-2 outline-none"
                  />
                </div>
                {touched && problems[i] && <p className="mt-2 px-1 text-sm text-amber-700">{problems[i]}</p>}
              </div>
            )
          })}
        </div>
        <button type="button" className={addClass} onClick={() => setKrs((all) => [...all, emptyKr()])}>
          + Результат
        </button>

        <h3 className={headingClass}>Еженедельные действия — то, что полностью зависит от вас</h3>
        <p className="mb-3 px-1 text-sm text-stone-500">Например: {typeInfo.actionExample}</p>
        <div className="flex flex-col gap-2">
          {actions.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <input value={a.name} placeholder="Что делаете" onChange={(e) => updateAction(a.id, { name: e.target.value })} className={`${inputClass} flex-1`} />
              <input
                aria-label="Раз в неделю"
                inputMode="numeric"
                value={a.weekly}
                placeholder="0"
                onChange={(e) => updateAction(a.id, { weekly: e.target.value })}
                className={`${inputClass} w-16 tabular-nums`}
              />
              <span className="text-sm text-stone-500">в неделю</span>
              {actions.length > 1 && (
                <button type="button" aria-label="Убрать действие" className="px-2 text-stone-400" onClick={() => setActions((all) => all.filter((x) => x.id !== a.id))}>
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button" className={addClass} onClick={() => setActions((all) => [...all, emptyAction()])}>
          + Действие
        </button>

        {goal && (
          <button type="button" className="mt-8 text-sm text-stone-500" onClick={() => void remove()}>
            Удалить цель
          </button>
        )}
      </div>
    </div>
  )
}
