mod domain;

pub use domain::{
    assert_writable_today, date_key, day_view, heatmap_day, heatmap_level, heatmap_range,
    local_today, parse_date_key, temporary_status_on, validate_file, DailyCompletion, DailyDayItem,
    DailyMiss, DailyTodo, DayView, HeatmapDay, TemporaryDayItem, TemporaryStatus, TemporaryTodo,
    TitleRevision, TodoFile, TodoKind,
};

use crate::json_io::write_json_atomic;
use chrono::{Local, NaiveDate};
use std::{
    collections::BTreeSet,
    fs,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard},
};
use uuid::Uuid;

use crate::services::notes::AppError;

pub(crate) static TODO_FILE_LOCK: Mutex<()> = Mutex::new(());

pub(crate) fn lock_todo_file() -> MutexGuard<'static, ()> {
    TODO_FILE_LOCK
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

#[derive(Debug, Clone)]
pub struct TodoStore {
    data_dir: PathBuf,
}

impl TodoStore {
    pub fn new(data_dir: PathBuf) -> Self {
        Self { data_dir }
    }

    pub fn from_data_dir(data_dir: &Path) -> Self {
        Self::new(data_dir.to_path_buf())
    }

    fn path(&self) -> PathBuf {
        self.data_dir.join("todos.json")
    }

    pub fn load(&self) -> Result<TodoFile, AppError> {
        let path = self.path();
        if !path.exists() {
            return Ok(TodoFile::default());
        }
        let content = fs::read_to_string(&path)?;
        let parsed = serde_json::from_str::<TodoFile>(&content)
            .map_err(|error| {
                domain::todo_error(
                    "todosCorrupt",
                    format!("Failed to parse todos.json: {error}"),
                )
            })
            .and_then(|file| {
                domain::validate_file(&file)?;
                Ok(file)
            });
        match parsed {
            Ok(file) => Ok(file),
            Err(error) => {
                let stamp = Local::now().format("%Y%m%d-%H%M%S-%3f");
                let backup = self.data_dir.join(format!("todos.corrupt-{stamp}.json"));
                let _ = fs::copy(&path, &backup);
                Err(domain::todo_error(
                    "todosCorrupt",
                    format!(
                        "{} A backup was attempted at {}",
                        error.message,
                        backup.display()
                    ),
                ))
            }
        }
    }

    pub fn save(&self, file: &TodoFile) -> Result<(), AppError> {
        validate_file(file)?;
        write_json_atomic(&self.path(), file)
    }

    pub fn update<T>(
        &self,
        action: impl FnOnce(&mut TodoFile) -> Result<T, AppError>,
    ) -> Result<T, AppError> {
        let mut file = self.load()?;
        let result = action(&mut file)?;
        self.save(&file)?;
        Ok(result)
    }

    pub fn get_day(&self, date: NaiveDate) -> Result<DayView, AppError> {
        Ok(day_view(&self.load()?, date))
    }

    pub fn get_heatmap(
        &self,
        from: NaiveDate,
        through: NaiveDate,
    ) -> Result<Vec<HeatmapDay>, AppError> {
        if through < from {
            return Err(domain::todo_error(
                "invalidDateRange",
                "Heatmap end date cannot precede start date",
            ));
        }
        Ok(heatmap_range(&self.load()?, from, through))
    }

    pub fn create_daily(&self, title: String, today: NaiveDate) -> Result<DailyTodo, AppError> {
        let title = normalize_title(title)?;
        self.update(|file| {
            let todo = DailyTodo {
                id: Uuid::new_v4().to_string(),
                title: title.clone(),
                start_date: today,
                stopped_date: None,
                title_history: vec![TitleRevision {
                    effective_date: today,
                    title: title.clone(),
                }],
            };
            file.daily.push(todo.clone());
            Ok(todo)
        })
    }

