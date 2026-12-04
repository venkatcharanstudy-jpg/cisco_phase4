from concurrent.futures import ThreadPoolExecutor
from io import StringIO

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.contrib.staticfiles.testing import StaticLiveServerTestCase
from django.core.management import call_command
from django.urls import reverse
from playwright.sync_api import sync_playwright

from devices.models import Device


def create_evidence_session(client):
    staff = get_user_model().objects.create_user(username="evidence-staff", is_staff=True)
    staff.user_permissions.set(Permission.objects.filter(content_type__app_label="devices", content_type__model="device"))
    client.force_login(staff)
    return client.cookies[settings.SESSION_COOKIE_NAME].value


class EvidenceCapture(StaticLiveServerTestCase):
    def test_capture_working_application(self):
        output_dir = settings.BASE_DIR / "screenshots"
        output_dir.mkdir(exist_ok=True)
        with ThreadPoolExecutor(max_workers=1) as database_worker, sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                context = browser.new_context(viewport={"width": 1600, "height": 1100}, reduced_motion="reduce", device_scale_factor=1)
                page = context.new_page()
                page.goto(self.live_server_url)
                page.locator('[data-testid="total"]').filter(has_text="0").wait_for()
                page.evaluate("document.fonts.ready")

                def capture(name):
                    page.screenshot(path=str(output_dir / name), full_page=True, animations="disabled")

                capture("01-empty-dashboard.png")
                seed_output = StringIO()
                database_worker.submit(call_command, "seed_devices", stdout=seed_output).result()
                database_worker.submit(call_command, "seed_devices", stdout=seed_output).result()
                (output_dir / "seed-output.txt").write_text(seed_output.getvalue(), encoding="utf-8")
                page.reload()
                for metric, expected in [("total", "15"), ("online", "11"), ("offline", "4"), ("locations", "5")]:
                    self.assertEqual(page.get_by_test_id(metric).inner_text(), expected)
                self.assertEqual(page.locator("tbody tr").count(), 15)
                capture("02-dashboard-seeded.png")
                page.get_by_role("navigation").get_by_role("link", name="Device inventory").click()
                capture("03-device-inventory.png")
                page.get_by_role("searchbox", name="Search devices").fill("Chennai")
                page.get_by_role("button", name="Apply filters").click()
                self.assertEqual(page.locator("tbody tr").count(), 3)
                capture("04-search-chennai.png")
                page.get_by_role("link", name="Clear", exact=True).click()
                page.get_by_role("combobox", name="Device type", exact=True).select_option("Server")
                page.get_by_role("combobox", name="Status", exact=True).select_option("Offline")
                page.get_by_role("button", name="Apply filters").click()
                self.assertEqual(page.locator("tbody tr").count(), 2)
                capture("05-offline-server-filter.png")
                page.goto(self.live_server_url)
                page.set_viewport_size({"width": 390, "height": 844})
                self.assertFalse(page.evaluate("document.documentElement.scrollWidth > innerWidth"))
                capture("06-dashboard-mobile.png")
                page.set_viewport_size({"width": 1600, "height": 1100})
                session = database_worker.submit(create_evidence_session, self.client).result()
                context.add_cookies([{"name": settings.SESSION_COOKIE_NAME, "value": session, "url": self.live_server_url}])
                page.goto(self.live_server_url + reverse("admin:index"))
                page.get_by_role("rowheader", name="Devices", exact=True).get_by_role("link").wait_for()
                capture("07-admin-devices-and-crud.png")
                page.goto(self.live_server_url + reverse("admin:devices_device_changelist"))
                self.assertEqual(page.locator("#result_list tbody tr").count(), 15)
                capture("08-admin-inventory.png")
                page.goto(self.live_server_url)
                page.get_by_role("link", name="Add Device", exact=True).click()
                page.locator("#id_device_id").fill("EVIDENCE-001")
                page.locator("#id_device_name").fill("Evidence Test Router")
                page.locator("#id_device_type").select_option("Router")
                page.locator("#id_ip_address").fill("192.168.90.1")
                page.locator("#id_location").fill("Chennai")
                capture("09-add-device-form.png")
                page.locator('input[name="_save"]').click()
                page.locator(".success").wait_for()
                self.assertTrue(database_worker.submit(Device.objects.filter(device_id="EVIDENCE-001").exists).result())
                capture("10-add-device-success-test-database.png")
                page.goto(self.live_server_url + reverse("admin:devices_device_changelist") + "?q=Chennai&device_type__exact=Router&status__exact=Online")
                self.assertEqual(page.locator("#result_list tbody tr").count(), 1)
                capture("11-admin-search-and-filters.png")
            finally:
                browser.close()