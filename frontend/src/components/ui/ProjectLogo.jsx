/* eslint-disable react-refresh/only-export-components */
import React from 'react';

/**
 * Project Logo Component for PDF and UI
 * ==========================================
 */

const ProjectLogo = ({
  size = 40,
  showText = false,
  textColor = '#0f172a',
  iconColor = '#3b82f6',
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Logo Icon */}
      <div
        className="flex items-center justify-center rounded-lg"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          background: `linear-gradient(135deg, ${iconColor}, ${iconColor}dd)`,
          boxShadow: `0 4px 6px -1px ${iconColor}20, 0 2px 4px -1px ${iconColor}10`,
        }}
      >
        <svg
          width={size * 0.6}
          height={size * 0.6}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2L2 7L12 12L22 7L12 2Z"
            fill="white"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M2 17L12 22L22 17"
            fill="white"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 12V22"
            fill="white"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Logo Text */}
      {showText && (
        <div className="flex flex-col">
          <span
            className="font-bold leading-none"
            style={{
              fontSize: `${size * 0.4}px`,
              color: textColor,
            }}
          >
            Suhail
          </span>
          <span
            className="text-xs leading-none opacity-70"
            style={{
              fontSize: `${size * 0.25}px`,
              color: textColor,
            }}
          >
            Risk Management
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Logo for PDF generation (returns SVG string)
 */
export const getLogoSVG = (size = 40) => {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: '#3b82f6' }} />
          <stop offset="100%" style={{ stopColor: '#3b82f6dd' }} />
        </linearGradient>
      </defs>
      <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="url(#logoGradient)" />
      <path d="M2 17L12 22L22 17" fill="url(#logoGradient)" />
      <path d="M12 12V22" fill="url(#logoGradient)" />
    </svg>
  `;
};

/**
 * Logo for PDF (returns HTML string)
 */
export const getLogoHTML = (size = 40) => {
  return `
    <div style="display: flex; align-items: center; gap: 8px;">
      <div style="
        width: ${size}px; 
        height: ${size}px; 
        background: linear-gradient(135deg, #3b82f6, #3b82f6dd);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.2);
      ">
        ${getLogoSVG(size * 0.6)}
      </div>
      <div style="display: flex; flex-direction: column;">
        <div style="
          font-weight: bold; 
          font-size: ${size * 0.4}px; 
          color: #0f172a; 
          line-height: 1;
        ">
          Suhail
        </div>
        <div style="
          font-size: ${size * 0.25}px; 
          color: #64748b; 
          opacity: 0.7;
          line-height: 1;
        ">
          Risk Management
        </div>
      </div>
    </div>
  `;
};

export default ProjectLogo;
