import properties from '../data/properties.json';
import { FileInfo } from '../data/Types';

declare global {
    interface Window {
        electronAPI?: {
            cleanup: (callback: () => void) => void;
            sendCleanupDone: () => void;
            readDirectory: (targetPath: string) => Promise<FileInfo[]>;
            getHomePath: () => Promise<string>;
            openExternalFile: (filePath: string) => Promise<void>;
        };
    }
}

let currentServerConnection: WebSocket | null = null;

export const establishServerConnection = async (payload: any, context: any) => {
    return new Promise((resolve, reject) => {

        const { updateConnection } = context;
        const loginUrl = properties.signalingServerUrl
        const serverConnection = new WebSocket(loginUrl);


        serverConnection.onopen = () => {
            currentServerConnection = serverConnection;
            updateConnection({ serverConnection: serverConnection });
            console.log('Connected to signaling server');

            serverConnection.send(JSON.stringify(payload));
            console.log('Sent message to signaling server:', payload.action);
        };

        serverConnection.onmessage = async (message) => {
            if (!message.data) {
                console.log('Received empty message from signaling server');
                return;
            }

            console.log('Received message from signaling server:', message);
            try {
                const response = JSON.parse(message.data);
                console.log('Received message from signaling server:', response);

                if (response.action === 'offer') {
                    await handleOffer(response, context);
                } else if (response.action === 'answer') {
                    await handleAnswer(response, context);
                } else if (response.action === 'ice-candidate') {
                    await handleIceCandidate(response, context);
                } else if (response.action === 'peer-registered') {
                    console.log("Successfully registered Peer!!!");
                } else {
                    resolve(message)
                }
            } catch (error) {
                resolve(message);  // ← Resolve the Promise with the message
            }

        };

        serverConnection.onerror = (error) => {
            console.error('WebSocket error:', error);
            reject(error);  // ← Reject if there's an error
        };

        serverConnection.onclose = () => {
            console.log('Disconnected from signaling server');
            currentServerConnection = null;
            updateConnection({ serverConnection: null });
        }
    });
}

const establishPeerConnection = async (context: any) => {
    //TODO: check if peerDevice is connected to signaling server. 

    const { updateConnection, getConnection } = context;
    const connection = getConnection();
    const peerConnection = new RTCPeerConnection(properties.configuration);

    peerConnection.onicecandidate = (event) => {
        if (event.candidate && connection.serverConnection) {
            const message = {
                action: 'ice-candidate',
                from: connection.userId,
                to: connection.peerId,
                data: event.candidate
            };
            connection.serverConnection.send(JSON.stringify(message));
        }
    };

    peerConnection.onconnectionstatechange = () => {
        console.log('Peer connection state changed:', peerConnection.connectionState);
        if (peerConnection.connectionState === 'connected') {
            console.log('Peers connected!');
        }
        else if (peerConnection.connectionState === 'disconnected' || peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'closed') {
            console.warn('Peer connection ended: ', peerConnection.connectionState);
            updateConnection({
                connectionMode: '',
                peerConnection: null,
                dataChannel: null,
                connectionState: ''
            });
        }
    };

    peerConnection.ondatachannel = (event) => {
        const receiveChannel = event.channel;
        updateConnection({ dataChannel: receiveChannel })

        receiveChannel.onopen = () => console.log("Peer B data channel opened!");
        receiveChannel.onclose = () => console.log("Peer B data channel closed");

        // Handle incoming messages from Peer A
        receiveChannel.onmessage = (event) => {
            console.log("Message received from Peer A:", event.data);

            // Respond back to Peer A
            if (receiveChannel.readyState === "open") {
                receiveChannel.send("Hello back from Peer B!");
            }
        };
    }

    const dataChannelOptions = {
        ordered: true           // Guarantees packet order (true by default)
    };

    const dataChannel = peerConnection.createDataChannel("dataChannel", dataChannelOptions);
    dataChannel.onopen = () => {
        console.log("Data channel is ready to send data!");
        updateConnection({ dataChannel: dataChannel })
    };
    dataChannel.onclose = () => console.log("Data channel closed");
    dataChannel.onerror = (error) => console.error("Data channel error:", error);

    dataChannel.onmessage = (event) => {
        console.log("Message received from Peer B:", event.data);
    };

    updateConnection({ peerConnection: peerConnection, dataChannel: dataChannel });

    const offer = await peerConnection!.createOffer();
    await peerConnection!.setLocalDescription(offer);

    if (connection.serverConnection) {
        const payload = {
            action: 'offer',
            from: connection.userId,
            to: connection.peerId,
            data: offer
        }
        connection.serverConnection.send(JSON.stringify(payload));
        console.log('Sent negotiation offer')
    }

}

