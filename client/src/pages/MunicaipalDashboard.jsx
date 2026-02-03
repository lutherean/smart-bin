import React from "react";
import "./MunicipalDashboard.css";

const MunicipalDashboard = () => {
  const bins = [
    { id: 1, area: "Zone A", fillLevel: 85 },
    { id: 2, area: "Zone B", fillLevel: 40 },
    { id: 3, area: "Zone C", fillLevel: 95 },
  ];

  return (
    <div className="dashboard-container">
      <h2>Municipal Dashboard</h2>

      <div className="bin-grid">
        {bins.map((bin) => (
          <div key={bin.id} className="bin-card">
            <h3>{bin.area}</h3>
            <progress value={bin.fillLevel} max="100"></progress>
            <p>{bin.fillLevel}% Full</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MunicipalDashboard;
