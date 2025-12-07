const axios = require('axios');
const config = require('../config');
const pool = require('../db');
const pdfParse = require('pdf-parse');
const fs = require('fs').promises;

class AIService {
  async extractDocumentData(filePath, documentType, programId) {
    try {
      // Read file content
      const fileBuffer = await fs.readFile(filePath);
      
      // Extract text from PDF
      let extractedText = '';
      if (filePath.endsWith('.pdf')) {
        const pdfData = await pdfParse(fileBuffer);
        extractedText = pdfData.text;
      } else {
        // For images, use OCR (Tesseract.js) - simplified for now
        extractedText = 'Document text extraction - implement OCR for images';
      }

      // Get extraction fields for this program/document type
      const fields = await this.getExtractionFields(documentType, programId);

      // Use AI to extract structured data
      const extractedData = await this.callAIExtraction(extractedText, documentType, fields);

      return {
        extractedData,
        rawText: extractedText.substring(0, 500), // Store first 500 chars
        confidenceScore: this.calculateConfidence(extractedData),
      };
    } catch (error) {
      console.error('AI extraction error:', error);
      throw new Error(`Document extraction failed: ${error.message}`);
    }
  }

  async getExtractionFields(documentType, programId) {
    // Default extraction fields based on document type
    const defaultFields = {
      'Aadhar Card': ['name', 'aadhar_number', 'dob', 'address'],
      'Driver License': ['name', 'license_number', 'dob', 'valid_until'],
      '10th Marksheet': ['student_name', 'roll_number', 'board', 'year', 'percentage', 'subjects'],
      '12th Marksheet': ['student_name', 'roll_number', 'board', 'year', 'percentage', 'subjects'],
      'Degree Certificate': ['student_name', 'degree', 'institution', 'year', 'cgpa'],
    };

    // TODO: Allow admins to configure custom fields per program
    // For now, return default fields
    return defaultFields[documentType] || ['name', 'number', 'date'];
  }

