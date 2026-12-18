from decimal import Decimal, ROUND_UP


def split_fare(total_cost, accepted_passengers):
    """Per-head cost in whole rupees, rounded up. The creator shares the cost too."""
    if total_cost is None:
        return None
    people = accepted_passengers + 1
    return int((Decimal(str(total_cost)) / people).quantize(Decimal("1"), rounding=ROUND_UP))