import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { SkillIcon } from "@/components/icons/SkillIcon";
import { getSkill } from "@/data/skills";
import type { MapWaypoint } from "@/lib/marauder-map";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export interface NodeInspectorProps {
  waypoint: MapWaypoint | null;
  regionWaypoints?: MapWaypoint[];
  onSelectWaypoint?: (wp: MapWaypoint) => void;
  onFocusRegion?: (wp: MapWaypoint) => void;
  onClose: () => void;
}

const TONE_BADGE: Record<MapWaypoint["statusTone"], string> = {
  completed: "bg-emerald-700/15 text-emerald-900 border-emerald-700/30",
  developing: "bg-amber-600/15 text-amber-900 border-amber-600/30",
  missing: "bg-rose-700/10 text-rose-900 border-rose-700/25",
  info: "bg-[#7a5838]/15 text-[#3b2416] border-[#7a5838]/30",
};

export function NodeInspector({
  waypoint,
  regionWaypoints = [],
  onSelectWaypoint,
  onFocusRegion,
  onClose,
}: NodeInspectorProps) {
  const { state, toggleBookmark } = useApp();
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!waypoint) return null;

  const isResourceBookmarked = waypoint.resourceDetail
    ? state.bookmarks.includes(waypoint.resourceDetail.res.id)
    : false;

  const isOppBookmarked = waypoint.opportunityDetail
    ? state.bookmarks.includes(waypoint.opportunityDetail.opp.id)
    : false;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] border-l-2 border-[#7a5838]/50 bg-[#f8efe0] text-[#2c1a10] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
      aria-label="Map Location Inspector"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#7a5838]/25 bg-[#efe0c5] p-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#7a5838]/35 bg-[#f8efe0] px-3 py-0.5 text-xs font-serif font-bold uppercase tracking-wider text-purple-rich">
              {waypoint.subtitle}
            </span>
            <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", TONE_BADGE[waypoint.statusTone])}>
              {waypoint.statusText}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {waypoint.skillDetail && <SkillIcon skillId={waypoint.id.replace(/^skill-/, "")} size="md" />}
            <h2 className="font-display text-2xl font-bold leading-snug text-[#2c1a10]">
              {waypoint.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-[#5b3b28] hover:bg-[#dec7a0]/60 transition-colors shrink-0"
          aria-label="Close inspector"
        >
          <X className="size-5" />
        </button>
      </div>

      {/* Honest Sample Notice when viewing sample opportunities or competitions */}
      {waypoint.isDemoData && (
        <div className="flex items-center gap-2 border-b border-amber-700/25 bg-amber-500/12 px-5 py-2.5 text-sm font-medium text-amber-950">
          <AlertCircle className="size-4 shrink-0 text-amber-800" />
          <span>Sample / reference listing for planning — verify official dates externally.</span>
        </div>
      )}

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <p className="text-base leading-relaxed text-[#4f3422]">{waypoint.description}</p>

        {/* 1. CAREER CASTLE INSPECTOR */}
        {waypoint.careerDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base text-[#2c1a10]">Requirement Coverage</span>
                <span className="font-display text-2xl font-bold text-purple-rich">
                  {waypoint.careerDetail.coveragePercent}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-[#f8efe0] p-2.5 border border-[#7a5838]/20">
                  <span className="block font-bold text-emerald-900 text-lg">
                    {waypoint.careerDetail.demonstratedCount}
                  </span>
                  <span className="text-xs text-[#6b472d]">Demonstrated</span>
                </div>
                <div className="rounded-xl bg-[#f8efe0] p-2.5 border border-[#7a5838]/20">
                  <span className="block font-bold text-amber-900 text-lg">
                    {waypoint.careerDetail.developingCount}
                  </span>
                  <span className="text-xs text-[#6b472d]">Developing</span>
                </div>
                <div className="rounded-xl bg-[#f8efe0] p-2.5 border border-[#7a5838]/20">
                  <span className="block font-bold text-rose-900 text-lg">
                    {waypoint.careerDetail.missingCount}
                  </span>
                  <span className="text-xs text-[#6b472d]">Missing</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm text-[#4f3422] pt-1">
                <span>Evidence attached: <strong>{waypoint.careerDetail.evidenceCount}</strong> skills</span>
                <span>
                  CGPA:{" "}
                  <strong>
                    {waypoint.careerDetail.earnedCredits > 0
                      ? `${waypoint.careerDetail.cgpa.toFixed(2)} (${waypoint.careerDetail.earnedCredits} cr)`
                      : "Not recorded"}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowFormula((v) => !v)}
                className="text-sm font-semibold text-purple-rich underline underline-offset-2"
              >
                {showFormula ? "Hide coverage calculation" : "How is this calculated?"}
              </button>
              {showFormula && (
                <p className="rounded-xl bg-[#f8efe0] p-3 text-sm text-[#4f3422] border border-[#7a5838]/20">
                  Weighted coverage of the {waypoint.careerDetail.role.required.length} defined requirements
                  (demonstrated = 1.0, developing = 0.5, missing = 0). Measures skill readiness against
                  role expectations, never job-offer probability.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <Button asChild className="btn-sparkle min-h-[48px] text-base font-bold">
                <Link to="/potion-lab">Open Potion Lab Weekly Plan</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-[44px] border-[#7a5838]/40 bg-[#f3e6cf] text-[#2c1a10]">
                <Link to="/onboarding">Update Profile, Courses & Skills</Link>
              </Button>
            </div>
          </div>
        )}

        {/* 2. REGIONAL HUB OVERVIEW */}
        {waypoint.kind === "region_hub" && (
          <div className="space-y-4">
            {onFocusRegion && (
              <Button
                type="button"
                onClick={() => onFocusRegion(waypoint)}
                className="w-full btn-sparkle min-h-[46px] text-base font-bold"
              >
                <Compass className="size-4 mr-2" />
                Zoom Into This Region
              </Button>
            )}

            <div className="space-y-2.5">
              <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-[#6b472d]">
                Connected Locations ({regionWaypoints.length})
              </h3>
              {regionWaypoints.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#7a5838]/35 p-4 text-sm text-[#6b472d]">
                  No waypoints added in this region yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {regionWaypoints.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectWaypoint?.(item)}
                        className="w-full rounded-xl border border-[#7a5838]/30 bg-[#f3e6cf] p-3 text-left transition-colors hover:bg-[#ead7b4]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-base text-[#2c1a10]">{item.title}</span>
                          <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold", TONE_BADGE[item.statusTone])}>
                            {item.statusText}
                          </span>
                        </div>
                        <p className="text-sm text-[#6b472d] mt-0.5">{item.subtitle}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* 3. SKILL WAYPOINT INSPECTOR */}
        {waypoint.skillDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base">Self-Assessed Level</span>
                <span className="font-mono font-bold text-purple-rich">
                  Level {waypoint.skillDetail.level}/4
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "size-5",
                      waypoint.skillDetail!.level >= n
                        ? "fill-[#c79e54] text-[#8f6a47]"
                        : "text-[#8f6a47]/30",
                    )}
                  />
                ))}
                <span className="ml-2 text-sm text-[#6b472d]">
                  {waypoint.skillDetail.level === 0
                    ? "Not assessed yet"
                    : waypoint.skillDetail.level === 1
                      ? "Exploring"
                      : waypoint.skillDetail.level === 2
                        ? "Developing"
                        : waypoint.skillDetail.level === 3
                          ? "Practising"
                          : "Demonstrated"}
                </span>
              </div>
            </div>

            {/* Attached Evidence */}
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base flex items-center gap-2">
                  <FolderGit2 className="size-4 text-purple-rich" />
                  Supporting Evidence
                </span>
                <span className="text-xs font-bold uppercase text-[#6b472d]">
                  {waypoint.skillDetail.evidences.length} attached
                </span>
              </div>

              {waypoint.skillDetail.evidences.length > 0 ? (
                <ul className="space-y-2">
                  {waypoint.skillDetail.evidences.map((ev, idx) => (
                    <li key={`${ev.title}-${idx}`} className="rounded-xl bg-[#f8efe0] p-3 border border-[#7a5838]/20 text-sm">
                      <p className="font-semibold text-[#2c1a10]">{ev.title}</p>
                      {ev.url && (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-purple-rich font-medium hover:underline break-all"
                        >
                          {ev.url} <ExternalLink className="size-3.5 shrink-0" />
                        </a>
                      )}
                      <p className="mt-1 text-xs text-[#6b472d] flex items-center gap-1">
                        <ShieldAlert className="size-3.5" />
                        {ev.verified ? "Verified credential" : "Self-submitted (pending independent review)"}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#6b472d]">
                  No project or coursework proof attached yet. Self-reported ratings stay separate from evidence-backed skills.
                </p>
              )}
            </div>

            {/* Related Courses */}
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2">
              <span className="font-bold text-base flex items-center gap-2">
                <GraduationCap className="size-4 text-purple-rich" />
                Matched Academic Coursework
              </span>
              {waypoint.skillDetail.matchedCourses.length > 0 ? (
                <ul className="space-y-1.5 text-sm">
                  {waypoint.skillDetail.matchedCourses.map((c) => (
                    <li key={c.code} className="flex items-center justify-between gap-2 rounded-lg bg-[#f8efe0] px-3 py-2 border border-[#7a5838]/15">
                      <span className="flex items-center gap-2 min-w-0">
                        <CourseSubjectIcon code={c.code} name={c.name} size="sm" />
                        <span className="font-semibold text-[#2c1a10] truncate">{c.code}: {c.name}</span>
                      </span>
                      <span className="text-xs font-mono font-bold text-purple-rich shrink-0">
                        {c.status === "not_completed" ? "In progress" : c.grade}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#6b472d]">No recorded course matched this skill keyword yet.</p>
              )}
            </div>

            {/* Next Quest + Resource */}
            <div className="rounded-2xl border border-purple-rich/30 bg-[#efe0c5] p-4 space-y-3">
              <span className="font-bold text-base flex items-center gap-2 text-purple-rich">
                <Sparkles className="size-4" />
                Practical Quest
              </span>
              <p className="text-sm text-[#2c1a10] leading-relaxed">{waypoint.skillDetail.quest}</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" className="btn-sparkle min-h-[42px] font-bold">
                  <Link to="/onboarding">Edit Skill / Add Proof</Link>
                </Button>
                {waypoint.skillDetail.recommendedResource && (
                  <Button asChild size="sm" variant="outline" className="min-h-[42px] border-[#7a5838]/40 bg-[#f8efe0]">
                    <a href={waypoint.skillDetail.recommendedResource.url} target="_blank" rel="noreferrer">
                      {waypoint.skillDetail.recommendedResource.price} Guide <ExternalLink className="size-3.5 ml-1.5" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. COURSE INSPECTOR */}
        {waypoint.courseDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-base text-purple-rich">{waypoint.courseDetail.code}</span>
                <span className="font-semibold text-[#2c1a10]">{waypoint.courseDetail.credits} Credits</span>
              </div>
              <p className="text-[#4f3422]">
                Semester: <strong>{waypoint.courseDetail.semester}</strong>
              </p>
              {waypoint.courseDetail.status !== "catalog" && (
                <p className="text-[#4f3422]">
                  Status:{" "}
                  <strong>
                    {waypoint.courseDetail.status === "completed"
                      ? `Completed (Grade ${waypoint.courseDetail.grade})`
                      : "Not Completed / In Progress"}
                  </strong>
                </p>
              )}
              {typeof waypoint.courseDetail.rating === "number" && (
                <p className="text-[#4f3422]">
                  Personal understanding rating: <strong>{waypoint.courseDetail.rating} / 5</strong>
                </p>
              )}
              {waypoint.courseDetail.topics && (
                <div className="pt-2 border-t border-[#7a5838]/20">
                  <p className="font-bold text-[#2c1a10] mb-1">Curriculum Topics</p>
                  <p className="whitespace-pre-line text-sm text-[#4f3422]">{waypoint.courseDetail.topics}</p>
                </div>
              )}
            </div>
            <div className="flex gap-2.5">
              <Button asChild className="flex-1 btn-sparkle min-h-[46px] font-bold">
                <Link to="/onboarding">Update in Academic Record</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-[46px] border-[#7a5838]/40 bg-[#f3e6cf]">
                <Link to="/spellbook">Spellbook</Link>
              </Button>
            </div>
          </div>
        )}

        {/* 5. PROJECT / QUEST INSPECTOR */}
        {waypoint.projectDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2 text-sm">
              <p className="font-bold text-[#2c1a10]">
                {waypoint.projectDetail.kind === "quest" ? "Suggested Portfolio Build" : "Submitted Portfolio Artifact"}
              </p>
              {waypoint.projectDetail.skillName && (
                <p className="text-[#4f3422]">
                  Connected skill: <strong>{waypoint.projectDetail.skillName}</strong>
                </p>
              )}
              {waypoint.projectDetail.url && (
                <a
                  href={waypoint.projectDetail.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-purple-rich font-semibold hover:underline break-all pt-1"
                >
                  Open Link <ExternalLink className="size-4" />
                </a>
              )}
            </div>
            <Button asChild className="w-full btn-sparkle min-h-[46px] font-bold">
              <Link to={waypoint.projectDetail.kind === "quest" ? "/potion-lab" : "/onboarding"}>
                {waypoint.projectDetail.kind === "quest" ? "Work on This in Potion Lab" : "Manage Evidence in Onboarding"}
              </Link>
            </Button>
          </div>
        )}

        {/* 6. OPPORTUNITY INSPECTOR */}
        {waypoint.opportunityDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 font-bold text-[#2c1a10]">
                <Briefcase className="size-4 text-purple-rich" />
                <span>{waypoint.opportunityDetail.opp.type} · {waypoint.opportunityDetail.opp.location}</span>
              </div>
              {waypoint.opportunityDetail.opp.deadline && (
                <p className="text-[#4f3422]">Sample deadline: {waypoint.opportunityDetail.opp.deadline}</p>
              )}
              <div>
                <p className="font-bold text-emerald-900 mb-1">
                  Skills You Have ({waypoint.opportunityDetail.matchedSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {waypoint.opportunityDetail.matchedSkills.map((sid) => (
                    <span key={sid} className="inline-flex items-center gap-1 rounded-full bg-emerald-700/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-950">
                      <SkillIcon skillId={sid} size="xs" />
                      {getSkill(sid)?.name ?? sid}
                    </span>
                  ))}
                  {waypoint.opportunityDetail.matchedSkills.length === 0 && (
                    <span className="text-xs text-[#6b472d]">None demonstrated/developing yet</span>
                  )}
                </div>
              </div>
              <div>
                <p className="font-bold text-rose-900 mb-1">
                  Missing Skills ({waypoint.opportunityDetail.missingSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {waypoint.opportunityDetail.missingSkills.map((sid) => (
                    <span key={sid} className="inline-flex items-center gap-1 rounded-full bg-rose-700/10 px-2.5 py-0.5 text-xs font-semibold text-rose-950">
                      <SkillIcon skillId={sid} size="xs" />
                      {getSkill(sid)?.name ?? sid}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => toggleBookmark(waypoint.opportunityDetail!.opp.id)}
                className="min-h-[46px] border-[#7a5838]/40 bg-[#f3e6cf]"
              >
                {isOppBookmarked ? <BookmarkCheck className="size-4 mr-1.5" /> : <Bookmark className="size-4 mr-1.5" />}
                {isOppBookmarked ? "Saved" : "Save"}
              </Button>
              <Button asChild className="flex-1 btn-sparkle min-h-[46px] font-bold">
                <Link to="/opportunities">View in Accio Opportunities</Link>
              </Button>
            </div>
          </div>
        )}

        {/* 7. COMPETITION / HACKATHON INSPECTOR */}
        {waypoint.competitionDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 font-bold text-[#2c1a10]">
                <Trophy className="size-4 text-purple-rich" />
                <span>{waypoint.competitionDetail.comp.organizer}</span>
              </div>
              <p className="text-[#4f3422]">
                <strong>Prep tip:</strong> {waypoint.competitionDetail.comp.prepTip}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {waypoint.competitionDetail.comp.skills.map((sid) => {
                  const has = waypoint.competitionDetail!.matchedSkills.includes(sid);
                  return (
                    <span
                      key={sid}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        has ? "bg-emerald-700/15 text-emerald-950" : "bg-[#f8efe0] text-[#6b472d] border border-[#7a5838]/25",
                      )}
                    >
                      <SkillIcon skillId={sid} size="xs" />
                      {has && <CheckCircle2 className="size-3" />}
                      {getSkill(sid)?.name ?? sid}
                    </span>
                  );
                })}
              </div>
            </div>
            <Button asChild className="w-full btn-sparkle min-h-[46px] font-bold">
              <a href={waypoint.competitionDetail.comp.url} target="_blank" rel="noreferrer">
                Visit Official Event Portal <ExternalLink className="size-4 ml-1.5" />
              </a>
            </Button>
          </div>
        )}

        {/* 8. RESOURCE INSPECTOR */}
        {waypoint.resourceDetail && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7a5838]/30 bg-[#f3e6cf] p-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-2 font-bold text-[#2c1a10]">
                <BookOpen className="size-4 text-purple-rich" />
                <span>
                  {waypoint.resourceDetail.res.price} · {waypoint.resourceDetail.res.difficulty} · ~
                  {waypoint.resourceDetail.res.hours}h
                </span>
              </div>
              <p className="text-[#4f3422]">
                Target skill: <strong>{waypoint.resourceDetail.skillName}</strong>
                {waypoint.resourceDetail.closesGap ? " (closes open skill gap)" : ""}
              </p>
            </div>
            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => toggleBookmark(waypoint.resourceDetail!.res.id)}
                className="min-h-[46px] border-[#7a5838]/40 bg-[#f3e6cf]"
              >
                {isResourceBookmarked ? <BookmarkCheck className="size-4 mr-1.5" /> : <Bookmark className="size-4 mr-1.5" />}
                {isResourceBookmarked ? "Bookmarked" : "Bookmark"}
              </Button>
              <Button asChild className="flex-1 btn-sparkle min-h-[46px] font-bold">
                <a href={waypoint.resourceDetail.res.url} target="_blank" rel="noreferrer">
                  Open Resource <ExternalLink className="size-4 ml-1.5" />
                </a>
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-[#7a5838]/25 bg-[#efe0c5] p-4">
        <Button
          variant="outline"
          onClick={onClose}
          className="w-full min-h-[44px] border-[#7a5838]/40 bg-[#f8efe0] text-[#2c1a10]"
        >
          Close Details
        </Button>
      </div>
    </aside>
  );
}
