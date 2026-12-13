import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { saveData } from "./storage";
import { createDefaultScheduleData } from "./scheduleData";

describe("Food Schedule app", () => {
  it("opens directly to the single-day night-shift Food Schedule with no calendar", async () => {
    await saveData(createDefaultScheduleData());
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Food Schedule" }),
    ).toBeVisible();
    expect(screen.queryByText(/This week/i)).not.toBeInTheDocument();
    expect(screen.getByText("Work Sandwich")).toBeVisible();
    expect(screen.getByText("Egg & Keso Sandwiches")).toBeVisible();
    expect(screen.getByText("Pre-Gym Shake")).toBeVisible();
    expect(screen.getByText("Compact Bolognese")).toBeVisible();
  });

  it("switches dinner between Bolognese, Lasagna, and Kvarg Bowl and compares Vitamins & Minerals live", async () => {
    await saveData(createDefaultScheduleData());
    render(<App />);

    const dinnerGroup = await screen.findByRole("group", {
      name: "Tonight's dinner choice",
    });
    await userEvent.click(
      within(dinnerGroup).getByRole("button", { name: /Lasagna/i }),
    );
    expect(screen.getByText("Recomp Lasagna")).toBeVisible();

    await userEvent.click(
      within(dinnerGroup).getByRole("button", { name: /Kvarg Bowl/i }),
    );
    expect(screen.getByText("Kvarg & Kefir Bowl")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Nutrients" }));
    expect(
      await screen.findByRole("heading", {
        name: "Vitamins, Minerals & Macros",
      }),
    ).toBeVisible();
    expect(screen.getByText("Vitamin C")).toBeVisible();
    expect(screen.getByText("Magnesium")).toBeVisible();
    expect(screen.getByText("Copper")).toBeVisible();

    // Swap to Lasagna right inside Nutrients to compare against Bolognese
    const compareGroup = screen.getByRole("group", {
      name: "Compare dinner choice",
    });
    await userEvent.click(
      within(compareGroup).getByRole("button", { name: "Lasagna" }),
    );
    expect(screen.getByText(/Zero gaps/i)).toBeVisible();
    expect(
      screen.getByText(/Full-day difference vs Compact Bolognese/i),
    ).toBeVisible();
  });

  it("opens Main Meal cook mode, swaps between Bolognese and Lasagna, and builds a Coop restock list", async () => {
    await saveData(createDefaultScheduleData());
    render(<App />);

    const nav = await screen.findByRole("navigation", {
      name: "Main navigation",
    });
    await userEvent.click(
      within(nav).getByRole("button", { name: "Main Meal" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Compact Bolognese" }),
    ).toBeVisible();
    expect(screen.getByText("Mutti Tomatsås Basilika")).toBeVisible();

    // Switch to Recomp Lasagna inside Main Meal tab
    const recipeGroup = screen.getByRole("group", {
      name: "Choose main meal recipe",
    });
    await userEvent.click(
      within(recipeGroup).getByRole("button", { name: /Recomp Lasagna/i }),
    );
    expect(
      await screen.findByRole("heading", { name: "Recomp Lasagna" }),
    ).toBeVisible();
    expect(screen.getByText("Arla Protein Mild 10% cheese")).toBeVisible();
    expect(screen.getByText("Vetemjöl (all-purpose flour)")).toBeVisible();
    expect(screen.getByText("Solroskärnor (raw, blended smooth)")).toBeVisible();
    expect(
      screen.getByText(/Why Arla Protein Mild 10% \+ Pecorino works here/i),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: /Send tray to Coop List/i }),
    );
    expect(
      await screen.findByRole("heading", { name: "Coop Restock List" }),
    ).toBeVisible();
    expect(screen.getByText(/Nötfärs 12%/i)).toBeVisible();
    expect(screen.getByText(/Lasagneplattor/i)).toBeVisible();

    const beefCheckbox = screen.getByRole("checkbox", {
      name: /Bought Nötfärs 12%/i,
    });
    await userEvent.click(beefCheckbox);
    expect(beefCheckbox).toBeChecked();

    await userEvent.click(
      screen.getAllByRole("button", { name: "Settings & backup" })[0],
    );
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: /Export JSON/i }),
    ).toBeVisible();
  });
});