    pub fn update_daily(
        &self,
        id: &str,
        title: String,
        today: NaiveDate,
    ) -> Result<DailyTodo, AppError> {
        let title = normalize_title(title)?;
        self.update(|file| {
            let todo = file
                .daily
                .iter_mut()
                .find(|todo| todo.id == id && domain::daily_is_active(todo, today))
                .ok_or_else(|| todo_not_found(id))?;
            todo.title = title.clone();
            domain::record_title_revision(&mut todo.title_history, title, today);
            if let Some(completion) = file
                .daily_completions
                .iter_mut()
                .find(|completion| completion.todo_id == id && completion.date == today)
            {
                completion.title_snapshot = todo
                    .title_history
                    .last()
                    .map(|revision| revision.title.clone())
                    .unwrap_or_else(|| todo.title.clone());
            }
            if let Some(miss) = file
                .daily_misses
                .iter_mut()
                .find(|miss| miss.todo_id == id && miss.date == today)
            {
                miss.title_snapshot = todo
                    .title_history
                    .last()
                    .map(|revision| revision.title.clone())
                    .unwrap_or_else(|| todo.title.clone());
            }
            Ok(todo.clone())
        })
    }

    pub fn stop_daily(&self, id: &str, today: NaiveDate) -> Result<(), AppError> {
        self.update(|file| {
            let Some(index) = file
                .daily
                .iter()
                .position(|todo| todo.id == id && domain::daily_is_active(todo, today))
            else {
                return Err(todo_not_found(id));
            };
            if file.daily[index].start_date == today {
                file.daily.remove(index);
                file.daily_completions
                    .retain(|completion| completion.todo_id != id);
                file.daily_misses.retain(|miss| miss.todo_id != id);
            } else {
                file.daily[index].stopped_date = Some(today);
                file.daily_completions
                    .retain(|completion| !(completion.todo_id == id && completion.date == today));
                file.daily_misses
                    .retain(|miss| !(miss.todo_id == id && miss.date == today));
            }
            Ok(())
        })
    }

    pub fn set_daily_completed(
        &self,
        id: &str,
        date: NaiveDate,
        completed: bool,
        today: NaiveDate,
    ) -> Result<(), AppError> {
        domain::assert_writable_today(date, today)?;
        self.update(|file| {
            let todo = file
                .daily
                .iter()
                .find(|todo| todo.id == id && domain::daily_is_active(todo, date))
                .ok_or_else(|| todo_not_found(id))?;
            let title = domain::title_on_date(&todo.title, &todo.title_history, date).to_string();
            file.daily_completions
                .retain(|completion| !(completion.todo_id == id && completion.date == date));
            file.daily_misses
                .retain(|miss| !(miss.todo_id == id && miss.date == date));
            if completed {
                file.daily_completions.push(DailyCompletion {
                    todo_id: id.to_string(),
                    date,
                    title_snapshot: title,
                });
            }
            Ok(())
        })
    }

    pub fn set_daily_missed(
        &self,
        id: &str,
        date: NaiveDate,
        missed: bool,
        today: NaiveDate,
    ) -> Result<(), AppError> {
        domain::assert_writable_today(date, today)?;
        self.update(|file| {
            let todo = file
                .daily
                .iter()
                .find(|todo| todo.id == id && domain::daily_is_active(todo, date))
                .ok_or_else(|| todo_not_found(id))?;
            let title = domain::title_on_date(&todo.title, &todo.title_history, date).to_string();
            file.daily_completions
                .retain(|completion| !(completion.todo_id == id && completion.date == date));
            file.daily_misses
                .retain(|miss| !(miss.todo_id == id && miss.date == date));
            if missed {
                file.daily_misses.push(DailyMiss {
                    todo_id: id.to_string(),
                    date,
                    title_snapshot: title,
                });
            }
            Ok(())
        })
    }

    pub fn create_temporary(
        &self,
        title: String,
        today: NaiveDate,
    ) -> Result<TemporaryTodo, AppError> {
        let title = normalize_title(title)?;
        self.update(|file| {
            let todo = TemporaryTodo {
                id: Uuid::new_v4().to_string(),
                title: title.clone(),
                created_date: today,
                completed_date: None,
                cancelled_date: None,
                missed_dates: Vec::new(),
                title_history: vec![TitleRevision {
                    effective_date: today,
                    title: title.clone(),
                }],
            };
            file.temporary.insert(0, todo.clone());
            Ok(todo)
        })
    }

