import type { CSSProperties, ReactNode } from 'react'
import Stage from '@/components/Stage'
import Tracker from '@/components/Tracker'
import { Logo } from '@/components/DotMark'
import { CopyButton } from '@/components/CopyButton'
import { FounderCard } from '@/components/FounderCard'
import { Clock } from '@/components/Clock'

const MAIL = 'khalidahammeduzzal@gmail.com'

const STOPS = [
  ['idea', 'What we build'],
  ['focusbond', 'FocusBond'],
  ['piccove', 'Piccove'],
  ['scamoffer', 'ScamOffer'],
  ['ai', 'Applied AI'],
  ['think', 'How we think'],
  ['process', 'How we work'],
  ['next', 'What comes next'],
  ['about', 'Who you work with'],
  ['contact', 'Your next step'],
] as const

const Stop = () => <span className="stop">.</span>

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener">{children}<span className="arrow" aria-hidden="true">↗</span></a>
)

// A heading whose words rise in one after another when its stop arrives. Words between ~ marks are set in a quieter tone.
const Words = ({ text }: { text: string }) => {
  let quiet = false
  const words = text.split(' ').map(raw => {
    let w = raw
    if (w.startsWith('~')) {
      quiet = true
      w = w.slice(1)
    }
    const end = w.endsWith('~')
    if (end) w = w.slice(0, -1)
    const item = { w, dim: quiet }
    if (end) quiet = false
    return item
  })
  return words.map(({ w, dim }, i) => (
    <span key={i}>
      <span className={dim ? 'w dim' : 'w'} style={{ '--i': i } as CSSProperties}><span>{w}{i === words.length - 1 && <Stop />}</span></span>
      {i < words.length - 1 && ' '}
    </span>
  ))
}

const Kicker = ({ id, children }: { id: (typeof STOPS)[number][0]; children?: ReactNode }) => {
  const n = STOPS.findIndex(s => s[0] === id) + 1
  return <p className="kicker"><b>{String(n).padStart(2, '0')}</b>{children ?? STOPS[n - 1][1]}</p>
}

const Part = ({ id, len, steps, label, children, className = '' }: { id: string; len: number; steps?: number; label: string; children: ReactNode; className?: string }) => (
  <section className={`part ${className}`} id={id} data-stop data-steps={steps} style={{ '--len': len } as CSSProperties} aria-labelledby={label}>
    <div className="frame">{children}</div>
  </section>
)

const Beat = ({ title, children }: { title: ReactNode; children: ReactNode }) => (
  <li><b>{title}</b><span className="more"><span>{children}</span></span></li>
)

const Tags = ({ items }: { items: string[] }) => <ul className="tags" aria-label="Facts">{items.map(t => <li key={t}>{t}</li>)}</ul>

