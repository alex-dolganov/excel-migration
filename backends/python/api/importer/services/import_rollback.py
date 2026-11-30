"""Durable import changes; compare each field before undoing an update."""
from copy import deepcopy
from datetime import datetime, timezone as datetime_timezone
from decimal import Decimal, InvalidOperation

from b24pysdk.bitrix_api.requests import BitrixAPIRequest
from django.db import transaction
from django.utils import timezone

from importer.models import ImportChange, ImportSession
from .error_messages import safe_format_import_error
from .background_jobs import STUCK_SESSION_TIMEOUT_MINUTES
from datetime import timedelta


SUPPORTED_ENTITIES = {"lead", "contact", "company", "deal", "smart_process"}
MULTIFIELDS = {"EMAIL", "PHONE", "WEB", "IM"}


def _with_response_offset(value, reference):
    """CRM interprets a naive datetime in the portal's offset, not in worker UTC."""
    offsets = {}
    for item in reference if isinstance(reference, list) else [reference]:
        try:
            observed = datetime.fromisoformat(str(item).replace("Z", "+00:00"))
            if observed.tzinfo is not None:
                offsets[observed.replace(tzinfo=None)] = observed.tzinfo
        except ValueError:
            pass
    fallback = next(iter(offsets.values()), None)

    def normalize(item):
        if isinstance(item, list):
            return [normalize(part) for part in item]
        try:
            expected = datetime.fromisoformat(str(item).replace("Z", "+00:00"))
            offset = offsets.get(expected, fallback)
            if expected.tzinfo is None and offset is not None:
                return expected.replace(tzinfo=offset).isoformat()
        except ValueError:
            pass
        return item

    return normalize(value)


def _request(account, entity_type, operation, record_id, *, fields=None, entity_config=None):
    if entity_type not in SUPPORTED_ENTITIES:
        raise ValueError("Rollback is not supported for this entity type")
    params = {"id": record_id}
    if entity_type == "smart_process":
        method = f"crm.item.{operation}"
        params["entityTypeId"] = (entity_config or {}).get("entityTypeId")
        if not params["entityTypeId"]:
            raise ValueError("Smart process entity configuration is required")
    else:
        method = f"crm.{entity_type}.{operation}"
    if fields is not None:
        params["fields"] = fields
    result = BitrixAPIRequest(bitrix_token=account, api_method=method, params=params).result
    if operation == "get":
        if entity_type == "smart_process" and isinstance(result, dict):
            result = result.get("item")
        if not isinstance(result, dict):
            raise ValueError("Unable to read record before changing it")
    elif result is False:
        raise ValueError("Bitrix24 did not confirm the change")
    return result


def _canonical(value, field_type=""):
    if value is None or value == "":
        return ""
    if isinstance(value, list):
        return sorted((_canonical(item, field_type) for item in value), key=repr)
    if isinstance(value, dict):
        # IDs and TYPE_ID are response metadata; value and value type are the user's data.
        metadata = {"ID", "TYPE_ID"} if "VALUE" in value else set()
        return {key: _canonical(item) for key, item in value.items() if key not in metadata}
    if isinstance(value, bool):
        return "Y" if value else "N"
    if field_type in {"date", "datetime"}:
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
            if field_type == "date":
                return parsed.date().isoformat()
            return parsed.astimezone(datetime_timezone.utc).isoformat() if parsed.tzinfo else parsed.isoformat()
        except ValueError:
            pass
    if field_type in {"integer", "double", "number"}:
        try:
            return str(Decimal(str(value)).normalize())
        except InvalidOperation:
            pass
    return str(value)


def _expected_fields(before, fields):
    expected = deepcopy(fields)
    for key in MULTIFIELDS.intersection(fields):
        if not isinstance(fields[key], list):
            continue
        old = deepcopy(before.get(key) or [])
        used = set()
        for item in fields[key]:
            kind = str(item.get("VALUE_TYPE") or "WORK").upper()
            index = next((i for i, value in enumerate(old) if i not in used and
                          str(value.get("VALUE_TYPE") or "WORK").upper() == kind), None)
            value = {"VALUE": item.get("VALUE", ""), "VALUE_TYPE": kind}
            if index is None:
                old.append(value)
                used.add(len(old) - 1)
            else:
                old[index] = value
                used.add(index)
        expected[key] = old
    return expected


def _restore_fields(before, current, keys):
    fields = {key: deepcopy(before.get(key)) if before.get(key) is not None else "" for key in keys}
    for key in MULTIFIELDS.intersection(keys):
        # Explicitly remove newly added values; passing only the old list would append them.
        old = deepcopy(before.get(key) or [])
        old_ids = {str(item.get("ID")) for item in old if item.get("ID")}
        fields[key] = old + [{"ID": item["ID"], "DELETE": "Y"}
                             for item in current.get(key, []) if item.get("ID") and str(item["ID"]) not in old_ids]
    return fields


