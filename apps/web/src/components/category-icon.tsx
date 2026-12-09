import { CATEGORY_META, type Category } from "@third-space/shared";
import { Icon } from "./icon";

export function CategoryIcon({
  category,
  size = 18,
  className,
  colored = true,
}: {
  category: Category;
  size?: number;
  className?: string;
  /** Use the category's accent color (default) or inherit the text color. */
  colored?: boolean;
}) {
  const meta = CATEGORY_META[category];
  return <Icon name={meta.icon} size={size} className={className} style={colored ? { color: meta.color } : undefined} />;
}
