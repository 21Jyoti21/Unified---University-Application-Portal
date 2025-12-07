const applicationService = require('../services/applicationService');

class ApplicationController {
  async createApplication(req, res, next) {
    try {
      const { programId, personalInfo, academicHistory, additionalInfo } = req.body;

      if (!programId || !personalInfo || !academicHistory) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const application = await applicationService.createApplication(
        req.user.id,
        programId,
        { personalInfo, academicHistory, additionalInfo }
      );

      res.status(201).json({
        message: 'Application created successfully',
        application,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateApplication(req, res, next) {
    try {
      const { id } = req.params;
      const { personalInfo, academicHistory, additionalInfo, status } = req.body;

      const application = await applicationService.updateApplication(
        id,
        req.user.id,
        { personalInfo, academicHistory, additionalInfo, status }
      );

      res.json({
        message: 'Application updated successfully',
        application,
      });
    } catch (error) {
      next(error);
    }
  }

  async submitApplication(req, res, next) {
    try {
      const { id } = req.params;

      const application = await applicationService.submitApplication(id, req.user.id);

      res.json({
        message: 'Application submitted successfully',
        application,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyApplications(req, res, next) {
    try {
      const applications = await applicationService.getStudentApplications(req.user.id);
      res.json(applications);
    } catch (error) {
      next(error);
    }
  }

  async getApplication(req, res, next) {
    try {
      const { id } = req.params;

      const application = await applicationService.getApplicationById(
        id,
        req.user.id,
        req.user.role
      );

      res.json(application);
    } catch (error) {
      next(error);
    }
  }

  async getAllApplications(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        programId: req.query.programId,
        universityId: req.query.universityId,
      };

      const applications = await applicationService.getAllApplications(filters);
      res.json(applications);
    } catch (error) {
      next(error);
    }
  }

  async updateApplicationStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      const application = await applicationService.updateApplicationStatus(
        id,
        req.user.id,
        status,
        notes
      );

      res.json({
        message: 'Application status updated successfully',
        application,
      });
    } catch (error) {
      next(error);
    }
  }

  async raiseIssue(req, res, next) {
    try {
      const { id } = req.params;
      const { documentId, issueType, title, description } = req.body;

      if (!issueType || !title || !description) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const issue = await applicationService.raiseIssue(
        id,
        documentId,
        req.user.id,
        { issueType, title, description }
      );

      res.status(201).json({
        message: 'Issue raised successfully',
        issue,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ApplicationController();


