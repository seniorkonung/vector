export function addDays(day: Date, n: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + n)
}

// Дата по местному времени 'YYYY-MM-DD': ключ дня, строки сравниваются в порядке дат
export function dayKey(day: Date) {
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

// Неделя начинается с понедельника; ключ недели — её понедельник
export function weekOf(key: string) {
  const day = parseDay(key)
  return dayKey(addDays(day, -((day.getDay() + 6) % 7)))
}

const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })

export function formatDay(key: string) {
  return dayFormat.format(parseDay(key))
}
