import { test, expect, request, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { loadState, sql, type NodeState } from "../support/stack";

const catalogLabel = "Shared catalog (athletes, categories, weights)";
const state = loadState();
const A = state.nodes.A, B = state.nodes.B;
const names: Record<string, string> = { A: "Central A", B: "Arena B" };

/** Sign in to one node's frontend in its own browser context (separate cookies per node). */
async function open(browser: Browser, node: NodeState, section = "log_service"): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(node.frontendURL);
  await page.getByLabel("Username").fill(state.admin.username);
  await page.getByLabel("Password").fill(state.admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeHidden();
  await page.goto(`${node.frontendURL}?section=${section}`);
  return page;
}

/** Authenticated v2 API client for one node, using its real cookie session and CSRF header. */
async function api(node: NodeState) {
  const origin = node.frontendURL.replace(/\/admin\/v2$/, "");
  const context: APIRequestContext = await request.newContext({ baseURL: `${node.backendURL}/`, extraHTTPHeaders: { Origin: origin } });
  expect((await context.post("auth/login", { data: { username: state.admin.username, password: state.admin.password } })).ok()).toBeTruthy();
  const csrf = (await context.storageState()).cookies.find(cookie => cookie.name === "v2_csrf")!.value;
  return async (method: string, path: string, data?: unknown) => {
    const response = await context.fetch(path, { method, data, headers: { "X-CSRF-Token": csrf, "Content-Type": "application/json" } });
    const body = await response.json().catch(() => ({}));
    return { status: response.status(), data: body.data, body };
  };
}

/** Open the actions menu of a peer row and choose an item. */
async function peerAction(page: Page, peerName: string, item: string) {
  await page.getByRole("button", { name: `Actions for peer ${peerName}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test.describe.serial("two-node arena synchronization through UI, backend and log-services", () => {
  let pageA: Page, pageB: Page;
  const facts: { contingent?: string; final?: string; first?: string; weight?: string; teams?: string[] } = {};

  test.beforeAll(async ({ browser }) => {
    pageA = await open(browser, A);
    pageB = await open(browser, B);
  });

  test("each node configures its identity and responsibilities", async () => {
    for (const [page, node] of [[pageA, A], [pageB, B]] as const) {
      await page.getByRole("button", { name: "Configure this node" }).click();
      const dialog = page.getByRole("dialog", { name: "Configure this node" });
      await dialog.getByLabel("Name").fill(names[node.name]);
      if (node.name === "B") {
        // Accessible combobox interactions survive Ant Design markup changes: remove the default, add Arena.
        const responsibilities = dialog.getByRole("combobox", { name: "Responsibilities" });
        await responsibilities.click();
        await responsibilities.press("Backspace");
        await responsibilities.fill("Arena");
        await responsibilities.press("Enter");
        await responsibilities.press("Escape");
        await expect(dialog.getByText("Centralized")).toHaveCount(0);
      }
      await dialog.getByRole("button", { name: "Save node" }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(names[node.name]).first()).toBeVisible();
    }
  });

  test("operators pair the nodes: drafts, one-time credentials and identity verification", async () => {
    const pairs = [[pageA, A, B], [pageB, B, A]] as const;
    for (const [page, , peer] of pairs) {
      await page.getByRole("button", { name: "Add peer" }).click();
      const dialog = page.getByRole("dialog").filter({ hasText: "Add peer draft" });
      await dialog.getByLabel("Recipient node ID").fill(peer.id);
      await dialog.getByLabel("Name").fill(names[peer.name]);
      await dialog.getByLabel("Peer endpoint").fill(`http://127.0.0.1:${peer.peerPort}`);
      await expect(dialog.getByText(catalogLabel)).toBeVisible();
      await dialog.getByLabel("Complete events").click();
      await page.getByTitle("E2E Championship").click();
      await dialog.getByLabel("Permitted original node IDs").fill(`${A.id},${B.id},`);
      await dialog.getByLabel("Permitted original node IDs").press("Escape");
      await dialog.getByRole("button", { name: "Save draft" }).click();
      await expect(dialog).toBeHidden();
    }
    // Each recipient issues an incoming credential (shown once); the other side saves it in its draft.
    for (const [page, node, peer] of pairs) {
      const recipientPage = peer.name === "A" ? pageA : pageB;
      await peerAction(recipientPage, names[node.name], "Issue incoming credential");
      await recipientPage.getByRole("button", { name: "Confirm" }).click();
      const token = await recipientPage.getByLabel("Incoming peer credential", { exact: true }).inputValue();
      expect(token).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}\.[A-Za-z0-9_-]{43}$/);
      await recipientPage.getByRole("button", { name: "I have saved it securely" }).click();
      await peerAction(page, names[peer.name], "Edit draft");
      const dialog = page.getByRole("dialog").filter({ hasText: "Edit peer draft" });
      await dialog.getByLabel("Credential issued by recipient").fill(token);
      await dialog.getByRole("button", { name: "Save draft" }).click();
      await expect(dialog).toBeHidden();
    }
    for (const [page, , peer] of pairs) {
      await peerAction(page, names[peer.name], "Verify recipient identity");
      await expect(page.getByText(/Recipient identity and authority registry verified/)).toBeVisible();
    }
  });

  test("both nodes assign identical owners, adopt existing records and enable peer mode", async () => {
    for (const page of [pageA, pageB]) {
      await page.getByRole("tab", { name: "Ownership" }).click();
      await expect(page.getByText("Registry fingerprint")).toBeVisible();
      for (let i = 0; i < 2; i++) {
        await page.getByRole("button", { name: "Assign owner" }).first().click();
        const dialog = page.getByRole("dialog").filter({ hasText: "Assign planning owner" });
        await dialog.getByLabel("Owner node").click();
        await page.getByTitle(/Central A/).last().click();
        await dialog.getByRole("button", { name: "Continue" }).click();
        await page.getByRole("button", { name: "Assign owner" }).last().click();
        await expect(page.getByText("Planning owner assigned").first()).toBeVisible();
        await expect(dialog).toBeHidden();
      }
      const adopt = page.getByRole("button", { name: "Adopt records" });
      await expect(adopt.first()).toBeVisible();
      const scopes = await adopt.count();
      for (let i = 0; i < scopes && (await adopt.count()); i++) {
        await adopt.nth(i).click();
        await page.getByRole("dialog").getByRole("button", { name: "Adopt records" }).click();
        await expect(page.getByText(/records adopted/).first()).toBeVisible();
        await page.waitForTimeout(800);
      }
      await expect(page.getByText("Records without owners").locator("xpath=..")).toContainText("None");
      await page.getByRole("button", { name: "Enable peer mode" }).click();
      await page.getByRole("button", { name: "Enable peer mode" }).last().click();
      await expect(page.getByText("Peer mode enabled").first()).toBeVisible();
    }
    const [fingerprintA, fingerprintB] = await Promise.all([pageA, pageB].map(page => page.getByText(/^[0-9a-f]{64}$/).first().textContent()));
    expect(fingerprintA).toBe(fingerprintB);
  });

  test("operators activate both directions", async () => {
    for (const [page, peer] of [[pageA, B], [pageB, A]] as const) {
      await page.getByRole("tab", { name: "Peer connections" }).click();
      await peerAction(page, names[peer.name], "Activate");
      await page.getByRole("dialog").getByRole("button", { name: "Activate" }).click();
      await expect(page.getByText("Peer activated").first()).toBeVisible();
    }
    // Processing is paused by default on a new installation; capture and forwarding run only once enabled.
    for (const page of [pageA, pageB]) {
      await page.getByRole("button", { name: "Enable processing" }).click();
      await page.getByRole("button", { name: "Confirm" }).click();
      await expect(page.getByRole("button", { name: "Pause processing" })).toBeVisible();
    }
  });

  test("a planning change on A appears live on B's open screen; B cannot edit it", async ({ browser }) => {
    const liveB = await open(browser, B, "contingent");
    await expect(liveB.getByText("Contingents").first()).toBeVisible();
    const callA = await api(A);
    const created = await callA("POST", "contingent", { external_id: "e2e-live", events_id: state.event, name: "Live Sync Team" });
    expect(created.status).toBe(201);
    facts.contingent = created.data.id;
    await expect(liveB.getByText("Live Sync Team")).toBeVisible({ timeout: 30_000 }); // no reload: change stream refresh
    const callB = await api(B);
    const denied = await callB("PUT", "contingent", { id: facts.contingent, external_id: "e2e-live", events_id: state.event, name: "Edited on arena" });
    expect(denied.status).toBe(403);
    expect(denied.body.error ?? denied.body.code).toBe("WRITE_AUTHORITY_DENIED");
  });

  test("draw, schedule generation, Start and Finish on A replicate to B", async () => {
    const callA = await api(A);
    const make = async (path: string, data: unknown) => { const r = await callA("POST", path, data); expect(r.status, `${path}: ${JSON.stringify(r.body)}`).toBe(201); return r.data.id as string; };
    const category = await make("category", { external_id: "e2e-cat", name: "E2E Fight", min_athlete: 1, max_athlete: 1, code: "tanding" });
    const age = await make("age/group", { external_id: "e2e-age", name: "E2E Adult" });
    facts.weight = await make("weight", { external_id: "e2e-weight", category_id: category, age_group_id: age });
    facts.teams = [];
    for (let i = 0; i < 4; i++) {
      const team = await make("participant/team", { weight_id: facts.weight, contingent_id: facts.contingent, events_id: state.event });
      const athlete = await make("athletes", { national_id: `${3201000000000000 + i}`, name: `E2E Athlete ${i}`, gender: 1 });
      await make("participant", { external_id: `e2e-p-${i}`, athletes_id: athlete, participant_team_id: team, valid: true });
      facts.teams.push(team);
    }
    const t = facts.teams;
    const draw = await callA("POST", `draw/group/${facts.weight}`, { event_id: state.event, result: [
      { bracket_number: 1, teams: [{ participant_team_id: t[0], draw_number: 0, corner: "blue" }, { participant_team_id: t[1], draw_number: 1, corner: "red" }], next_bracket_number: 3, next_corner: "blue" },
      { bracket_number: 2, teams: [{ participant_team_id: t[2], draw_number: 2, corner: "blue" }, { participant_team_id: t[3], draw_number: 3, corner: "red" }], next_bracket_number: 3, next_corner: "red" },
      { bracket_number: 3, teams: [], next_bracket_number: null, next_corner: null },
    ] });
    expect(draw.status).toBe(201);
    facts.first = draw.data.matches.find((m: { bracket_number: number }) => m.bracket_number === 1).match_schedule_id;
    facts.final = draw.data.matches.find((m: { bracket_number: number }) => m.bracket_number === 3).match_schedule_id;
    const plan = { group_ids: [draw.data.id], numbering: "continue", seed: 1, mode: "range", first_arena: 1, last_arena: 1 };
    const preview = await callA("POST", `match/schedule/generate/${state.event}/preview`, plan);
    expect((await callA("PUT", `match/schedule/generate/${state.event}`, { request: plan, fingerprint: preview.data.fingerprint })).status).toBe(200);
    expect((await callA("PUT", "match/start", { id: facts.first, events_id: state.event, arena: 1 })).status).toBe(200);
    expect((await callA("PUT", "match/schedule/finish", { match_schedule_id: facts.first, winner: t[0], remarks: "score" })).status).toBe(200);
    // B receives the bracket, the arena assignment, the result and the projected next corner.
    await expect.poll(async () => (await sql("scoring", `SELECT count(*)::int AS n FROM match_schedule WHERE arena=1 AND events_id='${state.event}'`, B.scoringSchema)).rows[0].n, { timeout: 60_000 }).toBe(3);
    await expect.poll(async () => (await sql("scoring", `SELECT blue_corner FROM match_schedule WHERE id='${facts.final}'`, B.scoringSchema)).rows[0]?.blue_corner?.trim(), { timeout: 60_000 }).toBe(t[0]);
  });

  test("operators delegate arena 1 to B; B executes and A sees it", async () => {
    await pageA.getByRole("tab", { name: "Ownership" }).click();
    await pageA.getByRole("row", { name: /E2E Championship/ }).getByRole("button", { name: "Arenas" }).click();
    let dialog = pageA.getByRole("dialog").filter({ hasText: "Arena execution" });
    await dialog.getByRole("row", { name: /^1 / }).getByRole("button", { name: "Transfer" }).click();
    await dialog.getByLabel("New execution owner").click();
    await pageA.getByTitle("Arena B").click();
    await dialog.getByRole("button", { name: "Transfer" }).last().click();
    await pageA.getByRole("button", { name: "Transfer" }).last().click();
    await expect(dialog.getByText(/now belongs to Arena B( \(this node\))? at epoch 2/)).toBeVisible();
    // The fence is the number in the success alert (not the arena column of the table).
    const fence = (await dialog.getByRole("alert").locator("strong").first().textContent())!.trim();
    expect(Number(fence)).toBeGreaterThan(1);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();

    await pageB.getByRole("tab", { name: "Ownership" }).click();
    await pageB.getByRole("row", { name: /E2E Championship/ }).getByRole("button", { name: "Arenas" }).click();
    dialog = pageB.getByRole("dialog").filter({ hasText: "Arena execution" });
    await dialog.getByRole("row", { name: /^1 / }).getByRole("button", { name: "Transfer" }).click();
    await dialog.getByLabel("New execution owner").click();
    await pageB.getByTitle(/Arena B/).last().click();
    await dialog.getByLabel("Fence sequence from the current owner").fill(fence);
    await expect(async () => {
      await dialog.getByRole("button", { name: "Transfer" }).last().click();
      await pageB.getByRole("button", { name: "Transfer" }).last().click();
      await expect(dialog.getByText(/now belongs to Arena B( \(this node\))? at epoch 2/)).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 60_000 });

    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    const callA = await api(A), callB = await api(B);
    const fenced = await callA("PUT", "match/start", { id: facts.final, events_id: state.event, arena: 1 });
    expect(fenced.status).toBe(403);
    expect((await callB("PUT", "match/start", { id: facts.final, events_id: state.event, arena: 1 })).status).toBe(200);
    await expect.poll(async () => (await sql("scoring", `SELECT status::text FROM match_schedule WHERE id='${facts.final}'`, A.scoringSchema)).rows[0].status, { timeout: 60_000 }).toBe("running");
  });

  test("replication progress shows delivered history on A", async () => {
    await pageA.getByRole("tab", { name: "Replication progress" }).click();
    const row = pageA.getByRole("row").filter({ hasText: B.id }).first();
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Expand row" }).click();
    await expect(pageA.getByText("Delivery attempts — newest first.")).toBeVisible();
    await expect(pageA.getByText("accepted").first()).toBeVisible();
  });
});
