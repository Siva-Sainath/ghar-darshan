// A typed number into links a phone understands. Null until it looks like a whole number. Pure.
const digits = text => String(text ?? '').replace(/\D/g, '');
export const telLink = text => (/^\+?[\d\s()-]+$/.test(String(text ?? '').trim()) && digits(text).length >= 8 && digits(text).length <= 15 ? `tel:${String(text).trim().startsWith('+') ? '+' : ''}${digits(text)}` : null);
// WhatsApp needs the country code, so only numbers written with a + are offered.
export const whatsappLink = text => (String(text ?? '').trim().startsWith('+') && telLink(text) ? `https://wa.me/${digits(text)}` : null);
