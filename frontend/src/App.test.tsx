import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("translator app", () => {
  it("validates credentials, translates text, and renders the result", async () => {
    const spoken: { lang: string; text: string }[] = [];
    const voice = { lang: "ar-MA" };
    class MockUtterance {
      lang = "";
      voice: unknown = null;
      text: string;
      constructor(text: string) {
        this.text = text;
        spoken.push(this);
      }
    }
    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [voice],
      cancel: vi.fn(),
      speak: vi.fn(),
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ username: "student", roles: ["USER"] }),
      )
      .mockResolvedValueOnce(
        Response.json({
          originalText: "Good morning",
          detectedSourceLanguage: "English",
          targetLanguage: "Moroccan Arabic (Darija)",
          script: "arabic",
          translation: "صباح الخير",
          model: "gemini-2.5-flash",
          latencyMs: 842,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "student" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "changeme" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByRole("heading", { name: /Find your words/i });
    fireEvent.change(screen.getByLabelText("Text to translate"), {
      target: { value: "Good morning" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Translate" }));
    await waitFor(() =>
      expect(screen.getAllByText("صباح الخير")).toHaveLength(2),
    );
    expect(screen.getByText("gemini-2.5-flash")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).text).toBe(
      "Good morning",
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Listen" })[1]);
    expect(spoken.at(-1)).toMatchObject({
      lang: "ar-MA",
      text: "صباح الخير",
    });
  });
});
