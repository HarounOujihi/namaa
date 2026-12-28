import { artUrl } from "../art";
import type { ArtName } from "../art";

interface ArtProps {
  name: ArtName;
  className?: string;
  /** Empty (the default) marks the picture decorative. */
  alt?: string;
}

/** One 3D art picture by name. */
export function Art({ name, className, alt = "" }: ArtProps) {
  return (
    <img
      className={className}
      src={artUrl(name)}
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      draggable={false}
      decoding="async"
    />
  );
}
