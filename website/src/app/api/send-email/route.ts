import { NextResponse } from 'next/server';
import { translate } from '@/lib/i18n';
import { isRecord, MAX_INQUIRY_BODY_BYTES, readJsonBody, textField } from '@/lib/validation';
import { sendInquiryEmail } from '@/lib/server/inquiry-email';
import { checkRateLimit, requestIp } from '@/lib/server/inquiry-guards';

export async function POST(req: Request) {
  if (!checkRateLimit(requestIp(req.headers))) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please try again later.' },
      { status: 429 },
    );
  }

  const parsedBody = await readJsonBody(req, MAX_INQUIRY_BODY_BYTES);
  if (!parsedBody.ok) {
    if (parsedBody.reason === 'too-large') {
      return NextResponse.json(
        { success: false, error: 'Inquiry request is too large.' },
        { status: 413 },
      );
    }
    return NextResponse.json(
      { success: false, error: 'Invalid JSON payload' },
      { status: 400 },
    );
  }
  if (!isRecord(parsedBody.value)) {
    return NextResponse.json(
      { success: false, error: 'Invalid inquiry' },
      { status: 400 },
    );
  }
  const body = parsedBody.value;

  const name = textField(body.name);
  const phone = textField(body.phone);
  const email = textField(body.email);
  const product = textField(body.productTitle) || translate('en', 'notifications.inquiry.general');
  const category = textField(body.categoryName);
  const message = textField(body.message);
  const validPhone = /^[\d\s+()\-]{7,20}$/.test(phone) && phone.replace(/\D/g, '').length >= 7;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  const invalidContact = (!validPhone && !validEmail)
    || (Boolean(phone) && !validPhone)
    || (Boolean(email) && !validEmail);
  const invalidDetails = name.length < 2
    || name.length > 100
    || invalidContact
    || message.length > 2000
    || product.length > 200
    || category.length > 200;
  if (invalidDetails) {
    return NextResponse.json(
      { success: false, error: 'Please provide valid name, contact and inquiry details.' },
      { status: 400 },
    );
  }

  try {
    const messageId = await sendInquiryEmail({
      name,
      contact: [phone, email].filter(Boolean).join(' / '),
      product,
      category,
      message,
    });
    if (!messageId) {
      return NextResponse.json(
        { success: false, error: 'Email service is currently unconfigured' },
        { status: 503 },
      );
    }
    return NextResponse.json({ success: true, messageId });
  } catch (error) {
    console.error('[send-email] Delivery failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to dispatch email' }, { status: 500 });
  }
}
