import { Button, TextField } from "@mui/material";
import './css/Login.css';
import { useContext, useState } from "react";
import properties from "../data/properties.json";
import { DeviceType, UserContext } from "../contexts/UserContext";
import { PeerConnectionContext } from "../contexts/PeerConnectionContext";
import { establishServerConnection } from "../service/PeerConnectionService";

function Login(props: any) {
  const { setShowSignUp, setShowDeviceRegistration, setLoggedIn } = props;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { updateUser } = useContext(UserContext);
  const { updateConnection } = useContext(PeerConnectionContext);

  const handleLogin = async () => {
    const loginMessage = {
      action: 'login',
      email: email,
      password: password
    };

    const message: any = await establishServerConnection(loginMessage, { updateConnection });
    const data = JSON.parse(message.data);
    const backendDevices: string[] = data.devices || [];
    // Transform string[] into DeviceType[]
    const transformedDevices: DeviceType[] = backendDevices.map((name: string) => ({
      deviceName: name,
      active: false, // Assign a default status since the server doesn't provide one
    }));
    updateUser({ email: data.email, devices: transformedDevices });
    setLoggedIn(true);
    setShowDeviceRegistration(true);
  }
  return (
    <div className="login-container">
      <TextField
        id="email"
        label="Email"
        variant="outlined"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <TextField
        id="password"
        label="Password"
        variant="outlined"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button variant="contained" onClick={handleLogin}>
        Login
      </Button>
      <p onClick={() => setShowSignUp(true)} className="sign-up-link">
        Don't have an account? Sign Up
      </p>
    </div>
  );
}

export default Login;