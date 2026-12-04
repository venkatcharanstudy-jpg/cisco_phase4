import { useEffect, useState } from "react";

type DeviceStatus = "online" | "offline";

interface Device {
  device_id: string;
  name: string;
  device_type: "router" | "switch" | "server";
  ip_address: string;
  status: DeviceStatus;
}

export default function App() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [fullInventory, setFullInventory] = useState<Device[]>([]);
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
    fetch("/devices", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`FastAPI returned HTTP ${response.status}`);
        return response.json();
      })
      .then((data: Device[]) => setFullInventory(data))
      .catch((err) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) setError(err.message);
      });
    return () => controller.abort();
  }, [success]);

  const online = fullInventory.filter((device) => device.status === "online").length;
  const offline = fullInventory.filter((device) => device.status === "offline").length;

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
        <article><span>Total Devices</span><strong>{fullInventory.length}</strong></article>
        <article><span>Online Devices</span><strong className="online">{online}</strong></article>
        <article><span>Offline Devices</span><strong className="offline">{offline}</strong></article>
      </section>

      {success && <p className="state success" role="status">{success}</p>}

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
