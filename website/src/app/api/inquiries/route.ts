// Older clients get a clear response without transmitting customer data upstream.
export function GET() {
  return Response.json(
    { success: false, error: 'This inquiry service has closed. Use the contact form.', contactUrl: '/contact#contact-form' },
    { status: 410 },
  );
}

export const POST = GET;
