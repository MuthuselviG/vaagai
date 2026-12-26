import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { fetchCAForUnit } = vi.hoisted(() => ({ fetchCAForUnit: vi.fn() }));

vi.mock("@/lib/supabase", () => ({
  CA_UNIT_ORDER: ["geography"],
  CA_UNIT_LABELS: { geography: { en: "Geography", ta: "நிலவியல்", icon: "🌍" } },
  fetchCAForUnit,
  supabase: { auth: { getSession: async () => ({ data: { session: {} } }) } },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/x",
}));

import CAFullPdfButton from "@/components/CAFullPdfButton";

describe("CAFullPdfButton", () => {
  it("loads questions only on click, and renders them before printing", async () => {
    fetchCAForUnit.mockResolvedValue([{ id: "1", question: "Q one", options: ["a"], correct_option: "a" }]);
    let printed = "";
    window.print = vi.fn(() => { printed = document.getElementById("ca-print-root")!.textContent ?? ""; });
    render(<><div id="ca-print-root" /><CAFullPdfButton month="2026-10" lang="en">Download</CAFullPdfButton></>);

    expect(fetchCAForUnit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Download"));

    await waitFor(() => expect(window.print).toHaveBeenCalled());
    expect(fetchCAForUnit).toHaveBeenCalledWith("2026-10", "geography", "en");
    expect(printed).toContain("Q one");
  });
});
