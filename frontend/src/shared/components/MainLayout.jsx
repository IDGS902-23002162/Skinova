import React from "react";
import Navigation from "./Navigation";

export default function MainLayout({ children }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "var(--crema, #F6F3EC)" }}>
      <Navigation />
      <main style={{ 
        flex: 1, 
        minWidth: 0,
        padding: "24px",
        paddingBottom: "calc(120px + env(safe-area-inset-bottom, 0px))",
        maxWidth: "1280px",
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box"
      }}>
        {children}
      </main>
    </div>
  );
}
