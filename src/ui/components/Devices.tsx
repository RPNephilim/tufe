import { Divider, List, ListItemButton, ListItemText } from "@mui/material";
import { useContext, useEffect, useState } from "react";
import { UserContext } from "../contexts/UserContext";
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import { RadioButtonUnchecked } from "@mui/icons-material";
import { PeerConnectionContext } from "../contexts/PeerConnectionContext";
import RefreshIcon from '@mui/icons-material/Refresh';
import './css/Devices.css'

function Devices(props: any) {
    const { getUser } = useContext(UserContext);
    const { getConnection, updateConnection } = useContext(PeerConnectionContext);
    const user = getUser();
    const devices = user?.devices || [];

    const thisDevice = localStorage.getItem("deviceName");

    const [selectedDevice, setSelectedDevice] = useState(thisDevice);
    const [deviceStatuses, setDeviceStatuses] = useState<Record<string, boolean>>({});

    const handleListItemClick = (
        event: React.MouseEvent<HTMLDivElement, MouseEvent>,
        deviceName: string,
    ) => {
        setSelectedDevice(deviceName);
    };


    const updateDevicesStatuses = () => {
        const connection = getConnection();
        if (connection && connection.serverConnection) {
            console.log("user: " + user.email)
            // connection.serverConnection.onmessage = (message: any) => {
            //     const response = message.data;
            //     console.log("device status: " + response)
            //     // Response format: "deviceName:true" or "deviceName:false"
            //     const [deviceName, isActive] = response.split(':');
            //     setDeviceStatuses(prev => ({
            //         ...prev,
            //         [deviceName]: isActive === "true"
            //     }));
            // };

            // Send status requests for each device
            devices.forEach((device: any) => {
                console.log("device: " + device.deviceName)
                let deviceStatusMessage = {
                    "action": "get-device-status",
                    "from": user.email + "+" + device.deviceName,
                }
                connection.serverConnection.send(JSON.stringify(deviceStatusMessage));
            });
        }
    }


    useEffect(() => {
        updateDevicesStatuses();
        props.setCurrentDevice(thisDevice)
    }, []);

    useEffect(() => {
        props.setCurrentDevice(selectedDevice)
        updateConnection({ peerId: user.email + "+" + selectedDevice })
    }, [selectedDevice]);

    return (
        <div className="devices-container">
            <div className="devices-header">
                <div className="devices-refresh-container" onClick={updateDevicesStatuses}>
                    <h2>Devices</h2>
                    <RefreshIcon />
                </div>
                <List component="nav" aria-label="main mailbox folders" className="devices-list">
                    {devices.filter((device: any) => device.deviceName !== thisDevice)
                        .map((device: any) => (
                            <ListItemButton
                                // Fix 1: Assign the unique deviceName to the key on the outermost loop element
                                key={device.deviceName}
                                // Fix 2: Dynamically check if this specific device is selected
                                selected={selectedDevice === device.deviceName}
                                // Fix 3: Pass the unique identifier to your click handler
                                onClick={(event) => handleListItemClick(event, device.deviceName)}
                            >
                                <ListItemText primary={device.deviceName} />
                                {deviceStatuses[device.deviceName] && <RadioButtonCheckedIcon color="primary" />}
                                {!deviceStatuses[device.deviceName] && <RadioButtonUnchecked />}
                            </ListItemButton>
                        ))}
                    <Divider />
                </List>
            </div>
            <ListItemButton sx={{ maxHeight: 'fit-content' }} selected={selectedDevice === thisDevice} onClick={(event) => handleListItemClick(event, thisDevice)}>
                <ListItemText primary={thisDevice} />
            </ListItemButton>

        </div>
    );
}
export default Devices;