import { PollutionReport } from '../../types';

const wait = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockReportService = {
  async uploadReport(report: PollutionReport) {
    await wait();
    return {
      ...report,
      synced: true,
    };
  },
  async syncReports(reports: PollutionReport[]) {
    await wait(1000);
    return reports.map((report) => ({
      ...report,
      synced: true,
    }));
  },
};
