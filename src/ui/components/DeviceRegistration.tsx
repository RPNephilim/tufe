import { Button, TextField } from "@mui/material";
import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PeerConnectionContext } from "../contexts/PeerConnectionContext";
import { DeviceType, UserContext } from "../contexts/UserContext";

function DeviceRegistration() {

  const [deviceName, setDeviceName] = useState("");
  const [isDeviceRegistered, setIsDeviceRegistered] = useState(false);
  const { getConnection, updateConnection } = useContext(PeerConnectionContext);
  const { getUser, updateUser } = useContext(UserContext);

  const navigate = useNavigate();

  const handleAddDevice = async () => {
    if (deviceName.trim() === "") {
      alert("Device name cannot be empty!");
      return;
    }
    localStorage.setItem("deviceName", deviceName);
    await registerDevice(deviceName);
    setIsDeviceRegistered(true);
    updateConnection({ userId: getUser()?.email + "+" + deviceName }); // Update userId in connection context
    await addDeviceToUser(deviceName); // Add the device to the user's device list
    updateUser({ email: getUser()?.email, devices: [...(getUser()?.devices || []), { deviceName, active: true }] });
  }

  const registerDevice = async (deviceName: string) => {
    if (deviceName) {
      console.log("Registering device with name:", deviceName);
      const connection = getConnection();
      const user = getUser();
      if (connection && connection.serverConnection) {
        const registerMessage = {
          action: 'register',
          from: user?.email + "+" + deviceName
        };
        connection.serverConnection.send(JSON.stringify(registerMessage));
        console.log('Sent device registration message to signaling server:', registerMessage);

      } else {
        console.error('No server connection available for device registration');
      }
    }
  }

  const addDeviceToUser = async (deviceName: string) => {
    const connection = getConnection();
    const user = getUser();
    if (connection && connection.serverConnection) {
      const addDeviceMessage = {
        action: 'add-device',
        email: user?.email,
        deviceName: deviceName
      };
      connection.serverConnection.send(JSON.stringify(addDeviceMessage));
      console.log('Sent add device message to signaling server:', addDeviceMessage);
    }
  };



  useEffect(() => {
    if (isDeviceRegistered) {
      navigate("/dashboard");
    }
  }, [isDeviceRegistered, navigate]);

  useEffect(() => {

    const initializeDevice = async () => {
      const name = localStorage.getItem("deviceName");
      
      const currentDevices = getUser()?.devices || [];
      const updatedDevices = currentDevices.map((device: DeviceType) => {
        if (device.deviceName === name) {
          return { ...device, active: true }; // Update active status to true
        }
        return device; // Leave other devices exactly as they are
      });
      if (name) {
        console.log("Found device name in localStorage:", name);
        setDeviceName(name);
        await registerDevice(name);
        setIsDeviceRegistered(true);
        updateConnection({ userId: getUser()?.email + "+" + name }); // Update userId in connection context
        updateUser({ email: getUser()?.email, devices: updatedDevices });
      }
    };

    initializeDevice();
  }, []);

  return (
    <div className="device-registration-form">
      <p>No device name found</p>
      <TextField id="device-name" label="Device Name" variant="outlined" value={deviceName} onChange={(e) => setDeviceName(e.target.value)} />
      <Button variant="contained" onClick={handleAddDevice}>
        Add Device
      </Button>
    </div>
  );
}

export default DeviceRegistration;