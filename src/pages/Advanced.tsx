import { useState, useEffect } from "react";
import { FaTools } from "react-icons/fa";

const Advanced = () => {
  const [devEnabled, setDevEnabled] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("devInstall") === "true";
    setDevEnabled(saved);
  }, []);

  const handleToggle = () => {
    if (!devEnabled) {
      setShowConfirm(true);
    } else {
      setDevEnabled(false);
      localStorage.setItem("devInstall", "false");
    }
  };

  const confirmEnable = () => {
    setDevEnabled(true);
    localStorage.setItem("devInstall", "true");
    setShowConfirm(false);
  };

  return (
    <div className="flex flex-col items-center text-center gap-6 w-full max-w-xl">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <FaTools />
        Advanced
      </h1>

      <p className="text-gray-600">
        Advanced settings for development and debugging.
      </p>

      <div className="w-full bg-gray-100 rounded-lg p-4 flex items-center justify-between">
        <div className="text-left">
          <div className="font-medium">Enable Development Install</div>
          <div className="text-sm text-gray-500">
            Allows installing development builds.
          </div>
        </div>

        <button
          onClick={handleToggle}
          className={`relative w-14 h-7 rounded-full transition-colors ${
            devEnabled ? "bg-blue-600" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              devEnabled ? "translate-x-7" : ""
            }`}
          />
        </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="bg-white p-6 rounded shadow-lg w-80 text-center">
            <h3 className="text-xl font-bold mb-3">
              Enable Development Install?
            </h3>

            <p className="text-sm text-gray-700 mb-5">
              Development installs may contain unfinished or unstable features.
            </p>

            <div className="flex justify-around">
              <button
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>

              <button
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                onClick={confirmEnable}
              >
                Yes, Enable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Advanced;