#!/usr/bin/env node
/**
 * Probe candidate employer feeds and print those that return parseable jobs.
 * Usage: node scripts/verify-sources.mjs
 */
const UA = { "User-Agent": "ThermalJobsRadar/1.0 (personal job review; public feeds only)" };

const candidates = [
  // Greenhouse
  ...[
    ["lucidmotors", "Lucid Motors", "us"],
    ["rocketlab", "Rocket Lab", "us"],
    ["relativity", "Relativity Space", "us"],
    ["waymo", "Waymo", "us"],
    ["motional", "Motional", "us"],
    ["nuro", "Nuro", "us"],
    ["coreweave", "CoreWeave", "both"],
    ["asteralabs", "Astera Labs", "us"],
    ["lightmatter", "Lightmatter", "us"],
    ["tenstorrent", "Tenstorrent", "both"],
    ["sambanovasystems", "SambaNova", "us"],
    ["formlabs", "Formlabs", "us"],
    ["redwoodmaterials", "Redwood Materials", "us"],
    ["oklo", "Oklo", "us"],
    ["solidpower", "Solid Power", "us"],
    ["vast", "Vast", "us"],
    ["andurilindustries", "Anduril", "us"],
    ["spacex", "SpaceX", "us"],
    ["anthropic", "Anthropic", "us"],
    ["figureai", "Figure AI", "us"],
    ["apptronik", "Apptronik", "us"],
    ["neuralink", "Neuralink", "us"],
    ["nebius", "Nebius", "europe"],
    ["graphcore", "Graphcore", "europe"],
    ["marvelfusion", "Marvel Fusion", "europe"],
    ["canonical", "Canonical", "europe"],
    ["submer", "Submer", "europe"],
    ["liquidstack", "LiquidStack", "both"],
    ["rivian", "Rivian", "us"],
    ["jobyaviation", "Joby Aviation", "us"],
    ["archer56", "Archer Aviation", "us"],
    ["electraaero", "Electra", "us"],
    ["flyzipline", "Zipline", "us"],
    ["samsara", "Samsara", "us"],
    ["verkada", "Verkada", "us"],
    ["scaleai", "Scale AI", "us"],
    ["ionq", "IonQ", "us"],
    ["psiquantum", "PsiQuantum", "us"],
    ["vardaspace", "Varda", "us"],
    ["axiom", "Axiom Space", "us"],
    ["sesai", "SES AI", "us"],
    ["silananotechnologies", "Sila", "us"],
    ["group14", "Group14", "us"],
    ["factorialenergy", "Factorial Energy", "us"],
    ["kodiak", "Kodiak", "us"],
    ["agilityrobotics", "Agility Robotics", "us"],
    ["figure", "Figure", "us"],
    ["machindustries", "Mach Industries", "us"],
    ["epirus", "Epirus", "us"],
    ["hut8", "Hut 8", "us"],
    ["togetherai", "Together AI", "us"],
    ["databricks", "Databricks", "both"],
    ["cloudflare", "Cloudflare", "both"],
    ["sifive", "SiFive", "us"],
    ["groq", "Groq", "us"],
    ["cerebras", "Cerebras", "us"],
    ["sambanova", "SambaNova alt", "us"],
    ["asml", "ASML", "europe"],
    ["nxp", "NXP", "europe"],
    ["arm", "Arm", "europe"],
    ["armholdings", "Arm Holdings", "europe"],
    ["bosch", "Bosch", "europe"],
    ["siemens", "Siemens", "europe"],
    ["infineon", "Infineon", "europe"],
    ["nxpsemiconductors", "NXP Semiconductors", "europe"],
    ["iceotope", "Iceotope", "europe"],
    ["coolitsystems", "CoolIT", "both"],
    ["jetcool", "JetCool", "us"],
    ["boydcorporation", "Boyd", "us"],
    ["nvent", "nVent", "both"],
    ["vertiv", "Vertiv", "both"],
    ["supermicro", "Supermicro", "us"],
    ["wiwynn", "Wiwynn", "both"],
    ["celestica", "Celestica", "both"],
    ["jabil", "Jabil", "both"],
    ["flex", "Flex", "both"],
    ["analogdevices", "Analog Devices", "us"],
    ["macom", "MACOM", "us"],
    ["vicor", "Vicor", "us"],
    ["wolfspeed", "Wolfspeed", "us"],
    ["onsemi", "onsemi", "both"],
    ["microchip", "Microchip", "us"],
    ["marvell", "Marvell", "us"],
    ["kla", "KLA", "both"],
    ["appliedmaterials", "Applied Materials", "both"],
    ["lamresearch", "Lam Research", "both"],
    ["formenergy", "Form Energy", "us"],
    ["quantumscape", "QuantumScape", "us"],
    ["helion", "Helion", "us"],
    ["commonwealthfusion", "Commonwealth Fusion", "us"],
    ["cfs", "CFS", "us"],
    ["zapenergy", "Zap Energy", "us"],
    ["tae", "TAE Technologies", "us"],
    ["crusoe", "Crusoe", "us"],
    ["lambdalabs", "Lambda", "us"],
    ["coreweave", "CoreWeave", "both"],
    ["equinix", "Equinix", "both"],
    ["digitalrealty", "Digital Realty", "both"],
    ["schneider", "Schneider Electric", "both"],
    ["eaton", "Eaton", "both"],
    ["abb", "ABB", "europe"],
    ["danfoss", "Danfoss", "europe"],
    ["alfalaval", "Alfa Laval", "europe"],
    ["northvolt", "Northvolt", "europe"],
    ["vestas", "Vestas", "europe"],
    ["orsted", "Orsted", "europe"],
    ["siemensenergy", "Siemens Energy", "europe"],
    ["rollsroyce", "Rolls-Royce", "europe"],
    ["airbus", "Airbus", "europe"],
    ["bmw", "BMW", "europe"],
    ["daimler", "Mercedes-Benz", "europe"],
    ["volkswagen", "Volkswagen", "europe"],
    ["porsche", "Porsche", "europe"],
    ["volvo", "Volvo", "europe"],
    ["scania", "Scania", "europe"],
    ["rimac", "Rimac", "europe"],
    ["lilium", "Lilium", "europe"],
    ["isaraerospace", "Isar Aerospace", "europe"],
    ["rocketfactoryaugsburg", "RFA", "europe"],
    ["theexplorationcompany", "The Exploration Company", "europe"],
    ["oxfordquantumcircuits", "Oxford Quantum Circuits", "europe"],
    ["riverlane", "Riverlane", "europe"],
    ["quantinuum", "Quantinuum", "both"],
    ["oxfordpv", "Oxford PV", "europe"],
    ["tokamakenergy", "Tokamak Energy", "europe"],
    ["firstlightfusion", "First Light Fusion", "europe"],
    ["proximafusion", "Proxima Fusion", "europe"],
    ["focusedenergy", "Focused Energy", "europe"],
    ["gaussfusion", "Gauss Fusion", "europe"],
    ["marvel", "Marvel Fusion alt", "europe"],
    ["imec", "imec", "europe"],
    ["asmlnetherlands", "ASML NL", "europe"],
    ["nxp", "NXP", "europe"],
    ["besi", "Besi", "europe"],
    ["asm", "ASM International", "europe"],
    ["asmi", "ASM International", "europe"],
    ["nexperia", "Nexperia", "europe"],
    ["philips", "Philips", "europe"],
    ["signify", "Signify", "europe"],
    ["tomtom", "TomTom", "europe"],
    ["adyen", "Adyen", "europe"],
    ["booking", "Booking.com", "europe"],
    ["mistral", "Mistral", "europe"],
    ["mistralai", "Mistral AI", "europe"],
    ["helsing", "Helsing", "europe"],
    [" Helsing".trim(), "Helsing", "europe"],
    ["quantumsystems", "Quantum Systems", "europe"],
    [" Helsing".trim(), "Helsing", "europe"],
  ].map(([token, name, region]) => ({
    id: `greenhouse:${token}`,
    kind: "greenhouse",
    token,
    name,
    region,
  })),
  // Ashby
  ...[
    ["cerebras", "Cerebras", "us"],
    ["crusoe", "Crusoe", "us"],
    ["lambda", "Lambda", "us"],
    ["etched", "Etched", "us"],
    ["helion", "Helion", "us"],
    ["formenergy", "Form Energy", "us"],
    ["skydio", "Skydio", "us"],
    ["radiant", "Radiant", "us"],
    ["1x", "1X", "both"],
    ["openai", "OpenAI", "us"],
    ["physicalintelligence", "Physical Intelligence", "us"],
    ["saronic", "Saronic", "us"],
    ["whoop", "Whoop", "us"],
    ["cohere", "Cohere", "both"],
    ["anthropic", "Anthropic", "us"],
    ["xai", "xAI", "us"],
    ["anduril", "Anduril", "us"],
    ["shieldai", "Shield AI", "us"],
    ["hadrian", "Hadrian", "us"],
    ["appliedintuition", "Applied Intuition", "us"],
    ["waymo", "Waymo", "us"],
    ["nuro", "Nuro", "us"],
    ["rivian", "Rivian", "us"],
    ["lucid", "Lucid", "us"],
    ["joby", "Joby", "us"],
    ["archer", "Archer", "us"],
    ["relativity", "Relativity", "us"],
    ["stoke", "Stoke Space", "us"],
    ["varda", "Varda", "us"],
    ["apex", "Apex", "us"],
    ["oklo", "Oklo", "us"],
    ["kairos", "Kairos Power", "us"],
    ["redwoodmaterials", "Redwood Materials", "us"],
    ["quantumscape", "QuantumScape", "us"],
    ["zipline", "Zipline", "us"],
    ["figure", "Figure", "us"],
    ["figureai", "Figure AI", "us"],
    ["apptronik", "Apptronik", "us"],
    ["nscale", "Nscale", "europe"],
    ["nebius", "Nebius", "europe"],
    ["mistral", "Mistral", "europe"],
    ["helsing", "Helsing", "europe"],
    ["wayve", "Wayve", "europe"],
    ["graphcore", "Graphcore", "europe"],
    ["tenstorrent", "Tenstorrent", "both"],
    ["lightmatter", "Lightmatter", "us"],
    ["ayarlabs", "Ayar Labs", "us"],
    ["celestialai", "Celestial AI", "us"],
    ["groq", "Groq", "us"],
    ["sambanova", "SambaNova", "us"],
    ["sambanovasystems", "SambaNova Systems", "us"],
    ["coreweave", "CoreWeave", "both"],
    ["voltagepark", "Voltage Park", "us"],
    ["together", "Together AI", "us"],
    ["fireworks", "Fireworks", "us"],
    ["lambda-labs", "Lambda Labs", "us"],
  ].map(([token, name, region]) => ({
    id: `ashby:${token}`,
    kind: "ashby",
    token,
    name,
    region,
  })),
  // Lever
  ...[
    ["zoox", "Zoox", "us"],
    ["palantir", "Palantir", "us"],
    ["netflix", "Netflix", "us"],
    ["spotify", "Spotify", "europe"],
    ["shieldai", "Shield AI", "us"],
    ["anduril", "Anduril", "us"],
    ["nuro", "Nuro", "us"],
    ["aurora", "Aurora", "us"],
    ["cruise", "Cruise", "us"],
    ["motional", "Motional", "us"],
    ["rivian", "Rivian", "us"],
    ["lucid", "Lucid", "us"],
    ["joby", "Joby", "us"],
    ["relativity", "Relativity", "us"],
    ["rocketlab", "Rocket Lab", "us"],
    ["cerebras", "Cerebras", "us"],
    ["groq", "Groq", "us"],
    ["whoop", "Whoop", "us"],
    ["plaid", "Plaid", "us"],
    ["samsara", "Samsara", "us"],
    ["flexport", "Flexport", "us"],
    ["cloudflare", "Cloudflare", "both"],
  ].map(([token, name, region]) => ({
    id: `lever:${token}`,
    kind: "lever",
    token,
    name,
    region,
  })),
  // SmartRecruiters
  ...[
    ["BoschGroup", "Bosch", "europe"],
    ["Visa", "Visa", "us"],
    ["Ubisoft2", "Ubisoft", "europe"],
    ["smartrecruiters", "SmartRecruiters", "us"],
    ["Bosch", "Bosch alt", "europe"],
    ["Siemens", "Siemens", "europe"],
    ["Infineon", "Infineon", "europe"],
    ["NXP", "NXP", "europe"],
    ["ASML", "ASML", "europe"],
    ["ABB", "ABB", "europe"],
    ["SchneiderElectric", "Schneider Electric", "both"],
    ["Philips", "Philips", "europe"],
    ["Continental", "Continental", "europe"],
    ["ZF", "ZF", "europe"],
    ["BMWGroup", "BMW", "europe"],
    ["Airbus", "Airbus", "europe"],
    ["RollsRoyce", "Rolls-Royce", "europe"],
    ["Equinix", "Equinix", "both"],
    ["DigitalRealty", "Digital Realty", "both"],
    ["Vertiv", "Vertiv", "both"],
    ["Eaton", "Eaton", "both"],
    ["Danfoss", "Danfoss", "europe"],
    ["Vestas", "Vestas", "europe"],
    ["Northvolt", "Northvolt", "europe"],
  ].map(([token, name, region]) => ({
    id: `smartrecruiters:${token}`,
    kind: "smartrecruiters",
    token,
    name,
    region,
  })),
  // Workable
  ...[
    ["huggingface", "Hugging Face", "both"],
    ["iceotope", "Iceotope", "europe"],
    ["submer", "Submer", "europe"],
    ["graphcore", "Graphcore", "europe"],
    ["wayve", "Wayve", "europe"],
    ["helsing", "Helsing", "europe"],
    ["nscale", "Nscale", "europe"],
  ].map(([token, name, region]) => ({
    id: `workable:${token}`,
    kind: "workable",
    token,
    name,
    region,
  })),
];

