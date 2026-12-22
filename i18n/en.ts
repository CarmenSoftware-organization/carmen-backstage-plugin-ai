/** English strings this plugin owns. */
export const en = {
  nav: {
    aiConfig: 'AI Settings',
  },
  pages: {
    aiConfig: {
      title: 'AI Settings',
      subtitle: 'Models, prompts, limits and rules of the AI service. One set of values serves every business unit.',
      version: 'Version {{version}}',
      kindSeed: 'First values',
      kindPublish: 'Published',
      kindRollback: 'Rolled back to version {{version}}',
      madeBy: '{{kind}} by {{by}}, {{at}}',
      activeSince: 'In use now: {{kind}} by {{by}}, {{at}}',
      inUse: 'In use',
      loadFailed: 'Could not load the AI settings: {{detail}}',
      tabGeneral: 'General',
      tabPoCheck: 'PO check',
      tabInvoiceCheck: 'Invoice check',
      on: 'On',
      off: 'Off',
      fromGeneral: 'from General',
      modelDefault: "Model's default",

      // form
      editDraft: 'Edit draft',
      saveDraft: 'Save draft',
      useGeneral: 'Use General ({{value}})',
      emptyMeansGeneral: 'Leave empty to use the General value',
      range: '{{min}} to {{max}}',
      characters: '{{count}} of {{max}} characters',
      required: 'Enter a value',
      notInteger: 'Enter a whole number',
      notNumber: 'Enter a number',
      outOfRange: 'Enter a value from {{min}} to {{max}}',
      badLength: 'Enter {{min}} to {{max}} characters',
      draftSaved: 'Draft saved. It has no effect until it is published.',
      saveFailed: 'Could not save the draft: {{detail}}',
      refused: 'The AI service does not accept: {{names}}',
      conflictKept:
        'Someone else changed the settings while you were editing. Their values are loaded and yours are kept. Check them, then save again.',
      conflictClash:
        'Someone else changed the settings while you were editing. Their values are loaded and yours are kept. You both changed {{names}}: saving uses your value.',
      conflictReloaded: 'Someone else changed the settings first, so nothing was done. The latest values are loaded.',
      cancelTitle: 'Discard your changes?',
      cancelHelp: 'What you typed since the last save will be lost.',
      cancelConfirm: 'Discard changes',
      keepEditing: 'Keep editing',

      // draft
      draftChanges: 'Draft with {{count}} {{count#change|changes}}.',
      draftWaiting: 'Last saved by {{by}}, {{at}}. It has no effect until it is published.',
      draftStale:
        'The draft was made from version {{base}}, but version {{version}} is in use now. To publish it, edit the draft and save it again.',
      discard: 'Discard draft',
      discardTitle: 'Discard the draft?',
      discardHelp: 'Its {{count}} {{count#change|changes}} will be lost. The settings in use stay as they are.',
      discarded: 'Draft discarded',
      viewChanges: 'View changes',
      reviewAndPublish: 'Review and publish',
      publishTitle: 'Publish the draft?',
      publish: 'Publish',
      published: 'Version {{version}} is published. All AI requests use it within 30 seconds.',
      actionFailed: 'The request failed: {{detail}}',

      // changes
      changes: 'Changes',
      comparedWithActive: 'Compared with version {{version}}, in use now',
      noDifference: 'No differences',
      becomes: 'becomes',
      close: 'Close',
      fromLine: 'from line {{line}}',
      note: 'Note (optional)',
      notePlaceholder: 'Why this change is made',

      // history
      history: 'History',
      historyHelp: 'Open a version to see its values. Going back makes a new version with the same values.',
      historyFailed: 'Could not load the history: {{detail}}',
      showOlder: 'Show older versions',
      allVersions: 'All versions',
      rollback: 'Go back to this version',
      rollbackTitle: 'Go back to version {{version}}?',
      rolledBack:
        'Back to the values of version {{from}}, now version {{version}}. All AI requests use it within 30 seconds.',
    },
  },
};
