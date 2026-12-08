import { reportService } from './report.service.js';

export const reportController = {
  getSummary(_req, res, next) {
    try {
      const summary = reportService.getSummary();
      res.status(200).json({ data: summary });
    } catch (err) {
      next(err);
    }
  },

  exportReport(req, res, next) {
    try {
      const format = req.query.format === 'csv' ? 'csv' : 'json';
      const exported = reportService.exportReport(format);
      res.setHeader('Content-Type', exported.contentType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${exported.filename}"`
      );
      res.status(200).send(exported.body);
    } catch (err) {
      next(err);
    }
  },
};
