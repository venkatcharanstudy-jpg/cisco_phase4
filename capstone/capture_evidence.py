from contextlib import contextmanager
from pathlib import Path
import subprocess
import sys
from urllib.request import urlretrieve
from uuid import uuid4

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
API_PYTHON = ROOT / "capstone_project_4" / ".venv" / "bin" / "python"


@contextmanager
def server(command, cwd, ready):
    process = subprocess.Popen(command, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    try:
        for line in process.stdout:
            if ready in line:
                break
        else:
            raise RuntimeError(f"Server did not start: {command}")
        yield
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        process.stdout.close()


def capture_api(browser, number):
    folder = ROOT / f"capstone_project_{number}"
    screenshots = folder / "screenshots"
    screenshots.mkdir(exist_ok=True)
    with server([str(API_PYTHON), "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"], folder, "Uvicorn running"):
        page = browser.new_page(viewport={"width": 1440, "height": 1000})
        page.route("**/swagger-ui-bundle.js", lambda route: route.fulfill(path="/tmp/netpulse-swagger-assets/swagger-ui-bundle.js", content_type="application/javascript"))
        page.route("**/swagger-ui.css", lambda route: route.fulfill(path="/tmp/netpulse-swagger-assets/swagger-ui.css", content_type="text/css"))
        page.goto("http://127.0.0.1:8000/docs", wait_until="domcontentloaded")
        page.locator(".opblock").first.wait_for()
        page.screenshot(path=str(screenshots / "01-api-docs.png"), full_page=True)
        device_id = f"EVIDENCE-{uuid4().hex[:8]}"
        payload = {"device_id": device_id, "name": "Evidence Router", "device_type": "router", "ip_address": "192.168.10.1", "status": "online"}
        assert page.request.post("http://127.0.0.1:8000/devices", data=payload).status == 201
        for _ in range(2):
            assert page.request.patch(f"http://127.0.0.1:8000/devices/{device_id}/status", data={"status": "offline"}).status == 200
        alerts = page.request.get("http://127.0.0.1:8000/alerts").json()
        assert len([alert for alert in alerts if alert["device_id"] == device_id]) == 1
        page.goto("http://127.0.0.1:8000/alerts")
        page.screenshot(path=str(screenshots / "02-offline-alert.png"), full_page=True)
        page.close()
    print(f"Project {number}: API screenshots captured")


def capture_frontend(browser, number):
    folder = ROOT / f"capstone_project_{number}"
    screenshots = folder / "screenshots"
    screenshots.mkdir(exist_ok=True)
    api_port = 8001 if number in (6, 7) else 8000
    frontend_port = 5174 if number in (6, 7) else 5173
    api = [str(API_PYTHON), "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(api_port)]
    vite = [str(folder / "frontend/node_modules/.bin/vite"), "--host", "127.0.0.1", "--port", str(frontend_port), "--strictPort"]
    with server(api, folder, "Uvicorn running"), server(vite, folder / "frontend", "Local:"):
        page = browser.new_page(viewport={"width": 1440, "height": 1100})
        page.goto(f"http://127.0.0.1:{frontend_port}/", wait_until="networkidle")
        page.get_by_role("cell", name="Cisco-Core-Router-01", exact=True).wait_for()
        page.screenshot(path=str(screenshots / "01-dashboard.png"), full_page=True)
        if number in (6, 7):
            page.get_by_role("button", name="Add Device").click()
            page.screenshot(path=str(screenshots / "02-add-device.png"), full_page=True)
            name = f"Evidence-Router-{uuid4().hex[:6]}"
            page.get_by_label("Device name").fill(name)
            addresses = {device["ip_address"] for device in page.request.get(f"http://127.0.0.1:{api_port}/devices").json()}
            address = next(f"192.168.99.{index}" for index in range(1, 255) if f"192.168.99.{index}" not in addresses)
            page.get_by_label("IP address").fill(address)
            page.get_by_role("dialog").get_by_role("button", name="Add Device").click()
            page.get_by_role("cell", name=name, exact=True).wait_for()
            page.screenshot(path=str(screenshots / "03-registration.png"), full_page=True)
            page.get_by_label("Search", exact=True).fill("Cisco")
            page.get_by_role("cell", name="Cisco-Core-Router-01", exact=True).wait_for()
            page.screenshot(path=str(screenshots / "04-search.png"), full_page=True)
        page.set_viewport_size({"width": 390, "height": 844})
        page.screenshot(path=str(screenshots / "05-mobile.png"), full_page=True)
        page.close()
    print(f"Project {number}: dashboard screenshots captured")


def main():
    assets = Path("/tmp/netpulse-swagger-assets")
    assets.mkdir(exist_ok=True)
    for filename in ("swagger-ui-bundle.js", "swagger-ui.css"):
        if not (assets / filename).exists():
            urlretrieve(f"https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/{filename}", assets / filename)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            numbers = [int(value) for value in sys.argv[1:]] or list(range(1, 8))
            for number in numbers:
                if number <= 4:
                    capture_api(browser, number)
                else:
                    capture_frontend(browser, number)
        finally:
            browser.close()


if __name__ == "__main__":
    main()