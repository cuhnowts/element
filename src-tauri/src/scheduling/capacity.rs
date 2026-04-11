//! Capacity projection and execution tier selection.

use crate::scheduling::types::{CapacityProjection, CapacityStatus, DEFAULT_TASK_ESTIMATE_MINUTES};

/// Determine execution tier from goal complexity data (per D-04).
/// Called at execution time per D-06, not at task creation.
pub fn determine_execution_tier(
    total_tasks: usize,
    completed_tasks: usize,
    has_phases: bool,
) -> &'static str {
    let remaining = total_tasks.saturating_sub(completed_tasks);
    if has_phases && remaining > 5 {
        "full" // GSD -- complex multi-phase work
    } else if remaining > 2 {
        "medium" // Multi-step work
    } else {
        "quick" // Few tasks, clear scope
    }
}

/// Compute capacity projection for a goal with a deadline.
///
/// - `days_remaining`: calendar days from today to deadline
/// - `daily_capacities`: output of calculate_daily_capacity() -- (date, minutes) pairs for workdays
/// - `task_estimates`: estimated_minutes for each remaining task (None = unestimated)
pub fn compute_capacity_projection(
    days_remaining: i64,
    daily_capacities: &[(chrono::NaiveDate, i32)],
    task_estimates: &[Option<i32>],
) -> CapacityProjection {
    let hours_available: f64 =
        daily_capacities.iter().map(|(_, m)| *m as f64).sum::<f64>() / 60.0;

    let unestimated_task_count = task_estimates.iter().filter(|e| e.is_none()).count();
    let hours_needed: f64 = task_estimates
        .iter()
        .map(|e| e.unwrap_or(DEFAULT_TASK_ESTIMATE_MINUTES) as f64)
        .sum::<f64>()
        / 60.0;

    let status = if hours_available <= 0.0 && hours_needed > 0.0 {
        CapacityStatus::OverCapacity
    } else if hours_needed > hours_available {
        CapacityStatus::OverCapacity
    } else if hours_needed > hours_available * 0.8 {
        CapacityStatus::Tight
    } else {
        CapacityStatus::OnTrack
    };

    CapacityProjection {
        days_remaining,
        hours_available,
        hours_needed,
        unestimated_task_count,
        status,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::NaiveDate;

    // SCHED-02: Auto tier selection
    #[test]
    fn test_determine_execution_tier_full() {
        assert_eq!(determine_execution_tier(10, 2, true), "full");
    }

    #[test]
    fn test_determine_execution_tier_medium() {
        assert_eq!(determine_execution_tier(4, 0, false), "medium");
    }

    #[test]
    fn test_determine_execution_tier_quick() {
        assert_eq!(determine_execution_tier(1, 0, false), "quick");
        assert_eq!(determine_execution_tier(2, 0, false), "quick");
    }

    #[test]
    fn test_determine_execution_tier_boundary() {
        assert_eq!(determine_execution_tier(2, 0, false), "quick");
        assert_eq!(determine_execution_tier(3, 0, false), "medium");
        // has_phases=true but remaining=5 (not >5) -> medium
        assert_eq!(determine_execution_tier(5, 0, true), "medium");
        // has_phases=true and remaining=6 -> full
        assert_eq!(determine_execution_tier(6, 0, true), "full");
    }

    // SCHED-03: Capacity projection
    fn make_capacities(days: i64, minutes_per_day: i32) -> Vec<(NaiveDate, i32)> {
        let start = NaiveDate::from_ymd_opt(2026, 4, 11).unwrap();
        (0..days)
            .map(|i| {
                (
                    start + chrono::Duration::days(i),
                    minutes_per_day,
                )
            })
            .collect()
    }

    #[test]
    fn test_compute_capacity_projection_on_track() {
        // 5 days, 480min/day = 40h available
        // 10 tasks: 5 estimated 60min, 5 unestimated (default 30min)
        // hours_needed = (5*60 + 5*30) / 60 = 7.5h
        let caps = make_capacities(5, 480);
        let estimates: Vec<Option<i32>> = vec![
            Some(60), Some(60), Some(60), Some(60), Some(60),
            None, None, None, None, None,
        ];
        let result = compute_capacity_projection(5, &caps, &estimates);
        assert_eq!(result.days_remaining, 5);
        assert_eq!(result.hours_available, 40.0);
        assert_eq!(result.hours_needed, 7.5);
        assert_eq!(result.unestimated_task_count, 5);
        assert_eq!(result.status, CapacityStatus::OnTrack);
    }

    #[test]
    fn test_compute_capacity_projection_tight() {
        // 2 days, 480min/day = 16h available
        // Need > 80% = > 12.8h
        // 14 tasks * 60min = 14h needed
        let caps = make_capacities(2, 480);
        let estimates: Vec<Option<i32>> = vec![Some(60); 14];
        let result = compute_capacity_projection(2, &caps, &estimates);
        assert_eq!(result.status, CapacityStatus::Tight);
    }

    #[test]
    fn test_compute_capacity_projection_over_capacity() {
        // 1 day, 480min = 8h available
        // 10 tasks * 60min = 10h needed > 8h
        let caps = make_capacities(1, 480);
        let estimates: Vec<Option<i32>> = vec![Some(60); 10];
        let result = compute_capacity_projection(1, &caps, &estimates);
        assert_eq!(result.status, CapacityStatus::OverCapacity);
    }

    #[test]
    fn test_compute_capacity_projection_no_tasks() {
        let caps = make_capacities(5, 480);
        let result = compute_capacity_projection(5, &caps, &[]);
        assert_eq!(result.hours_needed, 0.0);
        assert_eq!(result.unestimated_task_count, 0);
        assert_eq!(result.status, CapacityStatus::OnTrack);
    }
}
