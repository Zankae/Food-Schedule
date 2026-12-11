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

  it("switches dinner to Kvarg Bowl and calculates Vitamins & Minerals live", async () => {
    await saveData(createDefaultScheduleData());
    render(<App />);

    await userEvent.click(
      await screen.findByRole("button", { name: /Kvarg Bowl/i }),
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
    expect(screen.queryByText("Work In Progress")).not.toBeInTheDocument();
  });

  it("opens Bolognese cook mode and builds a Coop restock list without a calendar", async () => {
    await saveData(createDefaultScheduleData());
    render(<App />);

    const nav = await screen.findByRole("navigation", {
      name: "Main navigation",
    });
    await userEvent.click(within(nav).getByRole("button", { name: "Bolognese" }));
    expect(
      await screen.findByRole("heading", { name: "Compact Bolognese" }),
    ).toBeVisible();
    expect(screen.getByText("Mutti Tomatsås Basilika")).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: /Send pot to Coop List/i }),
    );
    expect(
      await screen.findByRole("heading", { name: "Coop Restock List" }),
    ).toBeVisible();
    expect(screen.getByText(/Nötfärs 12%/i)).toBeVisible();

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
