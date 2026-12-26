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

export function DotMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={className} viewBox="-450 -450 900 900" aria-hidden="true">
      <DotFace gradient={`dm${id}`} />
    </svg>
  )
}
