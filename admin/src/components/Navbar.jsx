import { useEffect, useRef, useState } from "react";
import { navbarStyles as s } from "../assets/styles";
import { Link } from "react-router-dom";
import logo from "../assets/logocar.png";
import { PlusCircle, Car, CalendarCheck, X, Menu } from "lucide-react";
import React from "react";

const navLinks = [
  { path: "/", icon: PlusCircle, label: "Add Car" },
  { path: "/manage-cars", icon: Car, label: "Manage Cars" },
  { path: "/bookings", icon: CalendarCheck, label: "Bookings" },
];

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const onScroll=() => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

    useEffect(() => {
    const onDocClick = (e) => {
      if (
        isOpen &&
        menuRef.current &&
        buttonRef.current &&
        !menuRef.current.contains(e.target) &&
        !buttonRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [isOpen]);

  return (
    <div className={s.navbar(scrolled)}>
      <div className={s.navbarInner}>
        <div className={s.navbarCenter}>
          <div className={s.navbarBackground(scrolled)}>
            <div className={s.contentContainer}>
              <Link to={"/"} className={s.logoLink}>
                <div className={s.logoContainer}>
                  <img
                    src={logo}
                    alt="logo"
                    className={s.logoImage}
                    style={{ objectFit: "contain" }}
                  />
                  <span className={s.logoText}>ADMIN</span>
                </div>
              </Link>
              <div className={s.desktopNav}>
                <div className={s.navLinksContainer}>
                  {navLinks.map((link, i) => {
                    const Icon = link.icon;
                    return (
                      <React.Fragment key={link.path}>
                        <Link to={link.path} className={s.navLink}>
                          <Icon className=" w-4 h4" />
                          <span>{link.label}</span>
                        </Link>
                        {i < navLinks.length - 1 && (
                          <div className={s.navDivider} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
              <div className={s.mobileMenuButton}>
                <button
                  ref={buttonRef}
                  onClick={() => setIsOpen((o) => !o)}
                  className={s.menuButton}
                  aria-label="Toggle Menu"
                  aria-expanded={isOpen}
                >
                  {isOpen ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Menu className="w-6 h-6" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {isOpen && (
        <div className={s.mobileMenu} ref={menuRef}>
          <div className={s.mobileMenuContainer}>
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  to={link.path}
                  key={link.path}
                  className={s.mobileNavLink}
                >
                  <Icon className="w-5 h-5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default Navbar;
