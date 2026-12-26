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

// The logo: the whole icon, the night with the moon and the dot looking up at it.
export function Logo({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true">
      <defs>
        <radialGradient id={`n${id}`} cx=".62" cy=".2" r=".9">
          <stop offset="0" stopColor="#34364f" />
          <stop offset="1" stopColor="#191a27" />
        </radialGradient>
        <radialGradient id={`g${id}`}>
          <stop offset="0" stopColor="#ffe9c9" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffe9c9" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`c${id}`}>
          <rect width="1000" height="1000" rx="228" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <rect width="1000" height="1000" fill={`url(#n${id})`} />
        <circle cx="700" cy="190" r="160" fill={`url(#g${id})`} />
        <circle cx="700" cy="190" r="46" fill="#fff6e6" />
        <g transform="translate(500 800)">
          <DotFace gradient={`b${id}`} />
        </g>
      </g>
      <rect x="4" y="4" width="992" height="992" rx="225" fill="none" stroke="#fff6e6" strokeOpacity=".1" strokeWidth="8" />
    </svg>
  )
}
