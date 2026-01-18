def rule_check(payload: dict, config: dict = None):
    """Return (eligible:bool, message:str). Simple rules, tweakable."""
    cgpa = payload.get("cgpa", 0)
    defaults = payload.get("previous_defaults", 0)
    age = payload.get("age")
    enrollment = payload.get("enrollment_status", "active")
    requested = payload.get("requested_amount", 0)
    tier = payload.get("college_tier", 3)

    # configable thresholds
    if age is not None and not (17 <= age <= 30):
        return False, "Age not in eligible range"
    if enrollment != "active":
        return False, "Not actively enrolled"
    if cgpa < 6.0:
        return False, "CGPA below threshold"
    if defaults > 1:
        return False, "Too many previous defaults"
    # amount limit by tier
    max_by_tier = {1: 200000, 2: 100000, 3: 50000}
    limit = max_by_tier.get(tier, 50000)
    if requested and requested > limit:
        return False, f"Requested amount exceeds limit for tier {tier}"
    return True, "Passed rule checks"