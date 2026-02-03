import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import HouseholdDashboard from "./pages/HouseholdDashboard";
import MunicipalDashboard from "./pages/MunicipalDashboard";
import { useEffect, useState } from "react";
import { socket } from "./socket";

function App() {
  const [fill, setFill] = useState(0);

  useEffect(() => {
    fetch("http://localhost:5000/api/latest/BIN01")
      .then(res => res.json())
      .then(data => {
        if (data) setFill(data.fill_level);
      })
      .catch(err => console.error("Error fetching bin data:", err));

    socket.on("bin_update", data => {
      if (data.bin_id === "BIN01") {
        setFill(data.fill_level);
      }
    });

    return () => socket.off("bin_update");
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/household" element={<HouseholdDashboard fill={fill} />} />
        <Route path="/municipal" element={<MunicipalDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
