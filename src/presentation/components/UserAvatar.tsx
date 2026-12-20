import Image from "next/image";

interface UserAvatarProps {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
}

export function UserAvatar({
  src,
  name,
  size = 32,
  className = "",
}: UserAvatarProps) {
  if (src) {
    return (
      <Image
        alt={name}
        className={`rounded-full object-cover shrink-0 ${className}`.trim()}
        height={size}
        src={src}
        style={{ width: size, height: size }}
        width={size}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`rounded-full bg-primary text-on-primary flex items-center justify-center text-label-md font-bold shrink-0 ${className}`.trim()}
      style={{ width: size, height: size }}
    >
      {name.charAt(0)}
    </div>
  );
}
