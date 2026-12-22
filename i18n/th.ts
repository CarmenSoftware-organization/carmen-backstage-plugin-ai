import type { en } from './en';

/** Thai strings this plugin owns. Typed as the plugin's English catalog, so a missing key is a compile error. */
export const th: typeof en = {
  nav: {
    aiConfig: 'ตั้งค่า AI',
  },
  pages: {
    aiConfig: {
      title: 'ตั้งค่า AI',
      subtitle: 'โมเดล prompt ขีดจำกัด และกฎของบริการ AI ค่าชุดเดียวใช้กับทุกหน่วยธุรกิจ',
      version: 'เวอร์ชัน {{version}}',
      kindSeed: 'ค่าตั้งต้น',
      kindPublish: 'เผยแพร่',
      kindRollback: 'ย้อนกลับไปเวอร์ชัน {{version}}',
      madeBy: '{{kind}} โดย {{by}} เมื่อ {{at}}',
      activeSince: 'ที่ใช้อยู่: {{kind}} โดย {{by}} เมื่อ {{at}}',
      inUse: 'ใช้อยู่',
      loadFailed: 'โหลดค่าของ AI ไม่สำเร็จ: {{detail}}',
      tabGeneral: 'ทั่วไป',
      tabPoCheck: 'PO check',
      tabInvoiceCheck: 'Invoice check',
      on: 'เปิด',
      off: 'ปิด',
      fromGeneral: 'ใช้ค่าทั่วไป',
      modelDefault: 'ตามค่าเริ่มของโมเดล',

      // form
      editDraft: 'แก้ฉบับร่าง',
      saveDraft: 'บันทึกฉบับร่าง',
      useGeneral: 'ใช้ค่าทั่วไป ({{value}})',
      emptyMeansGeneral: 'เว้นว่างเพื่อใช้ค่าทั่วไป',
      range: '{{min}} ถึง {{max}}',
      characters: '{{count}} จาก {{max}} ตัวอักษร',
      required: 'กรุณากรอกค่า',
      notInteger: 'กรอกเป็นจำนวนเต็ม',
      notNumber: 'กรอกเป็นตัวเลข',
      outOfRange: 'กรอกค่าตั้งแต่ {{min}} ถึง {{max}}',
      badLength: 'กรอก {{min}} ถึง {{max}} ตัวอักษร',
      draftSaved: 'บันทึกฉบับร่างแล้ว ยังไม่มีผลจนกว่าจะเผยแพร่',
      saveFailed: 'บันทึกฉบับร่างไม่สำเร็จ: {{detail}}',
      refused: 'บริการ AI ไม่รับค่าของ: {{names}}',
      conflictKept:
        'มีคนอื่นแก้ค่าระหว่างที่คุณกำลังแก้ ระบบโหลดค่าของเขามาแล้วและเก็บค่าที่คุณแก้ไว้ ตรวจดูแล้วบันทึกอีกครั้ง',
      conflictClash:
        'มีคนอื่นแก้ค่าระหว่างที่คุณกำลังแก้ ระบบโหลดค่าของเขามาแล้วและเก็บค่าที่คุณแก้ไว้ ค่าที่แก้ทั้งคู่: {{names}} ถ้าบันทึกจะใช้ค่าของคุณ',
      conflictReloaded: 'มีคนอื่นแก้ค่าไปก่อน จึงยังไม่ได้ทำรายการนี้ โหลดค่าล่าสุดมาให้แล้ว',
      cancelTitle: 'ทิ้งสิ่งที่แก้ไว้?',
      cancelHelp: 'สิ่งที่พิมพ์หลังบันทึกครั้งล่าสุดจะหายไป',
      cancelConfirm: 'ทิ้งสิ่งที่แก้',
      keepEditing: 'แก้ต่อ',

      // draft
      draftChanges: 'ฉบับร่างแก้ไว้ {{count}} ค่า',
      draftWaiting: 'บันทึกล่าสุดโดย {{by}} เมื่อ {{at}} ยังไม่มีผลจนกว่าจะเผยแพร่',
      draftStale:
        'ฉบับร่างนี้ทำจากเวอร์ชัน {{base}} แต่ตอนนี้ใช้เวอร์ชัน {{version}} ถ้าจะเผยแพร่ ให้เปิดแก้ฉบับร่างแล้วบันทึกอีกครั้ง',
      discard: 'ทิ้งฉบับร่าง',
      discardTitle: 'ทิ้งฉบับร่าง?',
      discardHelp: 'ค่าที่แก้ไว้ {{count}} ค่าจะหายไป ค่าที่ใช้อยู่ไม่เปลี่ยน',
      discarded: 'ทิ้งฉบับร่างแล้ว',
      viewChanges: 'ดูสิ่งที่เปลี่ยน',
      reviewAndPublish: 'ตรวจและเผยแพร่',
      publishTitle: 'เผยแพร่ฉบับร่าง?',
      publish: 'เผยแพร่',
      published: 'เผยแพร่เวอร์ชัน {{version}} แล้ว ทุกคำขอ AI จะใช้ค่าใหม่ภายใน 30 วินาที',
      actionFailed: 'ทำรายการไม่สำเร็จ: {{detail}}',

      // changes
      changes: 'สิ่งที่เปลี่ยน',
      comparedWithActive: 'เทียบกับเวอร์ชัน {{version}} ที่ใช้อยู่',
      noDifference: 'ไม่มีค่าที่ต่างกัน',
      becomes: 'เปลี่ยนเป็น',
      close: 'ปิด',
      fromLine: 'ตั้งแต่บรรทัด {{line}}',
      note: 'หมายเหตุ (ไม่บังคับ)',
      notePlaceholder: 'เปลี่ยนเพราะอะไร',

      // history
      history: 'ประวัติ',
      historyHelp: 'เปิดเวอร์ชันเพื่อดูค่า การย้อนกลับจะสร้างเวอร์ชันใหม่ที่มีค่าเดียวกัน',
      historyFailed: 'โหลดประวัติไม่สำเร็จ: {{detail}}',
      showOlder: 'ดูเวอร์ชันเก่ากว่านี้',
      allVersions: 'ทุกเวอร์ชัน',
      rollback: 'ย้อนกลับไปเวอร์ชันนี้',
      rollbackTitle: 'ย้อนกลับไปเวอร์ชัน {{version}}?',
      rolledBack:
        'กลับไปใช้ค่าของเวอร์ชัน {{from}} แล้ว เป็นเวอร์ชัน {{version}} ทุกคำขอ AI จะใช้ค่านี้ภายใน 30 วินาที',
    },
  },
};