    pub fn update_temporary(
        &self,
        id: &str,
        title: String,
        today: NaiveDate,
    ) -> Result<TemporaryTodo, AppError> {
        let title = normalize_title(title)?;
        self.update(|file| {
            let todo = file
                .temporary
                .iter_mut()
                .find(|todo| todo.id == id && domain::temporary_exists_on(todo, today))
                .ok_or_else(|| todo_not_found(id))?;
            todo.title = title.clone();
            domain::record_title_revision(&mut todo.title_history, title, today);
            Ok(todo.clone())
        })
    }

    pub fn set_temporary_status(
        &self,
        id: &str,
        status: TemporaryStatus,
        today: NaiveDate,
    ) -> Result<(), AppError> {
        self.update(|file| {
            let todo = file
                .temporary
                .iter_mut()
                .find(|todo| todo.id == id && domain::temporary_exists_on(todo, today))
                .ok_or_else(|| todo_not_found(id))?;
            if status == TemporaryStatus::Pending && todo.end_date().is_some_and(|end| end < today)
            {
                return Err(todo_not_found(id));
            }
            todo.completed_date = None;
            todo.cancelled_date = None;
            todo.missed_dates
                .retain(|missed_date| *missed_date != today);
            match status {
                TemporaryStatus::Pending => {}
                TemporaryStatus::Completed => todo.completed_date = Some(today),
                TemporaryStatus::Cancelled => todo.cancelled_date = Some(today),
                TemporaryStatus::Missed => {
                    todo.missed_dates.push(today);
                    todo.missed_dates.sort_unstable();
                }
            }
            Ok(())
        })
    }

    pub fn reorder(&self, kind: TodoKind, ids: Vec<String>) -> Result<(), AppError> {
        self.update(|file| match kind {
            TodoKind::Daily => reorder_slots(&mut file.daily, &ids, |todo| todo.id.as_str()),
            TodoKind::Temporary => {
                reorder_slots(&mut file.temporary, &ids, |todo| todo.id.as_str())
            }
        })
    }

    pub fn delete_temporary(&self, id: &str, today: NaiveDate) -> Result<(), AppError> {
        self.update(|file| {
            let index = file
                .temporary
                .iter()
                .position(|todo| {
                    todo.id == id && todo.created_date == today && todo.end_date().is_none()
                })
                .ok_or_else(|| {
                    domain::todo_error(
                        "temporaryNotDeletable",
                        "Only a temporary todo created today and still active can be deleted",
                    )
                })?;
            file.temporary.remove(index);
            Ok(())
        })
    }

    pub fn set_journal(
        &self,
        date: NaiveDate,
        markdown: String,
        today: NaiveDate,
    ) -> Result<(), AppError> {
        domain::assert_writable_today(date, today)?;
        self.update(|file| {
            if markdown.is_empty() {
                file.journals.remove(&date);
            } else {
                file.journals.insert(date, markdown);
            }
            Ok(())
        })
    }

    pub fn delete_journal(&self, date: NaiveDate, today: NaiveDate) -> Result<(), AppError> {
        domain::assert_writable_today(date, today)?;
        self.update(|file| {
            file.journals.remove(&date);
            Ok(())
        })
    }
}

fn reorder_slots<T: Clone>(
    items: &mut [T],
    ids: &[String],
    id_of: impl Fn(&T) -> &str,
) -> Result<(), AppError> {
    let mut seen = BTreeSet::new();
    for id in ids {
        if !seen.insert(id.clone()) {
            return Err(domain::todo_error(
                "invalidTodoOrder",
                format!("Duplicate todo id in order: {id}"),
            ));
        }
    }

    let mut ordered = Vec::with_capacity(ids.len());
    for id in ids {
        let item = items
            .iter()
            .find(|item| id_of(item) == id.as_str())
            .cloned()
            .ok_or_else(|| {
                domain::todo_error(
                    "invalidTodoOrder",
                    format!("Unknown todo id in order: {id}"),
                )
            })?;
        ordered.push(item);
    }

    let mut slots = items
        .iter()
        .enumerate()
        .filter_map(|(index, item)| seen.contains(id_of(item)).then_some(index))
        .collect::<Vec<_>>();
    slots.sort_unstable();
    for (slot, item) in slots.into_iter().zip(ordered) {
        items[slot] = item;
    }
    Ok(())
}

