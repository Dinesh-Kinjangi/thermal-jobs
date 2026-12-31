export type Region = "us" | "europe" | "canada";
export type JobStatus =
  | "new"
  | "saved"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "skipped";

export type SourceKind =
  | "greenhouse"
  | "lever"
  | "ashby"
  | "smartrecruiters"
  | "workable"
  | "recruitee"
  | "teamtailor"
  | "personio"
  | "workday"
  | "successfactors"
  | "jobs2web"
  | "amazon"
  | "arbeitnow"
  | "manual";

export type SourceConfig = {
  id: string;
  kind: SourceKind;
  token: string;
  name: string;
  region: Region | "both" | "all";
  sector?: string;
  workday?: { host: string; tenant: string; site: string };
  successfactors?: { host: string; company: string };
  jobs2web?: { baseUrl: string };
  enabled?: boolean;
};

export type RawJob = {
  sourceId: string;
  sourceName: string;
  externalId: string;
  title: string;
  company: string;
  location: string;
  url: string;
  applyUrl: string;
  description: string;
  postedAt: string | null;
  employmentType?: string;
};

export type VisaTier = "a" | "b" | "c" | "d";
export type StabilityTag = "large-established" | "established-mid-size" | "funded-growth" | "early-stage" | "unknown";

export type StabilitySignal = {
  tag: StabilityTag;
  label: string;
  field: string;
  evidence: string;
  sourceUrl?: string;
};

export type SponsorshipSignal = {
  kind: "stated" | "history" | "cap-exempt" | "unknown" | "unlikely";
  tier: VisaTier;
  label: string;
  detail: string;
  sourceUrl?: string;
};

export type ScoredJob = RawJob & {
  id: string;
  regions: Region[];
  firstSeenAt: string;
  lastSeenAt: string;
  ageLabel: string;
  isNew: boolean;
  score: number;
  reasons: string[];
  hidden: boolean;
  hideReasons: string[];
  excluded: boolean;
  excludeReasons: string[];
  sponsorship: SponsorshipSignal;
  boston: boolean;
  tags: string[];
  scope: { design: boolean; test: boolean; manufacturing: boolean; analysis: boolean };
  country: string;
  state: string;
  remote: boolean;
  visaTier: VisaTier;
  stability: StabilitySignal;
};

export type SourceHealth = {
  sourceId: string;
  name: string;
  ok: boolean;
  jobsFetched: number;
  matched: number;
  error?: string;
  checkedAt: string;
};

export type TrackingRecord = {
  status: JobStatus;
  notes: string;
  updatedAt: string;
};

export type ProfileBullet = {
  id: string;
  text: string;
  tags: string[];
};

export type Profile = {
  headline: string;
  summary: string;
  location: string;
  bullets: ProfileBullet[];
};

export type Settings = {
  includeKeywords: string[];
  excludeKeywords: string[];
  hideRulesEnabled: boolean;
  staleHours: number;
  visaSafeOnly: boolean;
  sort: "visa" | "newest";
  maxAgeDays: number;
};

export type Milestone = {
  id: string;
  label: string;
  date: string;
  note: string;
};
