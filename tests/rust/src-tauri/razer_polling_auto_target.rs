use super::super::*;

fn game() -> AutoTarget {
    AutoTarget {
        rate_hz: 4_000,
        profile_id: Some("apex-legends".into()),
    }
}

fn idle() -> AutoTarget {
    AutoTarget {
        rate_hz: 2_000,
        profile_id: None,
    }
}

fn runtime_at_game_rate() -> DeviceRuntime {
    DeviceRuntime {
        connected: true,
        current_rate_hz: Some(4_000),
        auto_target_rate_hz: Some(4_000),
        ..DeviceRuntime::default()
    }
}

#[test]
fn quick_return_to_game_is_queued_behind_an_in_flight_idle_change() {
    let inbox = TargetInbox::default();
    let runtime = runtime_at_game_rate();

    // Alt-tab out: the idle change is taken by the worker but has not yet
    // updated the runtime, which still reports the game rate.
    inbox.submit(idle());
    assert_eq!(inbox.wait(), Some(idle()));
    assert!(!inbox.is_idle());

    // Alt-tab back before it finishes: the runtime snapshot must not be
    // trusted, so the game target is queued instead of dropped.
    assert!(!auto_target_already_applied(
        &runtime,
        &game(),
        inbox.is_idle()
    ));
    inbox.submit(game());
    assert_eq!(lock(&inbox.state).unwrap().pending.clone(), Some(game()));
}

#[test]
fn settled_runtime_still_short_circuits_a_repeated_target() {
    let inbox = TargetInbox::default();
    let runtime = runtime_at_game_rate();

    assert!(inbox.is_idle());
    assert!(auto_target_already_applied(
        &runtime,
        &game(),
        inbox.is_idle()
    ));
    assert!(!auto_target_already_applied(
        &runtime,
        &idle(),
        inbox.is_idle()
    ));

    inbox.submit(game());
    let active = inbox.wait().unwrap();
    inbox.complete(&active);
    assert!(inbox.is_idle());
}
