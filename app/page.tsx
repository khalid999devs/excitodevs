import Stage from '@/components/Stage'
import { DotMark } from '@/components/DotMark'
import { CopyButton } from '@/components/CopyButton'
import { FounderCard } from '@/components/FounderCard'

const MAIL = 'khalidahammeduzzal@gmail.com'
const Stop = () => <span className="stop">.</span>
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener">{children}<span className="arrow" aria-hidden="true">↗</span></a>
)

export default function Page() {
  return (
    <>
      <a className="skip" href="#contact">Skip to contact</a>
      <header className="bar">
        <a className="brand" href="#top" aria-label="ExcitoDevs, back to the top">
          <DotMark />
          <span>ExcitoDevs</span>
        </a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#how">How we work</a>
          <a href="#about">About</a>
          <a className="pill" href="#contact">Write to us</a>
        </nav>
      </header>

      <Stage />

      <main>
        <section className="hero" id="top">
          <h1>
            <span className="ln"><span>We turn</span></span>{' '}
            <span className="ln"><span>ideas into</span></span>{' '}
            <span className="ln"><span>real apps<Stop /></span></span>
          </h1>
          <p className="lede">Apps for everyday life, made with care.</p>
          <a className="cue" href="#idea"><i aria-hidden="true" />Scroll to begin</a>
        </section>

        <section className="part" id="idea">
          <div className="copy">
            <h2>Every app begins as an idea<Stop /></h2>
            <p>We draw it, we build it and we put it in your hand.</p>
          </div>
        </section>

        <div id="work">
          <section className="part product" id="focusbond" aria-labelledby="fb">
            <div className="copy">
              <img className="logo" src="/img/focusbond-logo.svg" width={171} height={30} alt="FocusBond" loading="lazy" />
              <h2 id="fb">Focus with friends, from anywhere<Stop /></h2>
              <p>A room where friends focus together for one hour. A browser extension keeps distracting sites closed. It works in the browser on phone and computer.</p>
              <p className="links"><Out href="https://focusbond.online">focusbond.online</Out></p>
            </div>
          </section>

          <section className="part product" id="piccove" aria-labelledby="pc">
            <div className="copy">
              <img className="logo" src="/img/piccove-wordmark.svg" width={130} height={38} alt="Piccove" loading="lazy" />
              <h2 id="pc">Lost in a sea of photos? Found in one go<Stop /></h2>
              <p>A camera and photo organizer. It sorts your photos into topics and finds any photo by the words in it. It works offline.</p>
              <p className="links">
                <Out href="https://play.google.com/store/apps/details?id=app.piccove">Google Play</Out>
                <Out href="https://piccove.pages.dev">piccove.pages.dev</Out>
              </p>
            </div>
          </section>

          <section className="part product" id="scamoffer" aria-labelledby="so">
            <div className="copy">
              <span className="logo so"><img src="/img/scamoffer-icon.svg" width={30} height={30} alt="" loading="lazy" /><b>ScamOffer</b></span>
              <h2 id="so">Real or fake? Check before you pay<Stop /></h2>
              <p>Paste a job or earning offer, or upload a screenshot. ScamOffer shows the risk, the evidence and what to do next. It is free, needs no account and stores nothing you paste. It understands English, Bangla, Banglish and Hindi.</p>
              <p className="links"><Out href="https://scamoffer.com">scamoffer.com</Out></p>
            </div>
          </section>
        </div>

        <section className="part" id="ai" aria-labelledby="ai-t">
          <div className="copy">
            <h2 id="ai-t">AI where it really helps<Stop /></h2>
            <p>We use AI to do real work, and we make it show its proof.</p>
            <ul className="facts">
              <li><b>TieProof</b> reads financial models, pitch decks and filings, finds every figure and flags each mismatch with the exact cell or slide. An answer without evidence is thrown out.</li>
              <li><b>On the phone itself</b> Piccove reads the words in your photos without the internet. Our open source library tracks body poses live on the device.</li>
              <li><b>In plain words</b> ScamOffer explains every warning sign it finds.</li>
            </ul>
          </div>
        </section>

        <section className="part" id="how" aria-labelledby="how-t">
          <div className="copy">
            <h2 id="how-t">How we think and work<Stop /></h2>
            <ol className="steps">
              <li><b>Idea</b> We listen first and find the one thing that matters most.</li>
              <li><b>Design</b> We draw every screen before we write code.</li>
              <li><b>Build</b> We build for phone and web and test on real devices.</li>
              <li><b>Live</b> We launch it and keep making it better.</li>
            </ol>
          </div>
        </section>

        <section className="part" id="next" aria-labelledby="next-t">
          <div className="copy">
            <p className="kicker">What we are making next</p>
            <h2 id="next-t">Remme. Remember anything. Act when it matters<Stop /></h2>
            <p>A private personal memory for reminders, open promises and things worth keeping. It lives on your phone first. We are designing it now.</p>
          </div>
        </section>

        <section className="part" id="about" aria-labelledby="about-t">
          <div className="copy">
            <h2 id="about-t">Who you will work with<Stop /></h2>
            <p>ExcitoDevs is led by its founder. You talk to the person who builds your app.</p>
          </div>
          <FounderCard />
        </section>

        <section className="part end" id="contact" aria-labelledby="contact-t">
          <div className="copy">
            <h2 id="contact-t">Tell us your idea<Stop /></h2>
            <p>Write to us about the app you want to build.</p>
            <p className="actions">
              <a className="button" href={`mailto:${MAIL}`}>Write to us</a>
              <CopyButton text={MAIL} />
            </p>
            <p className="mail">{MAIL}</p>
            <p className="social">
              <Out href="https://khalidahammed.com">khalidahammed.com</Out>
              <Out href="https://www.instagram.com/excitodevs/">Instagram</Out>
              <Out href="https://www.tiktok.com/@excitodevs9">TikTok</Out>
            </p>
          </div>
        </section>
      </main>

      <footer className="foot">
        <span className="brand"><DotMark />ExcitoDevs</span>
        <span>We turn ideas into real apps<Stop /></span>
      </footer>
    </>
  )
}
