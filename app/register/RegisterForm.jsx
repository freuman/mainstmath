"use client";
import { useEffect, useMemo, useState } from "react";

const noClass = (d) => ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+d.slice(5, 7) - 1] + " " + +d.slice(8, 10);
const GRADES = ["2", "3", "4", "5", "6", "Other"];
const emptyChild = () => ({ name: "", grade: "", school: "", teacher: "", cycleIds: [] });
const PROGRAM_NAME = { "Small Group Tutoring": "Small group tutoring", "Math Enrichment": "Math enrichment" };

export default function RegisterForm() {
  const [cycles, setCycles] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [children, setChildren] = useState([emptyChild()]);
  const [parent, setParent] = useState({ name: "", email: "", phone: "" });
  const [second, setSecond] = useState({ name: "", email: "", phone: "" });
  const [showSecond, setShowSecond] = useState(false);
  const [emergency, setEmergency] = useState({ name: "", phone: "" });
  const [pickup, setPickup] = useState("");
  const [notes, setNotes] = useState("");
  const [agree, setAgree] = useState(false);
  const [company, setCompany] = useState(""); // spam trap, hidden
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    fetch("/api/cycles")
      .then((r) => r.json())
      .then((d) => (d.cycles ? setCycles(d.cycles) : setLoadErr(d.error || "Couldn't load the schedule.")))
      .catch(() => setLoadErr("Couldn't load the schedule. Please refresh the page."));
  }, []);

  // Estimate which picks get a seat, in order, so the total is honest.
  const plan = useMemo(() => {
    if (!cycles) return { total: 0, wait: new Set() };
    const left = Object.fromEntries(cycles.map((c) => [c.id, c.open]));
    const wait = new Set();
    let total = 0;
    children.forEach((ch, i) =>
      ch.cycleIds.forEach((id) => {
        const c = cycles.find((x) => x.id === id);
        if (!c) return;
        if (left[id] > 0) { left[id]--; total += c.price; } else wait.add(`${i}:${id}`);
      })
    );
    return { total, wait };
  }, [cycles, children]);

  const setChild = (i, patch) => setChildren((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const toggle = (i, id) =>
    setChild(i, { cycleIds: children[i].cycleIds.includes(id) ? children[i].cycleIds.filter((x) => x !== id) : [...children[i].cycleIds, id] });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ children, parent, second: showSecond ? second : {}, emergency, pickup, notes, agree, company }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Something went wrong. Please try again.");
      if (d.url && !d.waitlisted?.length && !d.already?.length) {
        window.location.href = d.url;
        return;
      }
      setDone(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="result" role="status">
        {done.waitlisted?.length > 0 && (
          <>
            <h2>On the waitlist</h2>
            <ul>{done.waitlisted.map((w, i) => <li key={i}><b>{w.child}</b>: {w.cycle}</li>)}</ul>
            <p>That group is full right now. We'll email you as soon as a spot opens. Nothing is charged for a waitlist spot.</p>
          </>
        )}
        {done.already?.length > 0 && (
          <>
            <h2>Already registered</h2>
            <ul>{done.already.map((w, i) => <li key={i}><b>{w.child}</b>: {w.cycle}</li>)}</ul>
          </>
        )}
        {done.url ? (
          <a className="btn p" href={done.url}>Continue to payment</a>
        ) : (
          <a className="btn o" href="/">Back to the home page</a>
        )}
      </div>
    );
  }

  const picks = children.flatMap((ch, i) => ch.cycleIds.map((id) => `${i}:${id}`));
  const onlyWaitlist = picks.length > 0 && picks.every((k) => plan.wait.has(k));

  return (
    <form onSubmit={submit} noValidate={false}>
      <fieldset>
        <legend>Students</legend>
        {children.map((ch, i) => (
          <div className="child" key={i}>
            <div className="childhead">
              <h3>{children.length > 1 ? `Student ${i + 1}` : "Student"}</h3>
              {children.length > 1 && (
                <button type="button" className="link" onClick={() => setChildren((cs) => cs.filter((_, j) => j !== i))}>Remove</button>
              )}
            </div>
            <div className="grid2">
              <label>Full name<input required value={ch.name} onChange={(e) => setChild(i, { name: e.target.value })} autoComplete="off" /></label>
              <label>Grade
                <select required value={ch.grade} onChange={(e) => setChild(i, { grade: e.target.value })}>
                  <option value="">Choose…</option>
                  {GRADES.map((g) => <option key={g} value={g}>{g === "Other" ? "Other" : `Grade ${g}`}</option>)}
                </select>
              </label>
              <label>School<input value={ch.school} onChange={(e) => setChild(i, { school: e.target.value })} /></label>
              <label><span>Math teacher <span className="opt">(optional)</span></span><input value={ch.teacher} onChange={(e) => setChild(i, { teacher: e.target.value })} /></label>
            </div>
            <div className="choices">
              <span className="lab">Programs</span>
              {!cycles && !loadErr && <p className="muted">Loading the schedule…</p>}
              {loadErr && <p className="err">{loadErr}</p>}
              {cycles?.length === 0 && <p className="muted">Registration for the next cycle isn't open yet. Please check back soon.</p>}
              {cycles?.map((c) => {
                const on = ch.cycleIds.includes(c.id);
                const waits = plan.wait.has(`${i}:${c.id}`);
                return (
                  <label key={c.id} className={`choice ${on ? "on" : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(i, c.id)} />
                    <span className="ct">
                      <b>{PROGRAM_NAME[c.program] || c.program}</b>
                      <span>{c.label}, {c.sessions} Mondays, {c.time.replace("Mondays, ", "").replace("Mondays ", "")}{c.noClass?.length ? ` (no class ${c.noClass.map((n) => noClass(n.date) + (n.why ? ` – ${n.why}` : "")).join(", ")})` : ""}</span>
                    </span>
                    <span className="cp">
                      <b>${c.price}</b>
                      <span className={c.open === 0 || waits ? "full" : c.open <= 2 ? "few" : ""}>
                        {c.open === 0 || waits ? "Waitlist" : c.open <= 2 ? `${c.open} left` : "Open"}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
        {children.length < 5 && (
          <button type="button" className="btn o add" onClick={() => setChildren((cs) => [...cs, emptyChild()])}>Add another child</button>
        )}
      </fieldset>

      <fieldset>
        <legend>Parent or guardian</legend>
        <div className="grid2">
          <label className="full">Full name<input required value={parent.name} onChange={(e) => setParent({ ...parent, name: e.target.value })} autoComplete="name" /></label>
          <label>Email<input required type="email" value={parent.email} onChange={(e) => setParent({ ...parent, email: e.target.value })} autoComplete="email" /></label>
          <label>Mobile phone<input required type="tel" value={parent.phone} onChange={(e) => setParent({ ...parent, phone: e.target.value })} autoComplete="tel" /></label>
        </div>
        {!showSecond ? (
          <button type="button" className="link" onClick={() => setShowSecond(true)}>Add a second parent or guardian</button>
        ) : (
          <div className="grid2 second">
            <label className="full">Second parent or guardian<input value={second.name} onChange={(e) => setSecond({ ...second, name: e.target.value })} /></label>
            <label>Email<input type="email" value={second.email} onChange={(e) => setSecond({ ...second, email: e.target.value })} /></label>
            <label>Mobile phone<input type="tel" value={second.phone} onChange={(e) => setSecond({ ...second, phone: e.target.value })} /></label>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Safety</legend>
        <div className="grid2">
          <label>Emergency contact<input required value={emergency.name} onChange={(e) => setEmergency({ ...emergency, name: e.target.value })} placeholder="Someone other than you" /></label>
          <label>Their phone<input required type="tel" value={emergency.phone} onChange={(e) => setEmergency({ ...emergency, phone: e.target.value })} /></label>
          <label className="full"><span>Who else may pick up? <span className="opt">(besides parents)</span></span>
            <textarea rows={2} value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="Names, and how they're related" />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Anything else?</legend>
        <label className="full"><span>Allergies, learning needs, or what you'd like us to know <span className="opt">(optional)</span></span>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </fieldset>

      <input className="trap" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} aria-hidden="true" name="company" />

      <label className="agree">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
        <span>I understand that payment holds the spot for the whole cycle, and that there are no makeups or refunds for missed sessions.</span>
      </label>

      {error && <p className="err" role="alert">{error}</p>}

      <div className="total">
        <div>
          <span className="muted">Due today</span>
          <b>${plan.total}</b>
        </div>
        <button className="btn p" disabled={busy || !cycles?.length}>
          {busy ? "Saving…" : onlyWaitlist ? "Join the waitlist" : "Continue to payment"}
        </button>
      </div>
    </form>
  );
}
