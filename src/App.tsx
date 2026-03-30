import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Installer from "./pages/Installer";
import Advanced from "./pages/Advanced";
import About from "./pages/About";

function App() {
  return (
    <Router>
      <div className="flex">

        <Sidebar />
        <main className="flex-1 p-4 flex flex-col items-center text-center">          
          <Routes>
            <Route path="/" element={<Navigate to="/installer" replace />} />
            <Route path="/installer" element={<Installer />} />
            <Route path="/advanced" element={<Advanced />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;