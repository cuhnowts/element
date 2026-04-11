//! Capacity projection and execution tier selection.
//! Implementation will be added in Plan 51-01.

#[cfg(test)]
mod tests {
    // SCHED-02: Auto tier selection
    #[test]
    #[ignore]
    fn test_determine_execution_tier_full() {
        // has_phases=true and remaining=8 returns "full"
        todo!()
    }

    #[test]
    #[ignore]
    fn test_determine_execution_tier_medium() {
        // has_phases=false and remaining=4 returns "medium"
        todo!()
    }

    #[test]
    #[ignore]
    fn test_determine_execution_tier_quick() {
        // remaining=1 returns "quick"
        todo!()
    }

    #[test]
    #[ignore]
    fn test_determine_execution_tier_boundary() {
        // remaining=2 returns "quick", remaining=3 returns "medium"
        todo!()
    }

    // SCHED-03: Capacity projection
    #[test]
    #[ignore]
    fn test_compute_capacity_projection_on_track() {
        // deadline 5 days away with spare capacity returns OnTrack
        todo!()
    }

    #[test]
    #[ignore]
    fn test_compute_capacity_projection_tight() {
        // hours_needed > 80% of hours_available returns Tight
        todo!()
    }

    #[test]
    #[ignore]
    fn test_compute_capacity_projection_over_capacity() {
        // hours_needed > hours_available returns OverCapacity
        todo!()
    }

    #[test]
    #[ignore]
    fn test_compute_capacity_projection_no_tasks() {
        // empty task list returns OnTrack with 0 hours needed
        todo!()
    }
}
