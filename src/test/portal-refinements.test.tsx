// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StepAcademicRecord } from "@/components/onboarding/StepAcademicRecord";
import { StepYourSkills } from "@/components/onboarding/StepYourSkills";
import { getUserInitials, UserAvatar, validateAvatarFile } from "@/components/UserAvatar";
import { resolveOnboardingStepTarget } from "@/routes/onboarding";
import type { CurriculumCoursePayload } from "@/lib/api/types";
import type { CourseRecord } from "@/lib/cgpa";

const MOCK_CURRICULUM: CurriculumCoursePayload[] = [
  { code: "CSC 183", name: "Programming C", credits: 3, semester: 2, description: "C programming basics." },
  { code: "CSC 184", name: "Programming C Lab", credits: 1, semester: 2, description: "C lab." },
  { code: "MAT 147", name: "Applied Calculus", credits: 3, semester: 2, description: "Calculus." },
];

describe("Academic Record left-sidebar workflow", () => {
  it("lists all semester courses, marks Not Completed in red, and preserves unsaved edits across switching", async () => {
    const onSaveCourse = vi.fn().mockResolvedValue(undefined);
    const onDeleteCourse = vi.fn().mockResolvedValue(undefined);
    const courses: CourseRecord[] = [];

    render(
      <StepAcademicRecord
        curriculum={MOCK_CURRICULUM}
        curriculumLoading={false}
        curriculumError={null}
        currentSemesterLabel="2nd semester"
        universityName="IUBAT"
        courses={courses}
        onSaveCourse={onSaveCourse}
        onDeleteCourse={onDeleteCourse}
        onRetryCurriculum={vi.fn()}
      />,
    );

    const sidebar = screen.getByLabelText("Semester course list");
    expect(sidebar.textContent).toContain("CSC 183");
    expect(sidebar.textContent).toContain("CSC 184");
    expect(sidebar.textContent).toContain("MAT 147");
    expect(sidebar.textContent).toContain("Not reviewed");

    // Mark CSC 183 as Not Completed -> list item gets red styling + status indicator
    fireEvent.click(screen.getByRole("button", { name: /^not completed$/i }));
    const csc183Btn = sidebar.querySelector('button[aria-current="true"]');
    expect(csc183Btn?.className).toContain("border-red-600");
    expect(csc183Btn?.textContent).toContain("Not Completed");

    // Move to MAT 147 without saving, then move back to CSC 183 -> unsaved Not Completed preserved
    fireEvent.click(screen.getByText("MAT 147").closest("button")!);
    fireEvent.click(screen.getByText("CSC 183").closest("button")!);
    expect(sidebar.textContent).toContain("Unsaved");

    // Save CSC 183 explicitly
    fireEvent.click(screen.getByRole("button", { name: /save & next course/i }));
    await waitFor(() => {
      expect(onSaveCourse).toHaveBeenCalledWith(
        expect.objectContaining({
          code: "CSC 183",
          status: "not_completed",
          grade: "",
        }),
        undefined,
      );
    });
  });
});

describe("Your Skills categorized list selection", () => {
  it("supports categorized multi-select add and blocks duplicates for already-added skills", async () => {
    const onSaveSkill = vi.fn().mockResolvedValue(undefined);
    render(
      <StepYourSkills
        assessed={{
          python: { level: 3, confidence: 3, evidences: [] },
        }}
        onSaveSkill={onSaveSkill}
        onDeleteSkill={vi.fn().mockResolvedValue(undefined)}
        onAddEvidence={vi.fn().mockResolvedValue({
          id: "e1",
          skillId: "python",
          type: "project",
          title: "",
          url: "",
          notes: "",
          verified: false,
        })}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    // Already-added skill shows in profile and has disabled checkbox
    expect(screen.getByLabelText("Python (already added)").hasAttribute("disabled")).toBe(true);

    // Filter category and select SQL
    fireEvent.click(screen.getByRole("button", { name: /databases/i }));
    const sqlChk = screen.getByLabelText("Select SQL");
    fireEvent.click(sqlChk);

    const addBtn = screen.getByRole("button", { name: /add selected skills \(1\)/i });
    fireEvent.click(addBtn);

    await waitFor(() => {
      expect(onSaveSkill).toHaveBeenCalledWith("sql", 2);
    });
  });
});

describe("Profile Edit career & skills route targeting", () => {
  it("resolves hash and query targets for skills and career destination steps", () => {
    expect(resolveOnboardingStepTarget("#skills", "")).toBe(3);
    expect(resolveOnboardingStepTarget("#destination", "")).toBe(4);
    expect(resolveOnboardingStepTarget("", "?step=skills")).toBe(3);
    expect(resolveOnboardingStepTarget("", "")).toBeNull();
  });
});

describe("UserAvatar validation and fallback rendering", () => {
  it("validates allowed mime types and 2MB size limit", () => {
    const validPng = new File([new Uint8Array([1, 2, 3])], "photo.png", { type: "image/png" });
    const invalidGif = new File([new Uint8Array([1, 2, 3])], "anim.gif", { type: "image/gif" });
    const tooLarge = new File([new Uint8Array(2 * 1024 * 1024 + 10)], "big.jpg", { type: "image/jpeg" });

    expect(validateAvatarFile(validPng)).toBeNull();
    expect(validateAvatarFile(invalidGif)).toMatch(/JPG, PNG, or WebP/i);
    expect(validateAvatarFile(tooLarge)).toMatch(/2 MB/i);
    expect(getUserInitials("Nadia Karim")).toBe("NK");
  });

  it("renders initials when no avatar image exists and image element when uploaded", () => {
    const { rerender } = render(<UserAvatar name="Nadia Karim" avatarUrl={null} />);
    expect(screen.getByText("NK")).toBeTruthy();

    rerender(<UserAvatar name="Nadia Karim" avatarUrl="data:image/png;base64,abc" />);
    const img = screen.getByRole("img", { name: /nadia karim's profile picture/i }) as HTMLImageElement;
    expect(img.src).toContain("data:image/png;base64,abc");
  });
});
