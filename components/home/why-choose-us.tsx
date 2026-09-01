import { SlidersHorizontal, Timer, Sparkles } from "lucide-react";

const REASONS = [
  {
    icon: SlidersHorizontal,
    title: "Flexibility",
    description:
      "Every flavor can be made sweetened or unsweetened, to match your preference.",
    accent: "bg-primary/10 text-primary",
  },
  {
    icon: Sparkles,
    title: "Small-batch quality",
    description:
      "Made in small batches so every cup is fresh, never mass-produced.",
    // brand-navy-text, not brand-navy — needs the adaptive variant or this
    // goes dark-on-dark and disappears in dark mode.
    accent: "bg-brand-navy-text/10 text-brand-navy-text",
  },
  {
    icon: Timer,
    title: "Fresh, fast",
    description: "Made to order and delivered quickly, at its best.",
    accent: "bg-secondary text-secondary-foreground",
  },
];

export function WhyChooseUs() {
  return (
    <section id="why-us" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <h2 className="font-display text-3xl font-semibold tracking-tight">
          Why Dunu Yogo?
        </h2>
        <p className="mt-2 text-muted-foreground">
          A small business doing one thing really well.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        {REASONS.map(({ icon: Icon, title, description, accent }) => (
          <div
            key={title}
            className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
          >
            <span
              className={`flex size-14 items-center justify-center rounded-full ${accent}`}
            >
              <Icon className="size-7" />
            </span>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
