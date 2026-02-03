import React, { useState, useEffect } from "react";
import { socket } from "../socket";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import "./MunicipalDashboard.css";

const MunicipalDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedBin, setSelectedBin] = useState("BIN01");
  const [showBinSelector, setShowBinSelector] = useState(false);
  
  const binLocations = [
    { id: "BIN01", name: "Location A", address: "Main Street" },
    { id: "BIN02", name: "Location B", address: "Park Avenue" },
    { id: "BIN03", name: "Location C", address: "City Center" },
    { id: "BIN04", name: "Location D", address: "Shopping District" },
    { id: "BIN05", name: "Location E", address: "Industrial Zone" },
  ];
  
  const [wasteCategories, setWasteCategories] = useState([
    {
      id: "BIO",
      name: "Biodegradable",
      theme: "green",
      fillLevel: 0,
      statusLabel: "Empty",
      capacityLabel: "100% remaining",
      updatedAt: "Never",
    },
    {
      id: "PLA",
      name: "Plastic",
      theme: "blue",
      fillLevel: 0,
      statusLabel: "Empty",
      capacityLabel: "100% remaining",
      updatedAt: "Never",
    },
    {
      id: "MET",
      name: "Metal",
      theme: "gray",
      fillLevel: 0,
      statusLabel: "Empty",
      capacityLabel: "100% remaining",
      updatedAt: "Never",
    },
    {
      id: "PAP",
      name: "Paper",
      theme: "orange",
      fillLevel: 0,
      statusLabel: "Empty",
      capacityLabel: "100% remaining",
      updatedAt: "Never",
    },
  ]);

  const [lastSyncTime, setLastSyncTime] = useState("Never");
  const binId = selectedBin;

  const getStatusLabel = (level) => {
    if (level >= 80) return "Full";
    if (level >= 40) return "Half";
    return "Empty";
  };

  useEffect(() => {
    // Initial fetch for all categories
    const fetchInitialData = async () => {
      const updatedCategories = await Promise.all(
        wasteCategories.map(async (cat) => {
          try {
            const response = await fetch(`http://localhost:5000/api/latest/${selectedBin}_${cat.id}`);
            if (response.ok) {
              const data = await response.json();
              if (data) {
                return {
                  ...cat,
                  fillLevel: data.fill_level,
                  statusLabel: getStatusLabel(data.fill_level),
                  capacityLabel: `${100 - data.fill_level}% remaining`,
                  updatedAt: new Date(data.created_at || Date.now()).toLocaleTimeString(),
                };
              }
            }
          } catch (err) {
            console.error(`Failed to fetch initial data for ${selectedBin}_${cat.id}:`, err);
          }
          return cat;
        })
      );
      setWasteCategories(updatedCategories);
    };

    fetchInitialData();

    // Socket listeners
    const handleBinUpdate = (data) => {
      // Check if this update is for the currently selected bin
      if (data.bin_id && data.bin_id.startsWith(selectedBin)) {
        const categoryType = data.bin_id.split('_')[1];
        setWasteCategories((prev) =>
          prev.map((cat) => {
            if (cat.id === categoryType) {
              const now = new Date().toLocaleTimeString();
              setLastSyncTime(now);
              return {
                ...cat,
                fillLevel: data.fill_level,
                statusLabel: getStatusLabel(data.fill_level),
                capacityLabel: `${100 - data.fill_level}% remaining`,
                updatedAt: now,
              };
            }
            return cat;
          })
        );
      }
    };

    socket.on("bin_update", handleBinUpdate);

    return () => {
      socket.off("bin_update", handleBinUpdate);
    };
  }, [selectedBin]);

  const alerts = wasteCategories
    .filter((cat) => cat.fillLevel >= 80)
    .map((cat, index) => ({
      id: index + 1,
      title: `${cat.name} Bin`,
      description: `Bin is at ${cat.fillLevel}% capacity. Collection recommended soon.`,
      updatedAt: `Updated ${cat.updatedAt}`,
      status: "FULL",
    }));

  const systemHealth = {
    sensorStatus: "Active & Monitoring",
    motorStatus: "Operating Normally",
    batteryLevel: 85,
    systemStatus: "System Operational",
  };

  return (
    <div className="municipal-dashboard">
      <header className="md-header">
        <div className="md-header-left">
          <div className="md-app-icon">
            <span role="img" aria-label="bin">
              🗑️
            </span>
          </div>
          <div>
            <h1 className="md-title">Smart Bin Monitor</h1>
            <p className="md-subtitle">Municipal View</p>
          </div>
        </div>
        <div className="md-header-right">
          <span className="md-welcome">Welcome, raghav</span>
          <button className="md-logout-btn">Logout</button>
        </div>
      </header>

      <nav className="md-tabs">
        <button
          className={`md-tab ${activeTab === "dashboard" ? "md-tab-active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
          type="button"
        >
          Dashboard
        </button>
        <button
          className={`md-tab ${activeTab === "analytics" ? "md-tab-active" : ""}`}
          onClick={() => setActiveTab("analytics")}
          type="button"
        >
          Analytics
        </button>
      </nav>

      {activeTab === "dashboard" ? (
        <>
          <section className="md-connection-card">
            <div className="md-connection-left">
              <div className="md-online-pill">
                <span className="md-status-dot md-status-online" />
                <span>Online</span>
              </div>
              <div className="md-connection-meta">
                <span>Last sync: {lastSyncTime}</span>
                <span className="md-meta-separator">•</span>
                <span>
                  Bin ID: <strong>{binId}</strong>
                </span>
              </div>
            </div>
            <div className="md-connection-buttons">
              <button 
                className="md-change-bin-btn" 
                type="button"
                onClick={() => setShowBinSelector(!showBinSelector)}
              >
                Change Bins
              </button>
              <button className="md-toggle-btn" type="button">
                Toggle Connection
              </button>
            </div>
          </section>

          {showBinSelector && (
            <section className="md-bin-selector">
              <h3>Select Bin Location</h3>
              <div className="md-bin-grid">
                {binLocations.map((bin) => (
                  <div
                    key={bin.id}
                    className={`md-bin-card ${selectedBin === bin.id ? 'md-bin-selected' : ''}`}
                    onClick={() => {
                      setSelectedBin(bin.id);
                      setShowBinSelector(false);
                    }}
                  >
                    <div className="md-bin-icon">🗑️</div>
                    <div className="md-bin-info">
                      <h4>{bin.name}</h4>
                      <p>{bin.address}</p>
                      <span className="md-bin-id">{bin.id}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="md-main-layout">
            <div className="md-left-column">
              <section className="md-card md-alerts">
                <div className="md-card-header">
                  <h2>Active Alerts</h2>
                  <div className="md-alert-count">{alerts.length}</div>
                </div>
                <div className="md-alerts-list">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="md-alert-card">
                      <div className="md-alert-icon">!</div>
                      <div className="md-alert-content">
                        <h3>{alert.title}</h3>
                        <p>{alert.description}</p>
                        <span className="md-alert-updated">{alert.updatedAt}</span>
                      </div>
                      <div className="md-alert-status">{alert.status}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="md-card md-waste">
                <div className="md-card-header md-waste-header">
                  <h2>Waste Categories</h2>
                  <div className="md-legend">
                    <div className="md-legend-item">
                      <span className="md-legend-dot level-low" />
                      <span>0-39%</span>
                    </div>
                    <div className="md-legend-item">
                      <span className="md-legend-dot level-medium" />
                      <span>40-79%</span>
                    </div>
                    <div className="md-legend-item">
                      <span className="md-legend-dot level-high" />
                      <span>80-100%</span>
                    </div>
                  </div>
                </div>

                <div className="md-waste-grid">
                  {wasteCategories.map((category) => (
                    <div
                      key={category.id}
                      className={`md-waste-card theme-${category.theme}`}
                    >
                      <div className="md-waste-card-header">
                        <span className="md-waste-name">{category.name}</span>
                        <span className="md-pill">{category.statusLabel}</span>
                      </div>
                      <div className="md-waste-body">
                        <div className="md-waste-meta">
                          <span className="md-label">Fill Level</span>
                          <span className="md-percentage">
                            {category.fillLevel}%
                          </span>
                        </div>
                        <div className="md-progress-bar">
                          <div
                            className="md-progress-fill"
                            style={{ width: `${category.fillLevel}%` }}
                          />
                        </div>
                        <div className="md-waste-footer">
                          <span className="md-updated">
                            Updated {category.updatedAt}
                          </span>
                          <span className="md-capacity">
                            Capacity {category.capacityLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <aside className="md-system-column">
              <section className="md-card md-system-health">
                <div className="md-card-header">
                  <h2>System Health</h2>
                </div>
                <div className="md-system-body">
                  <div className="md-system-row">
                    <span className="md-system-label">Sensor Status</span>
                    <div className="md-system-value md-system-good">
                      <span className="md-status-dot md-status-online" />
                      <span>{systemHealth.sensorStatus}</span>
                    </div>
                  </div>
                  <div className="md-system-row">
                    <span className="md-system-label">Motor Status</span>
                    <div className="md-system-value md-system-good">
                      <span className="md-status-dot md-status-online" />
                      <span>{systemHealth.motorStatus}</span>
                    </div>
                  </div>
                  <div className="md-system-row md-battery-row">
                    <div className="md-battery-header">
                      <span className="md-system-label">Battery Level</span>
                      <span className="md-battery-percentage">
                        {systemHealth.batteryLevel}%
                      </span>
                    </div>
                    <div className="md-battery-bar">
                      <div
                        className="md-battery-fill"
                        style={{ width: `${systemHealth.batteryLevel}%` }}
                      />
                    </div>
                    <span className="md-system-status-text">
                      {systemHealth.systemStatus}
                    </span>
                  </div>
                </div>
              </section>
            </aside>
          </section>
        </>
      ) : (
        <AnalyticsView />
      )}
    </div>
  );
};

const AnalyticsView = () => {
  const exportToPDF = async () => {
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      // Add title
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Municipal Waste Management Report', pageWidth / 2, 20, { align: 'center' });
      
      // Add date
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      const currentDate = new Date().toLocaleDateString();
      pdf.text(`Generated on: ${currentDate}`, pageWidth / 2, 30, { align: 'center' });
      
      let yPosition = 45;
      
      // Capture and add metrics
      const metricsElement = document.querySelector('.analytics-metrics-grid');
      if (metricsElement) {
        try {
          const metricsCanvas = await html2canvas(metricsElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            allowTaint: true
          });
          const metricsImgData = metricsCanvas.toDataURL('image/png');
          const metricsWidth = pageWidth - 40;
          const metricsHeight = (metricsCanvas.height * metricsWidth) / metricsCanvas.width;
          
          if (yPosition + metricsHeight > pageHeight - 20) {
            pdf.addPage();
            yPosition = 20;
          }
          
          pdf.addImage(metricsImgData, 'PNG', 20, yPosition, metricsWidth, metricsHeight);
          yPosition += metricsHeight + 15;
        } catch (error) {
          console.error('Error capturing metrics:', error);
          pdf.text('Metrics section could not be captured', 20, yPosition);
          yPosition += 20;
        }
      }
      
      // Capture and add charts
      const chartsElement = document.querySelector('.analytics-charts-grid');
      if (chartsElement) {
        try {
          const chartsCanvas = await html2canvas(chartsElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            allowTaint: true
          });
          const chartsImgData = chartsCanvas.toDataURL('image/png');
          const chartsWidth = pageWidth - 40;
          const chartsHeight = (chartsCanvas.height * chartsWidth) / chartsCanvas.width;
          
          if (yPosition + chartsHeight > pageHeight - 20) {
            pdf.addPage();
            yPosition = 20;
          }
          
          pdf.addImage(chartsImgData, 'PNG', 20, yPosition, chartsWidth, chartsHeight);
          yPosition += chartsHeight + 15;
        } catch (error) {
          console.error('Error capturing charts:', error);
          pdf.text('Charts section could not be captured', 20, yPosition);
          yPosition += 20;
        }
      }
      
      // Capture and add bottom section
      const bottomElement = document.querySelector('.analytics-bottom-section');
      if (bottomElement) {
        try {
          const bottomCanvas = await html2canvas(bottomElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            allowTaint: true
          });
          const bottomImgData = bottomCanvas.toDataURL('image/png');
          const bottomWidth = pageWidth - 40;
          const bottomHeight = (bottomCanvas.height * bottomWidth) / bottomCanvas.width;
          
          if (yPosition + bottomHeight > pageHeight - 20) {
            pdf.addPage();
            yPosition = 20;
          }
          
          pdf.addImage(bottomImgData, 'PNG', 20, yPosition, bottomWidth, bottomHeight);
        } catch (error) {
          console.error('Error capturing bottom section:', error);
          pdf.text('Bottom section could not be captured', 20, yPosition);
        }
      }
      
      // Save the PDF
      pdf.save('municipal-waste-report.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const metrics = [
    {
      title: "Total Waste (Week)",
      value: "126 kg",
      change: "+12% from last week",
      changeType: "positive",
    },
    {
      title: "Collections",
      value: "18",
      change: "+3 this week",
      changeType: "neutral",
    },
    {
      title: "Recycling Rate",
      value: "78%",
      change: "+5% improvement",
      changeType: "positive",
    },
    {
      title: "Avg Fill Time",
      value: "3.2 days",
      subtitle: "Per category",
      changeType: "neutral",
    },
  ];

  const wasteDistribution = [
    { name: "Biodegradable", percentage: 22, color: "#16a34a" },
    { name: "Plastic", percentage: 20, color: "#2563eb" },
    { name: "Metal", percentage: 11, color: "#6b7280" },
    { name: "Paper", percentage: 17, color: "#f97316" },
    { name: "Glass", percentage: 13, color: "#9333ea" },
    { name: "E-Waste", percentage: 9, color: "#dc2626" },
    { name: "Textiles", percentage: 8, color: "#ec4899" },
    { name: "Organic", percentage: 10, color: "#84cc16" },
  ];

  const dailyWasteData = [
    { day: "Mon", biodegradable: 12, plastic: 10, metal: 5, paper: 8, glass: 6, ewaste: 3, textiles: 4, organic: 7 },
    { day: "Tue", biodegradable: 15, plastic: 12, metal: 6, paper: 9, glass: 7, ewaste: 4, textiles: 5, organic: 8 },
    { day: "Wed", biodegradable: 18, plastic: 14, metal: 7, paper: 11, glass: 8, ewaste: 5, textiles: 6, organic: 9 },
    { day: "Thu", biodegradable: 14, plastic: 11, metal: 5, paper: 10, glass: 6, ewaste: 3, textiles: 4, organic: 7 },
    { day: "Fri", biodegradable: 20, plastic: 16, metal: 8, paper: 12, glass: 9, ewaste: 6, textiles: 7, organic: 10 },
    { day: "Sat", biodegradable: 16, plastic: 13, metal: 6, paper: 9, glass: 7, ewaste: 4, textiles: 5, organic: 8 },
    { day: "Sun", biodegradable: 13, plastic: 10, metal: 5, paper: 8, glass: 6, ewaste: 3, textiles: 4, organic: 7 },
  ];

  const maxDailyValue = Math.max(
    ...dailyWasteData.map(
      (d) => d.biodegradable + d.plastic + d.metal + d.paper + d.glass + d.ewaste + d.textiles + d.organic
    )
  );

  const collectionHistory = [
    {
      date: "2026-01-14",
      time: "09:30 AM",
      type: "Scheduled",
      categories: "Paper, Plastic",
      weight: "45 kg",
    },
    {
      date: "2026-01-11",
      time: "02:15 PM",
      type: "Emergency",
      categories: "Biodegradable",
      weight: "32 kg",
    },
    {
      date: "2026-01-07",
      time: "10:00 AM",
      type: "Scheduled",
      categories: "Metal, Plastic",
      weight: "28 kg",
    },
    {
      date: "2026-01-04",
      time: "03:45 PM",
      type: "Scheduled",
      categories: "Paper",
      weight: "18 kg",
    },
    {
      date: "2025-12-31",
      time: "11:20 AM",
      type: "Scheduled",
      categories: "Biodegradable, Plastic",
      weight: "52 kg",
    },
  ];

  const environmentalImpact = [
    {
      value: "428 kg",
      label: "CO2 Saved",
      sublabel: "Through recycling",
      color: "#16a34a",
    },
    {
      value: "156",
      label: "Trees Equivalent",
      sublabel: "Carbon offset",
      color: "#2563eb",
    },
    {
      value: "2,340 L",
      label: "Water Saved",
      sublabel: "Paper recycling",
      color: "#16a34a",
    },
  ];

  // Calculate pie chart angles
  let currentAngle = 0;
  const pieSegments = wasteDistribution.map((item) => {
    const angle = (item.percentage / 100) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;
    return { ...item, startAngle, angle };
  });

  return (
    <div className="analytics-view">
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title">Analytics & Reports</h1>
          <p className="analytics-subtitle">
            Comprehensive waste management insights
          </p>
        </div>
        <div className="analytics-controls">
          <div className="analytics-date-filter">
            <span className="analytics-calendar-icon">📅</span>
            <select className="analytics-dropdown">
              <option>Weekly</option>
              <option>Monthly</option>
              <option>Yearly</option>
            </select>
          </div>
          <button className="analytics-export-btn analytics-export-pdf" onClick={exportToPDF}>
            Export PDF
          </button>
          <button className="analytics-export-btn analytics-export-csv">
            Export CSV
          </button>
        </div>
      </div>

      <div className="analytics-metrics-grid">
        {metrics.map((metric, index) => (
          <div key={index} className="analytics-metric-card">
            <div className="analytics-metric-header">
              <h3 className="analytics-metric-title">{metric.title}</h3>
              <span className="analytics-trend-icon">📈</span>
            </div>
            <div className="analytics-metric-value">{metric.value}</div>
            {metric.subtitle && (
              <div className="analytics-metric-subtitle">{metric.subtitle}</div>
            )}
            {metric.change && (
              <div
                className={`analytics-metric-change analytics-metric-change-${metric.changeType}`}
              >
                {metric.change}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="analytics-charts-grid">
        <div className="analytics-chart-card">
          <h2 className="analytics-chart-title">Waste Distribution</h2>
          <div className="analytics-pie-chart">
            <svg width="200" height="200" viewBox="0 0 200 200">
              {pieSegments.map((segment, index) => {
                const startAngleRad = ((segment.startAngle - 90) * Math.PI) / 180;
                const endAngleRad =
                  ((segment.startAngle + segment.angle - 90) * Math.PI) / 180;
                const x1 = 100 + 80 * Math.cos(startAngleRad);
                const y1 = 100 + 80 * Math.sin(startAngleRad);
                const x2 = 100 + 80 * Math.cos(endAngleRad);
                const y2 = 100 + 80 * Math.sin(endAngleRad);
                const largeArc = segment.angle > 180 ? 1 : 0;

                return (
                  <path
                    key={index}
                    d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={segment.color}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>
          <div className="analytics-pie-legend">
            {wasteDistribution.map((item, index) => (
              <div key={index} className="analytics-legend-item">
                <span
                  className="analytics-legend-dot"
                  style={{ background: item.color }}
                />
                <span className="analytics-legend-text">
                  {item.name} {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-chart-card">
          <h2 className="analytics-chart-title">Daily Waste by Category</h2>
          <div className="analytics-bar-chart">
            <div className="analytics-bar-chart-y-axis">
              {[0, 12, 24, 36, 48, 60].map((val) => (
                <div key={val} className="analytics-y-axis-label">
                  {val}
                </div>
              ))}
            </div>
            <div className="analytics-bar-chart-bars">
              {dailyWasteData.map((day, index) => {
                const total =
                  day.biodegradable +
                  day.plastic +
                  day.metal +
                  day.paper +
                  day.glass +
                  day.ewaste +
                  day.textiles +
                  day.organic;
                const height = (total / maxDailyValue) * 100;

                return (
                  <div key={index} className="analytics-bar-group">
                    <div
                      className="analytics-stacked-bar"
                      style={{ height: `${height}%` }}
                    >
                      <div
                        className="analytics-bar-segment analytics-bar-biodegradable"
                        style={{
                          height: `${(day.biodegradable / total) * 100}%`,
                        }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-plastic"
                        style={{ height: `${(day.plastic / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-metal"
                        style={{ height: `${(day.metal / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-paper"
                        style={{ height: `${(day.paper / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-glass"
                        style={{ height: `${(day.glass / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-ewaste"
                        style={{ height: `${(day.ewaste / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-textiles"
                        style={{ height: `${(day.textiles / total) * 100}%` }}
                      />
                      <div
                        className="analytics-bar-segment analytics-bar-organic"
                        style={{ height: `${(day.organic / total) * 100}%` }}
                      />
                    </div>
                    <div className="analytics-bar-label">{day.day}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="analytics-bar-legend">
            {wasteDistribution.map((item, index) => (
              <div key={index} className="analytics-legend-item">
                <span
                  className="analytics-legend-dot"
                  style={{ background: item.color }}
                />
                <span className="analytics-legend-text">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="analytics-bottom-section">
        <div className="analytics-table-card">
          <h2 className="analytics-section-title">Collection History</h2>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>TIME</th>
                <th>TYPE</th>
                <th>CATEGORIES</th>
                <th>WEIGHT</th>
              </tr>
            </thead>
            <tbody>
              {collectionHistory.map((collection, index) => (
                <tr key={index}>
                  <td>{collection.date}</td>
                  <td>{collection.time}</td>
                  <td>
                    <span
                      className={`analytics-type-badge ${collection.type === "Emergency"
                        ? "analytics-type-emergency"
                        : "analytics-type-scheduled"
                        }`}
                    >
                      {collection.type}
                    </span>
                  </td>
                  <td>{collection.categories}</td>
                  <td className="analytics-weight-cell">
                    <strong>{collection.weight}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="analytics-impact-card">
          <h2 className="analytics-section-title">Environmental Impact</h2>
          <div className="analytics-impact-grid">
            {environmentalImpact.map((impact, index) => (
              <div key={index} className="analytics-impact-item">
                <div
                  className="analytics-impact-value"
                  style={{ color: impact.color }}
                >
                  {impact.value}
                </div>
                <div className="analytics-impact-label">{impact.label}</div>
                <div className="analytics-impact-sublabel">{impact.sublabel}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MunicipalDashboard;
