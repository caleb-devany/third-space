import { Icon } from "./icon";

/** Placeholder mark: the Material "search" symbol. Swap for the real logo when there is one. */
export function LogoMark({ size = 30, className = "" }: { size?: number; className?: string }) {
  return <Icon name="search" size={size} weight={600} className={className} />;
}
