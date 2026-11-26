import './App.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Faucet from './pages/Faucet'
import Events from './pages/Events'
import Pool from './pages/Pool'
import Guide from './pages/Guide'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Faucet />} />
        <Route path="/events" element={<Events/>} />
        <Route path="/pool" element={<Pool/>} />
        <Route path="/guide" element={<Guide/>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
