export type LocalDateKey = string;

export interface TitleRevision {
  effectiveDate: LocalDateKey;
  title: string;
}

export interface DailyTodo {
  id: string;
  title: string;
  startDate: LocalDateKey;
  stoppedDate?: LocalDateKey;
  titleHistory: TitleRevision[];
}

export interface DailyCompletion {
  todoId: string;
  date: LocalDateKey;
  titleSnapshot: string;
}

export interface DailyMiss {
  todoId: string;
  date: LocalDateKey;
  titleSnapshot: string;
}

export type TemporaryStatus = "pending" | "completed" | "cancelled" | "missed";

export interface TemporaryTodo {
  id: string;
  title: string;
  createdDate: LocalDateKey;
  completedDate?: LocalDateKey;
  cancelledDate?: LocalDateKey;
  missedDates?: LocalDateKey[];
  titleHistory: TitleRevision[];
}

export interface DailyDayItem {
  todo: DailyTodo;
  title: string;
  completed: boolean;
  missed: boolean;
}

export interface TemporaryDayItem {
  todo: TemporaryTodo;
  title: string;
  status: TemporaryStatus;
  rolledDays: number;
}

export interface DayView {
  date: LocalDateKey;
  daily: DailyDayItem[];
  temporary: TemporaryDayItem[];
  journal: string;
  completedCount: number;
  totalCount: number;
}

export interface HeatmapDay {
  date: LocalDateKey;
  completedDaily: number;
  completedTemporary: number;
  incompleteDaily: number;
  incompleteTemporary: number;
  missedDaily: number;
  missedTemporary: number;
  cancelledTemporary: number;
  hasJournal: boolean;
  completedCount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export type TodoKind = "daily" | "temporary";
