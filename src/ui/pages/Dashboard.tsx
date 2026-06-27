import { useState } from "react";
import Contents from "../components/Contents";
import Data from "../components/Data";
import Devices from "../components/Devices";
import './css/Dashboard.css'

function Dashboard() {
  const [currentDevice, setCurrentDevice] = useState("");

  return (
    <div className="dashboard-container">
      <Devices currentDevice={currentDevice} setCurrentDevice={setCurrentDevice}/>
      <Contents currentDevice={currentDevice}/>
      <Data currentDevice={currentDevice}/>
    </div>
  );
}

export default Dashboard;