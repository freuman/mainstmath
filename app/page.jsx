import { HERO_LOGO } from "@/components/heroLogo";
import { openCycles, fmt, PROGRAMS, noClassText } from "@/lib/cycles";

export const revalidate = 300; // refresh the schedule from Notion every 5 minutes

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dow = (iso) => DAYS[new Date(iso + "T12:00:00Z").getUTCDay()];

async function schedule() {
  try {
    const cycles = await openCycles();
    if (!cycles.length) return null;
    const first = cycles[0];
    const same = cycles.filter((c) => c.start === first.start);
    const dates = [...new Set(same.flatMap((c) => c.meetings))].sort();
    const seen = new Set();
    const skips = same.flatMap((c) => c.noClass).filter((n) => !seen.has(n.date) && seen.add(n.date)).sort((a, b) => a.date.localeCompare(b.date));
    return { cycles: same, dates, skips, later: cycles.filter((c) => c.start !== first.start) };
  } catch {
    return null; // Notion not connected yet: show the fallback below
  }
}

export default async function Home() {
  const s = await schedule();
  // Show the reduced-rate box when every program in this cycle costs the same and less than its regular price.
  const prices = s ? [...new Set(s.cycles.map((c) => c.price))] : [100];
  const reduced = s ? s.cycles.every((c) => PROGRAMS[c.program] && c.price < PROGRAMS[c.program].regular) : true;
  const offer = prices.length === 1 && reduced ? { price: prices[0], weeks: s ? s.dates.length : 3 } : null;
  const month = s ? new Date(s.dates[0] + "T12:00:00Z").toLocaleString("en-US", { month: "long", timeZone: "UTC" }) : "the next cycle";
  const atRegular = s ? s.cycles.every((c) => PROGRAMS[c.program] && c.price === PROGRAMS[c.program].regular) : false;

  return (
    <main>
      <header className="hero" id="top">
        <div className="wrap">
          <div>
            <h1 className="vh">Main Street Math</h1>
            <p className="lede">Small-group tutoring and hands-on math enrichment for students in grades 2–6, right on Main Street in Nyack.</p>
            <div className="acts">
              <a className="btn p" href="/register">Register for {month}</a>
              <a className="btn o" href="#programs">Compare the programs</a>
            </div>
            <ul className="facts">
              <li><b>Grades 2–6</b></li>
              <li><b>Mondays</b> after school</li>
              <li><b>4 to 8</b> students per group</li>
              <li><b>70 Main St</b>, Nyack</li>
            </ul>
          </div>
          <div className="wm" role="img" aria-label="Main Street Math" dangerouslySetInnerHTML={{ __html: HERO_LOGO }} />
        </div>
      </header>

      <section className="band" id="programs">
        <div className="wrap">
          <div className="intro">
            <h2>Two ways to spend Monday afternoon</h2>
            <p>Tutoring helps students keep up with the math they're learning in school. Enrichment goes beyond it, with puzzles, games and problems that make kids think.</p>
          </div>
          <div className="progs">
            <article className="prog t">
              <svg className="corner" viewBox="0 0 46 40" aria-hidden="true"><polygon points="23,0 46,40 0,40" fill="#4b9fe0" /><polygon points="11.5,20 34.5,20 23,40" fill="#eaf3fc" /></svg>
              <h3>Small group tutoring</h3>
              <p>Focused help with the skills your child is working on in class, from multiplication facts to fractions and word problems. Groups are kept tiny so every student gets real attention.</p>
              <dl>
                <dt>When</dt><dd>Mondays, 3:45–4:45 pm</dd>
                <dt>Group size</dt><dd>Up to 4 students</dd>
                <dt>Best for</dt><dd>Building confidence and closing gaps</dd>
              </dl>
              <div className="price"><b>$200</b><span>per 4-week cycle</span></div>
            </article>
            <article className="prog e">
              <svg className="corner" viewBox="0 0 46 40" aria-hidden="true"><polygon points="23,0 46,40 0,40" fill="#f4b73f" /><polygon points="11.5,20 34.5,20 23,40" fill="#fef5e1" /></svg>
              <h3>Math enrichment</h3>
              <p>Hands-on problem solving for kids who love a challenge, or who haven't met the right one yet. Students explore patterns, logic and number puzzles they won't see on a worksheet.</p>
              <dl>
                <dt>When</dt><dd>Mondays, 5:00–6:00 pm</dd>
                <dt>Group size</dt><dd>Up to 8 students</dd>
                <dt>Includes</dt><dd>All materials</dd>
              </dl>
              <div className="price"><b>$150</b><span>per 4-week cycle</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="band sched" id="schedule">
        <div className="wrap cols">
          <div>
            <h2>{s ? `${month} dates` : "Dates"}</h2>
            <p style={{ marginTop: 16, color: "var(--soft)" }}>
              {s ? `${s.dates.length} Mondays this cycle. Both programs meet each week.` : "Both programs meet every Monday of the cycle."}
              {s?.skips?.length ? ` No class ${s.skips.map((n) => `${dow(n.date)}, ${fmt(n.date)}${n.why ? ` (${n.why})` : ""}`).join(" or ")}.` : ""}
            </p>
            {offer && (
              <div className="offer">
                <p className="amt">${offer.price} <span>per program</span></p>
                <p>Reduced rate for {month} only. Regular 4-week cycles are ${PROGRAMS["Small Group Tutoring"].regular} for tutoring and ${PROGRAMS["Math Enrichment"].regular} for enrichment.</p>
              </div>
            )}
            <div className="where">
              <h3>Where to find us</h3>
              <p style={{ margin: 0 }}>70 Main Street, 3rd floor<br />Nyack, NY</p>
              <p style={{ margin: "10px 0 0" }}>Call or text <a href="tel:+19173649949">917-364-9949</a></p>
            </div>
          </div>
          <div>
            <ul className="dates">
              {(s ? s.dates : ["2026-12-07", "2026-12-14", "2026-12-21"]).map((d) => (
                <li key={d}>
                  <span className="d">{dow(d)}, {fmt(d)}</span>
                  <span className="w"><b>Tutoring</b> 3:45–4:45<br /><b>Enrichment</b> 5:00–6:00</span>
                </li>
              ))}
            </ul>
            <p className="next">
              {s?.later?.length
                ? `Next cycle: ${s.later[0].label}. Registration is open now.`
                : "Four-week cycles continue after this one. New dates are posted here before registration opens."}
            </p>
          </div>
        </div>
      </section>

      <section className="band" id="how">
        <div className="wrap howgrid">
          <div>
          <h2>Signing up takes five minutes</h2>
          <ol className="steps">
            <li><h3>Register online</h3><p>One short form covers all your children: grade, school, programs and how to reach you.</p></li>
            <li><h3>Pay by card</h3><p>Pay securely right after you register. You'll get a receipt by email.</p></li>
            <li><h3>Come on Monday</h3><p>Bring your child to the 3rd floor at 70 Main St. Pick up at the end of the session.</p></li>
          </ol>
          </div>
          <img className="sketch howart" src="/img/tutoring.webp" width="1200" height="906" alt="Pencil sketch of three kids working out a problem together at a round table" loading="lazy" />
        </div>
      </section>

      <section className="band sched" id="pricing">
        <div className="wrap">
          <h2>Pricing</h2>
          <div className="scroll">
            <table className="ptable">
              <thead><tr><th>Program</th><th>Cycle</th><th className="n">Price</th></tr></thead>
              <tbody>
                {s
                  ? s.cycles.map((c) => (
                      <tr key={c.id}><td>{c.program === "Small Group Tutoring" ? "Small group tutoring" : "Math enrichment"}</td><td>{c.label} ({c.sessions} Mondays{c.noClass.length ? `; no class ${noClassText(c.noClass)}` : ""})</td><td className="n">${c.price}</td></tr>
                    ))
                  : null}
                {!atRegular && (
                  <>
                    <tr><td>Small group tutoring</td><td>Regular 4-week cycle</td><td className="n">$200</td></tr>
                    <tr><td>Math enrichment</td><td>Regular 4-week cycle</td><td className="n">$150</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
          <ul className="policy">
            <li>Payment is due when you register, and holds your child's spot for the full cycle.</li>
            <li>Groups are small, so we can't offer makeup sessions or refunds for missed weeks.</li>
            <li>When a group is full, you can join the waitlist. We'll reach out as soon as a spot opens.</li>
            <li>Enrichment materials are included in the price.</li>
          </ul>
        </div>
      </section>

      <section className="band about">
        <div className="wrap cols">
          <div>
            <h2>Taught by a math teacher, not a franchise</h2>
            <div className="aboutart"><img className="sketch" src="/img/enrichment.webp" width="1200" height="900" alt="Pencil sketch of two kids building a puzzle out of colored cube pieces" loading="lazy" /></div>
          </div>
          <div>
            <p>Main Street Math is run by Alex Freuman, a math teacher with 25 years of classroom experience and a New York State Master Teacher. He has taught middle and high school math and coached middle school math teams.</p>
            <p>Alex has a lifelong love of math, word and logic puzzles, and a real passion for teaching and learning. He plans and teaches every session himself.</p>
          </div>
        </div>
      </section>

      <section className="band" id="faq">
        <div className="wrap cols">
          <div>
            <h2>Questions parents ask</h2>
            <img className="sketch faqart" src="/img/whiteboard.webp" width="1000" height="1000" alt="Pencil sketch of three kids at a whiteboard puzzling over Pascal's triangle" loading="lazy" />
          </div>
          <div>
            <details><summary>How do I reach you?</summary><p>Call or text Alex at <a href="tel:+19173649949">917-364-9949</a>, or email <a href="mailto:hello@mainstmath.com">hello@mainstmath.com</a>. On class days, texting is the fastest way to reach him.</p></details>
            <details><summary>Which program is right for my child?</summary><p>If your child is struggling with schoolwork or needs more confidence, start with tutoring. If they finish homework fast and want something harder, try enrichment. Not sure? Pick one and mention it in the notes, and we'll talk.</p></details>
            <details><summary>Can my child do both programs?</summary><p>Yes. Tutoring ends at 4:45 and enrichment starts at 5:00, so students can stay for both. Just check both boxes when you register.</p></details>
            <details><summary>I have more than one child. How do I register?</summary><p>Add each child on the same form, then pay once for everyone.</p></details>
            <details><summary>What if we miss a week?</summary><p>Because groups are small and spots are limited, we can't offer makeups or refunds for missed sessions.</p></details>
            <details><summary>Who can pick my child up?</summary><p>You'll list everyone who's allowed to pick up when you register. We only release students to the people on that list.</p></details>
          </div>
        </div>
      </section>

      <section className="band reg">
        <div className="wrap">
          <h2>Save a spot for {month}</h2>
          <p>Tutoring is limited to 4 students and enrichment to 8, so spots go quickly.</p>
          <a className="btn p" href="/register">Register now</a>
        </div>
      </section>
    </main>
  );
}
