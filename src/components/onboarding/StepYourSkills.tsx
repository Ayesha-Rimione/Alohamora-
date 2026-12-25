import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Info,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { SkillIcon } from "@/components/icons/SkillIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getSkill, SKILLS, type SkillDef } from "@/data/skills";
import type { EvidenceType } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import {
  EVIDENCE_TYPE_OPTIONS,
  PROFICIENCY_LEVELS,
  type EvidenceDraftItem,
  type SelectedSkillState,
} from "./types";

interface StepYourSkillsProps {
  assessed: Record<string, SelectedSkillState>;
  onSaveSkill: (skillId: string, level: number) => Promise<void>;
  onDeleteSkill: (skillId: string) => Promise<void>;
  onAddEvidence: (
    skillId: string,
    payload: { type: EvidenceType; title?: string; url?: string; notes?: string },
  ) => Promise<EvidenceDraftItem>;
  onDeleteEvidence: (skillId: string, evidenceId: string) => Promise<void>;
}

const PORTAL_CATEGORIES = [
  "All",
  "Programming Languages",
  "Frameworks",
  "Databases",
  "AI/ML",
  "Cloud & DevOps",
  "Tools",
] as const;

type PortalCategory = Exclude<(typeof PORTAL_CATEGORIES)[number], "All">;

const SKILL_PORTAL_CATEGORY_BY_ID: Record<string, PortalCategory> = {
  python: "Programming Languages",
  "js-fundamentals": "Programming Languages",
  "problem-solving": "Programming Languages",
  react: "Frameworks",
  "node-backend": "Frameworks",
  "mobile-flutter": "Frameworks",
  "css-design": "Frameworks",
  sql: "Databases",
  "data-handling": "Databases",
  statistics: "Databases",
  "data-viz": "Databases",
  "ml-fundamentals": "AI/ML",
  "model-evaluation": "AI/ML",
  "apis-deployment": "Cloud & DevOps",
  "system-design": "Cloud & DevOps",
  testing: "Cloud & DevOps",
  "git-collab": "Tools",
  figma: "Tools",
  prototyping: "Tools",
  "ux-research": "Tools",
  "portfolio-projects": "Tools",
  communication: "Tools",
};

function getPortalCategory(skill: SkillDef): PortalCategory {
  return SKILL_PORTAL_CATEGORY_BY_ID[skill.id] ?? "Tools";
}

