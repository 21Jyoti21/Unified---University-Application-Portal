const documentService = require('../services/documentService');
const aiService = require('../services/aiService');
const fs = require('fs').promises;
const path = require('path');

class DocumentController {
  async uploadDocument(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { applicationId } = req.params;
      const { documentType, uploadOrder } = req.body;

      if (!documentType) {
        return res.status(400).json({ error: 'Document type is required' });
      }

      const document = await documentService.uploadDocument(
        applicationId,
        { documentType, uploadOrder: uploadOrder ? parseInt(uploadOrder) : 0 },
        req.file
      );

      // Trigger AI extraction in background (simplified - in production use queue)
      setTimeout(async () => {
        try {
          const extractionResult = await aiService.extractDocumentData(
            document.file_path,
            documentType,
            req.body.programId
          );

          await documentService.updateExtractedData(
            document.id,
            extractionResult.extractedData,
            extractionResult.confidenceScore
          );
        } catch (error) {
          console.error('Background AI extraction error:', error);
        }
      }, 1000);

      res.status(201).json({
        message: 'Document uploaded successfully',
        document: {
          ...document,
          file_path: undefined, // Don't expose file path
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getApplicationDocuments(req, res, next) {
    try {
      const { applicationId } = req.params;

      const documents = await documentService.getApplicationDocuments(applicationId);

      // Remove file paths from response for security
      const safeDocuments = documents.map(doc => ({
        ...doc,
        file_path: undefined,
      }));

      res.json(safeDocuments);
    } catch (error) {
      next(error);
    }
  }

  async getDocument(req, res, next) {
    try {
      const { id } = req.params;

      const document = await documentService.getDocumentFile(
        id,
        req.user.id,
        req.user.role
      );

      res.json({
        ...document,
        file_path: undefined, // Don't expose actual path in API response
      });
    } catch (error) {
      next(error);
    }
  }

  async downloadDocument(req, res, next) {
    try {
      const { id } = req.params;

      const document = await documentService.getDocumentFile(
        id,
        req.user.id,
        req.user.role
      );

      if (!await fs.access(document.file_path).then(() => true).catch(() => false)) {
        return res.status(404).json({ error: 'File not found' });
      }

      res.download(document.file_path, document.file_name);
    } catch (error) {
      next(error);
    }
  }

  async confirmExtractedData(req, res, next) {
    try {
      const { id } = req.params;

      const document = await documentService.confirmExtractedData(id, req.user.id);

      res.json({
        message: 'Extracted data confirmed successfully',
        document,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateDocumentStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, adminNotes } = req.body;

      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      const document = await documentService.updateDocumentStatus(
        id,
        status,
        adminNotes
      );

      res.json({
        message: 'Document status updated successfully',
        document,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DocumentController();