export default function Page() {
  return (
    <>
      <a className="skip" href="#contact">Skip to contact</a>
      <header className="bar">
        <a className="brand" href="#top" aria-label="ExcitoDevs, back to the top">
          <Logo />
          <span>ExcitoDevs</span>
        </a>
        <nav aria-label="Main">
          <a href="#focusbond">Work</a>
          <a href="#ai">AI</a>
          <a href="#process">Process</a>
          <a href="#about">About</a>
          <a className="pill" href="#contact">Start a project</a>
        </nav>
      </header>

      <nav className="rail" aria-label="Journey">
        {STOPS.map(([id, name], i) => (
          <a key={id} href={`#${id}`}><b>{String(i + 1).padStart(2, '0')}</b><span>{name}</span></a>
        ))}
      </nav>

      <Stage />
      <Tracker />

      <main>
        <section className="hero" id="start" data-stop>
          <p className="over">Software studio</p>
          <h1>
            <span className="ln"><span>We turn</span></span>{' '}
            <span className="ln"><span>ideas into</span></span>{' '}
            <span className="ln"><span>real software<Stop /></span></span>
          </h1>
          <p className="lede">Apps, web platforms and AI tools for people and businesses, made with care.</p>
          <p className="go">
            <a className="button" href="#contact">Start a project</a>
            <a className="cue" href="#idea"><i aria-hidden="true" />Scroll to begin</a>
          </p>
        </section>

        <Part id="idea" len={230} label="idea-t">
          <div className="copy">
            <Kicker id="idea" />
            <h2 id="idea-t"><Words text="~Every product~ begins as an idea" /></h2>
            <p className="lead">You bring the idea. We shape it, design every screen and build it, then we put it in the hands of real people.</p>
            <ul className="grid">
              <Beat title="Mobile apps">For iPhone and Android, fast and calm to use.</Beat>
              <Beat title="Web platforms">Sites, dashboards and tools that run in any browser.</Beat>
              <Beat title="Applied AI">AI that reads, checks and explains with proof.</Beat>
              <Beat title="Product design">Every screen drawn and tested before we write code.</Beat>
            </ul>
          </div>
        </Part>

        <div id="work">
          <Part id="focusbond" len={260} steps={4} label="fb" className="product r">
            <div className="copy">
              <Kicker id="focusbond">Work</Kicker>
              <img className="logo" src="/img/focusbond-logo.svg" width={171} height={30} alt="FocusBond" loading="lazy" />
              <h2 id="fb"><Words text="Focus with friends, ~from anywhere~" /></h2>
              <p className="lead">A room where friends focus together for one hour. A browser extension keeps distracting sites closed. It works in the browser on phone and computer.</p>
              <Tags items={['Web app', 'Browser extension', 'Phone and computer']} />
              <p className="links"><Out href="https://focusbond.online">focusbond.online</Out></p>
            </div>
            <div className="shots" aria-hidden="true">
              <img src="/img/focusbond-1-focus.jpg" width={520} height={1125} alt="" loading="lazy" />
              <img src="/img/focusbond-4-board.jpg" width={520} height={1125} alt="" loading="lazy" />
            </div>
          </Part>

          <Part id="piccove" len={230} label="pc" className="product">
            <div className="copy">
              <Kicker id="piccove">Work</Kicker>
              <img className="logo" src="/img/piccove-wordmark.svg" width={130} height={38} alt="Piccove" loading="lazy" />
              <h2 id="pc"><Words text="~Lost in a sea of photos?~ Found in one go" /></h2>
              <p className="lead">A camera and photo organizer. It sorts your photos into topics and finds any photo by the words in it. It works offline.</p>
              <Tags items={['Android', 'Works offline', 'Reads text on the phone']} />
              <p className="links">
                <Out href="https://play.google.com/store/apps/details?id=app.piccove">Google Play</Out>
                <Out href="https://piccove.pages.dev">piccove.pages.dev</Out>
              </p>
            </div>
            <div className="shots" aria-hidden="true">
              <img src="/img/piccove-home-dark.webp" width={780} height={1688} alt="" loading="lazy" />
            </div>
          </Part>

          <Part id="scamoffer" len={250} steps={3} label="so" className="product">
            <div className="copy">
              <Kicker id="scamoffer">Work</Kicker>
              <span className="logo so"><img src="/img/scamoffer-icon.svg" width={30} height={30} alt="" loading="lazy" /><b>ScamOffer</b></span>
              <h2 id="so"><Words text="~Real or fake?~ Check before you pay" /></h2>
              <p className="lead">Paste a job or earning offer. You can also upload a screenshot. ScamOffer shows the risk, the evidence and what to do next. It is free, needs no account and stores nothing you paste.</p>
              <Tags items={['Web platform', 'AI analysis', 'English, Bangla, Banglish and Hindi']} />
              <p className="links"><Out href="https://scamoffer.com">scamoffer.com</Out></p>
            </div>
            <div className="shots wide" aria-hidden="true">
              <img src="/img/scamoffer-d-result-top.jpg" width={1440} height={900} alt="" loading="lazy" />
            </div>
          </Part>
        </div>

        <Part id="ai" len={260} steps={3} label="ai-t">
          <div className="copy">
            <Kicker id="ai" />
            <h2 id="ai-t"><Words text="~AI where it~ really helps" /></h2>
            <p className="lead">We put AI to real work and make it show its proof.</p>
            <ol className="beats">
              <Beat title={<>TieProof <em>Co-founded</em></>}>
                Reads financial models, pitch decks and filings, finds every figure and flags each mismatch with the exact cell or slide. An answer without evidence is thrown out.
                <Out href="https://www.tieproof.app">tieproof.app</Out>
              </Beat>
              <Beat title="On the phone itself">Piccove reads the words in your photos without the internet. Our open source library tracks body poses live on the device.</Beat>
              <Beat title="In plain words">ScamOffer explains every warning sign it finds and what to do next.</Beat>
            </ol>
          </div>
        </Part>

        <Part id="think" len={230} steps={3} label="think-t" className="c">
          <div className="copy">
            <Kicker id="think" />
            <h2 id="think-t"><Words text="~How we~ think" /></h2>
            <p className="lead">Three ideas guide every product we make.</p>
            <ol className="beats">
              <Beat title="Start with one person">We build for the person who will use it and the one problem it solves.</Beat>
              <Beat title="Real beats perfect">A working product in your hands teaches more than any plan.</Beat>
              <Beat title="Calm and clear">Few steps, clear words and nothing that shouts.</Beat>
            </ol>
          </div>
        </Part>

        <Part id="process" len={250} steps={4} label="process-t" className="tl">
          <div className="copy">
            <Kicker id="process" />
            <h2 id="process-t"><Words text="~How we~ work" /></h2>
            <p className="lead">Four steps from your idea to a product people use.</p>
            <ol className="beats steps">
              <Beat title="Idea">We listen first and find the one thing that matters most.</Beat>
              <Beat title="Design">We draw every screen before we write code.</Beat>
              <Beat title="Build">We build for phone and web and test on real devices.</Beat>
              <Beat title="Live">We launch it and keep making it better.</Beat>
            </ol>
          </div>
        </Part>

        <Part id="next" len={210} label="next-t" className="r">
          <div className="copy">
            <Kicker id="next" />
            <h2 id="next-t"><Words text="~Software that~ remembers for you" /></h2>
            <p className="lead">We think the next good software will remember what matters, act at the right moment and always show you why.</p>
            <div className="soon">
              <p className="name">Remme <em>In design now</em></p>
              <p className="say">Remember anything. Act when it matters.</p>
              <p>A private personal memory for reminders, open promises and things worth keeping. It lives on your phone first.</p>
            </div>
          </div>
        </Part>

        <Part id="about" len={190} label="about-t" className="about">
          <div className="copy">
            <Kicker id="about" />
            <h2 id="about-t"><Words text="Who you will work with" /></h2>
            <p className="lead">ExcitoDevs is led by its founder, Khalid Ahammed. You talk directly to the person who designs and builds your product.</p>
          </div>
          <FounderCard />
        </Part>

        <Part id="contact" len={130} label="contact-t" className="end">
          <div className="copy">
            <Kicker id="contact" />
            <h2 id="contact-t"><Words text="~Let's build~ your next step" /></h2>
            <p className="lead">Tell us what you want to build next, an app, a web platform or AI for your team.</p>
            <p className="actions">
              <a className="button" href={`mailto:${MAIL}`}>Write to us</a>
              <CopyButton text={MAIL} />
            </p>
            <p className="mail">{MAIL}</p>
          </div>
        </Part>
      </main>

      <footer className="foot">
        <div className="cols">
          <div className="col first">
            <p className="big">Apps, web platforms and AI tools, made with care.</p>
            <a className="mailto" href={`mailto:${MAIL}`}>{MAIL}<span className="arrow" aria-hidden="true">↗</span></a>
          </div>
          <nav className="col" aria-label="Journey again">
            <h3>Journey</h3>
            <a href="#focusbond">Work</a>
            <a href="#ai">Applied AI</a>
            <a href="#process">How we work</a>
            <a href="#about">About</a>
          </nav>
          <div className="col">
            <h3>Elsewhere</h3>
            <Out href="https://www.linkedin.com/company/excitodevs/">LinkedIn</Out>
            <Out href="https://play.google.com/store/apps/dev?id=4625013523130009618">Google Play</Out>
            <Out href="https://www.instagram.com/excitodevs/">Instagram</Out>
            <Out href="https://khalidahammed.com">khalidahammed.com</Out>
          </div>
          <div className="col">
            <h3>Studio</h3>
            <p>Working remotely from Bangladesh</p>
            <p className="now"><Clock /><span>local time</span></p>
          </div>
        </div>
        <p className="word" aria-hidden="true">ExcitoDevs</p>
        <div className="legal">
          <span className="brand"><Logo />© 2026 ExcitoDevs</span>
          <span>We turn ideas into real software<Stop /></span>
          <a href="#top">Back to the top<span className="arrow up" aria-hidden="true">↑</span></a>
        </div>
      </footer>
    </>
  )
}
