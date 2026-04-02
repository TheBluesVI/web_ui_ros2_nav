import { useEffect } from "react";
import StationPage from "./pages/StationPage";
import { connectRosbridge } from "./hooks/rosNav";
import "./styles.css";

export default function App() {
  useEffect(() => {
    connectRosbridge();
  }, []);

  return <StationPage />;
}