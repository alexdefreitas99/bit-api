export type MilitaryStatusValue =
  | 'AVAILABLE'
  | 'IN_CYCLE'
  | 'LOCKED'
  | 'NEEDS_REPROCESS';

export class MilitaryStatus {
  private constructor(private readonly value: MilitaryStatusValue) {}

  static available(): MilitaryStatus {
    return new MilitaryStatus('AVAILABLE');
  }

  static inCycle(): MilitaryStatus {
    return new MilitaryStatus('IN_CYCLE');
  }

  static locked(): MilitaryStatus {
    return new MilitaryStatus('LOCKED');
  }

  static needsReprocess(): MilitaryStatus {
    return new MilitaryStatus('NEEDS_REPROCESS');
  }

  static from(value: MilitaryStatusValue): MilitaryStatus {
    return new MilitaryStatus(value);
  }

  isAvailable(): boolean {
    return this.value === 'AVAILABLE';
  }

  isLocked(): boolean {
    return this.value === 'LOCKED';
  }

  canParticipateInDetection(): boolean {
    return this.value === 'AVAILABLE' || this.value === 'NEEDS_REPROCESS';
  }

  toString(): MilitaryStatusValue {
    return this.value;
  }
}
