// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { applyHouseTheme, getHouseDefinition, HOGWARTS_HOUSES } from "@/config/houses";
import { HouseSelectorGrid, MissingHousePrompt } from "@/components/HouseSelector";

describe("Hogwarts House theming system", () => {
  it("applies and clears data-house attribute on document root", () => {
    for (const h of HOGWARTS_HOUSES) {
      applyHouseTheme(h.id);
      expect(document.documentElement.dataset["house"]).toBe(h.id);
      expect(getHouseDefinition(h.id)?.name).toBe(h.name);
    }
    applyHouseTheme(null);
    expect(document.documentElement.dataset["house"]).toBeUndefined();
  });

  it("renders all four houses with name, emblem, and color and fires onChange", () => {
    const onChange = vi.fn();
    render(<HouseSelectorGrid value="gryffindor" onChange={onChange} />);

    expect(screen.getByRole("radio", { name: /gryffindor/i }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /slytherin/i }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("radio", { name: /hufflepuff/i })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /ravenclaw/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: /ravenclaw/i }));
    expect(onChange).toHaveBeenCalledWith("ravenclaw");
  });

  it("prompts existing users with no house rather than assigning one randomly", async () => {
    const onSelectHouse = vi.fn().mockResolvedValue(undefined);
    render(<MissingHousePrompt open={true} onSelectHouse={onSelectHouse} />);

    const confirmBtn = screen.getByRole("button", { name: /confirm my house theme/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: /hufflepuff/i }));
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);
    expect(onSelectHouse).toHaveBeenCalledWith("hufflepuff");
  });
});