export function StepYourSkills({
  assessed,
  onSaveSkill,
  onDeleteSkill,
  onAddEvidence,
  onDeleteEvidence,
}: StepYourSkillsProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [batchLevel, setBatchLevel] = useState<number>(2);
  const [batchSaving, setBatchSaving] = useState(false);

  // Proof & Detail Side Drawer state
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [draftLevel, setDraftLevel] = useState<number>(2);
  const [evType, setEvType] = useState<EvidenceType>("project");
  const [evTitle, setEvTitle] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [evNotes, setEvNotes] = useState("");
  const [editorError, setEditorError] = useState("");
  const [savingSkill, setSavingSkill] = useState(false);
  const [savingEvidence, setSavingEvidence] = useState(false);
  const [deletingSkillId, setDeletingSkillId] = useState<string | null>(null);
  const [deletingEvidenceId, setDeletingEvidenceId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set("All", SKILLS.length);
    for (const s of SKILLS) {
      const cat = getPortalCategory(s);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return counts;
  }, []);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKILLS.filter((s) => {
      const portalCat = getPortalCategory(s);
      if (activeCategory !== "All" && portalCat !== activeCategory) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.why.toLowerCase().includes(q) ||
        portalCat.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, search]);

  // Group visible skills by category so long lists scan cleanly
  const groupedSkills = useMemo(() => {
    const groups = new Map<PortalCategory, SkillDef[]>();
    const orderedCats = PORTAL_CATEGORIES.filter((c): c is PortalCategory => c !== "All");
    for (const cat of orderedCats) groups.set(cat, []);
    for (const skill of filteredSkills) {
      const cat = getPortalCategory(skill);
      groups.get(cat)!.push(skill);
    }
    return orderedCats
      .map((cat) => ({ category: cat, items: groups.get(cat) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [filteredSkills]);

  const activeSkillDef = useMemo(
    () => (editingSkillId ? getSkill(editingSkillId) ?? null : null),
    [editingSkillId],
  );

  // Only count pending selections that are not already persisted (prevents duplicate adds)
  const validPendingIds = useMemo(() => {
    return Array.from(pendingIds).filter((id) => !assessed[id]);
  }, [pendingIds, assessed]);

  const selectedEntries = Object.entries(assessed);
  const evidenceBackedCount = selectedEntries.filter(([, s]) => s.evidences.length > 0).length;
  const selfReportedOnlyCount = selectedEntries.length - evidenceBackedCount;

  function togglePendingSkill(skillId: string) {
    if (assessed[skillId]) {
      toast.info(`${getSkill(skillId)?.name ?? skillId} is already in your skill profile.`);
      return;
    }
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (next.has(skillId)) next.delete(skillId);
      else next.add(skillId);
      return next;
    });
  }

  function deselectAllPending() {
    setPendingIds(new Set());
  }

  async function handleAddSelectedSkills() {
    if (validPendingIds.length === 0) return;

    // Duplicate safeguard: skip any ID that already exists in assessed
    const uniqueToAdd = Array.from(new Set(validPendingIds)).filter((id) => !assessed[id]);
    if (uniqueToAdd.length === 0) {
      setPendingIds(new Set());
      toast.info("All selected skills are already added to your profile.");
      return;
    }

    setBatchSaving(true);
    let addedCount = 0;
    try {
      for (const id of uniqueToAdd) {
        await onSaveSkill(id, batchLevel);
        addedCount += 1;
      }
      setPendingIds(new Set());
      const lvlName = PROFICIENCY_LEVELS.find((l) => l.level === batchLevel)?.name ?? `Level ${batchLevel}`;
      toast.success(
        `Added ${addedCount} skill${addedCount === 1 ? "" : "s"} as ${lvlName}.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add selected skills.");
    } finally {
      setBatchSaving(false);
    }
  }

  function openEditor(skill: SkillDef) {
    setEditingSkillId(skill.id);
    setEditorError("");
    const existing = assessed[skill.id];
    setDraftLevel(existing?.level ?? 2);
    setEvType("project");
    setEvTitle("");
    setEvUrl("");
    setEvNotes("");
  }

  async function handleSaveLevel() {
    if (!editingSkillId) return;
    setEditorError("");
    setSavingSkill(true);
    try {
      await onSaveSkill(editingSkillId, draftLevel);
      setPendingIds((prev) => {
        if (!prev.has(editingSkillId)) return prev;
        const next = new Set(prev);
        next.delete(editingSkillId);
        return next;
      });
      toast.success(`Saved ${activeSkillDef?.name ?? "skill"} (Level ${draftLevel}/4).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save skill.";
      setEditorError(msg);
      toast.error(msg);
    } finally {
      setSavingSkill(false);
    }
  }

  async function handleAttachEvidence() {
    if (!editingSkillId) return;
    setEditorError("");

    const cleanTitle = evTitle.trim();
    const cleanUrl = evUrl.trim();
    const cleanNotes = evNotes.trim();

    if (!cleanTitle && !cleanUrl && !cleanNotes) {
      setEditorError("Enter a title, link, or short description for your project/coursework evidence.");
      return;
    }
    if (cleanUrl && !/^https?:\/\/.+/i.test(cleanUrl)) {
      setEditorError("Please enter a valid URL starting with http:// or https://, or leave the URL field blank.");
      return;
    }

    setSavingEvidence(true);
    try {
      if (!assessed[editingSkillId] || assessed[editingSkillId]!.level !== draftLevel) {
        await onSaveSkill(editingSkillId, draftLevel);
      }
      await onAddEvidence(editingSkillId, {
        type: evType,
        ...(cleanTitle ? { title: cleanTitle } : {}),
        ...(cleanUrl ? { url: cleanUrl } : {}),
        ...(cleanNotes ? { notes: cleanNotes } : {}),
      });
      setEvTitle("");
      setEvUrl("");
      setEvNotes("");
      toast.success("Evidence attached to skill.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not attach evidence.";
      setEditorError(msg);
      toast.error(msg);
    } finally {
      setSavingEvidence(false);
    }
  }

  async function handleRemoveSkill(skillId: string) {
    setDeletingSkillId(skillId);
    try {
      await onDeleteSkill(skillId);
      if (editingSkillId === skillId) setEditingSkillId(null);
      toast.info("Skill removed from your profile.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove skill.");
    } finally {
      setDeletingSkillId(null);
    }
  }

  async function handleRemoveEvidence(skillId: string, evidenceId: string) {
    setDeletingEvidenceId(evidenceId);
    try {
      await onDeleteEvidence(skillId, evidenceId);
      toast.info("Evidence removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove evidence.");
    } finally {
      setDeletingEvidenceId(null);
    }
  }

  return (
    <div className="space-y-7">
      <div className="border-b border-border pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Your Skills & Proof
        </h1>
        <p className="mt-1.5 text-base text-muted-foreground max-w-3xl">
          Search or browse by category, select the skills you already practice, and add them to your profile. Attach projects or coursework later to mark skills as evidence-backed.
        </p>
      </div>

      {/* Compact Proficiency Guide */}
      <details className="rounded-2xl border border-gold-muted/35 bg-background/80 p-4 open:space-y-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold uppercase tracking-wider text-plum select-none">
          <Info className="size-4 text-gold-muted shrink-0" />
          <span>Proficiency Scale Reference (1–4)</span>
        </summary>
        <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
          {PROFICIENCY_LEVELS.map((lvl) => (
            <div key={lvl.level} className="rounded-xl border border-border bg-card p-3">
              <p className="text-sm font-bold text-foreground">
                Level {lvl.level}: {lvl.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1 leading-snug">
                {lvl.fullDesc}
              </p>
            </div>
          ))}
        </div>
      </details>

      {/* Two-Column Layout: Categorized List Selector + Saved Skill Profile */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(350px,1fr)] items-start">
        {/* LEFT COLUMN: SEARCHABLE CATEGORIZED SKILL LIST */}
        <div className="space-y-4 min-w-0">
          {/* Search + Category Filter Bar */}
          <div className="rounded-2xl border border-border bg-background/85 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search skills by name or keyword (e.g. Python, SQL, React)..."
                  aria-label="Search skills catalog"
                  className="pl-10 min-h-[46px] bg-card text-sm sm:text-base"
                />
              </div>
              {search && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSearch("")}
                  className="min-h-[46px] px-4 text-sm font-semibold"
                >
                  Clear
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PORTAL_CATEGORIES.map((cat) => {
                const count = categoryCounts.get(cat) ?? 0;
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "min-h-[38px] rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors",
                      active
                        ? "border-plum bg-plum text-gold"
                        : "border-border bg-card text-foreground hover:border-gold-muted",
                    )}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Batch Selection Bar (always available when pending skills are checked) */}
          {validPendingIds.length > 0 && (
            <div className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-plum/50 bg-card px-4 py-3 shadow-magic">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-plum px-3 py-1 text-sm font-bold text-gold">
                  {validPendingIds.length} selected
                </span>
                <div className="flex items-center gap-2">
                  <Label htmlFor="batch-level" className="text-xs sm:text-sm font-semibold text-foreground whitespace-nowrap">
                    Starting level:
                  </Label>
                  <Select
                    value={String(batchLevel)}
                    onValueChange={(v) => setBatchLevel(Number(v))}
                  >
                    <SelectTrigger id="batch-level" className="h-9 w-[170px] bg-background text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROFICIENCY_LEVELS.map((lvl) => (
                        <SelectItem key={lvl.level} value={String(lvl.level)}>
                          L{lvl.level} · {lvl.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={batchSaving}
                  onClick={deselectAllPending}
                  className="text-sm font-medium"
                >
                  Deselect all
                </Button>
                <Button
                  type="button"
                  disabled={batchSaving}
                  onClick={handleAddSelectedSkills}
                  className="btn-sparkle min-h-[42px] px-4 text-sm font-bold"
                >
                  {batchSaving ? (
                    <Loader2 className="size-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="size-4 mr-1.5" />
                  )}
                  Add Selected Skills ({validPendingIds.length})
                </Button>
              </div>
            </div>
          )}

          {/* Categorized Clean List */}
          {groupedSkills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center space-y-2">
              <p className="text-base font-semibold text-foreground">No matching skills</p>
              <p className="text-sm text-muted-foreground">Try another keyword or switch category filter.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedSkills.map((group) => (
                <section
                  key={group.category}
                  className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
                >
                  <header className="flex items-center justify-between border-b border-border bg-background/70 px-4 py-2.5">
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-plum">
                      {group.category}
                    </h2>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {group.items.length} skill{group.items.length === 1 ? "" : "s"}
                    </span>
                  </header>

                  <ul className="divide-y divide-border/70">
                    {group.items.map((skill) => {
                      const entry = assessed[skill.id];
                      const isAdded = Boolean(entry);
                      const isChecked = isAdded || pendingIds.has(skill.id);
                      const lvl = entry ? PROFICIENCY_LEVELS.find((l) => l.level === entry.level) : null;
                      const hasEvidence = Boolean(entry && entry.evidences.length > 0);

                      return (
                        <li
                          key={skill.id}
                          className={cn(
                            "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                            isAdded
                              ? "bg-emerald-500/6"
                              : isChecked
                                ? "bg-gold/12"
                                : "hover:bg-background/60",
                          )}
                        >
                          <div
                            className={cn(
                              "flex min-w-0 flex-1 items-center gap-3",
                              !isAdded && "cursor-pointer",
                            )}
                            onClick={() => {
                              if (!isAdded) togglePendingSkill(skill.id);
                            }}
                          >
                            <Checkbox
                              id={`skill-chk-${skill.id}`}
                              checked={isChecked}
                              disabled={isAdded}
                              onCheckedChange={() => togglePendingSkill(skill.id)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={
                                isAdded
                                  ? `${skill.name} (already added)`
                                  : `Select ${skill.name}`
                              }
                              className="size-5 shrink-0"
                            />

                            <SkillIcon skillId={skill.id} size="md" />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-base text-foreground">
                                  {skill.name}
                                </span>
                                {isAdded && entry && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-xs font-bold text-emerald-900">
                                    <Check className="size-3" />
                                    Added · L{entry.level}/4 ({lvl?.name})
                                  </span>
                                )}
                                {hasEvidence && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-gold/25 px-2 py-0.5 text-xs font-semibold text-foreground">
                                    <FileCheck2 className="size-3 text-plum" /> Proof
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs sm:text-sm text-muted-foreground">
                                {skill.why}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isAdded ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEditor(skill)}
                                className="min-h-[38px] text-xs sm:text-sm font-semibold"
                              >
                                Edit & Proof
                              </Button>
                            ) : (
                              <span
                                onClick={() => togglePendingSkill(skill.id)}
                                className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-plum px-2"
                              >
                                {isChecked ? "Selected" : "Select"}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: ALREADY-ADDED SKILLS WITH PROFICIENCY PROGRESS */}
        <aside className="rounded-3xl border border-border bg-background/90 p-5 sm:p-6 space-y-5 lg:sticky lg:top-6">
          <div className="border-b border-border pb-4 space-y-1">
            <h2 className="font-display text-xl font-bold text-foreground">My Added Skills</h2>
            <p className="text-sm text-muted-foreground">
              Already-added skills show proficiency progress and cannot be duplicated.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-border bg-card p-3">
              <span className="block text-xs font-bold uppercase text-muted-foreground">Added</span>
              <span className="mt-0.5 block font-display text-xl font-bold text-foreground">
                {selectedEntries.length}
              </span>
            </div>
            <div className="rounded-2xl border border-border bg-card p-3">
              <span className="block text-xs font-bold uppercase text-muted-foreground">With Proof</span>
              <span className="mt-0.5 block font-display text-xl font-bold text-emerald-800">
                {evidenceBackedCount}
              </span>
            </div>
            <div className="rounded-2xl border border-border bg-card p-3">
              <span className="block text-xs font-bold uppercase text-muted-foreground">Self-Only</span>
              <span className="mt-0.5 block font-display text-xl font-bold text-amber-800">
                {selfReportedOnlyCount}
              </span>
            </div>
          </div>

          {selectedEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-center space-y-2">
              <p className="text-base font-semibold text-foreground">No skills added yet</p>
              <p className="text-sm text-muted-foreground">
                Check skills from the categorized list and click <strong>Add Selected Skills</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {selectedEntries.map(([id, item]) => {
                const def = getSkill(id);
                if (!def) return null;
                const lvl = PROFICIENCY_LEVELS.find((l) => l.level === item.level);
                const progressPct = Math.round((Math.min(4, Math.max(0, item.level)) / 4) * 100);
                const hasProof = item.evidences.length > 0;
                const isDeleting = deletingSkillId === id;

                return (
                  <div
                    key={id}
                    className="rounded-2xl border border-border bg-card p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillIcon skillId={id} size="sm" />
                        <div className="min-w-0">
                          <p className="font-bold text-sm sm:text-base text-foreground truncate">
                            {def.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {getPortalCategory(def)} · Level {item.level}/4 ({lvl?.name})
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold inline-flex items-center gap-1",
                          hasProof
                            ? "bg-emerald-500/15 text-emerald-900"
                            : "bg-amber-500/15 text-amber-900",
                        )}
                      >
                        {hasProof ? (
                          <>
                            <CheckCircle2 className="size-3" /> {item.evidences.length} proof
                          </>
                        ) : (
                          "Self-reported"
                        )}
                      </span>
                    </div>

                    {/* Proficiency Progress Bar */}
                    <div className="space-y-1">
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-valuenow={progressPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${def.name} proficiency ${progressPct}%`}
                      >
                        <div
                          className="progress-magic h-full rounded-full transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-2">
                      <button
                        type="button"
                        onClick={() => openEditor(def)}
                        className="text-xs sm:text-sm font-semibold text-plum hover:underline px-2 py-1"
                      >
                        Edit Level & Proof
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleRemoveSkill(id)}
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-destructive hover:underline px-2 py-1"
                      >
                        {isDeleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Side Drawer: Edit Skill Proficiency & Attach Supporting Evidence */}
      <Sheet open={Boolean(activeSkillDef)} onOpenChange={(open) => !open && setEditingSkillId(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-6 sm:p-8 space-y-6">
          {activeSkillDef && (
            <>
              <SheetHeader className="text-left space-y-2 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <SkillIcon skillId={activeSkillDef.id} size="lg" />
                  <div>
                    <span className="inline-block rounded-full bg-gold/25 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-plum">
                      {getPortalCategory(activeSkillDef)}
                    </span>
                    <SheetTitle className="mt-1 font-display text-2xl font-bold text-foreground">
                      {activeSkillDef.name}
                    </SheetTitle>
                  </div>
                </div>
                <SheetDescription className="text-sm sm:text-base text-muted-foreground">
                  {activeSkillDef.why}
                </SheetDescription>
              </SheetHeader>

              {/* Proficiency Selection */}
              <div className="space-y-3">
                <Label className="text-base font-bold text-foreground">
                  Proficiency Level (Self-Assessed)
                </Label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {PROFICIENCY_LEVELS.map((item) => {
                    const selected = draftLevel === item.level;
                    return (
                      <button
                        key={item.level}
                        type="button"
                        onClick={() => setDraftLevel(item.level)}
                        className={cn(
                          "rounded-2xl border-2 p-3 text-left transition-all",
                          selected
                            ? "border-plum bg-plum text-cream shadow-sm"
                            : "border-border bg-background text-foreground hover:border-gold-muted",
                        )}
                      >
                        <span className={cn("block text-sm font-bold", selected ? "text-gold" : "text-foreground")}>
                          {item.level}. {item.name}
                        </span>
                        <span className={cn("block text-xs mt-0.5", selected ? "text-cream/85" : "text-muted-foreground")}>
                          {item.shortDesc}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <ShieldAlert className="size-4 text-amber-700 shrink-0" />
                    Self-assessed rating
                  </p>
                  <Button
                    type="button"
                    disabled={savingSkill}
                    onClick={handleSaveLevel}
                    className="btn-sparkle min-h-[42px] px-4 font-bold"
                  >
                    {savingSkill && <Loader2 className="size-4 mr-2 animate-spin" />}
                    Save Level
                  </Button>
                </div>
              </div>

              {/* Supporting Proof Section */}
              <div className="space-y-4 border-t border-border pt-5">
                <div>
                  <Label className="text-base font-bold text-foreground">Supporting Proof (Optional)</Label>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    Attach a project, university coursework/lab, or assessment to back this skill with evidence.
                  </p>
                </div>

                {(assessed[activeSkillDef.id]?.evidences ?? []).length > 0 && (
                  <div className="space-y-2">
                    {assessed[activeSkillDef.id]!.evidences.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-emerald-700/25 bg-emerald-500/10 p-3 text-sm"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-emerald-800 px-2 py-0.5 text-xs font-bold uppercase text-white">
                              {ev.type}
                            </span>
                            <span className="font-semibold text-foreground">
                              {ev.title || ev.url || "Attached artifact"}
                            </span>
                          </div>
                          {ev.notes && <p className="text-muted-foreground">{ev.notes}</p>}
                          {ev.url && (
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-plum font-medium hover:underline break-all"
                            >
                              {ev.url}
                              <ExternalLink className="size-3.5 shrink-0" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={deletingEvidenceId === ev.id}
                          onClick={() => handleRemoveEvidence(activeSkillDef.id, ev.id)}
                          aria-label="Delete evidence"
                          className="text-destructive hover:bg-destructive/10 p-1.5 rounded-lg shrink-0"
                        >
                          {deletingEvidenceId === ev.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-2xl border border-border bg-background/70 p-4 space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ev-type" className="text-sm font-semibold">Evidence Type</Label>
                    <Select value={evType} onValueChange={(v) => setEvType(v as EvidenceType)}>
                      <SelectTrigger id="ev-type" className="min-h-[42px] bg-card">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVIDENCE_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ev-title" className="text-sm font-semibold">Title</Label>
                    <Input
                      id="ev-title"
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="e.g. CSC 433 Library DBMS Project"
                      className="min-h-[42px] bg-card"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ev-url" className="text-sm font-semibold">Link / URL (Optional)</Label>
                    <Input
                      id="ev-url"
                      type="url"
                      value={evUrl}
                      onChange={(e) => setEvUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="min-h-[42px] bg-card"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ev-notes" className="text-sm font-semibold">Brief Note (Optional)</Label>
                    <Input
                      id="ev-notes"
                      value={evNotes}
                      onChange={(e) => setEvNotes(e.target.value)}
                      placeholder="What did you build or achieve?"
                      className="min-h-[42px] bg-card"
                    />
                  </div>

                  {editorError && (
                    <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{editorError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {assessed[activeSkillDef.id] && (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={deletingSkillId === activeSkillDef.id}
                        onClick={() => handleRemoveSkill(activeSkillDef.id)}
                        className="text-destructive hover:bg-destructive/10 min-h-[42px]"
                      >
                        Remove Skill
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingEvidence}
                      onClick={handleAttachEvidence}
                      className="min-h-[42px] font-semibold border-plum/40 text-plum hover:bg-gold/15 ml-auto"
                    >
                      {savingEvidence ? (
                        <Loader2 className="size-4 mr-2 animate-spin" />
                      ) : (
                        <Plus className="size-4 mr-1.5" />
                      )}
                      Attach Evidence
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
