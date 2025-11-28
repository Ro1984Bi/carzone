import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ContactPage from "./pages/ContactPage";
import CarsPage from "./pages/CarsPage";
import CarDetailPage from "./pages/CarDetailPage";
import { useEffect, useState } from "react";
import { FaArrowUp } from "react-icons/fa";
import MyBookings from "./components/MyBookings";
import VerifyPaymentPage from "./pages/VerifyPaymentPage";

// protected routes
const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const authToken = localStorage.getItem("authToken");

  if (!authToken) {
    return (
      <Navigate to={"/login"} replace state={{ from: location.pathname }} />
    );
  }

  return children;
};

function App() {
  const location = useLocation();
  const [showButton, setShowButton] = useState(false);

  const RedirectIfAuthenticated = ({ children }) => {
    const authToken = localStorage.getItem("authToken");
    if (authToken) {
      return <Navigate to={'/'} replace />
    }
    return children
  }

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [location.pathname]);

  // show wide button on scroll
  useEffect(() => {
    const handleScroll = () => setShowButton(window.scrollY > 300);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollUp = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/contact" element={<ContactPage />} />
        <Route path="/cars" element={<CarsPage />} />

        <Route
          path="/cars/:id"
          element={
            <ProtectedRoute>
              <CarDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="/bookings" element={<ProtectedRoute>
          <MyBookings />
        </ProtectedRoute>} />

        <Route path="/login" element={<RedirectIfAuthenticated>
          <LoginPage />
        </RedirectIfAuthenticated>} />

        <Route path="/signup" element={<RedirectIfAuthenticated>
          <SignupPage />
        </RedirectIfAuthenticated>} />

        <Route path="/success" element={<VerifyPaymentPage />} />

        <Route path="/cancel" element={<VerifyPaymentPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {showButton && (
        <button
          className=" fixed cursor-pointer bottom-8 right-8 p-3 rounded-full bg-gradient-to-r from-orange-600 to-orange-700 text-white shadow-lg transition-colors focus:outline-none"
          onClick={scrollUp}
          aria-label="Scroll to top"
        >
          <FaArrowUp size={20} />
        </button>
      )}
    </>
  );
}

export default App;
