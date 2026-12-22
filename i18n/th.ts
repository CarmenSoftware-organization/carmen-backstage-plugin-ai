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
      kindRollback: 'ย้อนกลับ',
      activeSince: 'ที่ใช้อยู่: {{kind}}โดย {{by}} เมื่อ {{at}}',
      draftWaiting: 'มีฉบับร่างรออยู่ บันทึกล่าสุดโดย {{by}} เมื่อ {{at}} ยังไม่มีผลจนกว่าจะเผยแพร่',
      loadFailed: 'โหลดค่าของ AI ไม่สำเร็จ: {{detail}}',
      tabGeneral: 'ทั่วไป',
      tabPoCheck: 'PO check',
      tabInvoiceCheck: 'Invoice check',
      on: 'เปิด',
      off: 'ปิด',
      fromGeneral: 'ใช้ค่าทั่วไป',
      modelDefault: 'ตามค่าเริ่มของโมเดล',
    },
  },
};
