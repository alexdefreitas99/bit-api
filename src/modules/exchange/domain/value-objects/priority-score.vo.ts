export interface MemberScoreInput {
  seniority: number;
  maxSeniority: number;
  priorityDeclared: number;
  operationalUrgency: number;
  waitingDays: number;
}

export class PriorityScore {
  private static readonly WEIGHT_SENIORITY = 0.35;
  private static readonly WEIGHT_PRIORITY = 0.30;
  private static readonly WEIGHT_URGENCY = 0.25;
  private static readonly WEIGHT_WAITING = 0.10;

  private constructor(private readonly value: number) {}

  static computeForMember(input: MemberScoreInput): PriorityScore {
    const seniorityNorm = input.maxSeniority > 0
      ? input.seniority / input.maxSeniority
      : 0;
    const priorityNorm = (input.priorityDeclared - 1) / 4;
    const urgencyNorm = (input.operationalUrgency - 1) / 4;
    const waitingYearsNorm = Math.min(input.waitingDays / 365, 5) / 5;

    const score =
      seniorityNorm * PriorityScore.WEIGHT_SENIORITY +
      priorityNorm * PriorityScore.WEIGHT_PRIORITY +
      urgencyNorm * PriorityScore.WEIGHT_URGENCY +
      waitingYearsNorm * PriorityScore.WEIGHT_WAITING;

    return new PriorityScore(Math.round(score * 1000) / 1000);
  }

  static averageOf(scores: PriorityScore[]): PriorityScore {
    if (scores.length === 0) return new PriorityScore(0);
    const avg = scores.reduce((sum, s) => sum + s.value, 0) / scores.length;
    return new PriorityScore(Math.round(avg * 1000) / 1000);
  }

  static from(value: number): PriorityScore {
    return new PriorityScore(value);
  }

  toNumber(): number { return this.value; }

  isHigherThan(other: PriorityScore): boolean {
    return this.value > other.value;
  }
}
