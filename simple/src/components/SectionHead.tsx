import SplitHeading from "./SplitHeading"

type SectionHeadProps = {
  index: string
  kicker: string
  title: string
  highlight?: string[]
  description?: string
  align?: "left" | "between"
  action?: React.ReactNode
}

export default function SectionHead({
  index,
  kicker,
  title,
  highlight,
  description,
  align = "left",
  action,
}: SectionHeadProps) {
  return (
    <div
      className={`flex flex-col gap-6 ${
        align === "between" ? "lg:flex-row lg:items-end lg:justify-between" : ""
      }`}
    >
      <div data-reveal className="max-w-2xl opacity-0">
        <span className="kicker">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-accent/25 bg-accent/[0.07] text-[10px] tracking-normal text-accent/90">
            {index}
          </span>
          {kicker}
        </span>
        <SplitHeading
          text={title}
          highlight={highlight}
          className="mt-4 font-display text-[clamp(1.9rem,3.5vw,3rem)] font-semibold leading-[1.05] tracking-[-0.035em]"
        />
        {description && (
          <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-cream/50">{description}</p>
        )}
      </div>
      {action && (
        <div data-reveal className="shrink-0 opacity-0">
          {action}
        </div>
      )}
    </div>
  )
}
