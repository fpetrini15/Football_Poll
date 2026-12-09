const SIZES = {
  sm: { className: "h-7 w-7", px: 28 },
  md: { className: "h-9 w-9", px: 36 },
  lg: { className: "h-12 w-12", px: 48 },
};

export function TeamLogo({
  src,
  abbrev,
  size = "md",
}: {
  src: string | null;
  abbrev: string;
  size?: keyof typeof SIZES;
}) {
  const dim = SIZES[size];
  if (!src) {
    return (
      <span
        aria-hidden
        className={`inline-flex shrink-0 items-center justify-center rounded-md bg-paper text-xs font-semibold text-forest ${dim.className}`}
      >
        {abbrev.slice(0, 2)}
      </span>
    );
  }

  return (
    // ESPN CDN logos; skip next/image so we don't need a remote config.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={dim.px}
      height={dim.px}
      className={`shrink-0 overflow-hidden object-contain ${dim.className}`}
    />
  );
}
