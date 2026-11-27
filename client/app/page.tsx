import type { ReactNode } from "react";
import { FileCode2, FileText, Globe2, Play, Type } from "lucide-react";

import { ThemeToggle } from "@/components/account-menu";
import { AuthActions } from "@/components/auth-actions";
import { Brand, Button } from "@/components/kit";

const container = "mx-auto w-full max-w-[76rem] px-5 sm:px-8";

/* ------------------------------------------------------------------ */
/* Hero: one page of a copy, with a question in ink and a cited answer */
/* ------------------------------------------------------------------ */

function Cite({ n }: { n: number }) {
  return (
    <sup className="ml-0.5 font-heading text-[0.7em] font-bold text-ink">
      {n}
    </sup>
  );
}

function AnswerPage() {
  return (
    <figure
      aria-label="Example: a question answered from a student's sources, with citations"
      className="relative rotate-[0.6deg] rounded-sm border border-line bg-sheet shadow-[0_1px_0_var(--line),0_28px_60px_-34px_rgb(15_21_41/0.55)]"
    >
      {/* Page box in the top-right, like a printed copy */}
      <div className="flex justify-end border-b border-line px-5 py-2.5 text-xs text-pencil">
        <span className="flex items-baseline gap-1.5 border-r border-line pr-3">
          Date <span className="ink-hand text-sm">27/11/26</span>
        </span>
        <span className="flex items-baseline gap-1.5 pl-3">
          Page No. <span className="ink-hand text-sm">12</span>
        </span>
      </div>

      <div className="ruled margin-rule px-5 pb-6 pt-[1.1rem] [--margin-x:3rem] [--ruling:1.85rem] sm:[--margin-x:3.5rem]">
        <div className="grid grid-cols-[2rem_1fr] gap-x-5 sm:grid-cols-[2.5rem_1fr]">
          <span className="ink-hand text-right text-lg leading-[1.85rem] text-margin">
            Q.
          </span>
          <p className="ink-hand text-[1.3rem] leading-[1.85rem]">
            What do mitochondria actually do in a cell?
          </p>

          <span className="ink-hand mt-[1.85rem] text-right text-lg leading-[1.85rem] text-margin">
            Ans.
          </span>
          <p className="mt-[1.85rem] text-[0.95rem] leading-[1.85rem] text-graphite">
            They make most of the cell&rsquo;s ATP,{" "}
            <span className="hl hl-sweep [animation-delay:650ms]">
              the energy currency nearly every process runs on
            </span>
            <Cite n={1} />. They do it through{" "}
            <span className="hl hl-sweep [animation-delay:1150ms]">
              cellular respiration, which needs oxygen
            </span>
            <Cite n={2} />. Cells that burn a lot of energy, like muscle
            cells, carry many more of them
            <Cite n={1} />.
          </p>
        </div>

        <div className="ml-[calc(2rem+1.25rem)] mt-[1.85rem] border-t border-graphite/30 pt-2 text-xs leading-[1.85rem] text-pencil sm:ml-[calc(2.5rem+1.25rem)]">
          <p>
            <span className="mr-2 font-bold text-ink">1</span>
            Biology_Ch4.pdf, page 12
          </p>
          <p>
            <span className="mr-2 font-bold text-ink">2</span>
            Lecture 4: Cell respiration (YouTube)
          </p>
        </div>

        <p className="ink-hand absolute bottom-4 right-5 hidden -rotate-3 text-base text-pencil sm:block">
          checked on p.12 &#10003;
        </p>
      </div>
    </figure>
  );
}

const sourceKinds = [
  { label: "PDFs", icon: FileText },
  { label: "websites", icon: Globe2 },
  { label: "YouTube videos", icon: Play },
  { label: "plain text", icon: Type },
  { label: "Markdown", icon: FileCode2 },
];

function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="ruled margin-rule border-b border-line [--margin-x:0.9rem] [--ruling:2.25rem] sm:[--margin-x:1.6rem] xl:[--margin-x:calc((100vw-76rem)/2_+_0.6rem)]"
    >
      <div className={`${container} pb-20 pt-14 sm:pt-20 lg:pb-28 lg:pt-24`}>
        <h1
          id="hero-heading"
          className="font-heading text-[clamp(2.6rem,7.2vw,6.1rem)] font-extrabold leading-[0.96] tracking-[-0.05em]"
        >
          Ask your notes.
          <br />
          Get the page number.
        </h1>
        <div className="mt-10 grid items-start gap-14 lg:mt-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="max-w-xl">
          <p className="max-w-[34rem] text-lg leading-[2.25rem] text-pencil">
            Put your PDFs, lecture videos, articles and class notes in one
            workspace. Copy Pen LM answers from them, shows exactly where each
            answer came from, and turns them into flashcards and quizzes when
            exams get close.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button href="/sign-in" size="lg">
              Start a workspace
            </Button>
            <Button href="#index" variant="ghost" size="lg">
              See how it works
            </Button>
          </div>
          <p className="mt-10 text-sm leading-7 text-pencil">
            Works with{" "}
            {sourceKinds.map(({ label, icon: Icon }, index) => (
              <span key={label}>
                <span className="whitespace-nowrap text-graphite">
                  <Icon className="mr-1 inline size-3.5 -translate-y-px text-ink" aria-hidden="true" />
                  {label}
                </span>
                {index < sourceKinds.length - 2
                  ? ", "
                  : index === sourceKinds.length - 2
                    ? " and "
                    : "."}
              </span>
            ))}
          </p>
        </div>
        <AnswerPage />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Index: the first page of every copy, used for "how it works"         */
