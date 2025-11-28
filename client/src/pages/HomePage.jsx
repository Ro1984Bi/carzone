
import Footer from '../components/Footer'
import HomeBanner from '../components/HomeBanner'
import HomeCars from '../components/HomeCars'
import Navbar from '../components/Navbar'
import Testimonial from '../components/Testimonial'

function HomePage() {
  return (
    <div>
        <Navbar />
        <HomeBanner />
        <HomeCars />
        <Testimonial />
        <Footer />
    </div>
  )
}

export default HomePage