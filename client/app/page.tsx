import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  FileCode2,
  FileText,
  FolderOpen,
  Globe2,
  Menu,
  MessageCircle,
  Network,
  PenLine,
  Play,
  Sparkles,
  Type,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type SourceType = { label: string; icon: LucideIcon };
type Artifact = {
  label: string;
  description: string;
  icon: LucideIcon;
  accent: string;
};

const sourceTypes: SourceType[] = [
  { label: "PDF", icon: FileText },
  { label: "Website", icon: Globe2 },
  { label: "YouTube", icon: Play },
  { label: "Text", icon: Type },
  { label: "Markdown", icon: FileCode2 },
];

const artifacts: Artifact[] = [
  {
    label: "Summary",
    description: "A focused overview of the ideas that matter.",
    icon: FileText,
    accent: "bg-primary/10 text-primary",
  },
  {
    label: "Flashcards",
    description: "Front and back, ready to drill.",
    icon: BookOpen,
    accent: "bg-accent text-accent-foreground",
  },
  {
    label: "Quiz",
    description: "Questions to test what you actually know.",
    icon: Check,
    accent: "bg-secondary text-secondary-foreground",
  },
  {
    label: "Mind map",
    description: "Key concepts arranged into a connected view.",
    icon: Network,
    accent: "bg-muted text-foreground",
  },
  {
    label: "Report",
    description: "A structured write-up built from your material.",
    icon: FolderOpen,
    accent: "bg-primary/10 text-primary",
  },
];

function Brand() {
  return (
    <a
      href="#top"
      className="flex min-h-11 items-center gap-2.5"
      aria-label="CopyPenLM home"
    >
      <span className="relative flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <BookOpen className="size-[17px]" strokeWidth={2.2} />
        <PenLine
          className="absolute bottom-1 right-1 size-2.5"
          strokeWidth={2.4}
        />
      </span>
      <span className="font-heading text-lg font-semibold tracking-tight">
        CopyPenLM
      </span>
    </a>
  );
}

function PrimaryLink({
  children,
  href = "/sign-in",
}: {
  children: React.ReactNode;
  href?: string;
}) {
  return (
    <Button render={<a href={href} />} size="lg" className="h-12 px-5">
      {children}
      <ArrowUpRight data-icon="inline-end" />
    </Button>
  );
}

function Citation({
  number,
  source,
  detail,
}: {
  number: string;
  source: string;
  detail: string;
}) {
  return (
    <HoverCard>
      <HoverCardTrigger className="mx-0.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full bg-primary/15 align-super text-[10px] font-bold text-primary underline decoration-dotted underline-offset-2 transition-colors hover:bg-primary/25 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        {number}
      </HoverCardTrigger>
      <HoverCardContent className="w-64 rounded-2xl border border-border bg-popover p-4 shadow-xl">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Source {number}
        </p>
        <p className="font-medium text-popover-foreground">{source}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </HoverCardContent>
    </HoverCard>
  );
}

function DesktopNav() {
  return (
    <div className="hidden items-center gap-7 md:flex">
      <a
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        href="#how-it-works"
      >
        How it works
      </a>
      <a
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        href="#sources"
      >
        Sources
      </a>
      <a
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        href="#study-tools"
      >
        Study tools
      </a>
    </div>
  );
}

