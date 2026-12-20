interface MaterialIconProps {
  name: string;
  filled?: boolean;
  className?: string;
}

export function MaterialIcon({
  name,
  filled = false,
  className = "",
}: MaterialIconProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${
        filled ? "material-symbols-filled" : ""
      } ${className}`.trim()}
    >
      {name}
    </span>
  );
}
