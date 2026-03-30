import { useState, FC } from "react";
import { FaBars, FaTimes, FaDownload, FaTools, FaInfoCircle } from "react-icons/fa";

interface MenuItem {
  icon: JSX.Element;
  label: string;
  href?: string;
}

const menuItems: MenuItem[] = [
  { icon: <FaDownload />, label: "Installer", href: "/installer" },
  { icon: <FaTools />, label: "Advanced", href: "/advanced" },
  { icon: <FaInfoCircle />, label: "About", href: "/about" },
];

const Sidebar: FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const toggleSidebar = () => setIsOpen(!isOpen);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={toggleSidebar}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-30 h-full w-64 bg-gray-900 text-white transform transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 md:static md:flex-shrink-0 flex flex-col`}
      >
        {/* Header / logo */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-700 md:border-none">
          <span className="font-bold text-xl">MyApp</span>
          <button className="md:hidden" onClick={toggleSidebar}>
            <FaTimes size={24} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-2">
          {menuItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              {item.icon}
              <span className="text-sm md:text-base">{item.label}</span>
            </a>
          ))}
        </nav>
      </aside>
    </div>
  );
};

export default Sidebar;