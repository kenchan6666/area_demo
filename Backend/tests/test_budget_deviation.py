from app.services.budget.deviation import classify_deviation, compute_deviation_item


def test_deviation_band_thresholds() -> None:
    assert classify_deviation(0.30) == "normal"
    assert classify_deviation(0.31) == "warning"
    assert classify_deviation(0.50) == "warning"
    assert classify_deviation(0.51) == "alert"


def test_compute_deviation_item_contains_message() -> None:
    item = compute_deviation_item(
        target_scope="room",
        target_id="r1",
        reference_amount=10000,
        actual_amount=16000,
    )
    assert item.band == "alert"
    assert item.deviation_rate == 0.6
    assert "偏离" in item.message
