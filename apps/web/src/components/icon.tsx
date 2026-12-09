import type { CSSProperties } from "react";
import type { IconName } from "@third-space/shared";

/**
 * Google Material Symbols (Outlined), rendered from the `material-symbols` font package
 * (imported in globals.css). Icon names come from the shared MATERIAL_SYMBOLS list so web
 * and mobile stay in sync: https://fonts.google.com/icons
 */
export function Icon({
  name,
  size = 20,
  filled = false,
  weight = 400,
  className = "",
  style,
  label,
}: {
  name: IconName;
  size?: number;
  filled?: boolean;
  weight?: 300 | 400 | 500 | 600;
  className?: string;
  style?: CSSProperties;
  /** Set only when the icon stands alone and needs a screen-reader label. */
  label?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined shrink-0 select-none ${className}`}
      style={{
        fontSize: size,
        width: size,
        height: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${Math.min(48, Math.max(20, size))}`,
        transition: "font-variation-settings 160ms ease-out",
        ...style,
      }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      {name}
    </span>
  );
}
