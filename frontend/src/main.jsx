import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App";
import { AuthProvider } from "./AuthContext";

const theme = createTheme({ palette: { primary: { main: "#2e7d32" }, secondary: { main: "#f9a825" }, background: { default: "#f4f8f4" } } });

ReactDOM.createRoot(document.getElementById("root")).render(
  <ThemeProvider theme={theme}><CssBaseline />
    <BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>
  </ThemeProvider>
);
