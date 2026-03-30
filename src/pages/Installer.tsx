import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { FaSearch, FaPlug, FaTimes } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { FaDownload } from "react-icons/fa";

interface Device {
  ip: string;
  hostname?: string;
}

type Stage = "connecting" | "installing" | "done";

const Installer = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [sshOutput, setSshOutput] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false); // Nieuw: confirm modal

  const [manualIp, setManualIp] = useState("");
  const [username, setUsername] = useState("root");
  const [password, setPassword] = useState("SambaPig");
  const [showPassword, setShowPassword] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [stage, setStage] = useState<Stage>("connecting");

  const navigate = useNavigate();
  const consoleRef = useRef<HTMLDivElement | null>(null);

  // Modal reset
  const resetModal = () => {
    setManualIp("");
    setUsername("root");
    setPassword("SambaPig");
    setShowPassword(false);
    setSshOutput([]);
    setStage("connecting");
    setIsConnecting(false);
    setShowConfirm(false);
  };

  const openManualModal = () => {
    resetModal();
    setShowModal(true);
  };

  const closeModal = () => {
    resetModal();
    setShowModal(false);
  };

  const openModalWithIp = (ip: string) => {
    resetModal();
    setManualIp(ip);
    setShowModal(true);
  };

  useEffect(() => {
    const unlisten = listen<string>("ssh_output", (event) => {
      const line = event.payload;
      setSshOutput((prev) => [...prev, line]);

      if (line.includes("Connection successful")) {
        setStage("installing");
      } else if (line.includes("Ready for next step")) {
        setStage("done");
      }
    });

    return () => unlisten.then((f) => f());
  }, []);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [sshOutput]);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const handleScan = async () => {
    setDevices([]);
    setIsScanning(true);
    try {
      const result: Array<[string, string?]> = await invoke("scan_mdns");
      const formatted = result.map(([ip, hostname]) => ({ ip, hostname }));
      setDevices(formatted);
    } catch (e) {
      console.error(e);
    } finally {
      setIsScanning(false);
    }
  };

  const handleManualConnect = async () => {
    setShowConfirm(false);
    setSshOutput([]);
    setIsConnecting(true);
    setStage("connecting");

    try {
      await invoke("ssh_connect_live", { ip: manualIp, username, password });
    } catch (e) {
      setSshOutput((prev) => [...prev, `Error: ${e}`]);
      setStage("done");
    } finally {
      setIsConnecting(false);
    }
  };

  // Enter key trigger
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isConnecting) setShowConfirm(true); // Enter opent confirm
  };

  return (
    <div className="flex flex-col items-center text-center gap-6 w-full max-w-xl">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <FaDownload />
        Installer
      </h1>
      <p className="text-gray-600">
        Scan for SimpleAudio devices or connect manually via SSH.
      </p>

      {/* Buttons */}
      <div className="flex flex-col md:flex-row gap-4 w-full">
        <button
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
          onClick={handleScan}
          disabled={isScanning}
        >
          <FaSearch />
          {isScanning ? "Scanning Devices..." : "Scan for Devices"}
        </button>

        <button
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
          onClick={openManualModal}
        >
          <FaPlug />
          Manual Connect
        </button>
      </div>

      {/* Devices list */}
      {devices.length > 0 && (
        <div className="w-full text-left">
          <h2 className="font-semibold mb-2">Devices Found</h2>
          <ul className="space-y-2">
            {devices.map((device) => (
              <li
                key={device.ip}
                className="flex items-center justify-between bg-gray-100 p-3 rounded"
              >
                <div>
                  <div className="font-medium">{device.ip}</div>
                  {device.hostname && (
                    <div className="text-sm text-gray-500">{device.hostname}</div>
                  )}
                </div>
                <button
                  className="flex items-center gap-2 px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-sm"
                  onClick={() => openModalWithIp(device.ip)}
                >
                  <FaPlug />
                  Connect
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* MAIN CONNECT MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 flex items-start justify-center pt-1 bg-black/50 z-50"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md relative flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
              onClick={closeModal}
            >
              <FaTimes />
            </button>

            <h2 className="text-xl font-bold">SSH Connect</h2>

            <div className="flex flex-col gap-3" onKeyDown={handleKeyDown}>
              <div className="flex flex-col text-left">
                <label className="text-sm text-gray-600 mb-1">IP Address</label>
                <input
                  type="text"
                  className="px-3 py-2 border rounded"
                  value={manualIp}
                  disabled={isConnecting}
                  onChange={(e) => setManualIp(e.target.value)}
                />
              </div>

              <div className="flex flex-col text-left">
                <label className="text-sm text-gray-600 mb-1">Username</label>
                <input
                  type="text"
                  className="px-3 py-2 border rounded"
                  value={username}
                  disabled={isConnecting}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="flex flex-col text-left">
                <label className="text-sm text-gray-600 mb-1">Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  className="px-3 py-2 border rounded"
                  value={password}
                  disabled={isConnecting}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm text-gray-600">Show Password</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      showPassword ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        showPassword ? "translate-x-5" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              <button
                className={`mt-2 px-4 py-2 rounded text-white transition-colors flex items-center justify-center gap-2
                  ${
                    isConnecting
                      ? stage === "installing"
                        ? "bg-blue-600 hover:bg-blue-700" // blue when installing
                        : "bg-gray-500" // gray for normal connecting
                      : "bg-green-600 hover:bg-green-700" // normal state
                  }`}
                onClick={() => setShowConfirm(true)}
                disabled={isConnecting}
              >
                {isConnecting && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                {isConnecting
                  ? stage === "connecting"
                    ? "Connecting..."
                    : stage === "installing"
                    ? "Installing..."
                    : "Done"
                  : "Connect"}
              </button>
            </div>

            {/* SSH console */}
            <div
              ref={consoleRef}
              className="mt-2 bg-gray-900 text-green-400 rounded p-3 h-40 overflow-auto text-left font-mono text-sm"
            >
              {sshOutput.length === 0 && (
                <div className="text-gray-500 text-xs">SSH output will appear here...</div>
              )}
              {sshOutput.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
            {/* CONFIRM MODAL */}
            {showConfirm && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-50">
                <div className="bg-white p-6 rounded shadow-lg w-80 text-center">
                  {/* Large header */}
                  <h3 className="text-xl font-bold mb-3">
                    Are you sure you want to proceed?
                  </h3>
                  {/* Smaller explanatory text */}
                  <p className="text-sm text-gray-700 mb-5">
                    If you do not know what this upgrade entails, please  {" "}
                        <span
                          onClick={() => navigate("/about")}
                          className="text-blue-600 underline cursor-pointer"
                        >
                          read the about page.
                        </span>{" "}
                  </p>
                  {/* Buttons */}
                  <div className="flex justify-around">
                    <button
                      className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                      onClick={() => setShowConfirm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                      onClick={handleManualConnect}
                    >
                      Yes, Upgrade
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default Installer;