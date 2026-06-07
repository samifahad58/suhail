import jsPDF from 'jspdf';
import { toCanvas } from 'html-to-image';
import { getLogoHTML } from '../components/ui/ProjectLogo';

/**
 * PDF Generation Utility for CRMS Reports
 * ==========================================
 */

// PDF configuration constants
export const PDF_CONFIG = {
  // Page settings
  PAGE_SIZE: 'a4',
  ORIENTATION: 'portrait',
  MARGINS: {
    top: 20,
    right: 20,
    bottom: 20,
    left: 20,
  },

  // Colors
  COLORS: {
    primary: '#0f172a',
    secondary: '#64748b',
    accent: '#3b82f6',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    light: '#f8fafc',
    border: '#e2e8f0',
  },

  // Fonts
  FONTS: {
    header: { size: 24, weight: 'bold' },
    subheader: { size: 18, weight: 'bold' },
    body: { size: 12, weight: 'normal' },
    caption: { size: 10, weight: 'normal' },
  },
};

/**
 * Generate PDF from HTML element
 * @param {string} elementId - ID of the HTML element to convert
 * @param {Object} options - PDF generation options
 * @returns {Promise<Blob>} - PDF blob
 */
export const generatePDFFromElement = async (elementId, options = {}) => {
  const {
    watermark = 'Confidential',
    includeTimestamp = true,
    includeLogo = true,
    customHeader = null,
  } = options;

  try {
    // Create new PDF document
    const pdf = new jsPDF({
      orientation: PDF_CONFIG.ORIENTATION,
      unit: 'mm',
      format: PDF_CONFIG.PAGE_SIZE,
    });

    // Get the HTML element
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    // Add header with logo and watermark
    await addPDFHeader(pdf, {
      watermark,
      includeTimestamp,
      includeLogo,
      customHeader,
    });

    // Add watermark background
    if (watermark) {
      pdf.setTextColor(200, 200, 200);
      pdf.setFontSize(80);
      pdf.setFont('helvetica', 'bold');
      pdf.text(
        watermark,
        pdf.internal.pageSize.getWidth() / 2,
        pdf.internal.pageSize.getHeight() / 2,
        {
          angle: 45,
          align: 'center',
        }
      );
    }

    // Convert HTML to canvas and add to PDF.
    // html-to-image renders via SVG foreignObject, so the browser does the
    // CSS parsing — supports modern color functions like oklch() that
    // Tailwind v4 emits by default. html2canvas 1.4.1 does not.
    const canvas = await toCanvas(element, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth =
      pdf.internal.pageSize.getWidth() - PDF_CONFIG.MARGINS.left - PDF_CONFIG.MARGINS.right;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Add content to PDF
    pdf.addImage(imgData, 'PNG', PDF_CONFIG.MARGINS.left, 40, imgWidth, imgHeight);

    // Add footer
    addPDFFooter(pdf);

    // Generate blob
    const pdfBlob = pdf.output('blob');

    return pdfBlob;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

/**
 * Add header to PDF with logo, title, and watermark
 */
const addPDFHeader = async (pdf, options) => {
  const { watermark, includeTimestamp, includeLogo, customHeader } = options;

  // Add logo if requested
  if (includeLogo) {
    // Add logo using HTML rendering
    const logoContainer = document.createElement('div');
    logoContainer.innerHTML = getLogoHTML(30);
    logoContainer.style.position = 'absolute';
    logoContainer.style.left = '20px';
    logoContainer.style.top = '15px';
    document.body.appendChild(logoContainer);

    try {
      const logoCanvas = await toCanvas(logoContainer, {
        backgroundColor: undefined,
        cacheBust: true,
      });
      const logoImgData = logoCanvas.toDataURL('image/png');
      pdf.addImage(logoImgData, 'PNG', 20, 15, 60, 30);
    } catch (error) {
      console.error('Error adding logo to PDF:', error);
    } finally {
      document.body.removeChild(logoContainer);
    }
  }

  // Set font for header
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(PDF_CONFIG.COLORS.primary);

  // Add title (position adjusted if logo is present)
  const titleX = includeLogo ? 90 : 20;
  const title = customHeader || 'Suhail Risk Management Report';
  pdf.text(title, titleX, 25);

  // Add timestamp
  if (includeTimestamp) {
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(PDF_CONFIG.COLORS.secondary);
    const timestamp = new Date().toLocaleString();
    pdf.text(`Generated: ${timestamp}`, titleX, 32);
  }

  // Add watermark
  if (watermark) {
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(PDF_CONFIG.COLORS.danger);
    pdf.text(watermark, pdf.internal.pageSize.getWidth() - PDF_CONFIG.MARGINS.right - 40, 32);
  }

  // Add horizontal line
  pdf.setDrawColor(PDF_CONFIG.COLORS.border);
  pdf.setLineWidth(0.5);
  pdf.line(
    PDF_CONFIG.MARGINS.left,
    40,
    pdf.internal.pageSize.getWidth() - PDF_CONFIG.MARGINS.right,
    40
  );
};

/**
 * Add footer to PDF
 */
const addPDFFooter = (pdf) => {
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Add horizontal line
  pdf.setDrawColor(PDF_CONFIG.COLORS.border);
  pdf.setLineWidth(0.5);
  pdf.line(
    PDF_CONFIG.MARGINS.left,
    pageHeight - 15,
    pdf.internal.pageSize.getWidth() - PDF_CONFIG.MARGINS.right,
    pageHeight - 15
  );

  // Add footer text
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(PDF_CONFIG.COLORS.secondary);
  pdf.text('© 2026 Suhail Platform', PDF_CONFIG.MARGINS.left, pageHeight - 10);
  pdf.text(
    'Page 1 of 1',
    pdf.internal.pageSize.getWidth() - PDF_CONFIG.MARGINS.right - 20,
    pageHeight - 10
  );
};

/**
 * Download PDF file
 * @param {Blob} pdfBlob - PDF blob to download
 * @param {string} filename - Name of the PDF file
 */
export const downloadPDF = (pdfBlob, filename) => {
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Generate Risk Register PDF
 * @param {Array} risks - Risk data
 * @param {Object} options - PDF options
 */
export const generateRiskRegisterPDF = async (risks, options = {}) => {
  const { filename = 'risk-register', filters = {}, summary = {} } = options;

  try {
    // Create temporary container for risk register
    const container = document.createElement('div');
    container.id = 'pdf-risk-register';
    container.style.cssText = `
      width: 210mm;
      padding: 20px;
      background: white;
      font-family: Arial, sans-serif;
      color: #333;
    `;

    // Generate HTML content
    container.innerHTML = generateRiskRegisterHTML(risks, filters, summary);

    // Add to DOM temporarily
    document.body.appendChild(container);

    // Generate PDF
    const pdfBlob = await generatePDFFromElement('pdf-risk-register', {
      filename,
      watermark: 'Confidential',
      includeTimestamp: true,
      includeLogo: true,
      customHeader: 'Risk Register Report',
    });

    // Remove temporary container
    document.body.removeChild(container);

    return pdfBlob;
  } catch (error) {
    console.error('Error generating Risk Register PDF:', error);
    throw error;
  }
};

/**
 * Generate Dashboard Summary PDF
 * @param {Object} dashboardData - Dashboard statistics and charts
 * @param {Object} options - PDF options
 */
export const generateDashboardPDF = async (dashboardData, options = {}) => {
  const { filename = 'dashboard-summary' } = options;

  try {
    // Create temporary container for dashboard
    const container = document.createElement('div');
    container.id = 'pdf-dashboard';
    container.style.cssText = `
      width: 210mm;
      padding: 20px;
      background: white;
      font-family: Arial, sans-serif;
      color: #333;
    `;

    // Generate HTML content
    container.innerHTML = generateDashboardHTML(dashboardData);

    // Add to DOM temporarily
    document.body.appendChild(container);

    // Generate PDF
    const pdfBlob = await generatePDFFromElement('pdf-dashboard', {
      filename,
      watermark: 'Confidential',
      includeTimestamp: true,
      includeLogo: true,
      customHeader: 'Dashboard Summary Report',
    });

    // Remove temporary container
    document.body.removeChild(container);

    return pdfBlob;
  } catch (error) {
    console.error('Error generating Dashboard PDF:', error);
    throw error;
  }
};

/**
 * Generate Risk Register HTML content
 */
const generateRiskRegisterHTML = (risks, filters, _summary) => {
  const currentDate = new Date().toLocaleDateString();

  return `
    <div style="margin-bottom: 30px;">
      <h2 style="color: #0f172a; margin-bottom: 10px;">Risk Register Summary</h2>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${risks.length}</div>
          <div style="color: #64748b; font-size: 14px;">Total Risks</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #ef4444;">${risks.filter((r) => r.status === 'Open').length}</div>
          <div style="color: #64748b; font-size: 14px;">Open Risks</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #f59e0b;">${risks.filter((r) => r.status === 'In Progress').length}</div>
          <div style="color: #64748b; font-size: 14px;">In Progress</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #10b981;">${risks.filter((r) => r.status === 'Mitigated').length}</div>
          <div style="color: #64748b; font-size: 14px;">Mitigated</div>
        </div>
      </div>
    </div>
    
    <div style="margin-bottom: 30px;">
      <h2 style="color: #0f172a; margin-bottom: 15px;">Risk Details</h2>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0;">
        <thead>
          <tr style="background: #f8fafc;">
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Risk ID</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Title</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Category</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Inherent Risk</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Residual Risk</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Status</th>
            <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-weight: bold;">Owner</th>
          </tr>
        </thead>
        <tbody>
          ${risks
            .map(
              (risk) => `
            <tr>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">${risk.id}</td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">${risk.title}</td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">${risk.category}</td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">
                <span style="background: ${getRiskColor(risk.inherentRisk)}; color: white; padding: 2px 6px; border-radius: 4px; font-size: 12px;">
                  ${risk.inherentRisk}
                </span>
              </td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">
                <span style="background: ${getRiskColor(risk.residualRisk)}; color: white; padding: 2px 6px; border-radius: 4px; font-size: 12px;">
                  ${risk.residualRisk}
                </span>
              </td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">${risk.status}</td>
              <td style="border: 1px solid #e2e8f0; padding: 8px;">${risk.owner}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
    
    <div style="margin-top: 30px; font-size: 12px; color: #64748b;">
      <p>Report generated on ${currentDate}</p>
      <p>Total risks: ${risks.length} | Filter: ${Object.keys(filters).length > 0 ? JSON.stringify(filters) : 'None'}</p>
    </div>
  `;
};

/**
 * Generate Dashboard HTML content
 */
const generateDashboardHTML = (dashboardData) => {
  const currentDate = new Date().toLocaleDateString();
  const { stats } = dashboardData;

  return `
    <div style="margin-bottom: 30px;">
      <h2 style="color: #0f172a; margin-bottom: 10px;">Dashboard Summary</h2>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${stats.totalRisks || 0}</div>
          <div style="color: #64748b; font-size: 14px;">Total Risks</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #ef4444;">${stats.highRisks || 0}</div>
          <div style="color: #64748b; font-size: 14px;">High Risks</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #10b981;">${stats.mitigationRate || 0}%</div>
          <div style="color: #64748b; font-size: 14px;">Mitigation Rate</div>
        </div>
        <div style="border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px;">
          <div style="font-size: 24px; font-weight: bold; color: #f59e0b;">${stats.pendingTasks || 0}</div>
          <div style="color: #64748b; font-size: 14px;">Pending Tasks</div>
        </div>
      </div>
    </div>
    
    <div style="margin-bottom: 30px;">
      <h2 style="color: #0f172a; margin-bottom: 15px;">Risk Distribution</h2>
      <div style="border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; text-align: center;">
        <div style="font-size: 14px; color: #64748b;">Risk distribution chart would be displayed here</div>
        <div style="margin-top: 10px; font-size: 12px; color: #64748b;">
          Critical: ${stats.criticalRisks || 0} | High: ${stats.highRisks || 0} | Medium: ${stats.mediumRisks || 0} | Low: ${stats.lowRisks || 0}
        </div>
      </div>
    </div>
    
    <div style="margin-bottom: 30px;">
      <h2 style="color: #0f172a; margin-bottom: 15px;">Risk Trend</h2>
      <div style="border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; text-align: center;">
        <div style="font-size: 14px; color: #64748b;">Risk trend chart would be displayed here</div>
        <div style="margin-top: 10px; font-size: 12px; color: #64748b;">
          Trend: ${stats.trend || 'Stable'} over the last 30 days
        </div>
      </div>
    </div>
    
    <div style="margin-top: 30px; font-size: 12px; color: #64748b;">
      <p>Report generated on ${currentDate}</p>
      <p>Dashboard summary for risk management overview</p>
    </div>
  `;
};

/**
 * Get risk color based on risk level
 */
const getRiskColor = (riskLevel) => {
  const colors = {
    Critical: '#ef4444',
    High: '#f59e0b',
    Medium: '#3b82f6',
    Low: '#10b981',
    'Very Low': '#64748b',
  };
  return colors[riskLevel] || '#64748b';
};

export default {
  generatePDFFromElement,
  generateRiskRegisterPDF,
  generateDashboardPDF,
  downloadPDF,
  PDF_CONFIG,
};
