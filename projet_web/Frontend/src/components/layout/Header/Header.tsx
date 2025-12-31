import React from "react";
import "./Header.css";

interface HeaderProps {
	theme: "light" | "dark" | null;
	toggleTheme: () => void;
	toggleSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ theme, toggleTheme, toggleSidebar }) => {
	const themeText = theme === "dark" ? "Mode Clair" : "Mode Sombre";

	return (
		<header className="header">
			<button 
				id="open-sidebar" 
				className="sidebar-toggle" 
				aria-label="Ouvrir le menu"
				onClick={toggleSidebar}
			>
				☰
			</button>

			<div className="header-title">
				<h1>Taskme</h1>
				<p>Gérez et affectez des tâches facilement.</p>
			</div>

			<button 
				id="theme-toggle" 
				className="theme-btn" 
				aria-label="Changer le thème"
				onClick={toggleTheme}
			>
				{themeText}
			</button>
		</header>
	);
};

export default Header;

