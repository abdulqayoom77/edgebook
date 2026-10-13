export interface DailyJournalEntry {
  id: string;
  date: string; // ISO date
  marketConditions: string;
  bias: string;
  saw: string;
  didWell: string;
  didPoorly: string;
  emotionalState: string;
  followedRules: "Yes" | "No" | "Partial" | null;
  lessons: string;
  createdAt: string;
  updatedAt: string;
}