fn normalize_title(title: String) -> Result<String, AppError> {
    let title = title.trim().to_string();
    if title.is_empty() {
        return Err(domain::todo_error(
            "todoTitleEmpty",
            "Todo title cannot be empty",
        ));
    }
    Ok(title)
}

fn todo_not_found(id: &str) -> AppError {
    domain::todo_error(
        "todoNotFound",
        format!("Todo {id} was not found or is not active today"),
    )
}

impl FromStr for TemporaryStatus {
    type Err = AppError;

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        match value {
            "pending" => Ok(Self::Pending),
            "completed" => Ok(Self::Completed),
            "cancelled" => Ok(Self::Cancelled),
            "missed" => Ok(Self::Missed),
            _ => Err(domain::todo_error(
                "invalidTemporaryStatus",
                format!("Unknown temporary todo status: {value}"),
            )),
        }
    }
}

use std::str::FromStr;

#[cfg(test)]
mod tests {
    use super::*;
    use std::{sync::Arc, thread};

    fn test_store() -> (PathBuf, TodoStore) {
        let root = std::env::temp_dir().join(format!("floral-todos-test-{}", Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let store = TodoStore::new(root.clone());
        (root, store)
    }

    fn date(value: &str) -> NaiveDate {
        domain::parse_date_key(value).unwrap()
    }

    #[test]
    fn create_daily_appends_to_the_end_of_the_existing_order() {
        let (root, store) = test_store();
        let today = date("2024-01-01");
        store.create_daily("First".into(), today).unwrap();
        store.create_daily("Second".into(), today).unwrap();
        store.create_daily("Third".into(), today).unwrap();
        drop(store);

        let reloaded = TodoStore::new(root.clone()).get_day(today).unwrap();
        assert_eq!(
            reloaded
                .daily
                .iter()
                .map(|item| item.title.as_str())
                .collect::<Vec<_>>(),
            vec!["First", "Second", "Third"]
        );
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn persists_daily_completion_and_reloads() {
        let (root, store) = test_store();
        let today = date("2024-01-01");
        let todo = store.create_daily("Daily".into(), today).unwrap();
        store
            .set_daily_completed(&todo.id, today, true, today)
            .unwrap();
        drop(store);

        let reloaded = TodoStore::new(root.clone()).get_day(today).unwrap();
        assert_eq!(reloaded.completed_count, 1);
        assert_eq!(reloaded.total_count, 1);
        assert!(reloaded.daily[0].completed);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn daily_miss_is_persistent_exclusive_and_read_only_in_the_past() {
        let (root, store) = test_store();
        let created = date("2024-01-01");
        let today = date("2024-01-02");
        let todo = store.create_daily("Daily".into(), created).unwrap();
        store
            .set_daily_missed(&todo.id, today, true, today)
            .unwrap();

        let missed = store.get_day(today).unwrap();
        assert!(missed.daily[0].missed);
        assert!(!missed.daily[0].completed);
        assert_eq!(missed.completed_count, 0);
        assert_eq!(missed.total_count, 1);
        assert!(!store.get_day(date("2024-01-03")).unwrap().daily[0].missed);

        store
            .set_daily_completed(&todo.id, today, true, today)
            .unwrap();
        let file = store.load().unwrap();
        assert!(file.daily_misses.is_empty());
        assert_eq!(file.daily_completions.len(), 1);

        store
            .set_daily_missed(&todo.id, today, true, today)
            .unwrap();
        let file = store.load().unwrap();
        assert!(file.daily_completions.is_empty());
        assert_eq!(file.daily_misses.len(), 1);

        store
            .set_daily_missed(&todo.id, today, false, today)
            .unwrap();
        let restored = store.get_day(today).unwrap();
        assert!(!restored.daily[0].missed);
        assert!(!restored.daily[0].completed);

        let before = fs::read(store.path()).unwrap();
        assert!(store
            .set_daily_missed(&todo.id, created, true, today)
            .is_err());
        assert_eq!(fs::read(store.path()).unwrap(), before);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn temporary_miss_rolls_over_and_cancellation_terminates() {
        let (root, store) = test_store();
        let created = date("2024-01-01");
        let missed_on = date("2024-01-02");
        let todo = store.create_temporary("Temporary".into(), created).unwrap();
        store
            .set_temporary_status(&todo.id, TemporaryStatus::Missed, missed_on)
            .unwrap();

        let file = store.load().unwrap();
        assert_eq!(file.temporary[0].missed_dates, vec![missed_on]);
        assert!(file.temporary[0].end_date().is_none());
        assert_eq!(
            store.get_day(missed_on).unwrap().temporary[0].status,
            TemporaryStatus::Missed
        );
        assert_eq!(
            store.get_day(date("2024-01-03")).unwrap().temporary[0].status,
            TemporaryStatus::Pending
        );

        let cancelled_on = date("2024-01-03");
        store
            .set_temporary_status(&todo.id, TemporaryStatus::Cancelled, cancelled_on)
            .unwrap();
        assert_eq!(
            store.get_day(cancelled_on).unwrap().temporary[0].status,
            TemporaryStatus::Cancelled
        );
        assert!(store
            .get_day(date("2024-01-04"))
            .unwrap()
            .temporary
            .is_empty());
        assert_eq!(
            store.load().unwrap().temporary[0].missed_dates,
            vec![missed_on]
        );
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn reorder_persists_subset_order_without_moving_hidden_todos() {
        let (root, store) = test_store();
        let created = date("2024-01-01");
        let first = store.create_daily("First".into(), created).unwrap();
        let hidden = store.create_daily("Hidden".into(), created).unwrap();
        let last = store.create_daily("Last".into(), created).unwrap();
        store.stop_daily(&hidden.id, date("2024-01-02")).unwrap();

        store
            .reorder(TodoKind::Daily, vec![last.id.clone(), first.id.clone()])
            .unwrap();
        let file = store.load().unwrap();
        assert_eq!(
            file.daily
                .iter()
                .map(|todo| todo.id.as_str())
                .collect::<Vec<_>>(),
            vec![last.id.as_str(), hidden.id.as_str(), first.id.as_str()]
        );

        let before = fs::read(store.path()).unwrap();
        assert!(store
            .reorder(TodoKind::Daily, vec![first.id.clone(), first.id.clone()])
            .is_err());
        assert!(store
            .reorder(TodoKind::Daily, vec!["unknown".into()])
            .is_err());
        assert_eq!(fs::read(store.path()).unwrap(), before);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn legacy_todo_json_loads_without_new_fields() {
        let (root, store) = test_store();
        fs::write(
            store.path(),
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

        let file = store.load().unwrap();
        assert!(file.daily_misses.is_empty());
        assert!(file.temporary[0].missed_dates.is_empty());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn stopping_daily_preserves_past_but_removes_today() {
        let (root, store) = test_store();
        let start = date("2024-01-01");
        let today = date("2024-01-03");
        let todo = store.create_daily("Daily".into(), start).unwrap();
        store
            .set_daily_completed(&todo.id, start, true, start)
            .unwrap();
        store.stop_daily(&todo.id, today).unwrap();

        assert!(store.get_day(start).unwrap().daily[0].completed);
        assert!(store.get_day(today).unwrap().daily.is_empty());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn stopping_same_day_daily_leaves_no_history() {
        let (root, store) = test_store();
        let today = date("2024-01-01");
        let todo = store.create_daily("Daily".into(), today).unwrap();
        store
            .set_daily_completed(&todo.id, today, true, today)
            .unwrap();
        store.stop_daily(&todo.id, today).unwrap();

        assert!(store.get_day(today).unwrap().daily.is_empty());
        assert!(store.load().unwrap().daily_completions.is_empty());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn temporary_rollover_is_projected_without_writes() {
        let (root, store) = test_store();
        let created = date("2024-01-01");
        let completed = date("2024-01-04");
        let todo = store.create_temporary("Temporary".into(), created).unwrap();
        let before = fs::read(store.path()).unwrap();
        assert_eq!(
            store.get_day(date("2024-01-03")).unwrap().temporary[0].rolled_days,
            2
        );
        assert_eq!(fs::read(store.path()).unwrap(), before);

        store
            .set_temporary_status(&todo.id, TemporaryStatus::Completed, completed)
            .unwrap();
        assert_eq!(
            store.get_day(completed).unwrap().temporary[0].status,
            TemporaryStatus::Completed
        );
        assert!(store
            .get_day(date("2024-01-05"))
            .unwrap()
            .temporary
            .is_empty());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn cancelled_temporary_remains_visible_on_cancellation_day() {
        let (root, store) = test_store();
        let created = date("2024-01-01");
        let cancelled = date("2024-01-03");
        let todo = store.create_temporary("Temporary".into(), created).unwrap();
        store
            .set_temporary_status(&todo.id, TemporaryStatus::Cancelled, cancelled)
            .unwrap();

        let day = store.get_day(cancelled).unwrap();
        assert_eq!(day.temporary[0].status, TemporaryStatus::Cancelled);
        assert_eq!(day.completed_count, 0);
        assert_eq!(day.total_count, 0);
        assert!(store
            .get_day(date("2024-01-04"))
            .unwrap()
            .temporary
            .is_empty());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn past_journal_write_is_rejected_without_changing_file() {
        let (root, store) = test_store();
        let today = date("2024-01-02");
        store.set_journal(today, "today".into(), today).unwrap();
        let before = fs::read(store.path()).unwrap();
        assert!(store
            .set_journal(date("2024-01-01"), "forged".into(), today)
            .is_err());
        assert_eq!(fs::read(store.path()).unwrap(), before);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn corrupt_file_is_backed_up_and_not_silently_replaced() {
        let (root, store) = test_store();
        fs::write(store.path(), "{broken").unwrap();
        assert!(store.load().is_err());
        assert!(store.load().is_err());
        let backups = fs::read_dir(&root)
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| {
                entry
                    .file_name()
                    .to_string_lossy()
                    .starts_with("todos.corrupt-")
            })
            .count();
        assert!(backups >= 1);
        assert_eq!(fs::read_to_string(store.path()).unwrap(), "{broken");
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn concurrent_creates_do_not_lose_updates() {
        let (root, store) = test_store();
        let today = date("2024-01-01");
        let mut handles = Vec::new();
        for index in 0..8 {
            let store = Arc::new(store.clone());
            handles.push(thread::spawn(move || {
                let _guard = lock_todo_file();
                store
                    .create_temporary(format!("Temporary {index}"), today)
                    .unwrap();
            }));
        }
        for handle in handles {
            handle.join().unwrap();
        }
        assert_eq!(store.load().unwrap().temporary.len(), 8);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn journal_round_trip_and_title_snapshot_are_stable() {
        let (root, store) = test_store();
        let today = date("2024-01-02");
        let todo = store
            .create_daily("Original".into(), date("2024-01-01"))
            .unwrap();
        store
            .set_daily_completed(&todo.id, date("2024-01-01"), true, date("2024-01-01"))
            .unwrap();
        store
            .update_daily(&todo.id, "Renamed".into(), today)
            .unwrap();
        store.set_journal(today, "# Note".into(), today).unwrap();

        let file = store.load().unwrap();
        assert_eq!(file.daily_completions[0].title_snapshot, "Original");
        assert_eq!(
            file.journals.get(&today).map(String::as_str),
            Some("# Note")
        );
        assert_eq!(file.journals.len(), 1);
        fs::remove_dir_all(root).unwrap();
    }
}
