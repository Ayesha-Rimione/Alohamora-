import { cn } from "@/lib/utils";
import { getHouseDefinition } from "@/config/houses";
import type { HogwartsHouse } from "@/lib/api/types";

export const ALLOWED_AVATAR_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_MIMES.includes(file.type as (typeof ALLOWED_AVATAR_MIMES)[number])) {
    return "Please choose a JPG, PNG, or WebP image file.";
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "Image file must be 2 MB or smaller.";
  }
  return null;
}

export function readAvatarAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read selected image file."));
    reader.readAsDataURL(file);
  });
}

export function getUserInitials(name?: string | null): string {
  const parts = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

interface UserAvatarProps {
  name?: string | null | undefined;
  avatarUrl?: string | null | undefined;
  house?: HogwartsHouse | string | null | undefined;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "size-7 text-[11px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-lg",
  xl: "size-24 text-2xl",
};

export function UserAvatar({
  name,
  avatarUrl,
  house,
  size = "md",
  className,
}: UserAvatarProps) {
  const initials = getUserInitials(name);
  const houseDef = getHouseDefinition(house);
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name ? `${name}'s profile picture` : "Profile picture"}
        className={cn(
          "shrink-0 rounded-full object-cover border-2 border-gold-muted/50 bg-card shadow-xs",
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-label={name ? `${name} avatar initials` : "Student initials"}
      style={
        houseDef
          ? { backgroundColor: houseDef.swatchHex, color: houseDef.swatchTextHex }
          : undefined
      }
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-gold-muted/50 bg-plum font-display font-bold tracking-wide text-gold shadow-xs select-none",
        sizeClass,
        className,
      )}
    >
      {initials}
    </span>
  );
}
