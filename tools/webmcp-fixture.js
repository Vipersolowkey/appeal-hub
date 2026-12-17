/* global window, document */
// TEST DOUBLE ONLY. Never imported by application code or included in dist/.
const fixtureState = {
  tools: {},
  signals: [],
  interactionCalls: 0,
  async refuse() {
    try {
      await this.tools.draftCommunityAppeal.execute(
        {
          reelIds: ["demo-himass-group"],
          message: "Please review the evidence",
        },
        {
          requestUserInteraction: async () => {
            this.interactionCalls++;
            throw new Error("client refused");
          },
        },
      );
      return false;
    } catch {
      return true;
    }
  },
  start() {
    this.pending = this.tools.draftCommunityAppeal
      .execute(
        {
          reelIds: ["demo-himass-group"],
          message: "Please review the evidence",
        },
        {
          requestUserInteraction: async (cb) => {
            this.interactionCalls++;
            return cb();
          },
        },
      )
      .then(
        (result) => {
          this.result = result;
        },
        (error) => {
          this.error = error.message;
        },
      );
  },
  snapshot() {
    return {
      toolCount: Object.keys(this.tools).length,
      interactionCalls: this.interactionCalls,
      result: this.result,
    };
  },
};
window.__webmcpTestFixture = fixtureState;
Object.defineProperty(document, "modelContext", {
  configurable: true,
  value: {
    async registerTool(tool, options) {
      if (fixtureState.tools[tool.name]) throw new Error("Duplicate tool");
      fixtureState.tools[tool.name] = tool;
      fixtureState.signals.push(options.signal);
      options.signal.addEventListener(
        "abort",
        () => delete fixtureState.tools[tool.name],
        { once: true },
      );
    },
    unregisterTool(name) {
      delete fixtureState.tools[name];
    },
  },
});
