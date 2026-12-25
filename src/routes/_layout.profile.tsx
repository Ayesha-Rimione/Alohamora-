import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Camera, Check, GraduationCap, KeyRound, Loader2, Mail, Palette, School, ShieldCheck, Target, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { HouseEmblem, HouseSelectorGrid } from "@/components/HouseSelector";
import { SkillIcon } from "@/components/icons/SkillIcon";
import {
  readAvatarAsDataUrl,
  UserAvatar,
  validateAvatarFile,
} from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getHouseDefinition } from "@/config/houses";
import { useApp } from "@/state/app-state";
import { api, USE_MOCK_API, type AuthUser, type HogwartsHouse } from "@/lib/api";
import { CAREERS, getCareer, getSkill } from "@/data/skills";

export const Route = createFileRoute("/_layout/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — Alohomora!" },
      { name: "description", content: "Your account details, university info, academic progress and career destination." },
      { property: "og:title", content: "My Profile — Alohomora!" },
      { property: "og:description", content: "Your account details, university info, academic progress and career destination." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});

function Row({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 text-gold-muted" aria-hidden /> {label}
      </span>
      <span className="text-right text-sm font-medium text-foreground">{value || "—"}</span>
    </div>
  );
}

function Profile() {
  const { state, setHouse, setProfile, cgpaResult } = useApp();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [savingHouse, setSavingHouse] = useState(false);
  const [savingCareer, setSavingCareer] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const [savingAvatar, setSavingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    api.auth.getCurrentUser().then((u) => {
      if (active && u) setAuthUser(u);
    });
    return () => {
      active = false;
    };
  }, []);

  const p = state.profile;
  const displayName = p.name || authUser?.name || "Student";
  const displayEmail = authUser?.email || `${(p.studentId || "student").toLowerCase()}@university.edu`;
  const displayId = p.studentId || authUser?.studentId || "2210001";
  const displayUni = p.university || authUser?.university || "IUBAT — International University of Business Agriculture and Technology";
  const career = getCareer(p.targetRole);
  const activeHouse = p.house ?? authUser?.house ?? null;
  const activeAvatar = p.avatarUrl !== undefined ? p.avatarUrl : authUser?.avatarUrl ?? null;
  const houseDef = getHouseDefinition(activeHouse);

  async function handleSelectAvatar(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError("");
    const validationErr = validateAvatarFile(file);
    if (validationErr) {
      setAvatarError(validationErr);
      e.target.value = "";
      return;
    }
    try {
      const preview = await readAvatarAsDataUrl(file);
      setPendingFile(file);
      setPendingPreviewUrl(preview);
    } catch {
      setAvatarError("Could not read selected image file.");
    }
  }

  async function handleSaveAvatar() {
    if (!pendingFile) return;
    setSavingAvatar(true);
    setAvatarError("");
    try {
      const res = await api.user.uploadAvatar(pendingFile);
      setProfile({ avatarUrl: res.avatarUrl ?? pendingPreviewUrl });
      setAuthUser((prev) => (prev ? { ...prev, avatarUrl: res.avatarUrl ?? pendingPreviewUrl } : prev));
      setPendingFile(null);
      setPendingPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("Profile picture updated and saved to your account.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save profile picture.";
      setAvatarError(msg);
      toast.error(msg);
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setSavingAvatar(true);
    setAvatarError("");
    try {
      await api.user.deleteAvatar();
      setProfile({ avatarUrl: null });
      setAuthUser((prev) => (prev ? { ...prev, avatarUrl: null } : prev));
      setPendingFile(null);
      setPendingPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.info("Profile picture removed.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not remove profile picture.";
      setAvatarError(msg);
      toast.error(msg);
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleHouseChange(nextHouse: HogwartsHouse) {
    if (nextHouse === activeHouse || savingHouse) return;
    setSavingHouse(true);
    try {
      await setHouse(nextHouse);
      const nextDef = getHouseDefinition(nextHouse);
      toast.success(`Switched academy theme to ${nextDef?.name ?? nextHouse}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your House selection.");
    } finally {
      setSavingHouse(false);
    }
  }

  async function handleCareerChange(nextRoleId: string) {
    if (nextRoleId === (p.targetRole || "aiml") || savingCareer) return;
    setSavingCareer(true);
    try {
      setProfile({ targetRole: nextRoleId });
      if (!USE_MOCK_API) {
        await api.user.updateProfile({ targetRole: nextRoleId });
      }
      const nextCareer = getCareer(nextRoleId);
      toast.success(`Career destination updated to ${nextCareer.title}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update career destination.");
    } finally {
      setSavingCareer(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="My profile"
        subtitle="Your account details, registered university info and academic progress in one place."
        icon={<GraduationCap className="size-6" />}
        actions={
          <Button asChild className="btn-sparkle glow-magic font-semibold">
            <Link to="/onboarding" hash="skills">
              Edit career & skills <ArrowRight className="size-4" />
            </Link>
          </Button>
        }
      />

      <section className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-xs">
          <div className="relative mx-auto w-fit">
            <UserAvatar
              name={displayName}
              avatarUrl={pendingPreviewUrl ?? activeAvatar}
              house={activeHouse}
              size="xl"
              className="mx-auto"
            />
            {houseDef && (
              <div className="absolute -bottom-1 -right-2 rounded-full bg-card p-1 shadow-sm border border-gold-muted/40">
                <HouseEmblem house={houseDef.id} size={34} />
              </div>
            )}
          </div>

          {/* Profile Picture Upload / Preview / Remove Controls */}
          <div className="mt-4 space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectAvatar}
              aria-label="Choose profile picture"
              className="hidden"
            />

            {pendingPreviewUrl ? (
              <div className="space-y-2 rounded-xl border border-gold-muted/40 bg-gold/10 p-2.5">
                <p className="text-xs font-semibold text-foreground">Preview ready — save to apply</p>
                <div className="flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={savingAvatar}
                    onClick={handleSaveAvatar}
                    className="btn-sparkle h-9 px-3 text-xs font-bold"
                  >
                    {savingAvatar ? <Loader2 className="size-3.5 mr-1 animate-spin" /> : <Check className="size-3.5 mr-1" />}
                    Save Photo
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingAvatar}
                    onClick={() => {
                      setPendingFile(null);
                      setPendingPreviewUrl(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="h-9 px-3 text-xs"
                  >
                    <X className="size-3.5 mr-1" /> Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-3 text-xs font-semibold"
                >
                  {activeAvatar ? <Upload className="size-3.5 mr-1.5" /> : <Camera className="size-3.5 mr-1.5" />}
                  {activeAvatar ? "Replace photo" : "Upload photo"}
                </Button>
                {activeAvatar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={savingAvatar}
                    onClick={handleRemoveAvatar}
                    className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">
              JPG, PNG, or WebP · max 2 MB
            </p>
            {avatarError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {avatarError}
              </p>
            )}
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-foreground">{displayName}</h2>
          {houseDef && (
            <span
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold"
              style={{ backgroundColor: houseDef.swatchHex, color: houseDef.swatchTextHex }}
            >
              {houseDef.name}
            </span>
          )}
          <p className="mt-1 text-sm text-muted-foreground">
            {p.degree || "B.Sc. in Computer Science and Engineering"}
          </p>
          <p className="text-xs text-gold-muted font-medium mt-0.5">
            {p.academicYear || "3rd year"} · {p.semester || "5th semester"}
          </p>

          <div className="mt-5 rounded-xl border border-border bg-background/60 p-3 text-left space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Academic CGPA</span>
              <span className="font-bold text-foreground">{cgpaResult.cgpa > 0 ? cgpaResult.cgpa.toFixed(2) : "3.66"} / 4.00</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Completed Credits</span>
              <span className="font-medium text-foreground">{cgpaResult.totalCredits || 15} hrs</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Target Career</span>
              <span className="font-medium text-primary-foreground bg-primary/20 px-1.5 py-0.5 rounded text-[11px]">{career.title}</span>
            </div>
          </div>

          {!state.onboarded && (
            <Button asChild className="mt-4 w-full font-semibold">
              <Link to="/onboarding">Complete Onboarding Tour</Link>
            </Button>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <h3 className="font-display text-lg font-semibold tracking-wide text-foreground">Academic & Identity Information</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Used across your Marauder Map, Accio Grades, and Potion Lab.</p>
          <div className="mt-3">
            <Row icon={ShieldCheck} label="Full name" value={displayName} />
            <Row icon={Mail} label="University email" value={displayEmail} />
            <Row icon={KeyRound} label="Student ID" value={displayId} />
            <Row icon={School} label="University" value={displayUni} />
            <Row icon={GraduationCap} label="Degree program" value={p.degree || "B.Sc. in CSE"} />
            <Row icon={BookOpen} label="Academic stage" value={`${p.academicYear || "3rd year"} (${p.semester || "5th semester"})`} />
            <Row icon={Target} label="Career destination" value={career.title} />
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-sm font-medium text-foreground">Target career destination</span>
              <p className="text-xs text-muted-foreground">Used for Marauder Map gaps and Potion Lab tasks</p>
            </div>
            <Select
              value={p.targetRole || "aiml"}
              disabled={savingCareer}
              onValueChange={handleCareerChange}
            >
              <SelectTrigger aria-label="Target career destination" className="min-h-[42px] w-full sm:w-[240px] bg-card font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CAREERS.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
            <div>
              <span className="text-sm font-medium text-foreground">Weekly learning commitment</span>
              <p className="text-xs text-muted-foreground">Powers your personalized Potion Lab schedule</p>
            </div>
            <span className="text-sm font-bold text-foreground bg-gold/15 px-2.5 py-1 rounded-md border border-gold-muted/30">{p.weeklyHours} hours / wk</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline" size="sm" className="font-medium">
              <Link to="/onboarding">
                Retake setup tour
              </Link>
            </Button>
            <Button asChild size="sm" className="btn-sparkle glow-magic font-medium ml-auto">
              <Link to="/grades">
                Open Accio Grades Calculator
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Hogwarts House & Theme Settings */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-plum text-gold">
              <Palette className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-foreground">
                Hogwarts House & Theme
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Your selected House sets your accent palette across sidebars, buttons, highlights, and companion badges on every device.
              </p>
            </div>
          </div>
          {houseDef && (
            <span className="rounded-full border border-gold-muted/40 bg-gold/15 px-3.5 py-1 text-sm font-semibold text-foreground">
              Active: {houseDef.name} ({houseDef.paletteLabel})
            </span>
          )}
        </div>

        <HouseSelectorGrid value={activeHouse} onChange={handleHouseChange} disabled={savingHouse} />
      </section>

      {/* Recorded Skills Overview */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">My Recorded Skills</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Skills and proficiency levels synced across your Marauder Map and Potion Lab.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="font-semibold">
            <Link to="/onboarding" hash="skills">Update skills</Link>
          </Button>
        </div>

        {Object.keys(state.skills).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No skills added yet. Visit onboarding or your Marauder Map to record your skills.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(state.skills).map(([id, entry]) => {
              const def = getSkill(id);
              if (!def) return null;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-3.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SkillIcon skillId={id} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{def.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{entry.status}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-plum/10 px-2.5 py-0.5 text-xs font-bold text-plum shrink-0">
                    L{entry.level ?? 2}/4
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
