import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { HOGWARTS_HOUSES, type HouseDefinition } from "@/config/houses";
import type { HogwartsHouse } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Hand-crafted flat vector crests matching Alohomora's cartographic emblem identity */
export function HouseEmblem({
  house,
  size = 44,
  className,
}: {
  house: HogwartsHouse;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Shield crest frame */}
      <path
        d="M12 10 H52 V32 C52 46 32 56 32 56 C32 56 12 46 12 32 Z"
        fill={
          house === "gryffindor"
            ? "#7A1C28"
            : house === "slytherin"
              ? "#175438"
              : house === "hufflepuff"
                ? "#E2AF26"
                : "#16356B"
        }
        stroke={house === "hufflepuff" ? "#3A2804" : "#EBCB7A"}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M17 15 H47 V31 C47 41.5 32 50 32 50 C32 50 17 41.5 17 31 Z"
        stroke={house === "hufflepuff" ? "#3A2804" : "#EBCB7A"}
        strokeOpacity="0.45"
        strokeWidth="1.2"
        fill="none"
      />

      {house === "gryffindor" && (
        /* Lion crown & roaring mane crest */
        <g stroke="#FFF9EF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 23 L26 18 L32 22 L38 18 L42 23" fill="#EBCB7A" stroke="#FFF9EF" strokeWidth="1.5" />
          <circle cx="32" cy="31" r="7" fill="none" />
          <path d="M27 39 L32 43 L37 39" />
          <path d="M29 29 H30 M34 29 H35 M30 33 C31.5 34.5 32.5 34.5 34 33" />
        </g>
      )}

      {house === "slytherin" && (
        /* Coiled serpent crest */
        <g stroke="#FFF9EF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M36 20 C31 18 25 21 26 26 C27 30 38 29 38 35 C38 40 28 42 24 38" />
          <path d="M36 20 L40 19 L38 22" fill="#A4D6BA" />
          <circle cx="28" cy="43" r="1.5" fill="#A4D6BA" stroke="none" />
        </g>
      )}

      {house === "hufflepuff" && (
        /* Badger & botanical leaf emblem */
        <g stroke="#2B1D02" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M22 31 C22 24 27 21 32 21 C37 21 42 24 42 31 C42 36 37 40 32 40 C27 40 22 36 22 31 Z" fill="#FFF9EF" />
          <path d="M27 22 V38 M37 22 V38" stroke="#2B1D02" strokeWidth="2.4" />
          <circle cx="29.5" cy="29" r="1.2" fill="#2B1D02" stroke="none" />
          <circle cx="34.5" cy="29" r="1.2" fill="#2B1D02" stroke="none" />
          <path d="M30 34 H34" />
        </g>
      )}

      {house === "ravenclaw" && (
        /* Soaring eagle crest */
        <g stroke="#FFF9EF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M19 28 C24 23 28 24 32 29 C36 24 40 23 45 28" />
          <path d="M22 33 C26 29 29 30 32 34 C35 30 38 29 42 33" />
          <path d="M32 21 L32 42" />
          <path d="M32 21 L35 23 L32 25 Z" fill="#EBCB7A" stroke="none" />
        </g>
      )}
    </svg>
  );
}

interface HouseSelectorGridProps {
  value: HogwartsHouse | null;
  onChange: (house: HogwartsHouse) => void;
  compact?: boolean;
  disabled?: boolean;
}

export function HouseSelectorGrid({
  value,
  onChange,
  compact = false,
  disabled = false,
}: HouseSelectorGridProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Hogwarts House Selection"
      className={cn("grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2")}
    >
      {HOGWARTS_HOUSES.map((house: HouseDefinition) => {
        const selected = value === house.id;
        return (
          <button
            key={house.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(house.id)}
            className={cn(
              "group relative flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-card shadow-magic scale-[1.01]"
                : "border-border bg-background/80 hover:bg-card",
            )}
            style={
              selected
                ? {
                    borderColor: house.swatchHex,
                    boxShadow: `0 0 0 1px ${house.swatchHex}, 0 8px 20px -8px ${house.swatchHex}66`,
                  }
                : undefined
            }
          >
            <HouseEmblem house={house.id} size={compact ? 42 : 48} />

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-foreground">
                  {house.name}
                </span>
                {selected && (
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: house.swatchHex, color: house.swatchTextHex }}
                  >
                    <Check className="size-3.5" />
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-center gap-2">
                <span
                  className="inline-block size-3 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: house.swatchHex }}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-foreground/80">
                  {house.paletteLabel}
                </span>
              </div>

              {!compact && (
                <p className="mt-1.5 text-xs text-muted-foreground leading-snug">
                  {house.traits}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Shown once to existing accounts whose profile has house === null.
 * Never assigns a random house — asks the student explicitly.
 */
export function MissingHousePrompt({
  open,
  onSelectHouse,
}: {
  open: boolean;
  onSelectHouse: (house: HogwartsHouse) => Promise<void>;
}) {
  const [picked, setPicked] = useState<HogwartsHouse | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function handleConfirm() {
    if (!picked) {
      setErr("Choose one of the four Hogwarts Houses to personalize your academy theme.");
      return;
    }
    setErr("");
    setSaving(true);
    try {
      await onSelectHouse(picked);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save your House. Please try again.");
      setSaving(false);
    }
  }

  return (
    <Dialog open={open}>
      <DialogContent
        className="max-w-2xl bg-card text-foreground border-gold-muted/40 [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold-muted/40 bg-gold/15 px-3 py-1 text-xs font-semibold text-foreground mb-1">
            <Sparkles className="size-3.5 text-gold-muted" />
            <span>Personalize Your Academy</span>
          </div>
          <DialogTitle className="font-display text-2xl font-bold text-foreground">
            Choose Your Hogwarts House
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            Select your Hogwarts House to set your permanent Alohomora! accent theme across every device. You can change it later in My Profile.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <HouseSelectorGrid value={picked} onChange={(h) => { setPicked(h); setErr(""); }} disabled={saving} />
        </div>

        {err && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {err}
          </p>
        )}

        <div className="flex justify-end pt-2">
          <Button
            type="button"
            disabled={!picked || saving}
            onClick={handleConfirm}
            className="btn-sparkle min-h-[48px] px-6 font-bold"
          >
            {saving && <Loader2 className="size-4 mr-2 animate-spin" />}
            Confirm My House Theme
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
