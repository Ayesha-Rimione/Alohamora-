// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  MarkdownMessage,
  prepareMarkdownContent,
} from "@/components/professor/MarkdownMessage";

describe("Professor Who? MarkdownMessage rendering", () => {
  it("renders headings, bold, italic, lists, blockquotes, dividers, and safe links as HTML elements", () => {
    const md = [
      "# Study Plan",
      "## Next Steps",
      "Focus on **Python** and *algorithms* with `time complexity`.",
      "",
      "- Review recursion",
      "- Practice trees",
      "",
      "1. Write tests",
      "2. Deploy API",
      "",
      "> Honest progress beats rushing.",
      "",
      "---",
      "",
      "[Official Docs](https://docs.python.org) and [Blocked](javascript:alert(1))",
    ].join("\n");

    const { container } = render(<MarkdownMessage content={md} />);

    expect(screen.getByRole("heading", { level: 1, name: "Study Plan" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Next Steps" })).toBeTruthy();
    expect(container.querySelector("strong")?.textContent).toBe("Python");
    expect(container.querySelector("em")?.textContent).toBe("algorithms");
    expect(container.querySelector("code")?.textContent).toBe("time complexity");
    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
    expect(container.querySelectorAll("ol > li")).toHaveLength(2);
    expect(container.querySelector("blockquote")?.textContent).toContain("Honest progress");
    expect(container.querySelector("hr")).toBeTruthy();

    const safeLink = screen.getByRole("link", { name: "Official Docs" }) as HTMLAnchorElement;
    expect(safeLink.getAttribute("href")).toBe("https://docs.python.org");
    expect(safeLink.getAttribute("target")).toBe("_blank");

    // Unsafe javascript: links must not render as <a>
    expect(screen.queryByRole("link", { name: "Blocked" })).toBeNull();
  });

  it("renders responsive GFM tables cleanly", () => {
    const md = [
      "| Algorithm | Average | Worst |",
      "| --- | --- | --- |",
      "| Merge Sort | O(n log n) | O(n log n) |",
      "| Quicksort | O(n log n) | O(n^2) |",
    ].join("\n");

    const { container } = render(<MarkdownMessage content={md} />);
    const table = container.querySelector("table");
    expect(table).toBeTruthy();
    expect(table?.parentElement?.className).toContain("overflow-x-auto");
    expect(container.querySelectorAll("th")).toHaveLength(3);
    expect(container.querySelectorAll("td")).toHaveLength(6);
  });

  it("renders syntax-highlighted fenced code blocks with a working copy button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const md = "```python\ndef binary_search(arr, x):\n    return 0\n```";
    const { container } = render(<MarkdownMessage content={md} />);

    expect(screen.getByText("python")).toBeTruthy();
    expect(container.querySelector("pre code.hljs")).toBeTruthy();

    const copyBtn = screen.getByRole("button", { name: /copy code/i });
    fireEvent.click(copyBtn);
    expect(writeText).toHaveBeenCalledWith("def binary_search(arr, x):\n    return 0");
    expect(await screen.findByText("Copied")).toBeTruthy();
  });

  it("renders inline and display mathematical notation including LaTeX delimiters", () => {
    const md = "Euler identity $e^{i\\pi} + 1 = 0$ and \\(a^2 + b^2 = c^2\\).\n\n\\[\\sum_{i=1}^{n} i\\]";
    const { container } = render(<MarkdownMessage content={md} />);

    const katexElements = container.querySelectorAll(".katex");
    expect(katexElements.length).toBeGreaterThanOrEqual(3);
  });

  it("safely closes unclosed code fences during streaming without converting code delimiters to math", () => {
    const streamed = "Step 1:\n```js\nconst cost = '\\(not math\\)';";
    const prepared = prepareMarkdownContent(streamed, true);
    expect(prepared.endsWith("\n```")).toBe(true);
    expect(prepared).toContain("\\(not math\\)");

    const { container } = render(<MarkdownMessage content={streamed} isStreaming />);
    expect(container.querySelector("pre")).toBeTruthy();
  });

  it("never executes or injects unsafe raw HTML", () => {
    const md = "Hello <script>window.__xss=1</script> **safe**";
    const { container } = render(<MarkdownMessage content={md} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("strong")?.textContent).toBe("safe");
  });
});
