from types import SimpleNamespace

from django.test import SimpleTestCase

from importer.services.b24_fields import (
    SMART_PROCESS_ENTITY_TYPE,
    normalize_fields_result,
    service_id_field_key,
)
from importer.services.import_execution import (
    find_existing_record,
    normalize_record_id,
    strip_service_id_field,
)
from importer.services.validation import parse_integer_value


class ServiceIdKeyTest(SimpleTestCase):
    def test_service_id_field_key_per_entity(self):
        self.assertEqual(service_id_field_key("lead"), "ID")
        self.assertEqual(service_id_field_key("contact"), "ID")
        self.assertEqual(service_id_field_key("company"), "ID")
        self.assertEqual(service_id_field_key("deal"), "ID")
        self.assertEqual(service_id_field_key(SMART_PROCESS_ENTITY_TYPE), "id")
        # Типы без обновления по ID (или где ID — реальный таргет) — пустой ключ.
        self.assertEqual(service_id_field_key("user"), "")
        self.assertEqual(service_id_field_key("task"), "")
        self.assertEqual(service_id_field_key("crm_files_lead"), "")


class CatalogInjectsServiceIdTest(SimpleTestCase):
    def test_crm_catalog_contains_synthetic_id_field(self):
        fields_result = {
            "TITLE": {"title": "Название", "type": "string", "isRequired": True},
            # Натуральный ID приходит как readonly и должен быть заменён синтетическим.
            "ID": {"title": "ID", "type": "integer", "isReadOnly": True, "isRequired": False},
        }
        fields = normalize_fields_result(fields_result, "deal")
        id_fields = [f for f in fields if str(f["id"]).upper() == "ID"]
        self.assertEqual(len(id_fields), 1)
        self.assertEqual(id_fields[0]["id"], "ID")
        self.assertEqual(id_fields[0]["title"], "ID записи Bitrix24")
        self.assertTrue(id_fields[0]["is_service_key"])
        self.assertFalse(id_fields[0]["required"])

    def test_smart_process_catalog_contains_lowercase_id(self):
        fields_result = {
            "title": {"title": "Название", "type": "string", "isRequired": True},
            "id": {"title": "ID", "type": "integer", "isReadOnly": True, "isRequired": False},
        }
        fields = normalize_fields_result(fields_result, SMART_PROCESS_ENTITY_TYPE)
        id_fields = [f for f in fields if str(f["id"]) == "id"]
        self.assertEqual(len(id_fields), 1)
        self.assertTrue(id_fields[0]["is_service_key"])

    def test_non_crm_catalog_not_touched(self):
        fields_result = {"NAME": {"title": "Имя", "type": "string", "isRequired": True}}
        fields = normalize_fields_result(fields_result, "user")
        self.assertFalse(any(f.get("is_service_key") for f in fields))


class StripServiceIdFieldTest(SimpleTestCase):
    def test_strip_removes_id_for_crm(self):
        self.assertEqual(
            strip_service_id_field("lead", {"ID": 5, "TITLE": "Acme"}),
            {"TITLE": "Acme"},
        )

    def test_strip_removes_lowercase_id_for_smart_process(self):
        self.assertEqual(
            strip_service_id_field(SMART_PROCESS_ENTITY_TYPE, {"id": 7, "title": "X"}),
            {"title": "X"},
        )

    def test_strip_is_noop_for_crm_files(self):
        payload = {"ID": 42}
        self.assertEqual(strip_service_id_field("crm_files_lead", payload), {"ID": 42})

    def test_strip_is_noop_when_no_id(self):
        payload = {"TITLE": "Acme"}
        self.assertEqual(strip_service_id_field("lead", payload), {"TITLE": "Acme"})


class NormalizeRecordIdTest(SimpleTestCase):
    def test_plain_integer(self):
        self.assertEqual(normalize_record_id("12345"), 12345)
        self.assertEqual(normalize_record_id(12345), 12345)

    def test_excel_float_style_id(self):
        self.assertEqual(normalize_record_id("12345.0"), 12345)
        self.assertEqual(normalize_record_id("12345,0"), 12345)

    def test_non_integer_kept_as_is(self):
        self.assertEqual(normalize_record_id("abc"), "abc")
        self.assertEqual(normalize_record_id("12.7"), "12.7")

    def test_none_and_bool(self):
        self.assertIsNone(normalize_record_id(None))
        self.assertIsNone(normalize_record_id(True))


class ParseIntegerValueTest(SimpleTestCase):
    def test_excel_float_id_accepted(self):
        self.assertEqual(parse_integer_value("12345.0"), 12345)
        self.assertEqual(parse_integer_value("12345,0"), 12345)

    def test_plain_integer(self):
        self.assertEqual(parse_integer_value("12345"), 12345)

    def test_fractional_rejected(self):
        with self.assertRaises(ValueError):
            parse_integer_value("12.7")


class FindExistingRecordByIdTest(SimpleTestCase):
    def _settings(self, fields):
        return {"strategy": "update", "fields": fields, "condition": "any"}

    def test_crm_id_match_without_api(self):
        # account.client не должен использоваться: ID-путь возвращается до обращения к API.
        result = find_existing_record(SimpleNamespace(), "deal", {"ID": "123"}, self._settings(["ID"]))
        self.assertEqual(result, {"record_id": 123, "duplicate_match_fields": ["ID"], "dedup_missing_fields": []})

    def test_crm_id_match_excel_float(self):
        result = find_existing_record(SimpleNamespace(), "company", {"ID": "456.0"}, self._settings(["ID"]))
        self.assertEqual(result["record_id"], 456)

    def test_smart_process_id_match(self):
        result = find_existing_record(SimpleNamespace(), SMART_PROCESS_ENTITY_TYPE, {"id": "55"}, self._settings(["id"]))
        self.assertEqual(result["record_id"], 55)
        self.assertEqual(result["duplicate_match_fields"], ["id"])

    def test_empty_id_returns_none(self):
        # Пустой ID → совпадения нет → строка уйдёт на создание (upsert).
        self.assertIsNone(find_existing_record(SimpleNamespace(), "deal", {"ID": ""}, self._settings(["ID"])))
        self.assertIsNone(find_existing_record(SimpleNamespace(), "deal", {}, self._settings(["ID"])))

    def test_create_strategy_skips_lookup(self):
        self.assertIsNone(
            find_existing_record(SimpleNamespace(), "deal", {"ID": "123"}, {"strategy": "create", "fields": ["ID"], "condition": "any"})
        )
