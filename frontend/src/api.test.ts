import { afterEach, describe, expect, it, vi } from "vitest";
import { basicAuth, getMe, translateText } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("API client", () => {
  it("builds a Basic authorization header", () => {
    expect(basicAuth({ username: "student", password: "changeme" })).toBe(
      `Basic ${btoa("student:changeme")}`,
    );
  });
  it("verifies users with GET /me", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        Response.json({ username: "student", roles: ["USER"] }),
      );
    vi.stubGlobal("fetch", fetchMock);
    expect(await getMe({ username: "student", password: "pw" })).toEqual({
      username: "student",
      roles: ["USER"],
    });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/me");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toMatch(/^Basic /);
  });
  it("sends typed translation fields and maps API errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ translation: "لاباس" }))
      .mockResolvedValueOnce(
        Response.json({ message: "Unauthorized" }, { status: 401 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const credentials = { username: "student", password: "pw" };
    await translateText(credentials, {
      text: "Hello",
      sourceLanguage: "en",
      script: "arabic",
    });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      text: "Hello",
      sourceLanguage: "en",
      script: "arabic",
    });
    await expect(getMe(credentials)).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "Your session has expired. Please sign in again.",
    });
  });
  it("reports connection failures clearly", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(getMe({ username: "a", password: "b" })).rejects.toMatchObject(
      { status: 0, message: expect.stringContaining("server") },
    );
  });
});
