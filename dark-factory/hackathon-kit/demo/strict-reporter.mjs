// Expected failures, retries and skipped cases cannot count toward green evidence.
export default class StrictReporter {
  failed = false;

  onBegin(config) {
    this.failed = config.projects.some(project => project.retries !== 0);
  }

  onTestEnd(test, result) {
    if (test.expectedStatus !== 'passed' || result.status !== 'passed' ||
        test.retries !== 0 || result.retry !== 0) this.failed = true;
  }

  async onEnd() {
    if (this.failed) return { status: 'failed' };
  }
}
