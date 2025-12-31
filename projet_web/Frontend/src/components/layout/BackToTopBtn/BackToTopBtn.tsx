import React, { useEffect, useState } from "react";
import "./BackToTopBtn.css";

const BackToTopBtn: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 300);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!visible) return null;

  return (
    <button className="back-to-top" onClick={scrollTop} aria-label="Retour en haut">
      ↑
    </button>
  );
};

export default BackToTopBtn;
