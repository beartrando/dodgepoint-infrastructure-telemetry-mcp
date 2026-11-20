import { ElasticsearchClient } from "./elasticsearch.client";

describe("ElasticsearchClient", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("searchLogs maps hits and sends filters", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          hits: {
            hits: [
              {
                _source: {
                  "@timestamp": "2026-01-01T00:00:00.000Z",
                  service: "gateway",
                  direction: "in",
                  channel: "/health",
                  trace_id: "abc",
                  span_id: "def",
                  payload: { foo: "bar" },
                },
              },
            ],
          },
        }),
    }) as unknown as typeof fetch;

    const client = new ElasticsearchClient();
    const logs = await client.searchLogs({ service: "gateway", limit: 5, query: "health" });

    expect(logs).toHaveLength(1);
    expect(logs[0].service).toBe("gateway");
    expect(logs[0].traceId).toBe("abc");

    const call = (global.fetch as jest.Mock).mock.calls[0];
    expect(call[0]).toContain("/_search");
    const body = JSON.parse(call[1].body);
    expect(body.size).toBe(5);
    expect(body.query.bool.filter).toEqual(
      expect.arrayContaining([{ term: { "service.keyword": "gateway" } }]),
    );
  });

  it("searchErrors filters by exists payload.error", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ hits: { hits: [] } }),
    }) as unknown as typeof fetch;

    const client = new ElasticsearchClient();
    await client.searchErrors({ service: "bot", from: "2026-01-01T00:00:00Z" });

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.query.bool.filter).toEqual(
      expect.arrayContaining([{ exists: { field: "payload.error" } }]),
    );
  });

  it("getLogsByTraceId filters by trace_id.keyword", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ hits: { hits: [] } }),
    }) as unknown as typeof fetch;

    const client = new ElasticsearchClient();
    await client.getLogsByTraceId("trace-1", 10);

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.query.bool.filter).toEqual(
      expect.arrayContaining([{ term: { "trace_id.keyword": "trace-1" } }]),
    );
    expect(body.size).toBe(10);
  });

  it("throws on HTTP error", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "boom",
    }) as unknown as typeof fetch;

    const client = new ElasticsearchClient();
    await expect(client.searchLogs({})).rejects.toThrow(/Elasticsearch search failed/);
  });
});