  async callAIExtraction(text, documentType, fields) {
    // Use OpenAI-compatible API or local LLM
    const prompt = `Extract the following fields from this ${documentType} document text:

Fields to extract: ${fields.join(', ')}

Document text:
${text}

Return a JSON object with the extracted fields. If a field is not found, use null.`;

    try {
      if (config.ai.apiKey) {
        // Use OpenAI or compatible API
        const response = await axios.post(
          config.ai.apiUrl,
          {
            model: config.ai.model,
            messages: [
              {
                role: 'system',
                content: 'You are a document extraction assistant. Extract structured data from documents and return valid JSON only.',
              },
              {
                role: 'user',
                content: prompt,
              },
            ],
            temperature: 0.1,
          },
          {
            headers: {
              'Authorization': `Bearer ${config.ai.apiKey}`,
              'Content-Type': 'application/json',
            },
          }
        );

        const content = response.data.choices[0].message.content;
        // Parse JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      }

      // Fallback: Simple regex-based extraction
      return this.simpleExtraction(text, fields);
    } catch (error) {
      console.error('AI API error:', error);
      // Fallback to simple extraction
      return this.simpleExtraction(text, fields);
    }
  }

  simpleExtraction(text, fields) {
    // Simple regex-based extraction as fallback
    const extracted = {};
    const lowerText = text.toLowerCase();

    fields.forEach(field => {
      const patterns = {
        name: /(?:name|student name|full name)[\s:]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
        aadhar_number: /\b\d{4}\s?\d{4}\s?\d{4}\b/,
        roll_number: /(?:roll|roll no|roll number)[\s:]+([A-Z0-9]+)/i,
        year: /\b(19|20)\d{2}\b/,
        percentage: /\b\d{1,2}(?:\.\d{1,2})?\s?%/,
        dob: /\b(0[1-9]|[12][0-9]|3[01])[-/](0[1-9]|1[012])[-/](19|20)\d{2}\b/,
      };

      const pattern = patterns[field.toLowerCase().replace(/\s+/g, '_')];
      if (pattern) {
        const match = text.match(pattern);
        extracted[field] = match ? match[1] || match[0] : null;
      } else {
        extracted[field] = null;
      }
    });

    return extracted;
  }

  calculateConfidence(extractedData) {
    // Calculate confidence based on how many fields were extracted
    const fields = Object.keys(extractedData);
    const extractedCount = fields.filter(f => extractedData[f] !== null && extractedData[f] !== '').length;
    return (extractedCount / fields.length) * 100;
  }

  /**
   * Level 1 - AI Verification (Automatic)
   * Verifies:
   * 1. Document quality
   * 2. Correspondence between documents and application details
   * 3. Eligibility criteria compliance
   */
  async verifyApplicationEligibility(applicationId) {
    // Get application data
    const appResult = await pool.query(
      `SELECT a.*, p.id as program_id FROM applications a
       JOIN programs p ON a.program_id = p.id
       WHERE a.id = $1::uuid`,
      [applicationId]
    );

    if (appResult.rows.length === 0) {
      throw new Error('Application not found');
    }

    const application = appResult.rows[0];
    const programId = application.program_id;
    const issues = [];
    const verificationDetails = {
      documentQuality: {},
      documentCorrespondence: {},
      eligibilityCompliance: {},
    };

    // Parse JSON fields if they're strings
    const personalInfo = typeof application.personal_info === 'string' 
      ? JSON.parse(application.personal_info) 
      : application.personal_info;
    const academicHistory = typeof application.academic_history === 'string'
      ? JSON.parse(application.academic_history)
      : application.academic_history;

    // 1. Document Quality Verification
    const documentsResult = await pool.query(
      'SELECT * FROM documents WHERE application_id = $1::uuid',
      [applicationId]
    );
    const documents = documentsResult.rows;

    for (const doc of documents) {
      const qualityIssues = this.verifyDocumentQuality(doc);
      verificationDetails.documentQuality[doc.id] = qualityIssues;
      if (qualityIssues.length > 0) {
        issues.push(...qualityIssues.map(issue => ({
          type: 'DOCUMENT_QUALITY',
          documentId: doc.id,
          documentType: doc.document_type,
          severity: issue.severity,
          message: issue.message,
        })));
      }
    }

    // 2. Document-Application Correspondence Verification
    const correspondenceIssues = this.verifyDocumentCorrespondence(
      documents,
      personalInfo,
      academicHistory
    );
    verificationDetails.documentCorrespondence = correspondenceIssues;
    if (correspondenceIssues.length > 0) {
      issues.push(...correspondenceIssues.map(issue => ({
        type: 'DOCUMENT_CORRESPONDENCE',
        severity: issue.severity,
        message: issue.message,
        field: issue.field,
      })));
    }

    // 3. Eligibility Criteria Compliance
    const criteriaResult = await pool.query(
      'SELECT * FROM eligibility_criteria WHERE program_id = $1::uuid',
      [programId]
    );
    const criteria = criteriaResult.rows;
    const eligibilityIssues = [];

    for (const criterion of criteria) {
      const { criterion_type, field_name, operator, threshold_value } = criterion;
      
      // Extract value from application data
      let actualValue = null;
      
      if (criterion_type === 'ACADEMIC') {
        actualValue = this.getNestedValue(academicHistory, field_name);
      } else if (criterion_type === 'PERSONAL') {
        actualValue = this.getNestedValue(personalInfo, field_name);
      }

      // Evaluate criterion
      const isValid = this.evaluateCriterion(actualValue, operator, threshold_value);
      if (!isValid) {
        eligibilityIssues.push({
          field: field_name,
          message: `${field_name} does not meet requirement: ${operator} ${threshold_value}`,
          actualValue,
          requiredValue: `${operator} ${threshold_value}`,
        });
        issues.push({
          type: 'ELIGIBILITY',
          field: field_name,
          severity: 'HIGH',
          message: `${field_name} does not meet requirement: ${operator} ${threshold_value}`,
        });
      }
    }
    verificationDetails.eligibilityCompliance = {
      checked: criteria.length,
      passed: criteria.length - eligibilityIssues.length,
      failed: eligibilityIssues.length,
      issues: eligibilityIssues,
    };

    // Store comprehensive AI verification result
    const verificationResult = {
      level: 1,
      eligible: issues.filter(i => i.severity === 'HIGH').length === 0,
      totalIssues: issues.length,
      highSeverityIssues: issues.filter(i => i.severity === 'HIGH').length,
      mediumSeverityIssues: issues.filter(i => i.severity === 'MEDIUM').length,
      lowSeverityIssues: issues.filter(i => i.severity === 'LOW').length,
      issues,
      details: verificationDetails,
      checkedAt: new Date().toISOString(),
    };

    // Update application status based on verification result
    const hasHighSeverityIssues = issues.some(i => i.severity === 'HIGH');
    const newStatus = hasHighSeverityIssues ? 'AI_FLAGGED' : 'AI_VERIFIED';

    await pool.query(
      `UPDATE applications 
       SET ai_verification_result = $1::jsonb,
           status = $2::text
       WHERE id = $3::uuid`,
      [JSON.stringify(verificationResult), newStatus, applicationId]
    );

    // Log verification
    await pool.query(
      `INSERT INTO verification_logs (application_id, verification_level, action, notes, new_status)
       VALUES ($1::uuid, 'AI', 'LEVEL1_VERIFICATION', $2::text, $3::text)`,
      [
        applicationId,
        `Level 1 AI Verification completed. ${issues.length} issues found.`,
        newStatus,
      ]
    );

    return verificationResult;
  }

  /**
   * Verify document quality
   */
  verifyDocumentQuality(document) {
    const issues = [];

    // Check file size (too small might indicate corrupted file)
    if (document.file_size < 1000) {
      issues.push({
        severity: 'HIGH',
        message: 'Document file size is suspiciously small. File may be corrupted or invalid.',
      });
    }

    // Check if document has been extracted
    if (document.status === 'UPLOADED' && !document.extracted_data) {
      issues.push({
        severity: 'MEDIUM',
        message: 'Document extraction not completed. Data may be incomplete.',
      });
    }

    // Check confidence score
    if (document.ai_confidence_score !== null && document.ai_confidence_score < 70) {
      issues.push({
        severity: 'MEDIUM',
        message: `Low confidence score (${document.ai_confidence_score}%). Document may be unclear or incomplete.`,
      });
    }

    // Check if document is required type
    if (!document.document_type || document.document_type === 'UNKNOWN') {
      issues.push({
        severity: 'LOW',
        message: 'Document type is unclear or not specified.',
      });
    }

    return issues;
  }

  /**
   * Verify correspondence between documents and application details
   */
  verifyDocumentCorrespondence(documents, personalInfo, academicHistory) {
    const issues = [];

    // Check name consistency across documents
    const extractedNames = [];
    documents.forEach(doc => {
      let extractedData = doc.extracted_data;
      if (extractedData) {
        // Parse if it's a string
        if (typeof extractedData === 'string') {
          try {
            extractedData = JSON.parse(extractedData);
          } catch (e) {
            extractedData = null;
          }
        }
        
        if (extractedData && typeof extractedData === 'object') {
          const name = extractedData.name || 
                      extractedData.student_name || 
                      extractedData.full_name;
          if (name) {
            extractedNames.push(name.toLowerCase().trim());
          }
        }
      }
    });

    if (extractedNames.length > 0) {
      const applicationName = (personalInfo?.firstName || '').toLowerCase().trim() + 
                             ' ' + (personalInfo?.lastName || '').toLowerCase().trim();
      const uniqueNames = [...new Set(extractedNames)];
      
      if (uniqueNames.length > 1) {
        issues.push({
          severity: 'HIGH',
          message: 'Name mismatch detected across documents. Multiple different names found.',
          field: 'name',
        });
      } else if (applicationName.trim() && uniqueNames[0] && 
                 !this.namesMatch(applicationName.trim(), uniqueNames[0])) {
        issues.push({
          severity: 'HIGH',
          message: 'Name in documents does not match name in application form.',
          field: 'name',
        });
      }
    }

    // Check date of birth consistency
    const extractedDOBs = [];
    documents.forEach(doc => {
      let extractedData = doc.extracted_data;
      if (extractedData) {
        // Parse if it's a string
        if (typeof extractedData === 'string') {
          try {
            extractedData = JSON.parse(extractedData);
          } catch (e) {
            extractedData = null;
          }
        }
        
        if (extractedData && typeof extractedData === 'object') {
          const dob = extractedData.dob || extractedData.date_of_birth;
          if (dob) {
            extractedDOBs.push(dob);
          }
        }
      }
    });

    if (extractedDOBs.length > 0) {
      const uniqueDOBs = [...new Set(extractedDOBs)];
      if (uniqueDOBs.length > 1) {
        issues.push({
          severity: 'HIGH',
          message: 'Date of birth mismatch across documents.',
          field: 'dateOfBirth',
        });
      } else if (personalInfo?.dateOfBirth && uniqueDOBs[0] &&
                 !this.datesMatch(personalInfo.dateOfBirth, uniqueDOBs[0])) {
        issues.push({
          severity: 'HIGH',
          message: 'Date of birth in documents does not match application form.',
          field: 'dateOfBirth',
        });
      }
    }

    // Check academic details consistency (for marksheets)
    documents.forEach(doc => {
      if (doc.document_type && doc.document_type.includes('MARKSHEET') && doc.extracted_data) {
        let extractedData = doc.extracted_data;
        if (typeof extractedData === 'string') {
          try {
            extractedData = JSON.parse(extractedData);
          } catch (e) {
            extractedData = null;
          }
        }
        
        if (!extractedData || typeof extractedData !== 'object') {
          return;
        }
        
        // Check percentage consistency
        if (extractedData.percentage) {
          const docType = doc.document_type;
          let appPercentage = null;
          
          if (docType.includes('TENTH')) {
            appPercentage = academicHistory?.tenthPercentage;
          } else if (docType.includes('TWELFTH')) {
            appPercentage = academicHistory?.twelfthPercentage;
          }
          
          if (appPercentage && !this.percentagesMatch(appPercentage, extractedData.percentage)) {
            issues.push({
              severity: 'MEDIUM',
              message: `Percentage in ${docType} document does not match application form.`,
              field: docType.includes('TENTH') ? 'tenthPercentage' : 'twelfthPercentage',
            });
          }
        }
      }
    });

    return issues;
  }

  /**
   * Helper methods for matching
   */
  namesMatch(name1, name2) {
    // Normalize names by removing extra spaces and converting to lowercase
    const normalize = (name) => name.replace(/\s+/g, ' ').trim().toLowerCase();
    const n1 = normalize(name1);
    const n2 = normalize(name2);
    
    // Check if names are similar (allowing for minor variations)
    return n1 === n2 || n1.includes(n2) || n2.includes(n1);
  }

  datesMatch(date1, date2) {
    // Normalize dates for comparison
    const normalize = (date) => {
      if (!date) return null;
      const d = new Date(date);
      return d.toISOString().split('T')[0];
    };
    return normalize(date1) === normalize(date2);
  }

  percentagesMatch(percent1, percent2) {
    // Allow small variance (1%)
    const p1 = parseFloat(percent1);
    const p2 = parseFloat(percent2);
    return Math.abs(p1 - p2) <= 1;
  }

  getNestedValue(obj, path) {
    if (!obj || typeof obj !== 'object') {
      return null;
    }
    // Handle both dot notation and direct field access
    if (path.includes('.')) {
      return path.split('.').reduce((o, p) => o && o[p], obj);
    }
    return obj[path] || null;
  }

  evaluateCriterion(actualValue, operator, threshold) {
    if (actualValue === null || actualValue === undefined) {
      return false;
    }

    const actual = parseFloat(actualValue);
    const thresholdNum = parseFloat(threshold);

    switch (operator) {
      case '>=':
        return actual >= thresholdNum;
      case '>':
        return actual > thresholdNum;
      case '<=':
        return actual <= thresholdNum;
      case '<':
        return actual < thresholdNum;
      case '==':
        return actual === thresholdNum;
      default:
        return false;
    }
  }
}

module.exports = new AIService();


