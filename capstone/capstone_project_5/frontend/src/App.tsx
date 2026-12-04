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

  useEffect(() => {
    const controller = new AbortController();

    async function loadDevices() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch("/devices", { signal: controller.signal });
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
  }, []);

  const online = devices.filter((device) => device.status === "online").length;
  const offline = devices.filter((device) => device.status === "offline").length;

  return (
    <main className="dashboard">
      <header>
        <p className="eyebrow">NETWORK OPERATIONS</p>
        <h1>NetPulse</h1>
        <p>Live device inventory</p>
      </header>

      <section className="cards" aria-label="Device summary">
        <article><span>Total Devices</span><strong>{loading ? "—" : devices.length}</strong></article>
        <article><span>Online Devices</span><strong className="online">{loading ? "—" : online}</strong></article>
        <article><span>Offline Devices</span><strong className="offline">{loading ? "—" : offline}</strong></article>
      </section>

      {loading && <p className="state" role="status">Loading devices...</p>}
      {error && <p className="state error" role="alert">Could not load devices: {error}</p>}
      {!loading && !error && devices.length === 0 && <p className="state">No devices found.</p>}

      {!loading && !error && devices.length > 0 && (
        <section className="inventory" aria-labelledby="inventory-heading">
          <h2 id="inventory-heading">Device Inventory</h2>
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
        </section>
      )}
    </main>
  );
}
