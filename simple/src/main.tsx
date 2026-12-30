import { createRoot } from "react-dom/client"
import "@fontsource/anton/latin-400.css"
import "@fontsource/instrument-serif/latin-400.css"
import "@fontsource/instrument-serif/latin-400-italic.css"
import "@fontsource-variable/space-grotesk"
import "@fontsource-variable/jetbrains-mono"
import "./index.css"
import App from "./App"

createRoot(document.getElementById("root")!).render(<App />)
