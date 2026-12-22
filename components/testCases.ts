/**
 * ข้อมูลตัวอย่างที่ส่งคู่กับไฟล์ ต่อฟีเจอร์ที่ทดสอบได้ ฟีเจอร์ใหม่ต้องเพิ่มที่นี่และที่ gateway
 * The data sent with the file, one sample per feature that can be tested. This is the request of the
 * feature's own endpoint (micro-ai docs/api-po-check.md §5, docs/api-invoice-check.md §5), so a new
 * feature needs a row here and one in the gateway.
 */
export const TEST_SAMPLES: Record<string, object> = {
  po_check: {
    bu_code: 'TEST',
    vendor: { name: 'บริษัท ตัวอย่าง จำกัด', tax_id: '0105536000000' },
    po_lines: [
      {
        po_detail_id: 'line-1',
        po_no: 'PO0001',
        product: { code: 'BEV-001', name: 'Pepsi 320 ml', local_name: 'เป๊ปซี่ 320 มล.' },
        order_unit: { name: 'Box', conversion_factor: 24 },
        base_unit: { name: 'Can' },
        remain_qty: 10,
        price: 360,
        is_tax_included: false,
      },
    ],
  },
  invoice_check: {
    bu: 'TEST',
    buyer: { name: 'บริษัท ตัวอย่าง จำกัด', tax_id: '0105559012342', branch: '00000' },
  },
};

export const TEST_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
/** The gateway's limit */
export const TEST_FILE_MAX_BYTES = 10 * 1024 * 1024;

export const isJsonObject = (text: string): boolean => {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  } catch {
    return false;
  }
};

export interface ComparedValue {
  path: string;
  /** undefined = this side has no such value */
  active?: string;
  draft?: string;
}

/** Differ on every run or are shown above the comparison */
const NOT_RESULTS = ['request_id', 'model', 'prompt_version'];

/** An item is named by its own key where it has one, so items still line up when one side has more of them */
const itemName = (item: unknown, index: number): string => {
  const { po_detail_id: line, rule_id: rule } = (item ?? {}) as { po_detail_id?: unknown; rule_id?: unknown };
  return String(line ?? rule ?? index + 1);
};

const flatten = (value: unknown, path: string, into: Map<string, string>): Map<string, string> => {
  const children: [string, unknown][] = Array.isArray(value)
    ? value.map((item, i) => [`${path}[${itemName(item, i)}]`, item])
    : typeof value === 'object' && value !== null
      ? Object.entries(value).map(([key, child]) => [path ? `${path}.${key}` : key, child])
      : [];
  if (children.length === 0) into.set(path, typeof value === 'string' ? value : JSON.stringify(value));
  children.forEach(([childPath, child]) => {
    if (!NOT_RESULTS.includes(childPath)) flatten(child, childPath, into);
  });
  return into;
};

/** Every value of two answers side by side, in the order they came */
export const compareAnswers = (active: unknown, draft: unknown): ComparedValue[] => {
  const [a, b] = [active, draft].map((body) =>
    body === undefined ? new Map<string, string>() : flatten(body, '', new Map()),
  );
  return Array.from(new Set([...Array.from(a.keys()), ...Array.from(b.keys())])).map((path) => ({
    path,
    active: a.get(path),
    draft: b.get(path),
  }));
};

/** `CODE: message` of a failed side; po_check says `message`, invoice_check says `error` */
export const failureText = (body: unknown): string => {
  const { code, message, error } = (body ?? {}) as { code?: unknown; message?: unknown; error?: unknown };
  return [code, message ?? error].filter((part) => typeof part === 'string').join(': ');
};
