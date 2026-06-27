import { useContext, useState } from "react";
import Login from "../components/Login";
import SignUp from "../components/SignUp";
import DeviceRegistration from "../components/DeviceRegistration";

function Authentication() {
  
  const [loggedIn, setLoggedIn] = useState(false);
  const [showDeviceRegistration, setShowDeviceRegistration] = useState(false);
  const [showSignUp, setShowSignUp] = useState(false);
  return (
    <>
      {!loggedIn && !showDeviceRegistration && !showSignUp ? <Login setShowSignUp={setShowSignUp} setShowDeviceRegistration={setShowDeviceRegistration} setLoggedIn={setLoggedIn} /> : null}
      {showSignUp && !loggedIn && !showDeviceRegistration ? <SignUp setShowDeviceRegistration={setShowDeviceRegistration} setLoggedIn={setLoggedIn} setShowSignUp={setShowSignUp} /> : null}
      {loggedIn && showDeviceRegistration && !showSignUp ? <DeviceRegistration /> : null}
    </>
  );
}

export default Authentication;