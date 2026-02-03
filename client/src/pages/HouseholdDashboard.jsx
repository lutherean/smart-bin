import React, { useState, useEffect } from "react";
import { socket } from "../socket";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import "./HouseholdDashboard.css";

const HouseholdDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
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
  const homeBinId = "HOME";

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
            const response = await fetch(`http://localhost:5000/api/latest/${homeBinId}_${cat.id}`);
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
            console.error(`Failed to fetch initial data for ${homeBinId}_${cat.id}:`, err);
          }
          return cat;
        })
      );
      setWasteCategories(updatedCategories);
    };

    fetchInitialData();

    // Socket listeners
    const handleBinUpdate = (data) => {
      // Check if this update is for the home bin
      if (data.bin_id && data.bin_id.startsWith(homeBinId)) {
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
  }, []);

  const alerts = wasteCategories
    .filter((cat) => cat.fillLevel >= 80)
    .map((cat, index) => ({
      id: index + 1,
      title: `${cat.name} Bin`,
      description: `Bin is at ${cat.fillLevel}% capacity. Collection recommended soon.`,
      updatedAt: `Updated ${cat.updatedAt}`,
      status: "FULL",
    }));

  return (
    <div className="household-dashboard">
      <header className="hh-header">
        <div className="hh-header-left">
          <div className="hh-app-icon">
            <span role="img" aria-label="bin">
              🗑️
            </span>
          </div>
          <div>
            <h1 className="hh-title">Smart Bin Monitor</h1>
            <p className="hh-subtitle">Household View</p>
          </div>
        </div>
        <div className="hh-header-right">
          <span className="hh-welcome">Welcome, User</span>
        </div>
      </header>

      <nav className="hh-tabs">
        <button
          className={`hh-tab ${activeTab === "dashboard" ? "hh-tab-active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
          type="button"
        >
          Dashboard
        </button>
        <button
          className={`hh-tab ${activeTab === "analytics" ? "hh-tab-active" : ""}`}
          onClick={() => setActiveTab("analytics")}
          type="button"
        >
          Analytics
        </button>
      </nav>

      {activeTab === "dashboard" ? (
        <>
          <section className="hh-connection-card">
            <div className="hh-connection-left">
              <div className="hh-online-pill">
                <span className="hh-status-dot hh-status-online" />
                <span>Online</span>
              </div>
              <div className="hh-connection-meta">
                <span>Last sync: {lastSyncTime}</span>
                <span className="hh-meta-separator">•</span>
                <span>
                  Location: <strong>Home</strong>
                </span>
              </div>
            </div>
          </section>

      <section className="hh-main-layout">
        <div className="hh-left-column">
          <section className="hh-card hh-alerts">
            <div className="hh-card-header">
              <h2>Active Alerts</h2>
              <div className="hh-alert-count">{alerts.length}</div>
            </div>
            <div className="hh-alerts-list">
              {alerts.map((alert) => (
                <div key={alert.id} className="hh-alert-card">
                  <div className="hh-alert-icon">!</div>
                  <div className="hh-alert-content">
                    <h3>{alert.title}</h3>
                    <p>{alert.description}</p>
                    <span className="hh-alert-updated">{alert.updatedAt}</span>
                  </div>
                  <div className="hh-alert-status">{alert.status}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="hh-card hh-waste">
            <div className="hh-card-header hh-waste-header">
              <h2>Waste Categories</h2>
              <div className="hh-legend">
                <div className="hh-legend-item">
                  <span className="hh-legend-dot level-low" />
                  <span>0-39%</span>
                </div>
                <div className="hh-legend-item">
                  <span className="hh-legend-dot level-medium" />
                  <span>40-79%</span>
                </div>
                <div className="hh-legend-item">
                  <span className="hh-legend-dot level-high" />
                  <span>80-100%</span>
                </div>
              </div>
            </div>

            <div className="hh-waste-grid">
              {wasteCategories.map((category) => (
                <div
                  key={category.id}
                  className={`hh-waste-card theme-${category.theme}`}
                >
                  <div className="hh-waste-card-header">
                    <span className="hh-waste-name">{category.name}</span>
                    <span className="hh-pill">{category.statusLabel}</span>
                  </div>
                  <div className="hh-waste-body">
                    <div className="hh-waste-meta">
                      <span className="hh-label">Fill Level</span>
                      <span className="hh-percentage">
                        {category.fillLevel}%
                      </span>
                    </div>
                    <div className="hh-progress-bar">
                      <div
                        className="hh-progress-fill"
                        style={{ width: `${category.fillLevel}%` }}
                      />
                    </div>
                    <div className="hh-waste-footer">
                      <span className="hh-updated">
                        Updated {category.updatedAt}
                      </span>
                      <span className="hh-capacity">
                        Capacity {category.capacityLabel}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="hh-system-column">
          <section className="hh-card hh-system-health">
            <div className="hh-card-header">
              <h2>System Health</h2>
            </div>
            <div className="hh-system-body">
              <div className="hh-system-row">
                <span className="hh-system-label">Sensor Status</span>
                <div className="hh-system-value hh-system-good">
                  <span className="hh-status-dot hh-status-online" />
                  <span>Active & Monitoring</span>
                </div>
              </div>
              <div className="hh-system-row">
                <span className="hh-system-label">Battery Level</span>
                <div className="hh-system-value hh-system-good">
                  <span className="hh-status-dot hh-status-online" />
                  <span>85%</span>
                </div>
              </div>
              <div className="hh-system-row">
                <span className="hh-system-label">System Status</span>
                <div className="hh-system-value hh-system-good">
                  <span className="hh-status-dot hh-status-online" />
                  <span>Operational</span>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </section>
        </>
      ) : (
        <HouseholdAnalyticsView />
      )}
    </div>
  );
};

const HouseholdAnalyticsView = () => {
  const exportToPDF = async () => {
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      // Add title
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Household Waste Management Report', pageWidth / 2, 20, { align: 'center' });
      
      // Add date
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      const currentDate = new Date().toLocaleDateString();
      pdf.text(`Generated on: ${currentDate}`, pageWidth / 2, 30, { align: 'center' });
      
      let yPosition = 45;
      
      // Capture and add metrics
      const metricsElement = document.querySelector('.hh-analytics-metrics-grid');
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
      const chartsElement = document.querySelector('.hh-analytics-charts-grid');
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
      const bottomElement = document.querySelector('.hh-analytics-bottom-section');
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
      pdf.save('household-waste-report.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const metrics = [
    {
      title: "Total Waste (Week)",
      value: "12 kg",
      change: "+5% from last week",
      changeType: "positive",
    },
    {
      title: "Collections",
      value: "3",
      change: "+1 this week",
      changeType: "neutral",
    },
    {
      title: "Recycling Rate",
      value: "65%",
      change: "+3% improvement",
      changeType: "positive",
    },
    {
      title: "Avg Fill Time",
      value: "4.5 days",
      subtitle: "Per category",
      changeType: "neutral",
    },
  ];

  const wasteDistribution = [
    { name: "Biodegradable", percentage: 35, color: "#16a34a" },
    { name: "Plastic", percentage: 25, color: "#2563eb" },
    { name: "Metal", percentage: 15, color: "#6b7280" },
    { name: "Paper", percentage: 25, color: "#f97316" },
  ];

  const dailyWasteData = [
    { day: "Mon", biodegradable: 2, plastic: 1.5, metal: 0.8, paper: 1.2 },
    { day: "Tue", biodegradable: 2.5, plastic: 1.8, metal: 1, paper: 1.5 },
    { day: "Wed", biodegradable: 3, plastic: 2, metal: 1.2, paper: 1.8 },
    { day: "Thu", biodegradable: 2.2, plastic: 1.6, metal: 0.9, paper: 1.3 },
    { day: "Fri", biodegradable: 3.5, plastic: 2.5, metal: 1.5, paper: 2 },
    { day: "Sat", biodegradable: 2.8, plastic: 2, metal: 1.1, paper: 1.6 },
    { day: "Sun", biodegradable: 2.3, plastic: 1.7, metal: 0.9, paper: 1.4 },
  ];

  const maxDailyValue = Math.max(
    ...dailyWasteData.map(
      (d) => d.biodegradable + d.plastic + d.metal + d.paper
    )
  );

  const collectionHistory = [
    {
      date: "2026-01-14",
      time: "09:30 AM",
      type: "Scheduled",
      categories: "Paper, Plastic",
      weight: "4.5 kg",
    },
    {
      date: "2026-01-11",
      time: "02:15 PM",
      type: "Scheduled",
      categories: "Biodegradable",
      weight: "3.2 kg",
    },
    {
      date: "2026-01-07",
      time: "10:00 AM",
      type: "Scheduled",
      categories: "Metal, Plastic",
      weight: "2.8 kg",
    },
    {
      date: "2026-01-04",
      time: "03:45 PM",
      type: "Scheduled",
      categories: "Paper",
      weight: "1.8 kg",
    },
  ];

  const environmentalImpact = [
    {
      value: "42 kg",
      label: "CO2 Saved",
      sublabel: "Through recycling",
      color: "#16a34a",
    },
    {
      value: "15",
      label: "Trees Equivalent",
      sublabel: "Carbon offset",
      color: "#2563eb",
    },
    {
      value: "234 L",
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
    <div className="hh-analytics-view">
      <div className="hh-analytics-header">
        <div>
          <h1 className="hh-analytics-title">Analytics & Reports</h1>
          <p className="hh-analytics-subtitle">
            Household waste management insights
          </p>
        </div>
        <div className="hh-analytics-controls">
          <div className="hh-analytics-date-filter">
            <span className="hh-analytics-calendar-icon">📅</span>
            <select className="hh-analytics-dropdown">
              <option>Weekly</option>
              <option>Monthly</option>
              <option>Yearly</option>
            </select>
          </div>
          <button className="hh-analytics-export-btn hh-analytics-export-pdf" onClick={exportToPDF}>
            Export PDF
          </button>
          <button className="hh-analytics-export-btn hh-analytics-export-csv">
            Export CSV
          </button>
        </div>
      </div>

      <div className="hh-analytics-metrics-grid">
        {metrics.map((metric, index) => (
          <div key={index} className="hh-analytics-metric-card">
            <div className="hh-analytics-metric-header">
              <h3 className="hh-analytics-metric-title">{metric.title}</h3>
              <span className="hh-analytics-trend-icon">📈</span>
            </div>
            <div className="hh-analytics-metric-value">{metric.value}</div>
            {metric.subtitle && (
              <div className="hh-analytics-metric-subtitle">{metric.subtitle}</div>
            )}
            {metric.change && (
              <div
                className={`hh-analytics-metric-change hh-analytics-metric-change-${metric.changeType}`}
              >
                {metric.change}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="hh-analytics-charts-grid">
        <div className="hh-analytics-chart-card">
          <h2 className="hh-analytics-chart-title">Waste Distribution</h2>
          <div className="hh-analytics-pie-chart">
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
          <div className="hh-analytics-pie-legend">
            {wasteDistribution.map((item, index) => (
              <div key={index} className="hh-analytics-legend-item">
                <span
                  className="hh-analytics-legend-dot"
                  style={{ background: item.color }}
                />
                <span className="hh-analytics-legend-text">
                  {item.name} {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="hh-analytics-chart-card">
          <h2 className="hh-analytics-chart-title">Daily Waste by Category</h2>
          <div className="hh-analytics-bar-chart">
            <div className="hh-analytics-bar-chart-y-axis">
              {[0, 2, 4, 6, 8, 10].map((val) => (
                <div key={val} className="hh-analytics-y-axis-label">
                  {val}
                </div>
              ))}
            </div>
            <div className="hh-analytics-bar-chart-bars">
              {dailyWasteData.map((day, index) => {
                const total =
                  day.biodegradable +
                  day.plastic +
                  day.metal +
                  day.paper;
                const height = (total / maxDailyValue) * 100;

                return (
                  <div key={index} className="hh-analytics-bar-group">
                    <div
                      className="hh-analytics-stacked-bar"
                      style={{ height: `${height}%` }}
                    >
                      <div
                        className="hh-analytics-bar-segment hh-analytics-bar-biodegradable"
                        style={{
                          height: `${(day.biodegradable / total) * 100}%`,
                        }}
                      />
                      <div
                        className="hh-analytics-bar-segment hh-analytics-bar-plastic"
                        style={{ height: `${(day.plastic / total) * 100}%` }}
                      />
                      <div
                        className="hh-analytics-bar-segment hh-analytics-bar-metal"
                        style={{ height: `${(day.metal / total) * 100}%` }}
                      />
                      <div
                        className="hh-analytics-bar-segment hh-analytics-bar-paper"
                        style={{ height: `${(day.paper / total) * 100}%` }}
                      />
                    </div>
                    <div className="hh-analytics-bar-label">{day.day}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hh-analytics-bar-legend">
            {wasteDistribution.map((item, index) => (
              <div key={index} className="hh-analytics-legend-item">
                <span
                  className="hh-analytics-legend-dot"
                  style={{ background: item.color }}
                />
                <span className="hh-analytics-legend-text">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="hh-analytics-bottom-section">
        <div className="hh-analytics-table-card">
          <h2 className="hh-analytics-section-title">Collection History</h2>
          <table className="hh-analytics-table">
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
                    <span className="hh-analytics-type-badge hh-analytics-type-scheduled">
                      {collection.type}
                    </span>
                  </td>
                  <td>{collection.categories}</td>
                  <td className="hh-analytics-weight-cell">
                    <strong>{collection.weight}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="hh-analytics-impact-card">
          <h2 className="hh-analytics-section-title">Environmental Impact</h2>
          <div className="hh-analytics-impact-grid">
            {environmentalImpact.map((impact, index) => (
              <div key={index} className="hh-analytics-impact-item">
                <div
                  className="hh-analytics-impact-value"
                  style={{ color: impact.color }}
                >
                  {impact.value}
                </div>
                <div className="hh-analytics-impact-label">{impact.label}</div>
                <div className="hh-analytics-impact-sublabel">{impact.sublabel}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HouseholdDashboard;
