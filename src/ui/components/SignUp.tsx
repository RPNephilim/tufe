import { Button, TextField } from "@mui/material";
import properties from '../data/properties.json';
import { useContext, useState } from "react";
import './css/SignUp.css';
import { DeviceType, UserContext } from "../contexts/UserContext";
import { PeerConnectionContext } from "../contexts/PeerConnectionContext";
import { establishServerConnection } from "../service/PeerConnectionService";

function SignUp(props: any) {
  const { setShowDeviceRegistration, setLoggedIn, setShowSignUp } = props;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { updateUser } = useContext(UserContext);
  const { updateConnection } = useContext(PeerConnectionContext);

  const handleSignUp = async () => {

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    const signUpMessage = {
      action: 'sign-up',
      email: email,
      password: password
    };
    const message: any = await establishServerConnection(signUpMessage, { updateConnection });
    const data = JSON.parse(message.data);
    const backendDevices: string[] = data.devices || [];
    // Transform string[] into DeviceType[]
    const transformedDevices: DeviceType[] = backendDevices.map((name: string) => ({
      deviceName: name,
      active: false, // Assign a default status since the server doesn't provide one
    }));
    updateUser({ email: data.email, devices: transformedDevices });
    setLoggedIn(true);
    setShowSignUp(false);
    setLoggedIn(true);
    setShowDeviceRegistration(true);

  }
  return (
    <div className="signup-container">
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
      <TextField
        id="confirm-password"
        label="Confirm Password"
        variant="outlined"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />
      <Button variant="contained" onClick={handleSignUp}>
        Sign Up
      </Button>

      <Button variant="contained" onClick={() => setShowSignUp(false)}>
        Back
      </Button>
    </div>
  );
}

export default SignUp;