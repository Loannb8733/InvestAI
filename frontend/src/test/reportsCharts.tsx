type Axis = { format?: (value: number) => string; tickValues?: unknown[] }

type BarProps = {
  data: Array<Record<string, string | number>>
  keys: string[]
  indexBy: string
  axisLeft?: Axis
}

type LineProps = {
  data: Array<{ id: string | number; data: unknown[] }>
  axisLeft?: Axis
  axisBottom?: Axis
}

export function ResponsiveBar({ data, keys, indexBy, axisLeft }: BarProps) {
  const points = data.map((d) => `${d[indexBy]} ${keys.map((k) => d[k]).join('/')}`).join(' ; ')
  return <p>{`Barres ${keys.join('/')} (axe ${axisLeft?.format?.(1000)}) : ${points}`}</p>
}

export function ResponsiveLine({ data, axisLeft, axisBottom }: LineProps) {
  const series = data.map((s) => `${s.id} ${s.data.length} points`).join(', ')
  return <p>{`Courbe : ${series} (axe ${axisLeft?.format?.(12000)}, repères ${axisBottom?.tickValues?.join(', ')})`}</p>
}
