import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

// Instantiated lazily inside the handler so the build doesn't fail without env vars
function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

interface SignupPayload {
  firstName: string;
  lastName: string;
  email: string;
  company?: string;
  jobTitle?: string;
  industry: string;
  industryOther?: string;
}

export async function POST(req: NextRequest) {
  const body: SignupPayload = await req.json();
  const { firstName, lastName, email, company, jobTitle, industry, industryOther } = body;

  if (!firstName || !lastName || !email || !industry) {
    return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
  }

  const industryDisplay = industry === 'Other' && industryOther ? `Other – ${industryOther}` : industry;

  // The notification email is the only record of a signup, so a failed send has
  // to surface as an error rather than being logged and swallowed.
  const { error: emailError } = await getResend().emails.send({
    from: 'The Giving League <notifications@thegivingleague.org>',
    to: ['nate.mcgee@thegivingleague.org', 'ryan.m.foshage@gmail.com', 'nathan.mcgee49@gmail.com'],
    replyTo: email,
    subject: `New Sign-Up: ${firstName} ${lastName}`,
    html: `
      <h2>New Giving League Sign-Up</h2>
      <table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif;">
        <tr><td><strong>Name</strong></td><td>${firstName} ${lastName}</td></tr>
        <tr><td><strong>Email</strong></td><td>${email}</td></tr>
        <tr><td><strong>Company</strong></td><td>${company || '—'}</td></tr>
        <tr><td><strong>Job Title</strong></td><td>${jobTitle || '—'}</td></tr>
        <tr><td><strong>Experience</strong></td><td>${industryDisplay}</td></tr>
      </table>
    `,
  });

  if (emailError) {
    console.error('Resend send error:', emailError);
    return NextResponse.json(
      { error: 'Failed to submit signup. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
