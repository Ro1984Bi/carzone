import { carPageStyles } from "../assets/dummyStyles";
import carsData from "../assets/carsData";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  FaArrowRight,
  FaGasPump,
  FaShieldAlt,
  FaTachometerAlt,
  FaUserFriends,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function CarsPage() {
  const navigate = useNavigate();
  return (
    <>
      <Navbar />
      <div className={carPageStyles.pageContainer}>
        {/* main content */}
        <div className={carPageStyles.contentContainer}>
          <div className={carPageStyles.headerContainer}>
            <div className={carPageStyles.headerDecoration} />
            <h1 className={carPageStyles.title}>Premium Car Collection</h1>
            <p className={carPageStyles.subtitle}>
              Discover a world of luxury vehicles and experience the ultimate in
              comfort and style. Whether you're looking for a sleek sports car,
              a luxurious sedan, or a powerful SUV, our collection has something
              for everyone.
            </p>
          </div>

          <div className={carPageStyles.gridContainer}>
            {carsData.map((car) => (
              <div className={carPageStyles.carCard} key={car.id}>
                <div className={carPageStyles.glowEffect} />
                <div className={carPageStyles.imageContainer}>
                  <div className=" absolute inset-0 z-10" />
                  <img
                    src={car.image}
                    alt={car.name}
                    className={carPageStyles.carImage}
                  />
                  <div className={carPageStyles.priceBadge}>
                    ${car.price}/day
                  </div>
                </div>
                <div className={carPageStyles.cardContent}>
                  <div className={carPageStyles.headerRow}>
                    <div>
                      <h3 className={carPageStyles.carName}>{car.name}</h3>
                      <p className={carPageStyles.carType}>{car.type}</p>
                    </div>
                  </div>

                  <div className={carPageStyles.specsGrid}>
                    <div className={carPageStyles.specItem}>
                      <div className={carPageStyles.specIconContainer}>
                        <FaUserFriends className=" text-orange-500" />
                      </div>
                      <span>{car.seats} Seats</span>
                    </div>

                    <div className={carPageStyles.specItem}>
                      <div className={carPageStyles.specIconContainer}>
                        <FaGasPump className=" text-amber-500" />
                      </div>
                      <span>{car.fuel}</span>
                    </div>

                    <div className={carPageStyles.specItem}>
                      <div className={carPageStyles.specIconContainer}>
                        <FaTachometerAlt className=" text-emerald-500" />
                      </div>
                      <span>{car.mileage}</span>
                    </div>

                    <div className={carPageStyles.specItem}>
                      <div className={carPageStyles.specIconContainer}>
                        <FaShieldAlt className=" text-purple-500" />
                      </div>
                      <span>Premium</span>
                    </div>
                  </div>
                  <button
                    className={carPageStyles.bookButton}
                    onClick={() =>
                      navigate(`/cars/${car.id}`, { state: { car } })
                    }
                  >
                    <span className={carPageStyles.buttonText}>Book Now</span>
                    <FaArrowRight className={carPageStyles.buttonIcon} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className={carPageStyles.decor1}></div>
          <div className={carPageStyles.decor2}></div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default CarsPage;
