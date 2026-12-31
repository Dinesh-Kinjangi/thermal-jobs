import test from "node:test";
import assert from "node:assert/strict";
import { safeHttpUrl, safeJobs2WebBase, safeSuccessFactorsHost, safeToken, safeWorkdayHost } from "../src/lib/safe-url";

test("accepts public employer feed hosts and rejects private or script URLs", () => {
  assert.equal(safeWorkdayHost("nvidia.wd5.myworkdayjobs.com"), true);
  assert.equal(safeWorkdayHost("127.0.0.1"), false);
  assert.equal(safeSuccessFactorsHost("career5.successfactors.eu"), true);
  assert.equal(safeSuccessFactorsHost("localhost"), false);
  assert.equal(safeJobs2WebBase("https://jobs.danfoss.com"), true);
  assert.equal(safeJobs2WebBase("https://127.0.0.1"), false);
  assert.equal(safeToken("BoschGroup"), true);
  assert.equal(safeToken("../etc"), false);
  assert.equal(safeHttpUrl("javascript:alert(1)"), "");
  assert.equal(safeHttpUrl("https://careers.example.com/job"), "https://careers.example.com/job");
});
