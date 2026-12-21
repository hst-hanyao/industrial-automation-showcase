import type { examples } from '../data/gesture'

const chains = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]]

export function HandSkeleton({ points, label }: { points: typeof examples[number]['points']; label: string }) {
  return <svg viewBox="0 0 352 384" role="img" aria-label={label}>
    <g fill="none" stroke="#5df6ff" strokeWidth="3" strokeLinejoin="round">
      {chains.map(chain => <polyline key={chain.join('-')} points={chain.map(i => points[i]!.join(',')).join(' ')} />)}
    </g>
    {points.map(([x, y], i) => {
      const tip = i > 0 && i % 4 === 0
      return <circle key={i} cx={x} cy={y} r={tip ? 6 : 4} fill={tip ? '#ffb34f' : '#fff'} stroke="#11245c" strokeWidth="1.5" />
    })}
  </svg>
}