class ImportJournal:
    def __init__(self, session, account, fields=None):
        self.session = session
        self.account = account
        self.config = (session.import_settings or {}).get("entity_config", {})
        self.field_types = {field["id"]: field.get("type", "") for field in fields or []}
        self.field_titles = {field["id"]: str(field.get("title") or "") for field in fields or []}
        self.pending_creates = {}

    def prepare_create(self, row_number):
        self.pending_creates[row_number] = ImportChange.objects.create(
            session=self.session, row_number=row_number, entity_type=self.session.entity_type, operation="create",
            entity_config=self.config)

    def created(self, row_number, record_id):
        if record_id is None:
            raise ValueError("Import did not return a record ID for rollback")
        change = self.pending_creates.pop(row_number)
        change.record_id = str(record_id)
        change.state = "applied"
        change.save(update_fields=["record_id", "state"])

    def update(self, row_number, record_id, fields, callback):
        fields = {key: value for key, value in fields.items() if key not in {"ID", "id"}}
        record = _request(self.account, self.session.entity_type, "get", record_id, entity_config=self.config)
        before = {key: record.get(key) for key in fields}
        change = ImportChange.objects.create(session=self.session, row_number=row_number,
                    entity_type=self.session.entity_type, record_id=str(record_id), operation="update",
                    before=before, after=_expected_fields(before, fields), entity_config=self.config,
                    field_types=self.field_types, field_titles=self.field_titles)
        # The prepared entry also survives a timeout after Bitrix24 applied the update.
        result = callback()
        date_fields = [key for key in fields if self.field_types.get(key) == "datetime"]
        if date_fields:
            # Store an aware expected value; never copy a later edit's actual field value.
            observed = _request(self.account, self.session.entity_type, "get", record_id, entity_config=self.config)
            for key in date_fields:
                change.after[key] = _with_response_offset(change.after[key], observed.get(key))
        change.state = "applied"
        change.save(update_fields=["state", "after"])
        return result


def rollback_availability(session):
    reason = ""
    if not session.rollback_supported:
        reason = "no_journal"
    elif session.status != ImportSession.Status.COMPLETED:
        reason = "not_completed"
    elif not session.successful_rows:
        reason = "no_changes"
    stale = (session.rollback_status == "running"
             and session.updated_at < timezone.now() - timedelta(minutes=STUCK_SESSION_TIMEOUT_MINUTES))
    status = "failed" if stale else session.rollback_status
    return {"available": not reason and status in {"", "failed"},
            "reason": reason, "status": status}


def _is_missing(error):
    response = getattr(error, "json_response", {})
    code = str(response.get("error") or "") if isinstance(response, dict) else ""
    description = str(response.get("error_description") or str(error)).lower() if isinstance(response, dict) else str(error).lower()
    return code in {"NOT_FOUND", "ERROR_NOT_FOUND"} or any(
        value in description for value in ("contact is not found", "company is not found", "lead is not found", "deal is not found"))


def execute_rollback(session, account):
    failed = False
    protected = {}
    deferred = set()
    ids = list(session.changes.order_by("-id").values_list("id", flat=True))
    for change_id in ids:
        with transaction.atomic():
            change = ImportChange.objects.select_for_update().get(id=change_id, session=session)
            config = change.entity_config
            identity = (change.entity_type, change.record_id)
            if identity in deferred:
                continue  # Retry must first undo the newer operation on this record.
            blocked = protected.setdefault(identity, set())
            if change.state == "reverted":
                blocked.update(change.report.get("preserved_fields", []))
                continue
            report = {"row_number": change.row_number, "record_id": change.record_id,
                      "entity_type": change.entity_type, "field_titles": change.field_titles,
                      "restored_fields": [], "preserved_fields": []}
            try:
                if not change.record_id:
                    raise ValueError("Creation was not confirmed; the record needs a manual check")
                if change.operation == "create":
                    try:
                        _request(account, change.entity_type, "delete", change.record_id, entity_config=config)
                    except Exception as error:
                        if not _is_missing(error):
                            raise
                    report["action"] = "deleted"
                else:
                    current = _request(account, change.entity_type, "get", change.record_id, entity_config=config)
                    restore = []
                    for key, expected in change.after.items():
                        field_type = change.field_types.get(key, "")
                        if field_type == "datetime":
                            expected = _with_response_offset(expected, current.get(key))
                        value = _canonical(current.get(key), field_type)
                        old_value = _canonical(change.before.get(key), field_type)
                        expected_value = _canonical(expected, field_type)
                        if key in blocked:
                            report["preserved_fields"].append(key)
                        elif old_value == expected_value:
                            continue  # The import itself did not change this field.
                        elif change.state in {"prepared", "failed"} and value == old_value:
                            continue  # Failed/uncertain operation left this field at its previous value.
                        elif value == expected_value:
                            restore.append(key)
                        else:
                            blocked.add(key)
                            report["preserved_fields"].append(key)
                    if restore:
                        _request(account, change.entity_type, "update", change.record_id,
                                 fields=_restore_fields(change.before, current, restore), entity_config=config)
                    report["restored_fields"] = restore
                    report["action"] = "restored" if not report["preserved_fields"] else "preserved_changes"
                change.state = "reverted"
            except Exception as error:
                report.update(action="failed", error=safe_format_import_error(error))
                change.state = "failed"
                failed = True
                deferred.add(identity)
            change.report = report
            change.save(update_fields=["state", "report"])
            ImportSession.objects.filter(pk=session.pk).update(updated_at=timezone.now())
    rows = session.changes.order_by("-id").values("row_number", "record_id", "entity_type", "report")
    report = {"results": [row["report"] or {"row_number": row["row_number"], "record_id": row["record_id"],
                "entity_type": row["entity_type"], "action": "pending", "restored_fields": [], "preserved_fields": []}
                for row in rows]}
    session.rollback_status = "failed" if failed else "completed"
    session.rollback_report = report
    session.save(update_fields=["rollback_status", "rollback_report", "updated_at"])
    return report