/* ------------------------------------------------------------------ */

const steps = [
  {
    you: "Make a workspace for one subject",
    app: "Keeps its sources, chats and study material apart from your other subjects.",
  },
  {
    you: "Add PDFs, links, YouTube videos or typed notes",
    app: "Reads each one in the background, splits it into short passages and indexes them for search.",
  },
  {
    you: "Ask a question in your own words",
    app: "Finds the passages that match and writes an answer that cites them, with page numbers for PDFs.",
  },
  {
    you: "Switch on web search when your notes run out",
    app: "Looks it up online and cites those pages separately from your own sources.",
  },
  {
    you: "Pick a summary, flashcards, a quiz, a mind map or a report",
    app: "Builds it from your ready sources, so you can revise without leaving the workspace.",
  },
  {
    you: "Keep coming back through the semester",
    app: "Remembers what you're preparing for and the gist of long chats. You can read and edit everything it remembers.",
  },
];

function IndexPage() {
  return (
    <section
      id="index"
      aria-labelledby="index-heading"
      className="scroll-mt-16 py-20 lg:py-28"
    >
      <div className={container}>
        <div className="grid gap-10 lg:grid-cols-[17rem_1fr] lg:gap-16">
          <div>
            <h2
              id="index-heading"
              className="font-heading text-5xl font-extrabold tracking-[-0.04em] sm:text-6xl"
            >
              Index
            </h2>
            <p className="mt-4 max-w-xs leading-7 text-pencil">
              How a workspace goes from a pile of files to something you can
              revise from.
            </p>
          </div>

          <div className="overflow-hidden rounded-sm border border-graphite/25 bg-sheet">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-double border-graphite/40 text-sm">
                  <th scope="col" className="w-14 border-r border-margin/50 px-3 py-3 text-center font-semibold">
                    No.
                  </th>
                  <th scope="col" className="border-r border-margin/50 px-4 py-3 font-semibold">
                    You
                  </th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">
                    Copy Pen LM
                  </th>
                </tr>
              </thead>
              <tbody>
                {steps.map((step, index) => (
                  <tr key={step.you} className="border-b border-rule last:border-b-0 align-top">
                    <td className="border-r border-margin/50 px-3 py-4 text-center">
                      <span className="ink-hand text-xl leading-none">
                        {index + 1}.
                      </span>
                    </td>
                    <td className="border-r border-margin/50 px-4 py-4 md:w-[42%]">
                      <p className="font-medium leading-6">{step.you}</p>
                      <p className="mt-1.5 text-sm leading-6 text-pencil md:hidden">
                        {step.app}
                      </p>
                    </td>
                    <td className="hidden px-4 py-4 text-[0.95rem] leading-6 text-pencil md:table-cell">
                      {step.app}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Study tools: each one shown with a small specimen of what you get    */
/* ------------------------------------------------------------------ */

function Specimen({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-sheet p-4 text-sm leading-6">
      {children}
    </div>
  );
}

const tools: Array<{ name: string; what: string; sample: ReactNode }> = [
  {
    name: "Summary",
    what: "A short overview of everything in the sources you pick.",
    sample: (
      <Specimen>
        <p className="text-pencil">
          Chapter 4 explains how cells release energy from glucose. Glycolysis
          happens in the cytoplasm; the Krebs cycle and electron transport
          happen inside mitochondria&hellip;
        </p>
      </Specimen>
    ),
  },
  {
    name: "Takeaways",
    what: "The handful of points worth remembering, one line each.",
    sample: (
      <Specimen>
        <ul className="list-disc space-y-0.5 pl-4 marker:text-ink">
          <li>ATP is the cell&rsquo;s energy currency</li>
          <li>Respiration without oxygen yields far less ATP</li>
          <li>Mitochondria carry their own DNA</li>
        </ul>
      </Specimen>
    ),
  },
  {
    name: "Flashcards",
    what: "A question on the front, the answer on the back. Tap to flip.",
    sample: (
      <div className="grid grid-cols-2 gap-2 text-sm leading-5">
        <div className="rounded-lg border border-line bg-sheet p-3">
          <p className="text-xs text-pencil">Front</p>
          <p className="mt-1">Where does the Krebs cycle happen?</p>
        </div>
        <div className="rounded-lg border border-ink/30 bg-ink-soft p-3">
          <p className="text-xs text-ink">Back</p>
          <p className="mt-1">In the mitochondrial matrix.</p>
        </div>
      </div>
    ),
  },
  {
    name: "Quiz",
    what: "Multiple-choice questions with the reason behind each answer, and a score at the end.",
    sample: (
      <Specimen>
        <p className="font-medium">Which organelle has its own DNA?</p>
        <ol className="mt-2 grid gap-1 text-pencil">
          <li>A. Ribosome</li>
          <li className="text-graphite">
            <span className="hl">B. Mitochondrion</span>{" "}
            <span className="ink-hand text-ink">&#10003;</span>
          </li>
          <li>C. Golgi body</li>
        </ol>
      </Specimen>
    ),
  },
  {
    name: "Mind map",
    what: "The main ideas laid out as connected topics, so you see how they link.",
    sample: (
      <Specimen>
        <svg viewBox="0 0 280 92" className="h-auto w-full" role="img" aria-label="Mind map: Cell connects to Mitochondria, which connects to ATP and Respiration">
          <g stroke="var(--pencil)" strokeWidth="1.2" opacity="0.6">
            <line x1="62" y1="46" x2="126" y2="46" />
            <line x1="196" y1="40" x2="226" y2="20" />
            <line x1="196" y1="52" x2="226" y2="72" />
          </g>
          <g fontSize="11" fontFamily="inherit" textAnchor="middle" dominantBaseline="middle">
            <rect x="6" y="32" width="56" height="28" rx="14" fill="var(--ink)" />
            <text x="34" y="46" fill="var(--on-ink)" fontWeight="600">Cell</text>
            <rect x="126" y="32" width="82" height="28" rx="14" fill="var(--sheet)" stroke="var(--line)" />
            <text x="167" y="46" fill="var(--graphite)">Mitochondria</text>
            <rect x="222" y="6" width="52" height="26" rx="13" fill="var(--sheet)" stroke="var(--line)" />
            <text x="248" y="19" fill="var(--graphite)">ATP</text>
            <rect x="206" y="60" width="72" height="26" rx="13" fill="var(--sheet)" stroke="var(--line)" />
            <text x="242" y="73" fill="var(--graphite)">Respiration</text>
          </g>
        </svg>
      </Specimen>
    ),
  },
  {
    name: "Report",
    what: "A longer write-up in clear sections, for assignments or deep revision.",
    sample: (
      <Specimen>
        <ol className="grid gap-0.5">
          <li><span className="mr-2 text-ink">1</span>Structure of the mitochondrion</li>
          <li><span className="mr-2 text-ink">2</span>Stages of cellular respiration</li>
          <li><span className="mr-2 text-ink">3</span>When respiration goes wrong</li>
        </ol>
      </Specimen>
    ),
  },
];

function StudyTools() {
  return (
    <section
      id="tools"
      aria-labelledby="tools-heading"
      className="scroll-mt-16 border-y border-line bg-wash/60 py-20 lg:py-28"
    >
      <div className={container}>
        <h2
          id="tools-heading"
          className="max-w-2xl font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl"
        >
          Revision material, made from your own sources.
        </h2>
        <p className="mt-4 max-w-xl leading-7 text-pencil">
          Pick the sources you want, choose a format, and it&rsquo;s ready in
          about a minute. Everything stays in the workspace next to your chat.
        </p>
        <dl className="mt-14 grid gap-x-12 border-t border-line md:grid-cols-2">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="grid gap-4 border-b border-line py-7 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-6"
            >
              <div>
                <dt className="font-heading text-2xl font-bold tracking-[-0.02em]">
                  {tool.name}
                </dt>
                <dd className="mt-1.5 text-sm leading-6 text-pencil">
                  {tool.what}
                </dd>
              </div>
              <dd>{tool.sample}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Closing() {
  return (
    <section aria-labelledby="closing-heading" className="py-20 lg:py-28">
      <div className={`${container} grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end`}>
        <div>
          <h2
            id="closing-heading"
            className="max-w-3xl font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl"
          >
            Start with one subject.
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-pencil">
            Make a workspace, add last week&rsquo;s notes, and ask the question
            you&rsquo;d normally text a friend the night before the exam.
          </p>
        </div>
        <Button href="/sign-in" size="lg">
          Start a workspace
        </Button>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div id="top" className="bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/92 backdrop-blur">
        <div className={`${container} flex h-16 items-center gap-6`}>
          <Brand href="#top" />
          <nav aria-label="Page sections" className="hidden items-center gap-6 text-sm md:flex">
            <a className="text-pencil transition-colors hover:text-graphite" href="#index">
              How it works
            </a>
            <a className="text-pencil transition-colors hover:text-graphite" href="#tools">
              Study tools
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <AuthActions />
          </div>
        </div>
      </header>
      <main>
        <Hero />
        <IndexPage />
        <StudyTools />
        <Closing />
      </main>
      <footer className="border-t border-line">
        <div className={`${container} flex flex-col gap-4 py-8 text-sm text-pencil sm:flex-row sm:items-center sm:justify-between`}>
          <Brand href="#top" />
          <p>Made for students revising from their own notes. &copy; 2026</p>
        </div>
      </footer>
    </div>
  );
}