function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
          />
        }
      >
        <Menu />
      </SheetTrigger>
      <SheetContent className="w-[min(86vw,22rem)] gap-0 p-0">
        <SheetHeader className="border-b border-border p-6">
          <SheetTitle>
            <Brand />
          </SheetTitle>
          <SheetDescription className="text-left">
            Your sources in. Traceable understanding out.
          </SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col gap-1 p-6" aria-label="Mobile navigation">
          <a
            className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium hover:bg-muted"
            href="#how-it-works"
          >
            How it works{" "}
            <ChevronRight className="size-4 text-muted-foreground" />
          </a>
          <a
            className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium hover:bg-muted"
            href="#sources"
          >
            Sources <ChevronRight className="size-4 text-muted-foreground" />
          </a>
          <a
            className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium hover:bg-muted"
            href="#study-tools"
          >
            Study tools{" "}
            <ChevronRight className="size-4 text-muted-foreground" />
          </a>
          <div className="mt-5 grid gap-2 border-t border-border pt-5">
            <Button render={<a href="/sign-in" />} className="h-11">
              Get started free <ArrowUpRight />
            </Button>
            <Button
              render={<a href="/sign-in" />}
              variant="outline"
              className="h-11"
            >
              Sign in
            </Button>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function SourceStrip() {
  return (
    <section
      id="sources"
      className="border-y border-border bg-muted/40"
      aria-labelledby="source-types-heading"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <div>
          <p
            id="source-types-heading"
            className="text-sm font-semibold text-foreground"
          >
            Bring the material you already use.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            One workspace for every format.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {sourceTypes.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium shadow-sm"
            >
              <Icon className="size-4 text-primary" />
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CitationMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl animate-[rise-in_500ms_ease-out_150ms_both] md:mx-0">
      <div
        className="absolute -inset-3 rounded-[2rem] bg-primary/8 blur-2xl"
        aria-hidden="true"
      />
      <Card className="relative overflow-visible border-border/80 bg-card/95 shadow-2xl shadow-primary/10 backdrop-blur">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <MessageCircle className="size-4" />
              </span>
              <div>
                <CardTitle className="text-sm">Biology workspace</CardTitle>
                <CardDescription className="text-xs">
                  3 sources ready
                </CardDescription>
              </div>
            </div>
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/25 text-primary"
            >
              <span className="size-1.5 rounded-full bg-primary" /> Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-border bg-muted/60 p-3">
              <FileText className="mb-4 size-4 text-primary" />
              <p className="truncate text-[11px] font-medium">Bio_ch4.pdf</p>
              <p className="mt-1 text-[10px] text-muted-foreground">24 pages</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/60 p-3">
              <Globe2 className="mb-4 size-4 text-primary" />
              <p className="truncate text-[11px] font-medium">Cell theory</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Website</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/60 p-3">
              <Play className="mb-4 size-4 text-primary" />
              <p className="truncate text-[11px] font-medium">Lecture 04</p>
              <p className="mt-1 text-[10px] text-muted-foreground">YouTube</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
              <Sparkles className="size-3.5" />
            </div>
            <div className="rounded-2xl rounded-tl-sm bg-muted p-4 text-sm leading-6 text-foreground">
              <p>What is the role of mitochondria in a cell?</p>
              <p className="mt-3 text-muted-foreground">
                Mitochondria produce ATP, the cell&apos;s main energy currency,
                through cellular respiration
                <Citation
                  number="1"
                  source="Bio_ch4.pdf"
                  detail="Page 12 · Cellular respiration"
                />
                . Their double membrane supports the separate steps of this
                process
                <Citation
                  number="2"
                  source="Cell theory"
                  detail="Section 3 · Organelles"
                />
                .
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
            <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Check className="size-3" />
            </span>{" "}
            Every answer stays connected to your sources.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Home() {
  return (
    <div id="top" className="overflow-hidden bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Brand />
          <DesktopNav />
          <div className="hidden items-center gap-2 md:flex">
            <Button render={<a href="/sign-in" />} variant="ghost">
              Sign in
            </Button>
            <Button render={<a href="/sign-in" />}>Get started</Button>
          </div>
          <div className="md:hidden">
            <MobileNav />
          </div>
        </div>
      </header>
      <main>
        <section
          className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:px-10 lg:pb-28 lg:pt-28"
          aria-labelledby="hero-heading"
        >
          <div
            className="pointer-events-none absolute -right-40 -top-48 size-[34rem] rounded-full bg-primary/8 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative grid items-center gap-14 md:grid-cols-[0.88fr_1.12fr] md:gap-10 lg:gap-20">
            <div className="max-w-2xl animate-[rise-in_450ms_ease-out_both]">
              <Badge
                variant="outline"
                className="mb-6 h-7 gap-2 rounded-full px-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
              >
                <span className="size-1.5 rounded-full bg-primary" /> An AI
                learning workspace
              </Badge>
              <h1
                id="hero-heading"
                className="font-heading text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-6xl"
              >
                Understand your sources.
                <br />
                <span className="text-primary">Trust every answer.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
                Bring your PDFs, videos, websites, and notes into one workspace.
                Ask questions, follow every claim back to its source, and turn
                understanding into study material.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <PrimaryLink>Get started free</PrimaryLink>
                <Button
                  render={<a href="#how-it-works" />}
                  variant="link"
                  size="lg"
                  className="h-12 justify-start px-2 sm:px-4"
                >
                  See how it works <ChevronRight />
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-primary" /> Your sources stay
                  in context
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-primary" /> Built for focused
                  study
                </span>
              </div>
            </div>
            <CitationMockup />
          </div>
        </section>
        <SourceStrip />
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
          aria-labelledby="how-heading"
        >
          <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
                A clearer way to study
              </p>
              <h2
                id="how-heading"
                className="mt-4 max-w-md font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                From scattered material to something you can use.
              </h2>
              <p className="mt-5 max-w-md leading-7 text-muted-foreground">
                CopyPenLM keeps your study flow in one place, so the next useful
                question is always close at hand.
              </p>
            </div>
            <div className="divide-y divide-border border-y border-border">
              <article className="grid gap-4 py-7 sm:grid-cols-[5rem_1fr] sm:gap-7">
                <span className="font-heading text-5xl font-semibold leading-none text-primary/70">
                  ¹
                </span>
                <div>
                  <h3 className="font-heading text-xl font-semibold">
                    Add your sources
                  </h3>
                  <p className="mt-2 max-w-lg leading-7 text-muted-foreground">
                    Create a workspace and bring in the PDFs, websites, YouTube
                    videos, text, and Markdown you want to understand.
                  </p>
                </div>
              </article>
              <article className="grid gap-4 py-7 sm:grid-cols-[5rem_1fr] sm:gap-7">
                <span className="font-heading text-5xl font-semibold leading-none text-primary/70">
                  ²
                </span>
                <div>
                  <h3 className="font-heading text-xl font-semibold">
                    Ask, get cited answers
                  </h3>
                  <p className="mt-2 max-w-lg leading-7 text-muted-foreground">
                    Ask questions in plain language. Read an answer grounded in
                    your material, then open a citation to see exactly where it
                    came from.
                  </p>
                </div>
              </article>
              <article className="grid gap-4 py-7 sm:grid-cols-[5rem_1fr] sm:gap-7">
                <span className="font-heading text-5xl font-semibold leading-none text-primary/70">
                  ³
                </span>
                <div>
                  <h3 className="font-heading text-xl font-semibold">
                    Turn it into study material
                  </h3>
                  <p className="mt-2 max-w-lg leading-7 text-muted-foreground">
                    When the ideas are clear, shape them into a summary,
                    flashcards, quiz, mind map, or report.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>
        <section
          id="study-tools"
          className="scroll-mt-20 bg-muted/45 px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
          aria-labelledby="tools-heading"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
                  Study tools
                </p>
                <h2
                  id="tools-heading"
                  className="mt-4 font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  Make the next review count.
                </h2>
              </div>
              <p className="max-w-sm leading-7 text-muted-foreground">
                Create structured material from the sources you have already
                gathered.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {artifacts.map(({ label, description, icon: Icon, accent }) => (
                <Card
                  key={label}
                  className="min-h-48 border-border/80 bg-card transition-transform duration-200 hover:-translate-y-1"
                >
                  <CardHeader>
                    <span
                      className={`mb-3 flex size-10 items-center justify-center rounded-xl ${accent}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <CardTitle>{label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
        <section
          id="get-started"
          className="px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
        >
          <div className="mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-foreground px-6 py-14 text-center text-background sm:px-12 sm:py-16 lg:px-20">
            <div className="flex flex-col items-center gap-8">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/70">
                  Start with one workspace
                </p>
                <h2 className="mx-auto mt-4 max-w-2xl font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  Your notes already contain the answers. Make them easier to
                  find.
                </h2>
              </div>
              <Button
                render={<a href="/sign-in" />}
                size="lg"
                className="h-12 bg-background px-5 text-foreground hover:bg-background/90"
              >
                Get started free <ArrowUpRight />
              </Button>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <Brand />
          <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
            <a className="hover:text-foreground" href="#how-it-works">
              How it works
            </a>
            <a className="hover:text-foreground" href="#sources">
              Sources
            </a>
            <span>© 2026 CopyPenLM</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
