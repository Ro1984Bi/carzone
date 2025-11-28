
import Navbar from './components/Navbar'
import { Route, Routes } from 'react-router-dom'
import AddCarPage from './pages/AddCarPage'
import ManageCarPage from './pages/ManageCarPage'
import BookingPage from './pages/BookingPage'

function App() {
  return (
    <>
    <Navbar />
    <Routes>
      <Route path="/" element={<AddCarPage />} />
      <Route path="/manage-cars" element={<ManageCarPage/>} />
      <Route path="/bookings" element={<BookingPage/>} />

    </Routes>
    </>
  )
}

export default App