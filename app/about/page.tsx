import type { Metadata } from "next";
import { roles, skills } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <div className="about">
      <h1 className="big">Software engineer in Melbourne, at home in the data model, the interface and everything between.</h1>
      <section>
        <h2 className="label">What I do</h2>
        {skills.map((s) => (
          <div className="item" id={s.id} data-skill={s.id} key={s.id}>
            <h3>{s.name}</h3>
            <p>{s.body}</p>
            <p className="mu">{s.tools}</p>
          </div>
        ))}
      </section>
      <section>
        <h2 className="label">Where I have done it</h2>
        {roles.map((r) => (
          <div className="item" key={r.role}>
            <h3>{r.role}</h3>
            <p className="mu">{r.place}</p>
            <p className="mu">{r.dates}</p>
            {r.note && <p>{r.note}</p>}
            {r.link && <a className="tl more" href={r.link.href} target="_blank" rel="noreferrer">{r.link.label}</a>}
          </div>
        ))}
        <p className="item">I have full working rights in Australia.</p>
      </section>
    </div>
  );
}
