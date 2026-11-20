import { PrometheusClient } from "./prometheus.client";

describe("PrometheusClient", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("instantQuery returns data", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { resultType: "vector", result: [{ value: [1, "2"] }] } }),
    }) as unknown as typeof fetch;

    const client = new PrometheusClient();
    const result = await client.instantQuery("up");

    expect(result.resultType).toBe("vector");
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain("/api/v1/query?query=up");
  });

  it("rangeQuery builds query_range params", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { resultType: "matrix", result: [] } }),
    }) as unknown as typeof fetch;

    const client = new PrometheusClient();
    await client.rangeQuery("up", "2026-01-01T00:00:00Z", "2026-01-01T01:00:00Z", "15s");

    const url = (global.fetch as jest.Mock).mock.calls[0][0];
    expect(url).toContain("/api/v1/query_range");
    expect(url).toContain("step=15s");
  });

  it("getServiceMetrics returns empty arrays for missing metrics", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { resultType: "vector", result: [] } }),
    }) as unknown as typeof fetch;

    const client = new PrometheusClient();
    const result = await client.getServiceMetrics("gateway", "2026-01-01T00:00:00Z", "2026-01-01T01:00:00Z");

    expect(result.up).toEqual([]);
    expect(result.process_cpu_seconds_total).toEqual([]);
  });

  it("throws on HTTP error", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "boom",
    }) as unknown as typeof fetch;

    const client = new PrometheusClient();
    await expect(client.instantQuery("up")).rejects.toThrow(/Prometheus instant query failed/);
  });
});
