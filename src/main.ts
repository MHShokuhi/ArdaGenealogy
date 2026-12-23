import "@fontsource-variable/vazirmatn";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "./styles.css";
import { startApp } from "./app/index";

const element = document.getElementById("app");
if (!element) throw new Error("Missing #app root element");
void startApp(element);
