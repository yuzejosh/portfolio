import Image, { type StaticImageData } from "next/image";
import Benchmark from "./Benchmark";
import Monitor from "./Monitor";
import Session from "./Session";
import benchmarkTable from "@/public/work/benchmark-table.jpg";
import counterpunch from "@/public/work/counterpunch.png";
import vaultEmail from "@/public/work/vault-email.jpg";
import vaultFiles from "@/public/work/vault-files.jpg";
import vaultShare from "@/public/work/vault-share.jpg";

/** A real screen, shown on the same panel as everything else. */
function Shot({ src, alt, half }: { src: StaticImageData; alt: string; half?: boolean }) {
  return <Image className="shot" src={src} alt={alt} loading="eager" sizes={half ? "(max-width: 899px) 100vw, 32vw" : "(max-width: 899px) 100vw, 66vw"} />;
}

type Item = { caption: string; body: React.ReactNode };

/** What each project looks like in use, by project id. */
const figures: Record<string, Item[]> = {
  benchmarking: [
    {
      caption: "A finished run, comparing building rules across five cities. Where it found nothing, it says so.",
      body: <div className="fig wide"><Shot src={benchmarkTable} alt="A results table comparing building setback rules across five cities in Michigan, with an Export button." /></div>,
    },
    { caption: "How it fills in. A small version made for this page, with sample data.", body: <Benchmark /> },
  ],
  monitoring: [{ caption: "A small version made for this page, with sample data.", body: <Monitor /> }],
  counterpunch: [
    {
      caption: "The model reading a pad session. The numbers are how sure it is of each box.",
      body: <Image className="photo" src={counterpunch} loading="eager" sizes="(max-width: 899px) 100vw, 66vw" alt="A boxer lands a straight punch on focus pads. The model has drawn boxes around the boxer, the gloves, the punch and the pads." />,
    },
  ],
  vault: [
    {
      caption: "A vault, with its folders, files and their status.",
      body: <div className="fig wide"><Shot src={vaultFiles} alt="A vault called Council Agendas 2026, listing a folder and three agendas, with Share and New buttons." /></div>,
    },
    {
      caption: "Sharing it, and the email an owner gets when someone asks for access. Names in the email are examples.",
      body: (
        <div className="fig halves">
          <Shot half src={vaultShare} alt="The share dialog: search for a person, see who has access, and set general access." />
          <Shot half src={vaultEmail} alt="An access request email naming two people and their roles, with a message and Decline and Share buttons." />
        </div>
      ),
    },
  ],
  signin: [
    { caption: "A refresh token only works once, so two tabs refreshing together would sign each other out. Here one refresh serves them all. A model of the approach, not live data.", body: <Session /> },
  ],
};

export default function Figures({ id }: { id: string }) {
  return (figures[id] ?? []).map(({ caption, body }) => (
    <figure className="figure" key={caption}>
      {body}
      <figcaption className="mu">{caption}</figcaption>
    </figure>
  ));
}
