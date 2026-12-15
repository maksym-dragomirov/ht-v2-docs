"""An append-only story ledger shared by preparation, delivery and reviews."""
from collections import Counter
from contextlib import contextmanager
import json
import math


TOKENS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")


def metrics(raw):
    """Allow only provider counters. Reject negative, nonfinite and boolean values."""
    clean = {}
    for key in TOKENS:
        value = raw.get(key)
        clean[key] = value if type(value) is int and value >= 0 else None
    cost = raw.get("cost_usd")
    clean["cost_usd"] = cost if type(cost) in (float, int) and math.isfinite(cost) and cost >= 0 else None
    return clean


@contextmanager
def exclusive(ledger):
    ledger.parent.mkdir(parents=True, exist_ok=True)
    lock = ledger.with_name(ledger.name + ".lock")
    try:
        lock.touch(exist_ok=False)
    except FileExistsError:
        raise ValueError("Story budget locked. Check for an active or interrupted run.") from None
    try:
        yield
    finally:
        lock.unlink()


def totals(path):
    counts, spent = Counter(), Counter()
    result = dict.fromkeys((*TOKENS, "cost_usd", "elapsed_ms"), 0)
    pending = None
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            event = json.loads(line)
            if "model" in event:
                if pending:
                    raise ValueError("Incomplete story budget ledger")
                pending = event["role"]
                counts[pending] += 1
            if "usage" in event:
                if not pending:
                    raise ValueError("Unmatched budget entry")
                values = metrics(event["usage"])
                values["elapsed_ms"] = event.get("elapsed_ms")
                for key, value in values.items():
                    result[key] = None if result[key] is None or value is None else result[key] + value
                if spent[pending] is None or values["output_tokens"] is None:
                    spent[pending] = None
                else:
                    spent[pending] += values["output_tokens"]
                pending = None
    if pending:
        raise ValueError("Interrupted call. Reconcile the story budget before retrying.")
    return dict(result, calls=sum(counts.values()), role_calls=dict(counts), role_output_tokens=dict(spent))


def check(config, usage, role, completed=False):
    limits = [
        ("story calls", usage["calls"], config.get("story_calls")),
        ("story output", usage["output_tokens"], config.get("story_output_tokens")),
        (role + " calls", usage["role_calls"].get(role, 0), config.get("role_calls", {}).get(role)),
        (role + " output", usage["role_output_tokens"].get(role, 0), config.get("role_output_tokens", {}).get(role))
    ]
    for label, amount, limit in limits:
        if limit is None:
            continue
        if type(limit) is not int or limit <= 0:
            raise ValueError("Invalid budget for " + label)
        if amount is None:
            raise ValueError("Missing usage for " + label + " budget")
        if amount > limit or (not completed and amount == limit):
            raise ValueError("Exhausted budget for " + label)
