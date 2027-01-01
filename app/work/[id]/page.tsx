import type { Metadata } from "next";
import Link from "next/link";
import Figures from "@/components/figures";
import { Play, Slot } from "@/components/Play";
import { projects, skills } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ id }) => ({ id }));

const find = async ({ params }: Props) => {
  const { id } = await params;
  return projects.find((p) => p.id === id)!;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props);
  return { title: p.name, description: p.line.join(" ") };
}

export default async function Work(props: Props) {
  const p = await find(props);
  const next = projects[(projects.indexOf(p) + 1) % projects.length]!;
  const used = skills.filter((s) => p.skills.includes(s.id)).map((s) => s.name);

  return (
    <article className="work">
      <Link className="tl close" href="/" scroll={false}>Close</Link>
      <div className="lead">
      <Slot />
      <div className="about-it">
        <div>
          <p className="mu">{p.name}</p>
          <h1 className="big">{p.line.join(" ")}</h1>
        </div>
        <Play play={p.play} />
        <dl className="facts">
          {p.details.map((d) => (
            <div key={d.title}><dt className="label">{d.title}</dt><dd>{d.text}</dd></div>
          ))}
          <div><dt className="label">{p.stack ? "Built with" : "Skills"}</dt><dd>{p.stack ?? used.join(", ")}</dd></div>
        </dl>
      </div>
      </div>
      <Figures id={p.id} />
      <div className="foot">
        <Link className="tl" href={`/work/${next.id}`}>Next: {next.name}</Link>
        {p.links && <div>{p.links.map((l) => <a className="tl" key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</div>}
      </div>
    </article>
  );
}