const isLocalDevice = (context: any): boolean => {
    const thisDevice = localStorage.getItem("deviceName");
    const { getConnection } = context
    const connection = getConnection();
    return thisDevice == connection.peerId.split('+')[1];
}
export const getItemsForPath = async (path: string, context: any): Promise<FileInfo[]> => {
    return new Promise(async (resolve, reject) => {
        if (isLocalDevice(context)) {
            console.log("returning thisDevice data...")
            window.electronAPI.readDirectory(path)
                .then((data) => {
                    resolve(data)
                })
                .catch((err) => {
                    alert('Could not read directory');
                    reject(err)
                });
        } else {
            console.log("establishing peer connection with device..")
            await establishPeerConnection(context)
            reject("remote device data")
        }
    });
}

export const getItemForPath = async (path: string) => {

}

const handleOffer = async (message: any, context: any) => {
    console.log('Received offer:', message.data);

    const { getConnection, updateConnection } = context;
    const connection = getConnection();

    // Initial offer - create new peer connection
    console.log('Handling initial offer');

    // Set the target peer ID to the peer who sent the offer
    updateConnection({ peerId: message.from });

    // Navigate to cast page (using window location to trigger route change)
    // window.location.hash = '/cast';

    const peerConnection = new RTCPeerConnection(properties.configuration);
    updateConnection({ peerConnection: peerConnection });

    console.log('Created RTCPeerConnection for incoming offer');

    peerConnection.onicecandidate = (event) => {
        if (event.candidate && connection.serverConnection) {
            const response = {
                action: 'ice-candidate',
                from: connection.userId,
                to: message.from,
                data: event.candidate
            };
            connection.serverConnection.send(JSON.stringify(response));
        }
    };

    peerConnection.onconnectionstatechange = () => {
        console.log('Peer connection state changed:', peerConnection.connectionState);
        if (peerConnection.connectionState === 'connected') {
            // setStatus('Peers connected!');
            console.log('Peers connected!');
            updateConnection({ connectionState: 'cast-receive' });
        }
        else if (peerConnection.connectionState === 'disconnected' || peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'closed') {
            console.warn('Peer connection ended: ', peerConnection.connectionState);
            updateConnection({
                connectionMode: '',
                peerConnection: null,
                dataChannel: null,
            });
        }
    };


    peerConnection.ondatachannel = (event) => {
        const dataChannel = event.channel;
        dataChannel.onopen = () => {
            console.log('Data channel is open');
            updateConnection({ dataChannel: dataChannel });
        };
        dataChannel.onclose = () => {
            console.warn('⚠️ Data channel CLOSED');
        };
        dataChannel.onerror = (error) => {
            console.error('❌ Data channel ERROR:', error);
        };
        dataChannel.onmessage = (event) => {
            console.log('[Responder] Received message:', event.data);
        };
    }

    await peerConnection.setRemoteDescription(new RTCSessionDescription(message.data));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    console.log('Created and set local description with answer');

    // Send the answer back to the offering peer
    console.log('Sending answer back to peer: ', message.from);
    if (connection.serverConnection) {
        const payload = {
            action: 'answer',
            from: connection.userId,
            to: message.from,
            data: answer
        };
        connection.serverConnection.send(JSON.stringify(payload));
        console.log('Sent answer back to offering peer');
    } else {
        console.error('No connection to signaling server');
    }

}
const handleAnswer = async (message: any, context: any) => {
    const { getConnection } = context;
    const connection = getConnection();
    const peerConnection = connection.peerConnection;
    console.log('Received answer:', message.data);
    if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(message.data));

    }
}

const handleIceCandidate = async (message: any, context: any) => {
    const { getConnection } = context;
    const connection = getConnection();
    const peerConnection = connection.peerConnection;
    console.log('Received ICE candidate:', message.data);
    if (peerConnection && message.data) {
        try {
            await peerConnection.addIceCandidate(new RTCIceCandidate(message.data));
        } catch (e) {
            console.error('Error adding received ice candidate', e);
        }
    }
}

if (window.electronAPI) {
    window.electronAPI.cleanup(() => {
        if (currentServerConnection) {
            currentServerConnection.send(JSON.stringify({ action: 'disconnect' }));
            setTimeout(() => {
                currentServerConnection?.close();
                currentServerConnection = null;
                window.electronAPI?.sendCleanupDone();
            }, 200);
        } else {
            window.electronAPI?.sendCleanupDone();
        }
    });
}