function urlFor(c) {
  if (c.kind === "greenhouse") return `https://boards-api.greenhouse.io/v1/boards/${c.token}/jobs`;
  if (c.kind === "ashby") return `https://api.ashbyhq.com/posting-api/job-board/${c.token}`;
  if (c.kind === "lever") return `https://api.lever.co/v0/postings/${c.token}?mode=json`;
  if (c.kind === "smartrecruiters") return `https://api.smartrecruiters.com/v1/companies/${c.token}/postings?limit=1`;
  if (c.kind === "workable") return `https://apply.workable.com/api/v1/widget/accounts/${c.token}`;
  return null;
}

async function probe(c) {
  const url = urlFor(c);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { headers: UA, signal: ctrl.signal });
    const text = await res.text();
    if (!res.ok) return { ...c, ok: false, status: res.status, jobs: 0 };
    const data = JSON.parse(text);
    let jobs = 0;
    if (c.kind === "lever") jobs = Array.isArray(data) ? data.length : 0;
    else if (c.kind === "smartrecruiters") jobs = data.totalFound || 0;
    else if (c.kind === "workable") jobs = (data.jobs || []).length;
    else jobs = (data.jobs || []).length;
    return { ...c, ok: true, status: res.status, jobs };
  } catch (err) {
    return { ...c, ok: false, status: 0, jobs: 0, error: String(err.message || err) };
  } finally {
    clearTimeout(t);
  }
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: n }, worker));
  return out;
}

const seen = new Set();
const unique = [];
for (const c of candidates) {
  if (seen.has(c.id)) continue;
  seen.add(c.id);
  unique.push(c);
}

const results = await pool(unique, 10, probe);
const ok = results.filter((r) => r.ok && r.jobs > 0);
const empty = results.filter((r) => r.ok && r.jobs === 0);
const fail = results.filter((r) => !r.ok);
console.log(JSON.stringify({ ok: ok.length, empty: empty.length, fail: fail.length, working: ok }, null, 2));
