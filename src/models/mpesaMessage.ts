import type { MpesaDirection } from './mpesaDraft';

export type ParsedMpesaMessage = {
    mpesa_code?: string;
    amount?: number;
    direction?: MpesaDirection;
    counterparty?: string;
    occurred_at?: string;
};

function localDateTime(
    day: number,
    month: number,
    yearValue: number,
    hourValue: number,
    minute: number,
    meridiem?: string,
): string | undefined {
    const year = yearValue < 100 ? 2000 + yearValue : yearValue;
    let hour = hourValue;
    if (meridiem) {
        if (hour < 1 || hour > 12) return undefined;
        if (meridiem.toUpperCase() === 'PM' && hour !== 12) hour += 12;
        if (meridiem.toUpperCase() === 'AM' && hour === 12) hour = 0;
    }
    if (hour > 23 || minute > 59) return undefined;

    const date = new Date(year, month - 1, day, hour, minute);
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return undefined;
    }

    const pad = (value: number) => String(value).padStart(2, '0');
    return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

function extractCounterparty(
    message: string,
    direction?: MpesaDirection,
): string | undefined {
    const endOfCounterparty =
        String.raw`(?=\s+on\s+\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b|\s+(?:new\s+)?m-pesa\s+balance|\s+transaction\s+cost|[\r\n]|$)`;
    const received = new RegExp(
        String.raw`\b(?:you have\s+)?received\b[\s\S]{0,100}?\bfrom\s+([\s\S]+?)${endOfCounterparty}`,
        'i',
    );
    const sent = new RegExp(
        String.raw`\b(?:sent|paid|transferred)\b[\s\S]{0,100}?\bto\s+([\s\S]+?)${endOfCounterparty}`,
        'i',
    );
    const withdrawn = new RegExp(
        String.raw`\bwithdrawn\b[\s\S]{0,100}?\bfrom\s+([\s\S]+?)${endOfCounterparty}`,
        'i',
    );

    const match = direction === 'received'
        ? received.exec(message)
        : direction === 'sent'
            ? sent.exec(message) ?? withdrawn.exec(message)
            : received.exec(message) ?? sent.exec(message) ?? withdrawn.exec(message);
    const counterparty = match?.[1]?.trim().replace(/[.,;]+$/, '');
    return counterparty || undefined;
}

export function parseMpesaMessage(message: string): ParsedMpesaMessage {
    const text = message.trim();
    if (!text) {
        throw new Error('Paste an M-Pesa message first.');
    }

    const fields: ParsedMpesaMessage = {};
    const code = text.match(/\b[A-Z0-9]{10}\b/gi)?.find(
        (candidate) => /[A-Z]/i.test(candidate) && /\d/.test(candidate),
    );
    if (code) fields.mpesa_code = code.toUpperCase();

    const amountMatch = text.match(/\b(?:Ksh\.?|KES)\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (amountMatch) {
        const amount = Number(amountMatch[1].replace(/,/g, ''));
        if (Number.isSafeInteger(amount) && amount > 0) fields.amount = amount;
    }

    if (/\b(?:you have\s+)?received\b|\bcredited\b/i.test(text)) {
        fields.direction = 'received';
    } else if (/\b(?:sent|paid|transferred|withdrawn)\b/i.test(text)) {
        fields.direction = 'sent';
    }

    const dateMatch = text.match(
        /\b(?:on\s+)?(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\s+at\s+(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i,
    );
    if (dateMatch) {
        const parsedDate = localDateTime(
            Number(dateMatch[1]),
            Number(dateMatch[2]),
            Number(dateMatch[3]),
            Number(dateMatch[4]),
            Number(dateMatch[5]),
            dateMatch[6],
        );
        if (parsedDate) fields.occurred_at = parsedDate;
    }

    const counterparty = extractCounterparty(text, fields.direction);
    if (counterparty) fields.counterparty = counterparty;
    if (Object.keys(fields).length === 0) {
        throw new Error('Could not recognize M-Pesa details in that message.');
    }
    return fields;
}
