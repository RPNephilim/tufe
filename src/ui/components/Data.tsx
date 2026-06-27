import { useContext, useEffect, useState } from "react";
import { FileInfo } from "../data/Types";
import FolderIcon from '@mui/icons-material/Folder';
import TextSnippetIcon from '@mui/icons-material/TextSnippet';
import './css/Data.css'
import { getItemsForPath } from "../service/PeerConnectionService";
import { PeerConnectionContext } from "../contexts/PeerConnectionContext";
import { UserContext } from "../contexts/UserContext";

function Data(props: any) {
    const [currentPath, setCurrentPath] = useState<string>('');
    const [items, setItems] = useState<FileInfo[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const { updateConnection, getConnection } = useContext(PeerConnectionContext);
    const { getUser } = useContext(UserContext);

    // get recents from localstorage for current device

    // Load the home directory on mount
    useEffect(() => {
        console.log("current device: " + props.currentDevice);
        window.electronAPI.getHomePath().then((home) => {
            setCurrentPath(home);
        });
    }, []);


    // Fetch folders and files whenever currentPath changes
    useEffect(() => {
        if (!currentPath) return;

        const getDeviceData = async () => {
            setLoading(true);
            try {
                // Wrap the async call in try...catch
                let deviceData = await getItemsForPath(currentPath, { getConnection, updateConnection });
                setItems(deviceData);
            } catch (error) {
                // This catches the error and prevents the "Uncaught (in promise)" crash
                console.error("Failed to fetch device data:", error);

                // Optional: Handle error state here (e.g., setError(true))
            } finally {
                // This runs whether the code succeeds or crashes
                setLoading(false);
            }
        }

        getDeviceData();
    }, [currentPath, props.currentDevice]);

    // Navigate deeper into clicked folder
    const handleItemClick = async (item: FileInfo) => {
        if (item.isDirectory) {
            setCurrentPath(item.path);
        } else {
            try {
                await window.electronAPI.openExternalFile(item.path);
            } catch (err) {
                alert(`Could not open file: ${item.name}`);
            }
        }
    };

    // Go to parent directory
    const handleGoBack = () => {
        // Simple path string manipulation or you can expose path.dirname via preload
        const pathSegments = currentPath.split(/[/\\]/);
        pathSegments.pop();
        const parentPath = pathSegments.join('/') || '/';
        setCurrentPath(parentPath);
    };

    return (
        <div className="data-container">
            {
                items.map((item: FileInfo) => (
                    item.isDirectory ? (<div className="folder-container" key={item.name} onClick={() => handleItemClick(item)}>
                        <FolderIcon />
                        <p>{item.name}</p>
                    </div>)
                        : (<div className="file-container" key={item.name} onClick={() => handleItemClick(item)}>
                            <TextSnippetIcon />
                            <p>{item.name}</p>
                        </div>)
                ))
            }
        </div>
    )
}

export default Data;