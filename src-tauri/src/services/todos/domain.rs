use chrono::{Duration, Local, NaiveDate};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

use crate::services::notes::AppError;

pub const TODO_SCHEMA_VERSION: u32 = 1;

fn default_schema_version() -> u32 {
    TODO_SCHEMA_VERSION
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TodoFile {
    #[serde(default = "default_schema_version")]
    pub schema_version: u32,
    #[serde(default)]
    pub daily: Vec<DailyTodo>,
    #[serde(default)]
    pub daily_completions: Vec<DailyCompletion>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub daily_misses: Vec<DailyMiss>,
    #[serde(default)]
    pub temporary: Vec<TemporaryTodo>,
    #[serde(default)]
    pub journals: BTreeMap<NaiveDate, String>,
}

impl Default for TodoFile {
    fn default() -> Self {
        Self {
            schema_version: TODO_SCHEMA_VERSION,
            daily: Vec::new(),
            daily_completions: Vec::new(),
            daily_misses: Vec::new(),
            temporary: Vec::new(),
            journals: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum TodoKind {
    Daily,
    Temporary,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TitleRevision {
    pub effective_date: NaiveDate,
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DailyTodo {
    pub id: String,
    pub title: String,
    pub start_date: NaiveDate,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stopped_date: Option<NaiveDate>,
    #[serde(default)]
    pub title_history: Vec<TitleRevision>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DailyCompletion {
    pub todo_id: String,
    pub date: NaiveDate,
    pub title_snapshot: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DailyMiss {
    pub todo_id: String,
    pub date: NaiveDate,
    pub title_snapshot: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum TemporaryStatus {
    Pending,
    Completed,
    Cancelled,
    Missed,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TemporaryTodo {
    pub id: String,
    pub title: String,
    pub created_date: NaiveDate,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub completed_date: Option<NaiveDate>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cancelled_date: Option<NaiveDate>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub missed_dates: Vec<NaiveDate>,
    #[serde(default)]
    pub title_history: Vec<TitleRevision>,
}

impl TemporaryTodo {
    pub fn end_date(&self) -> Option<NaiveDate> {
        self.completed_date.or(self.cancelled_date)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DailyDayItem {
    pub todo: DailyTodo,
    pub title: String,
    pub completed: bool,
    pub missed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TemporaryDayItem {
    pub todo: TemporaryTodo,
    pub title: String,
    pub status: TemporaryStatus,
    pub rolled_days: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DayView {
    pub date: NaiveDate,
    pub daily: Vec<DailyDayItem>,
    pub temporary: Vec<TemporaryDayItem>,
    pub journal: String,
    pub completed_count: usize,
    pub total_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HeatmapDay {
    pub date: NaiveDate,
    pub completed_daily: usize,
    pub completed_temporary: usize,
    pub incomplete_daily: usize,
    pub incomplete_temporary: usize,
    pub missed_daily: usize,
    pub missed_temporary: usize,
    pub cancelled_temporary: usize,
    pub has_journal: bool,
    pub completed_count: usize,
    pub level: u8,
}

pub fn local_today() -> NaiveDate {
    Local::now().date_naive()
}

pub fn parse_date_key(value: &str) -> Result<NaiveDate, AppError> {
    let parsed = NaiveDate::parse_from_str(value, "%Y-%m-%d")
        .map_err(|_| todo_error("invalidDate", format!("Invalid local date key: {value}")))?;
    if parsed.format("%Y-%m-%d").to_string() != value {
        return Err(todo_error(
            "invalidDate",
            format!("Date key must use YYYY-MM-DD: {value}"),
        ));
    }
    Ok(parsed)
}

pub fn date_key(date: NaiveDate) -> String {
    date.format("%Y-%m-%d").to_string()
}

pub fn assert_writable_today(date: NaiveDate, today: NaiveDate) -> Result<(), AppError> {
    if date != today {
        return Err(todo_error(
            "readOnlyDate",
            "Past and future dates are read-only; only today can be changed",
        ));
    }
    Ok(())
}

pub fn daily_is_active(todo: &DailyTodo, date: NaiveDate) -> bool {
    date >= todo.start_date && todo.stopped_date.is_none_or(|stopped| date < stopped)
}

pub fn temporary_exists_on(todo: &TemporaryTodo, date: NaiveDate) -> bool {
    date >= todo.created_date && todo.end_date().is_none_or(|end| date <= end)
}

pub fn title_on_date<'a>(
    current_title: &'a str,
    revisions: &'a [TitleRevision],
    date: NaiveDate,
) -> &'a str {
    revisions
        .iter()
        .rfind(|revision| revision.effective_date <= date)
        .map(|revision| revision.title.as_str())
        .unwrap_or(current_title)
}

pub fn record_title_revision(revisions: &mut Vec<TitleRevision>, title: String, date: NaiveDate) {
    if let Some(last) = revisions.last_mut() {
        if last.effective_date == date {
            last.title = title;
            return;
        }
    }
    revisions.push(TitleRevision {
        effective_date: date,
        title,
    });
}

pub fn temporary_status_on(todo: &TemporaryTodo, date: NaiveDate) -> Option<TemporaryStatus> {
    if !temporary_exists_on(todo, date) {
        return None;
    }
    if todo.completed_date == Some(date) {
        Some(TemporaryStatus::Completed)
    } else if todo.cancelled_date == Some(date) {
        Some(TemporaryStatus::Cancelled)
    } else if todo.missed_dates.contains(&date) {
        Some(TemporaryStatus::Missed)
    } else {
        Some(TemporaryStatus::Pending)
    }
}

pub fn heatmap_level(completed_count: usize) -> u8 {
    match completed_count {
        0 => 0,
        1 => 1,
        2..=3 => 2,
        4..=6 => 3,
        _ => 4,
    }
}

pub fn day_view(file: &TodoFile, date: NaiveDate) -> DayView {
    let daily = file
        .daily
        .iter()
        .filter(|todo| daily_is_active(todo, date))
        .map(|todo| {
            let completed = file
                .daily_completions
                .iter()
                .any(|completion| completion.todo_id == todo.id && completion.date == date);
            let missed = !completed
                && file
                    .daily_misses
                    .iter()
                    .any(|miss| miss.todo_id == todo.id && miss.date == date);
            DailyDayItem {
                todo: todo.clone(),
                title: title_on_date(&todo.title, &todo.title_history, date).to_string(),
                completed,
                missed,
            }
        })
        .collect::<Vec<_>>();

    let temporary = file
        .temporary
        .iter()
        .filter_map(|todo| {
            let status = temporary_status_on(todo, date)?;
            Some(TemporaryDayItem {
                todo: todo.clone(),
                title: title_on_date(&todo.title, &todo.title_history, date).to_string(),
                status,
                rolled_days: (date - todo.created_date).num_days().max(0),
            })
        })
        .collect::<Vec<_>>();

    let completed_count = daily.iter().filter(|item| item.completed).count()
        + temporary
            .iter()
            .filter(|item| item.status == TemporaryStatus::Completed)
            .count();
    let total_count = daily.len()
        + temporary
            .iter()
            .filter(|item| item.status != TemporaryStatus::Cancelled)
            .count();

    DayView {
        date,
        daily,
        temporary,
        journal: file.journals.get(&date).cloned().unwrap_or_default(),
        completed_count,
        total_count,
    }
}

pub fn heatmap_day(file: &TodoFile, date: NaiveDate) -> HeatmapDay {
    let mut completed_daily = 0;
    let mut incomplete_daily = 0;
    let mut missed_daily = 0;
    for todo in &file.daily {
        if !daily_is_active(todo, date) {
            continue;
        }
        if file
            .daily_completions
            .iter()
            .any(|completion| completion.todo_id == todo.id && completion.date == date)
        {
            completed_daily += 1;
        } else if file
            .daily_misses
            .iter()
            .any(|miss| miss.todo_id == todo.id && miss.date == date)
        {
            missed_daily += 1;
        } else {
            incomplete_daily += 1;
        }
    }

    let mut completed_temporary = 0;
    let mut incomplete_temporary = 0;
    let mut missed_temporary = 0;
    let mut cancelled_temporary = 0;
    for todo in &file.temporary {
        match temporary_status_on(todo, date) {
            Some(TemporaryStatus::Completed) => completed_temporary += 1,
            Some(TemporaryStatus::Cancelled) => cancelled_temporary += 1,
            Some(TemporaryStatus::Missed) => missed_temporary += 1,
            Some(TemporaryStatus::Pending) => incomplete_temporary += 1,
            None => {}
        }
    }

    let completed_count = completed_daily + completed_temporary;
    HeatmapDay {
        date,
        completed_daily,
        completed_temporary,
        incomplete_daily,
        incomplete_temporary,
        missed_daily,
        missed_temporary,
        cancelled_temporary,
        has_journal: file.journals.contains_key(&date),
        completed_count,
        level: heatmap_level(completed_count),
    }
}

pub fn heatmap_range(file: &TodoFile, from: NaiveDate, through: NaiveDate) -> Vec<HeatmapDay> {
    let mut days = Vec::new();
    let mut date = from;
    while date <= through {
        days.push(heatmap_day(file, date));
        date += Duration::days(1);
    }
    days
}

pub fn validate_file(file: &TodoFile) -> Result<(), AppError> {
    if file.schema_version != TODO_SCHEMA_VERSION {
        return Err(todo_error(
            "unsupportedTodoSchema",
            format!(
                "Unsupported todos.json schema version {}; expected {}",
                file.schema_version, TODO_SCHEMA_VERSION
            ),
        ));
    }

    let mut ids = BTreeSet::new();
    for todo in &file.daily {
        if !ids.insert(&todo.id) {
            return Err(todo_error(
                "invalidTodoData",
                format!("Duplicate daily todo id: {}", todo.id),
            ));
        }
        if todo.title.trim().is_empty() {
            return Err(todo_error(
                "invalidTodoData",
                "Daily todo title cannot be empty",
            ));
        }
        if todo
            .stopped_date
            .is_some_and(|stopped| stopped < todo.start_date)
        {
            return Err(todo_error(
                "invalidTodoData",
                "Daily todo stoppedDate cannot precede startDate",
            ));
        }
    }

    let mut completion_keys = BTreeSet::new();
    for completion in &file.daily_completions {
        let todo = file
            .daily
            .iter()
            .find(|todo| todo.id == completion.todo_id)
            .ok_or_else(|| {
                todo_error(
                    "invalidTodoData",
                    format!("Completion references unknown todo: {}", completion.todo_id),
                )
            })?;
        if !daily_is_active(todo, completion.date) {
            return Err(todo_error(
                "invalidTodoData",
                "Daily completion date is outside the todo active range",
            ));
        }
        if !completion_keys.insert((completion.todo_id.clone(), completion.date)) {
            return Err(todo_error(
                "invalidTodoData",
                "Duplicate daily completion for todo and date",
            ));
        }
    }

    let mut miss_keys = BTreeSet::new();
    for miss in &file.daily_misses {
        let todo = file
            .daily
            .iter()
            .find(|todo| todo.id == miss.todo_id)
            .ok_or_else(|| {
                todo_error(
                    "invalidTodoData",
                    format!("Miss references unknown todo: {}", miss.todo_id),
                )
            })?;
        if !daily_is_active(todo, miss.date) {
            return Err(todo_error(
                "invalidTodoData",
                "Daily miss date is outside the todo active range",
            ));
        }
        if miss.title_snapshot.trim().is_empty() {
            return Err(todo_error(
                "invalidTodoData",
                "Daily miss title snapshot cannot be empty",
            ));
        }
        if !miss_keys.insert((miss.todo_id.clone(), miss.date)) {
            return Err(todo_error(
                "invalidTodoData",
                "Duplicate daily miss for todo and date",
            ));
        }
        if completion_keys.contains(&(miss.todo_id.clone(), miss.date)) {
            return Err(todo_error(
                "invalidTodoData",
                "Daily todo cannot be both completed and missed on the same date",
            ));
        }
    }

    let mut temporary_ids = BTreeSet::new();
    for todo in &file.temporary {
        if !temporary_ids.insert(&todo.id) {
            return Err(todo_error(
                "invalidTodoData",
                format!("Duplicate temporary todo id: {}", todo.id),
            ));
        }
        if todo.title.trim().is_empty() {
            return Err(todo_error(
                "invalidTodoData",
                "Temporary todo title cannot be empty",
            ));
        }
        if todo.completed_date.is_some() && todo.cancelled_date.is_some() {
            return Err(todo_error(
                "invalidTodoData",
                "Temporary todo cannot be both completed and cancelled",
            ));
        }
        if todo.end_date().is_some_and(|end| end < todo.created_date) {
            return Err(todo_error(
                "invalidTodoData",
                "Temporary todo end date cannot precede createdDate",
            ));
        }
        let mut missed_dates = BTreeSet::new();
        for missed_date in &todo.missed_dates {
            if !missed_dates.insert(*missed_date) {
                return Err(todo_error(
                    "invalidTodoData",
                    "Duplicate temporary todo missed date",
                ));
            }
            if *missed_date < todo.created_date
                || todo.end_date().is_some_and(|end| *missed_date > end)
            {
                return Err(todo_error(
                    "invalidTodoData",
                    "Temporary todo missed date is outside its active range",
                ));
            }
            if todo.completed_date == Some(*missed_date)
                || todo.cancelled_date == Some(*missed_date)
            {
                return Err(todo_error(
                    "invalidTodoData",
                    "Temporary todo cannot be completed, cancelled, and missed on the same date",
                ));
            }
        }
    }

    Ok(())
}

pub(crate) fn todo_error(code: impl Into<String>, message: impl Into<String>) -> AppError {
    AppError {
        code: code.into(),
        message: message.into(),
        details: BTreeMap::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn date(value: &str) -> NaiveDate {
        parse_date_key(value).unwrap()
    }

    fn daily(id: &str, start: &str, stopped: Option<&str>) -> DailyTodo {
        DailyTodo {
            id: id.into(),
            title: format!("Daily {id}"),
            start_date: date(start),
            stopped_date: stopped.map(date),
            title_history: vec![TitleRevision {
                effective_date: date(start),
                title: format!("Daily {id}"),
            }],
        }
    }

    fn temporary(
        id: &str,
        created: &str,
        completed: Option<&str>,
        cancelled: Option<&str>,
    ) -> TemporaryTodo {
        TemporaryTodo {
            id: id.into(),
            title: format!("Temporary {id}"),
            created_date: date(created),
            completed_date: completed.map(date),
            cancelled_date: cancelled.map(date),
            missed_dates: Vec::new(),
            title_history: vec![TitleRevision {
                effective_date: date(created),
                title: format!("Temporary {id}"),
            }],
        }
    }

    #[test]
    fn parses_strict_local_date_keys_and_rejects_invalid_dates() {
        assert_eq!(date_key(date("2024-02-29")), "2024-02-29");
        assert_eq!(date("2024-01-31") + Duration::days(1), date("2024-02-01"));
        assert_eq!(date("2024-12-31") + Duration::days(1), date("2025-01-01"));
        assert!(parse_date_key("2023-02-29").is_err());
        assert!(parse_date_key("2024-2-01").is_err());
        assert!(parse_date_key("2024-02-01T00:00:00Z").is_err());
    }

    #[test]
    fn daily_active_range_is_half_open_and_preserves_history() {
        let todo = daily("d1", "2024-01-01", Some("2024-01-04"));
        assert!(daily_is_active(&todo, date("2024-01-01")));
        assert!(daily_is_active(&todo, date("2024-01-03")));
        assert!(!daily_is_active(&todo, date("2024-01-04")));
        assert!(!daily_is_active(&todo, date("2023-12-31")));
    }

    #[test]
    fn daily_completion_is_independent_per_date() {
        let todo = daily("d1", "2024-01-01", None);
        let mut file = TodoFile::default();
        file.daily.push(todo);
        file.daily_completions.push(DailyCompletion {
            todo_id: "d1".into(),
            date: date("2024-01-01"),
            title_snapshot: "Daily d1".into(),
        });

        assert!(day_view(&file, date("2024-01-01")).daily[0].completed);
        assert!(!day_view(&file, date("2024-01-02")).daily[0].completed);
    }

    #[test]
    fn title_revisions_preserve_historical_titles() {
        let mut revisions = vec![TitleRevision {
            effective_date: date("2024-01-01"),
            title: "Old title".into(),
        }];
        record_title_revision(&mut revisions, "New title".into(), date("2024-01-03"));
        record_title_revision(&mut revisions, "Newest title".into(), date("2024-01-03"));

        assert_eq!(
            title_on_date("Newest title", &revisions, date("2024-01-02")),
            "Old title"
        );
        assert_eq!(
            title_on_date("Newest title", &revisions, date("2024-01-03")),
            "Newest title"
        );
    }

    #[test]
    fn temporary_projection_covers_rollover_completion_and_cancellation() {
        let completed = temporary("t1", "2024-01-01", Some("2024-01-04"), None);
        let cancelled = temporary("t2", "2024-01-02", None, Some("2024-01-03"));
        let pending = temporary("t3", "2024-01-05", None, None);

        assert_eq!(
            temporary_status_on(&completed, date("2024-01-01")),
            Some(TemporaryStatus::Pending)
        );
        assert_eq!(
            temporary_status_on(&completed, date("2024-01-03")),
            Some(TemporaryStatus::Pending)
        );
        assert_eq!(
            temporary_status_on(&completed, date("2024-01-04")),
            Some(TemporaryStatus::Completed)
        );
        assert_eq!(temporary_status_on(&completed, date("2024-01-05")), None);

        assert_eq!(
            temporary_status_on(&cancelled, date("2024-01-02")),
            Some(TemporaryStatus::Pending)
        );
        assert_eq!(
            temporary_status_on(&cancelled, date("2024-01-03")),
            Some(TemporaryStatus::Cancelled)
        );
        assert_eq!(temporary_status_on(&cancelled, date("2024-01-04")), None);
        assert_eq!(
            temporary_status_on(&pending, date("2024-01-05")),
            Some(TemporaryStatus::Pending)
        );
    }

    #[test]
    fn legacy_todo_files_default_new_missed_fields() {
        let file: TodoFile = serde_json::from_str(
            r#"{
                "schemaVersion": 1,
                "daily": [],
                "dailyCompletions": [],
                "temporary": [{
                    "id": "t1",
                    "title": "Legacy",
                    "createdDate": "2024-01-01",
                    "titleHistory": []
                }],
                "journals": {}
            }"#,
        )
        .unwrap();

        assert!(file.daily_misses.is_empty());
        assert!(file.temporary[0].missed_dates.is_empty());
        assert_eq!(file.schema_version, 1);
        assert_eq!(
            temporary_status_on(&file.temporary[0], date("2024-01-02")),
            Some(TemporaryStatus::Pending)
        );
    }

    #[test]
    fn daily_miss_is_date_scoped_and_resets_the_next_day() {
        let mut file = TodoFile {
            daily: vec![daily("d1", "2024-01-01", None)],
            daily_misses: vec![DailyMiss {
                todo_id: "d1".into(),
                date: date("2024-01-02"),
                title_snapshot: "Daily d1".into(),
            }],
            ..TodoFile::default()
        };

        let missed = day_view(&file, date("2024-01-02"));
        assert!(!missed.daily[0].completed);
        assert!(missed.daily[0].missed);
        assert_eq!(missed.completed_count, 0);
        assert_eq!(missed.total_count, 1);

        let next = day_view(&file, date("2024-01-03"));
        assert!(!next.daily[0].completed);
        assert!(!next.daily[0].missed);

        let heatmap = heatmap_day(&file, date("2024-01-02"));
        assert_eq!(heatmap.missed_daily, 1);
        assert_eq!(heatmap.incomplete_daily, 0);
        assert_eq!(heatmap.completed_count, 0);

        file.daily_completions.push(DailyCompletion {
            todo_id: "d1".into(),
            date: date("2024-01-02"),
            title_snapshot: "Daily d1".into(),
        });
        assert!(validate_file(&file).is_err());
    }

    #[test]
    fn temporary_miss_rolls_over_but_cancellation_terminates() {
        let mut missed = temporary("t1", "2024-01-01", None, None);
        missed.missed_dates = vec![date("2024-01-02")];
        let cancelled = temporary("t2", "2024-01-01", None, Some("2024-01-02"));

        assert_eq!(
            temporary_status_on(&missed, date("2024-01-02")),
            Some(TemporaryStatus::Missed)
        );
        assert_eq!(
            temporary_status_on(&missed, date("2024-01-03")),
            Some(TemporaryStatus::Pending)
        );
        assert_eq!(
            temporary_status_on(&cancelled, date("2024-01-02")),
            Some(TemporaryStatus::Cancelled)
        );
        assert_eq!(temporary_status_on(&cancelled, date("2024-01-03")), None);

        let file = TodoFile {
            temporary: vec![missed, cancelled],
            ..TodoFile::default()
        };
        let day = day_view(&file, date("2024-01-02"));
        assert_eq!(day.completed_count, 0);
        assert_eq!(day.total_count, 1);
        let heatmap = heatmap_day(&file, date("2024-01-02"));
        assert_eq!(heatmap.missed_temporary, 1);
        assert_eq!(heatmap.cancelled_temporary, 1);
        assert_eq!(heatmap.incomplete_temporary, 0);

        let mut conflicting = file.clone();
        conflicting.temporary[0].completed_date = Some(date("2024-01-02"));
        assert!(validate_file(&conflicting).is_err());
    }

    #[test]
    fn temporary_rollover_days_are_local_calendar_days() {
        let todo = temporary("t1", "2024-02-28", Some("2024-03-02"), None);
        let item = day_view(
            &TodoFile {
                temporary: vec![todo],
                ..TodoFile::default()
            },
            date("2024-03-01"),
        )
        .temporary
        .remove(0);
        assert_eq!(item.rolled_days, 2);
        assert_eq!(item.status, TemporaryStatus::Pending);
    }

    #[test]
    fn heatmap_counts_and_levels_are_monotonic() {
        assert_eq!(heatmap_level(0), 0);
        assert_eq!(heatmap_level(1), 1);
        assert_eq!(heatmap_level(2), 2);
        assert_eq!(heatmap_level(3), 2);
        assert_eq!(heatmap_level(4), 3);
        assert_eq!(heatmap_level(6), 3);
        assert_eq!(heatmap_level(7), 4);
        assert_eq!(heatmap_level(100), 4);

        let file = TodoFile {
            daily: vec![
                daily("d1", "2024-01-01", None),
                daily("d2", "2024-01-01", None),
            ],
            daily_completions: vec![DailyCompletion {
                todo_id: "d1".into(),
                date: date("2024-01-02"),
                title_snapshot: "Daily d1".into(),
            }],
            temporary: vec![
                temporary("t1", "2024-01-01", Some("2024-01-02"), None),
                temporary("t2", "2024-01-01", None, Some("2024-01-02")),
                temporary("t3", "2024-01-01", None, None),
            ],
            journals: BTreeMap::from([(date("2024-01-02"), "note".into())]),
            ..TodoFile::default()
        };
        let day = heatmap_day(&file, date("2024-01-02"));
        assert_eq!(day.completed_daily, 1);
        assert_eq!(day.completed_temporary, 1);
        assert_eq!(day.incomplete_daily, 1);
        assert_eq!(day.incomplete_temporary, 1);
        assert_eq!(day.cancelled_temporary, 1);
        assert_eq!(day.completed_count, 2);
        assert_eq!(day.level, 2);
        assert!(day.has_journal);
    }

    #[test]
    fn read_only_guard_rejects_past_and_future_dates() {
        let today = date("2024-03-01");
        assert!(assert_writable_today(today, today).is_ok());
        assert!(assert_writable_today(date("2024-02-29"), today).is_err());
        assert!(assert_writable_today(date("2024-03-02"), today).is_err());
    }

    #[test]
    fn validates_schema_and_invariants() {
        let file = TodoFile {
            schema_version: 99,
            ..TodoFile::default()
        };
        assert!(validate_file(&file).is_err());

        let mut file = TodoFile {
            daily: vec![daily("d1", "2024-01-02", Some("2024-01-01"))],
            ..TodoFile::default()
        };
        assert!(validate_file(&file).is_err());

        file.daily[0].stopped_date = None;
        file.daily_completions.push(DailyCompletion {
            todo_id: "d1".into(),
            date: date("2024-01-01"),
            title_snapshot: "Daily d1".into(),
        });
        assert!(validate_file(&file).is_err());
    }
}
