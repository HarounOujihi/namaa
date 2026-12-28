// Stylesheets first: the base design system must precede every screen's own
// CSS (imported through App below), so screens can refine shared classes.
// Interface face (rounded, playful) and the school naskh used for reading content.
import "@fontsource/baloo-bhaijaan-2/500.css";
import "@fontsource/baloo-bhaijaan-2/700.css";
import "@fontsource/baloo-bhaijaan-2/800.css";
import "@fontsource/noto-naskh-arabic/500.css";
import "@fontsource/noto-naskh-arabic/700.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { detectArtFormat } from "./art";
import { ErrorBoundary } from "./components/ErrorBoundary";

const container = document.getElementById("root");
if (container === null) {
  throw new Error("Root container missing from index.html");
}

// The art format (WebP or PNG) is settled before the first picture is drawn.
void detectArtFormat().then(() => {
  createRoot(container).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
});
