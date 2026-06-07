// Stub used by vite.config.js to alias html2canvas → empty module.
// jsPDF dynamically imports html2canvas only for its `.html()` method,
// which the unified PDF report service does not call.
export default {};
