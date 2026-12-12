export type CompanyRole = 'developer' | 'publisher' | 'porting' | 'supporting';

export type MatchReason =
  | { kind: 'exactTitle' }
  | { kind: 'titleMatch' }
  | { kind: 'altTitle' }
  | { kind: 'keywordMatch' }
  | { kind: 'summaryMatch' }
  | { kind: 'platform'; name: string }
  | { kind: 'genre'; name: string }
  | { kind: 'theme'; name: string }
  | { kind: 'gameMode'; name: string }
  | { kind: 'perspective'; name: string }
  | { kind: 'company'; name: string; role: CompanyRole }
  | { kind: 'year'; year: number }
  | { kind: 'ageRating' };
