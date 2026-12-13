import { saveEventBaseAddress } from "./eventsApi";

describe("saveEventBaseAddress", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("PUTs the base address of one event with the access token", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ eventId: "a/1", baseAddress: "Office" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await saveEventBaseAddress("a/1", "Office", "token");

    expect(fetchMock).toHaveBeenCalledWith("/api/events/a%2F1/base-address", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token" },
      body: JSON.stringify({ baseAddress: "Office" }),
    });
  });

  it("throws when the server rejects it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 400 })));
    await expect(saveEventBaseAddress("a", "Mars", "token")).rejects.toThrow("status 400");
  });
});
