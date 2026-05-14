export type RankName =
  | 'Coronel'
  | 'Tenente-Coronel'
  | 'Major'
  | 'Capitão'
  | 'Primeiro-Tenente'
  | 'Segundo-Tenente'
  | 'Aspirante'
  | 'Sub-Tenente'
  | 'Primeiro-Sargento'
  | 'Segundo-Sargento'
  | 'Terceiro-Sargento'
  | 'Cabo'
  | 'Soldado';

const RANK_ORDER: Record<RankName, number> = {
  Coronel: 1,
  'Tenente-Coronel': 2,
  Major: 3,
  Capitão: 4,
  'Primeiro-Tenente': 5,
  'Segundo-Tenente': 6,
  Aspirante: 7,
  'Sub-Tenente': 8,
  'Primeiro-Sargento': 9,
  'Segundo-Sargento': 10,
  'Terceiro-Sargento': 11,
  Cabo: 12,
  Soldado: 13,
};

export class Rank {
  private constructor(private readonly name: RankName) {}

  static from(name: RankName): Rank {
    return new Rank(name);
  }

  get order(): number {
    return RANK_ORDER[this.name];
  }

  toString(): RankName {
    return this.name;
  }

  isOfficer(): boolean {
    return RANK_ORDER[this.name] <= 7;
  }

  isNonCommissioned(): boolean {
    return !this.isOfficer();
  }
}
