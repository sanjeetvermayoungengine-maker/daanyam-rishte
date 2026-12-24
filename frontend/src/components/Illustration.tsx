type Size = { width: number; height: number; small: number };

const WIDE: Size = { width: 960, height: 640, small: 480 };
const SQUARE: Size = { width: 640, height: 640, small: 320 };

/** Files in public/illustrations. Which screen gets which picture: docs/design/README.md. */
const ILLUSTRATIONS = {
  photo: { width: 960, height: 1200, small: 480 },
  "for-myself": SQUARE,
  "for-my-child": SQUARE,
  "birth-time": WIDE,
  chairs: WIDE,
  finished: WIDE,
  height: WIDE,
  "kerala-breakfast": WIDE,
  "kundli-milan": WIDE,
  match: WIDE,
  privacy: WIDE,
  "wedding-list": WIDE,
} satisfies Record<string, Size>;

export type IllustrationName = keyof typeof ILLUSTRATIONS;

type IllustrationProps = {
  name: IllustrationName;
  /** Empty when the picture only repeats the text beside it. */
  alt: string;
  /** How wide the picture is shown, so the browser can pick a file. */
  sizes?: string;
  /** Only for a picture at the top of the page: load it first instead of lazily. */
  priority?: boolean;
  className?: string;
};

export function Illustration({
  name,
  alt,
  sizes = "(max-width: 520px) 100vw, 480px",
  priority = false,
  className,
}: IllustrationProps) {
  const { width, height, small } = ILLUSTRATIONS[name];
  const file = (size: number) => `/illustrations/${name}-${size}.webp`;
  // React 18 only passes this attribute through in lower case.
  const loading = priority ? { loading: "eager" as const, fetchpriority: "high" } : { loading: "lazy" as const };

  return (
    <img
      {...loading}
      className={className ? `illustration ${className}` : "illustration"}
      sizes={sizes}
      srcSet={`${file(small)} ${small}w, ${file(width)} ${width}w`}
      src={file(small)}
      width={width}
      height={height}
      alt={alt}
      decoding="async"
    />
  );
}
