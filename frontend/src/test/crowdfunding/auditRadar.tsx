type RadarProps = {
  data: Array<Record<string, string | number>>
  keys: string[]
  indexBy: string
  maxValue?: number | 'auto'
}

export function ResponsiveRadar({ data, keys, indexBy, maxValue }: RadarProps) {
  const points = data.map((d) => `${d[indexBy]} ${keys.map((k) => d[k]).join('/')}`).join(' ; ')
  return <p>{`Radar ${keys.join('/')} sur ${maxValue} : ${points}`}</p>
}
