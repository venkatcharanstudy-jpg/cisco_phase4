import { useEffect, useState } from "react";

type DeviceStatus = "online" | "offline";
type DeviceType = "router" | "switch" | "server";

interface Device {
  device_id: string;
  name: string;
  device_type: DeviceType;
  ip_address: string;
  status: DeviceStatus;
}

interface DeviceTypeAnalytics {
  device_type: DeviceType;
  online_count: number;
  offline_count: number;
  total_count: number;
}

interface DeviceAlertCount {
  device_id: string;
  name: string;
  alert_count: number;
}

interface LatestAlert {
  alert_id: number;
  device_id: string;
  device_name: string;
  severity: "info" | "warning" | "critical";
  message: string;
  created_at: string;
}

interface DeviceAnalytics {
  total_devices: number;
  online_count: number;
  offline_count: number;
  devices_by_type: DeviceTypeAnalytics[];
  total_alerts: number;
  alert_counts_per_device: DeviceAlertCount[];
  repeated_alert_devices: DeviceAlertCount[];
  latest_alerts: LatestAlert[];
}

export default function App() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [analytics, setAnalytics] = useState<DeviceAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    device_type: "router",
    ip_address: "",
    status: "online",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadDevices() {
      try {
        setLoading(true);
        setError("");
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter) params.set("status", statusFilter);
        if (typeFilter) params.set("device_type", typeFilter);
        const response = await fetch(`/devices?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`FastAPI returned HTTP ${response.status}`);
        const data: Device[] = await response.json();
        setDevices(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Unable to load devices");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDevices();
    return () => controller.abort();
  }, [search, statusFilter, typeFilter, success]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      try {
        setAnalyticsLoading(true);
        setAnalyticsError("");
        const response = await fetch("/analytics/devices", { signal: controller.signal });
        if (!response.ok) throw new Error(`FastAPI returned HTTP ${response.status}`);
        const data: DeviceAnalytics = await response.json();
        setAnalytics(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setAnalyticsError(err instanceof Error ? err.message : "Unable to load analytics");
      } finally {
        if (!controller.signal.aborted) setAnalyticsLoading(false);
      }
    }

    loadAnalytics();
    return () => controller.abort();
  }, [success]);

  const maxDevicesPerType = Math.max(
    ...(analytics?.devices_by_type.map((item) => item.total_count) ?? [0]),
    1,
  );

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setTypeFilter("");
  }

  function closeForm() {
    if (submitting) return;
    setShowForm(false);
    setFormError("");
  }

  async function submitDevice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    if (!form.name.trim() || !form.ip_address.trim()) {
      setFormError("Device name and IP address are required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          device_type: form.device_type,
          ip_address: form.ip_address.trim(),
          status: form.status,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map((item: { msg?: string }) => item.msg).join(", ")
          : data.detail;
        throw new Error(detail || `Registration failed (HTTP ${response.status})`);
      }
      setForm({ name: "", device_type: "router", ip_address: "", status: "online" });
      setShowForm(false);
      setSuccess(`${data.name} was registered successfully.`);
      clearFilters();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to register device");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="dashboard">
      <header>
        <div>
          <p className="eyebrow">NETWORK OPERATIONS</p>
          <h1>NetPulse</h1>
          <p>Live device inventory</p>
        </div>
        <button className="primary" type="button" onClick={() => setShowForm(true)}>+ Add Device</button>
      </header>

      <section className="cards" aria-label="Device summary">
        <article><span>Total Devices</span><strong>{analytics?.total_devices ?? "-"}</strong></article>
        <article><span>Online Devices</span><strong className="online">{analytics?.online_count ?? "-"}</strong></article>
        <article><span>Offline Devices</span><strong className="offline">{analytics?.offline_count ?? "-"}</strong></article>
      </section>

      {success && <p className="state success" role="status">{success}</p>}
      {analyticsLoading && <p className="state" role="status">Loading analytics...</p>}
      {analyticsError && <p className="state error" role="alert">Could not load analytics: {analyticsError}</p>}

      {!analyticsLoading && !analyticsError && analytics && (
        <section className="analytics-grid" aria-label="Network analytics">
          <section className="analytics-panel" aria-labelledby="device-analytics-heading">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">INVENTORY HEALTH</p>
                <h2 id="device-analytics-heading">Device Analytics</h2>
              </div>
              <span className="panel-total">{analytics.total_devices} devices</span>
            </div>
            {analytics.total_devices === 0 ? (
              <p className="state compact">No devices to chart.</p>
            ) : (
              <div className="type-bars">
                {analytics.devices_by_type.map((item) => (
                  <div className="type-row" key={item.device_type}>
                    <div className="type-label">
                      <span>{item.device_type}</span>
                      <strong>{item.total_count}</strong>
                    </div>
                    <div className="stack-track" aria-label={`${item.device_type}: ${item.online_count} online, ${item.offline_count} offline`}>
                      <span className="stack-online" style={{ width: `${(item.online_count / maxDevicesPerType) * 100}%` }} />
                      <span className="stack-offline" style={{ width: `${(item.offline_count / maxDevicesPerType) * 100}%` }} />
                    </div>
                    <div className="bar-legend">
                      <span><i className="legend-dot online-dot" />{item.online_count} online</span>
                      <span><i className="legend-dot offline-dot" />{item.offline_count} offline</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="analytics-panel" aria-labelledby="alert-analytics-heading">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">EVENT MONITORING</p>
                <h2 id="alert-analytics-heading">Alert Analytics</h2>
              </div>
              <span className="panel-total">{analytics.total_alerts} alerts</span>
            </div>
            <div className="alert-summary">
              <span>Devices with repeated alerts</span>
              <strong>{analytics.repeated_alert_devices.length}</strong>
            </div>
            <h3>Repeated-alert devices</h3>
            {analytics.repeated_alert_devices.length === 0 ? (
              <p className="empty-inline">No repeated alerts.</p>
            ) : (
              <div className="table-wrap compact-table">
                <table>
                  <thead><tr><th>Device</th><th>Alerts</th></tr></thead>
                  <tbody>
                    {analytics.repeated_alert_devices.map((item) => (
                      <tr key={item.device_id}>
                        <td><strong>{item.name}</strong><small>{item.device_id}</small></td>
                        <td>{item.alert_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <h3>Latest alerts</h3>
            {analytics.latest_alerts.length === 0 ? (
              <p className="empty-inline">No alerts recorded.</p>
            ) : (
              <ul className="latest-alerts">
                {analytics.latest_alerts.map((alert) => (
                  <li key={alert.alert_id}>
                    <span className={`severity ${alert.severity}`}>{alert.severity}</span>
                    <div>
                      <strong>{alert.device_name}</strong>
                      <p>{alert.message}</p>
                      <time dateTime={alert.created_at}>{new Date(alert.created_at).toLocaleString()}</time>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      )}

      <section className="inventory" aria-labelledby="inventory-heading">
        <div className="inventory-header">
          <h2 id="inventory-heading">Device Inventory</h2>
          <div className="filters" aria-label="Device filters">
            <label>
              <span>Search</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or IP address" />
            </label>
            <label>
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">All</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </label>
            <label>
              <span>Device Type</span>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="">All</option>
                <option value="router">Router</option>
                <option value="switch">Switch</option>
                <option value="server">Server</option>
              </select>
            </label>
            <button type="button" className="secondary" onClick={clearFilters}>Clear Filters</button>
          </div>
        </div>

      {loading && <p className="state" role="status">Loading devices...</p>}
      {error && <p className="state error" role="alert">Could not load devices: {error}</p>}
      {!loading && !error && devices.length === 0 && <p className="state">No devices found.</p>}

      {!loading && !error && devices.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Type</th><th>IP Address</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.device_id}>
                    <td>{device.device_id}</td>
                    <td>{device.name}</td>
                    <td>{device.device_type}</td>
                    <td>{device.ip_address}</td>
                    <td><span className={`badge ${device.status}`}>{device.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      )}
      </section>

      {showForm && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="add-device-heading">
            <div className="modal-header">
              <h2 id="add-device-heading">Add Device</h2>
              <button type="button" className="icon-button" aria-label="Close form" onClick={closeForm}>×</button>
            </div>
            <form onSubmit={submitDevice}>
              <label>Device name
                <input required value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Chennai-Edge-Router" />
              </label>
              <label>Device type
                <select value={form.device_type}
                  onChange={(event) => setForm({ ...form, device_type: event.target.value })}>
                  <option value="router">Router</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                </select>
              </label>
              <label>IP address
                <input required value={form.ip_address}
                  onChange={(event) => setForm({ ...form, ip_address: event.target.value })}
                  placeholder="192.168.80.10" />
              </label>
              <label>Status
                <select value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions">
                <button type="button" className="secondary" onClick={closeForm} disabled={submitting}>Cancel</button>
                <button type="submit" className="primary" disabled={submitting}>
                  {submitting ? "Adding..." : "Add Device"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
