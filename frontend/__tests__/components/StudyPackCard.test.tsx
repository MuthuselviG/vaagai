import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StudyPackCard, { packInitials } from "@/components/StudyPackCard";

describe("StudyPackCard", () => {
  it("is one link showing the title, teacher, count and button", () => {
    render(<StudyPackCard href="/p" color="#3D52A0" initials="TVK" title="Pack" by="Teacher" count="147 Qs" lang="en" />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/p");
    for (const text of ["Pack", "Teacher", "147 Qs", "Read →"]) expect(link.textContent).toContain(text);
  });

  it("builds initials from a short name in brackets or the first letters", () => {
    expect(packInitials("Er Thangamuthu (TVK)")).toBe("TVK");
    expect(packInitials("Daily GK Thoughts")).toBe("DG");
  });
});
