import React from "react";
import { Logo } from "../assets";
import "./LoadingScreen.css";

export default function LoadingScreen({
    variant = "fullscreen",
    title = "Loading Freelance Hub...",
    subtitle = "Please wait while we prepare your workspace."
}) {
    return (
        <div
            className={`fh-loader-container fh-loader-${variant}`}
            role="status"
            aria-live="polite"
            aria-busy="true"
        >
            <div className="fh-loader-card">
                <div className="fh-loader-emblem">
                    <div className="fh-loader-ring"></div>
                    <div className="fh-loader-ring fh-loader-ring-inner"></div>
                    <div className="fh-loader-logo-wrap">
                        <img src={Logo} alt="Freelance Hub" className="fh-loader-logo" />
                    </div>
                </div>

                <div className="fh-loader-brand">
                    <span className="fh-loader-brand-primary">FREELANCE</span>
                    <span className="fh-loader-brand-accent">HUB</span>
                </div>

                <h3 className="fh-loader-title">{title}</h3>
                {subtitle && <p className="fh-loader-subtitle">{subtitle}</p>}

                <div className="fh-loader-bar-track">
                    <div className="fh-loader-bar-fill"></div>
                </div>
            </div>
        </div>
    );
}
