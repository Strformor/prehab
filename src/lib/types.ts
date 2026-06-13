export type RiskLevel = "low" | "moderate" | "high";
export type Availability = "available" | "modified" | "out";
export type PositionGroup = "GK" | "DF" | "MF" | "FW";
export type Trend = "up" | "flat" | "down";
export type BodyView = "front" | "back";
export type Side = "L" | "R";

export interface RiskFactor {
  label: string;
  trend: Trend;
}

export interface BodyRegion {
  id: string; // hamstring | calf | quad | groin | back | shoulder | ankle ...
  label: string;
  side?: Side;
  view: BodyView;
  severity: "high" | "moderate";
}

export interface InjuryEvent {
  date: string;
  label: string;
  daysOut: number;
  softTissue: boolean;
}

export interface ClinicalNote {
  date: string;
  author: string;
  body: string;
}

export interface RehabTask {
  label: string;
  when: string;
  by?: string;
  done: boolean;
}

export interface RehabPlan {
  title: string;
  phase: string;
  aiNote: string;
  tasks: RehabTask[];
}

export interface Workload {
  fatigue: number; // 1-10
  soreness: number; // 1-10
  sleep: number; // hours
  sprintLoadChangePct: number;
}

export interface Player {
  id: string;
  name: string;
  number: number;
  position: string;
  positionGroup: PositionGroup;
  club: string;
  age: number;
  tier: "Featured" | "Roster";
  caseType: string;
  apps: number;
  minutes: number;

  // Featured-only fields
  riskScore?: number; // 0-100 (display scale)
  riskLevel?: RiskLevel;
  availability?: Availability;
  trend?: number[];
  factors?: RiskFactor[];
  likelyInjuries?: BodyRegion[];
  injuries?: InjuryEvent[];
  notes?: ClinicalNote[];
  workload?: Workload;
  aiRecommendation?: string;
  clearanceHeadline?: string;
  rehabPlan?: RehabPlan;
  newsFlag?: string;
  /** true → asking this player to be cleared is the blocked-clearance demo */
  blockedClearance?: boolean;
}
