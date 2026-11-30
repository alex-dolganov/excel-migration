import re

from .error_messages import get_import_error_language


class FileDuplicateIndex:
    """Only successful rows are remembered; a failed first row cannot hide the next."""

    def __init__(self, settings):
        self.settings = settings
        self.index = {}
        self.records = {}

    def _values(self, payload):
        if self.settings.get("strategy") != "skip":
            return {}
        values = {}
        for field in self.settings.get("fields", []):
            actual = next((key for key in payload if key.upper() == field.upper()), field)
            if field == "EXTERNAL_KEY":
                actual = "XML_ID"
            raw = payload.get(actual)
            items = raw if isinstance(raw, list) else [raw]
            tokens = set()
            for item in items:
                value = item.get("VALUE", "") if isinstance(item, dict) else item
                token = str(value if value is not None else "").strip().casefold()
                if field.upper() == "PHONE":
                    token = re.sub(r"\D", "", token)
                if token:
                    tokens.add(token)
            if tokens:
                values[field] = tokens
        return values

    def find(self, payload):
        values = self._values(payload)
        matches = {}
        for field, tokens in values.items():
            matches[field] = set().union(*(self.index.get((field, token), set()) for token in tokens))
        if not matches:
            return None
        groups = list(matches.values())
        candidates = set.intersection(*groups) if self.settings.get("condition") == "all" else set.union(*groups)
        if not candidates:
            return None
        row = min(candidates)
        language = get_import_error_language()
        reason = {
            "ru": f"Дубль строки {row} в загруженном файле",
            "en": f"Duplicate of row {row} in the uploaded file",
            "br": f"Duplicata da linha {row} no arquivo enviado",
        }.get(language, f"Duplicate of row {row} in the uploaded file")
        return {
            "duplicate_source": "file",
            "duplicate_row_number": row,
            "duplicate_match_fields": [field for field, rows in matches.items() if row in rows],
            "record_id": self.records[row],
            "error": reason,
        }

    def remember(self, payload, row_number, record_id=None):
        values = self._values(payload)
        if not values:
            return
        for field, tokens in values.items():
            for token in tokens:
                self.index.setdefault((field, token), set()).add(row_number)
        self.records[row_number] = record_id
