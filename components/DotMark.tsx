import { useId } from 'react'

// The dot exactly as in the icon: ball radius 450, eyes looking up at the moon.
export function DotFace({ gradient }: { gradient: string }) {
  return (
    <>
      <defs>
        <radialGradient id={gradient} cx=".64" cy=".1" r=".98">
          <stop offset="0" stopColor="#ffa57c" />
          <stop offset=".38" stopColor="#ea7a4d" />
          <stop offset=".8" stopColor="#c9572f" />
          <stop offset="1" stopColor="#a8431f" />
        </radialGradient>
      </defs>
      <circle r="450" fill={`url(#${gradient})`} />
      <g className="face">
        {[-115, 150].map(x => (
          <g className="eye" key={x}>
            <ellipse cx={x} cy={-190} rx={116} ry={132} fill="#fffaf3" />
            <g className="pupil">
              <circle cx={x + 36} cy={-236} r={66} fill="#1e1f2e" />
              <circle cx={x + 58.44} cy={-259.76} r={19.8} fill="#fff" />
            </g>
          </g>
        ))}
      </g>
    </>
  )
}

// The logo without its square: the moon in the night of the page and the dot looking up at it.
// The dot keeps the icon's outline, cut where the square would end.
export function Logo({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true">
      <defs>
        <radialGradient id={`g${id}`}>
          <stop offset="0" stopColor="#ffe9c9" stopOpacity=".6" />
          <stop offset="1" stopColor="#ffe9c9" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`c${id}`}>
          <rect width="1000" height="1000" rx="228" />
        </clipPath>
      </defs>
      <circle cx="700" cy="190" r="150" fill={`url(#g${id})`} />
      <circle cx="700" cy="190" r="50" fill="#fff6e6" />
      <g clipPath={`url(#c${id})`}>
        <g transform="translate(500 800)">
          <DotFace gradient={`b${id}`} />
        </g>
      </g>
    </svg>
  )
}
