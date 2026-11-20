import { TempoClient } from "./tempo.client";

describe("TempoClient", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("searchTraces builds tags and limit", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ traces: [{ traceId: "t1" }] }),
    }) as unknown as typeof fetch;

    const client = new TempoClient();
    const traces = await client.searchTraces({ service: "gateway", limit: 5 });

    expect(traces).toHaveLength(1);
    const url = (global.fetch as jest.Mock).mock.calls[0][0];
    expect(url).toContain("/api/search");
    expect(url).toContain("tags=service.name%3Dgateway");
    expect(url).toContain("limit=5");
  });

  it("getTrace fetches trace by id", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ traceID: "t1", spans: [] }),
    }) as unknown as typeof fetch;

    const client = new TempoClient();
    const trace = await client.getTrace("t1") as { traceID: string };

    expect(trace.traceID).toBe("t1");
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain("/api/traces/t1");
  });

  it("throws on HTTP error", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "boom",
    }) as unknown as typeof fetch;

    const client = new TempoClient();
    await expect(client.searchTraces({})).rejects.toThrow(/Tempo search failed/);
  });
});
