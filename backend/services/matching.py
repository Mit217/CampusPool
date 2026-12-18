from rapidfuzz import process, fuzz


def resolve_location(text, locations, threshold=75):
    """Map free text like 'vytila' to a Location using names + aliases."""
    if not text or not text.strip():
        return None
    choices = {}
    for loc in locations:
        for name in [loc.name] + list(loc.aliases or []):
            choices[name.lower()] = loc
    match = process.extractOne(text.lower().strip(), list(choices.keys()), scorer=fuzz.WRatio)
    return choices[match[0]] if match and match[1] >= threshold else None