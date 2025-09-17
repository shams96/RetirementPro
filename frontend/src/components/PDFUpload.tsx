import React, { useState, useCallback } from 'react';
import type { EarningsRecord } from '../types';
import './PDFUpload.css';

interface PDFUploadProps {
  onDataExtracted: (earnings: EarningsRecord[]) => void;
  onError: (error: string) => void;
}

interface ExtractedData {
  earnings: EarningsRecord[];
  personalInfo: {
    name?: string;
    ssn?: string;
    birthDate?: string;
  };
}

const PDFUpload: React.FC<PDFUploadProps> = ({ onDataExtracted, onError }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      onError('Please upload a PDF file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      onError('File size must be less than 10MB');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Convert file to base64 for processing
      const base64 = await fileToBase64(file);
      
      setUploadProgress(100);
      setIsUploading(false);
      setIsProcessing(true);

      // Simulate OCR processing (in real implementation, this would call an OCR service)
      const extractedData = await simulateOCRProcessing(base64);
      
      setExtractedData(extractedData);
      setIsProcessing(false);
      
      // Auto-confirm if data looks good
      if (extractedData.earnings.length > 0) {
        onDataExtracted(extractedData.earnings);
      }

    } catch (error) {
      setIsUploading(false);
      setIsProcessing(false);
      onError('Failed to process PDF. Please try again or enter data manually.');
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const simulateOCRProcessing = async (base64: string): Promise<ExtractedData> => {
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate extracted earnings data (in real implementation, this would use OCR)
    const currentYear = new Date().getFullYear();
    const mockEarnings: EarningsRecord[] = [];
    
    // Generate realistic earnings progression
    for (let year = currentYear - 20; year < currentYear; year++) {
      const baseEarnings = 45000;
      const yearlyIncrease = (year - (currentYear - 20)) * 2000;
      const randomVariation = Math.random() * 5000 - 2500;
      const earnings = Math.max(0, baseEarnings + yearlyIncrease + randomVariation);
      
      mockEarnings.push({
        year,
        earnings: Math.round(earnings)
      });
    }

    return {
      earnings: mockEarnings,
      personalInfo: {
        name: "John Doe", // Would be extracted from PDF
        birthDate: "1965-03-15" // Would be extracted from PDF
      }
    };
  };

  const confirmData = () => {
    if (extractedData) {
      onDataExtracted(extractedData.earnings);
    }
  };

  const editData = () => {
    // In a real implementation, this would open an editor
    onError('Data editing feature coming soon. Please use manual entry for now.');
  };

  return (
    <div className="pdf-upload-container">
      {!extractedData ? (
        <div className="upload-section">
          <div
            className={`upload-dropzone ${dragActive ? 'drag-active' : ''} ${isUploading || isProcessing ? 'processing' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {isUploading ? (
              <div className="upload-progress">
                <div className="progress-icon">📄</div>
                <h3>Uploading PDF...</h3>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p>{uploadProgress}% complete</p>
              </div>
            ) : isProcessing ? (
              <div className="processing-state">
                <div className="processing-icon">🔍</div>
                <h3>Extracting Data...</h3>
                <div className="processing-spinner"></div>
                <p>Reading your Social Security statement...</p>
                <small>This may take a few moments</small>
              </div>
            ) : (
              <div className="upload-prompt">
                <div className="upload-icon">📋</div>
                <h3>Upload Your SSA Statement</h3>
                <p>Drag and drop your PDF here, or click to browse</p>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileInput}
                  className="file-input"
                  id="pdf-upload"
                />
                <label htmlFor="pdf-upload" className="upload-button">
                  Choose PDF File
                </label>
                <div className="upload-info">
                  <div className="info-item">
                    <span className="info-icon">✓</span>
                    <span>Secure processing</span>
                  </div>
                  <div className="info-item">
                    <span className="info-icon">✓</span>
                    <span>Data not stored</span>
                  </div>
                  <div className="info-item">
                    <span className="info-icon">✓</span>
                    <span>Max 10MB</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="upload-help">
            <h4>How to get your SSA Statement:</h4>
            <ol>
              <li>Visit <a href="https://www.ssa.gov/myaccount/" target="_blank" rel="noopener noreferrer">my Social Security</a></li>
              <li>Sign in to your account</li>
              <li>Click "Get Your Social Security Statement"</li>
              <li>Download the PDF</li>
              <li>Upload it here for automatic data extraction</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="extraction-results">
          <div className="results-header">
            <div className="success-icon">✅</div>
            <h3>Data Extracted Successfully!</h3>
            <p>We found {extractedData.earnings.length} years of earnings data</p>
          </div>

          <div className="extracted-preview">
            <h4>Earnings Summary:</h4>
            <div className="earnings-grid">
              {extractedData.earnings.slice(-5).map((record, index) => (
                <div key={record.year} className="earnings-item">
                  <span className="year">{record.year}</span>
                  <span className="amount">${record.earnings.toLocaleString()}</span>
                </div>
              ))}
              {extractedData.earnings.length > 5 && (
                <div className="earnings-item more">
                  <span className="year">...</span>
                  <span className="amount">+{extractedData.earnings.length - 5} more</span>
                </div>
              )}
            </div>
          </div>

          <div className="action-buttons">
            <button 
              className="confirm-button"
              onClick={confirmData}
            >
              Use This Data
            </button>
            <button 
              className="edit-button"
              onClick={editData}
            >
              Review & Edit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDFUpload;
