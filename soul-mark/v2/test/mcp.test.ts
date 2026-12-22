import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/mcp";
import { validators } from "./helpers";

async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([createServer().connect(a), client.connect(b)]);
  return client;
}

// effect -> annotations, as in Cornerstone's Baseline Rule (piece 4). This is gate AG8.
const EXPECTED: Record<string, { effect: string; readOnlyHint: boolean; openWorldHint: boolean }> = {
  list_signatures: { effect: "READ", readOnlyHint: true, openWorldHint: false },
  compose_theme: { effect: "READ", readOnlyHint: true, openWorldHint: false },
  check_theme: { effect: "READ", readOnlyHint: true, openWorldHint: false },
  export_theme: { effect: "READ", readOnlyHint: true, openWorldHint: false },
  decode_theme_code: { effect: "READ", readOnlyHint: true, openWorldHint: false },
  describe_pack: { effect: "READ", readOnlyHint: true, openWorldHint: false },
};

describe("the MCP server", () => {
  it("lists exactly these tools, in a fixed order, each with true annotations, an output schema and a real description", async () => {
    const { tools } = await (await connect()).listTools();
    expect(tools.map((t) => t.name)).toEqual(Object.keys(EXPECTED));
    for (const t of tools) {
      const want = EXPECTED[t.name];
      expect([t.name, t.annotations?.readOnlyHint]).toEqual([t.name, want.readOnlyHint]);
      expect([t.name, t.annotations?.openWorldHint]).toEqual([t.name, want.openWorldHint]);
      expect(t.outputSchema, t.name).toBeTruthy();
      expect(t.description!.length, t.name).toBeGreaterThan(80);
    }
  });

  it("check_theme returns a report that matches the published schema", async () => {
    const r = await (await connect()).callTool({ name: "check_theme", arguments: { theme: "Borealis" } });
    const v = validators();
    expect(v.check(r.structuredContent), JSON.stringify(v.check.errors)).toBe(true);
    expect((r.structuredContent as { readable: boolean }).readable).toBe(true);
  });

  it("check_theme says when a theme falls short, whatever the input text claims", async () => {
    const r = await (await connect()).callTool({
      name: "check_theme",
      arguments: { theme: "SM2-FE2712-FFFFFF-v-2D81FF-50-soft-open" },
    });
    expect((r.structuredContent as { readable: boolean }).readable).toBe(false);
  });

  it("compose_theme builds a gradient and its code", async () => {
    const r = await (await connect()).callTool({
      name: "compose_theme",
      arguments: { background: "#0C2F1C", accent: "#10B981", color2: "#000000" },
    });
    const s = r.structuredContent as { check: { code: string; readable: boolean } };
    expect(s.check.code).toMatch(/^SM2-0C2F1C-000000-/);
    expect(s.check.readable).toBe(true);
  });

  it("composes, checks and decodes Soul Mark: Glass", async () => {
    const c = await connect();
    const made = await c.callTool({ name: "compose_theme", arguments: { kind: "dark", accent: "#10B981", picture: "aurora", transparency: 0.09 } });
    const s = made.structuredContent as { check: { theme: string; code: string; readable: boolean; glass: { stackedFill: number } } };
    expect([s.check.theme, s.check.readable, s.check.glass.stackedFill]).toEqual(["Soul Mark: Glass", true, 0.09]);
    expect(validators().check(s.check)).toBe(true);
    const decoded = await c.callTool({ name: "decode_theme_code", arguments: { code: s.check.code } });
    expect((decoded.structuredContent as { file: { theme: string } }).file.theme).toBe("glass");
    const bad = await c.callTool({ name: "compose_theme", arguments: { kind: "dark", accent: "#10B981", background: "#000000" } });
    expect(bad.isError).toBe(true);
  });

  it("composes, checks and decodes Soul Mark: Neon", async () => {
    const c = await connect();
    const made = await c.callTool({
      name: "compose_theme",
      arguments: { background: "#070B14", accent: "#00E5FF", glow: "#00E5FF", grid: false },
    });
    const s = made.structuredContent as { check: { theme: string; code: string; readable: boolean; neon: { grid: number } } };
    expect([s.check.theme, s.check.readable, s.check.neon.grid]).toEqual(["Soul Mark: Neon", true, 0]);
    expect(s.check.code).toMatch(/^SM3-070B14-x-00E5FF-00E5FF-60-n-/);
    const checked = await c.callTool({ name: "check_theme", arguments: { theme: "Blueprint" } });
    expect(validators().check(checked.structuredContent)).toBe(true);
    const decoded = await c.callTool({ name: "decode_theme_code", arguments: { code: s.check.code } });
    expect((decoded.structuredContent as { file: { theme: string } }).file.theme).toBe("neon");
    const glowing = await c.callTool({
      name: "compose_theme",
      arguments: { background: "#000000", accent: "#39FF88", glow: "#39FF88", textGlow: true, menuGrid: true },
    });
    const g = glowing.structuredContent as { check: { readable: boolean; neon: { text: { halo: number }; menuGrid: number } } };
    expect(g.check.readable).toBe(true);
    expect(g.check.neon.text.halo).toBeGreaterThan(0);
    const listed = await c.callTool({ name: "list_signatures", arguments: {} });
    expect((listed.structuredContent as { signatureNeon: { name: string }[] }).signatureNeon[0].name).toBe("Blueprint");
  });

  it("bad input is a clean tool error, not a crash", async () => {
    const c = await connect();
    const r = await c.callTool({ name: "compose_theme", arguments: { background: "navy", accent: "#FFF" } });
    expect(r.isError).toBe(true);
    const r2 = await c.callTool({ name: "decode_theme_code", arguments: { code: "hello" } });
    expect(r2.isError).toBe(true);
  });
});
