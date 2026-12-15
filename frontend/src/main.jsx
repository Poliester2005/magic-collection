import { createRoot } from "react-dom/client";
import App from "./App";
import { RateProvider } from "./money";
import "./App.css";

createRoot(document.getElementById("root")).render(
  <RateProvider>
    <App />
  </RateProvider>,
);
