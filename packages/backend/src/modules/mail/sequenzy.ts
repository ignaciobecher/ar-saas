const DEFAULT_SEQUENZY_API_URL =
  'https://api.sequenzy.com/api/v1/transactional/send';

export interface SequenzyAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

export interface SequenzyEmailPayload {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: SequenzyAttachment[];
}

export async function sendViaSequenzy(
  payload: SequenzyEmailPayload,
  options: { apiKey: string; apiUrl?: string },
): Promise<{ emailSendId?: string }> {
  const endpoint = options.apiUrl?.trim() || DEFAULT_SEQUENZY_API_URL;
  const attachments = payload.attachments?.map((att) => ({
    filename: att.filename,
    content: Buffer.isBuffer(att.content)
      ? att.content.toString('base64')
      : Buffer.from(att.content, 'utf-8').toString('base64'),
    ...(att.contentType ? { contentType: att.contentType } : {}),
  }));

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: payload.to,
      from: payload.from,
      subject: payload.subject,
      body: payload.html,
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      ...(attachments?.length ? { attachments } : {}),
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    success?: boolean;
    emailSendId?: string;
    error?: string;
  } | null;

  if (!response.ok || data?.success === false) {
    throw new Error(
      `Sequenzy API error (${response.status}): ${data?.error ?? 'Request failed'}`,
    );
  }

  return { emailSendId: data?.emailSendId };
}
