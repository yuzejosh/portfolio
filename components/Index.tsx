import Link from "next/link";
import { useEffect, useState } from "react";
import Clock from "@/components/Clock";
import Lights from "@/components/Lights";
import { projects, site, skills, type SkillId } from "@/lib/site";
import { stage, useShown } from "@/lib/stage";

type Props = { page: "home" | "work" | "other"; project: number };

/**
 * The way around the site, always in the same place. Pointing at a project lights the skills behind it;
 * pointing at a skill lights the projects that used it.
 */
export default function Index({ page, project }: Props) {
  const shown = useShown();
  const [pointed, setPointed] = useState<number | null>(null);
  const [skill, setSkill] = useState<SkillId | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const open = page === "home" ? shown - 1 : (pointed ?? project);
  const chosen = skill ?? (page === "other" ? picked : null);
  const active = projects[open];

  // A skill in an address like /about#ai counts as picked.
  useEffect(() => setPicked(page === "other" ? location.hash.slice(1) || null : null), [page]);
  // On About, the same gesture brings that skill's text forward.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-skill]").forEach((el) => el.toggleAttribute("data-dim", !!chosen && el.dataset.skill !== chosen));
  }, [chosen, page]);

  const point = (i: number | null) => {
    setPointed(i);
    stage.preview(i === null ? null : i + 1);
  };
  const hover = (on: () => void, off: () => void) => ({
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && on(),
    onPointerLeave: off,
    onFocus: (e: React.FocusEvent) => e.currentTarget.matches(":focus-visible") && on(),
    onBlur: off,
  });

  return (
    <>
      <header className="index">
        <div className="col">
          <Link className="tl" href="/" data-lit={(page === "home" && !active) || undefined} onClick={() => page === "home" && stage.go(0)}>{site.name}</Link>
          <nav className="list" aria-label="Projects">
            <p className="label">Projects</p>
            {projects.map((p, i) => (
              <Link
                key={p.id}
                className="tl"
                href={`/work/${p.id}`}
                data-lit={(chosen ? p.skills.some((s) => s === chosen) : i === open) || undefined}
                aria-current={i === project ? "page" : undefined}
                onClick={() => setPointed(null)}
                {...hover(() => point(i), () => point(null))}
              >
                {p.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="col">
          <Link className="tl" href="/about" aria-current={page === "other" ? "page" : undefined}>About</Link>
          <nav className="list" aria-label="Skills">
            <p className="label">Skills</p>
            {skills.map((s) => (
              <Link
                key={s.id}
                className="tl"
                href={`/about#${s.id}`}
                data-lit={(chosen ? s.id === chosen : active?.skills.includes(s.id)) || undefined}
                onClick={() => setPicked(s.id)}
                {...hover(() => setSkill(s.id), () => setSkill(null))}
              >
                {s.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <footer className="contact">
        <nav className="col" aria-label="Contact">
          <a className="tl" href={`mailto:${site.email}`}>Email</a>
          <a className="tl" href={site.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a className="tl" href={site.github} target="_blank" rel="noreferrer">GitHub</a>
          {site.resume && <a className="tl" href={site.resume} download>Résumé</a>}
        </nav>
        <div className="col">
          <Lights />
          <Clock />
        </div>
      </footer>
    </>
  );
}
