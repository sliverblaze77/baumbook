import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app";
import "mapbox-gl/dist/mapbox-gl.css";
import "./index.css";
// Baumbuch: Schriften selbst ausgeliefert, ohne Google-Server
import "@fontsource-variable/fraunces/standard.css";
import "@fontsource-variable/fraunces/standard-italic.css";
import "@fontsource-variable/inter";

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
ReactDOM.createRoot(document.getElementById("root")!).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>,
);
