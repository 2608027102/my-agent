export async function execute(params, context) {
  const { title, message } = params;

  if (!title || !message) {
    return {
      success: false,
      output: 'Both title and message are required.',
    };
  }

  try {
    context.db.prepare(
      "INSERT INTO notifications (id, title, message, read, created_at) VALUES (?, ?, ?, 0, datetime('now'))"
    ).run(globalThis.crypto.randomUUID(), title, message);

    return {
      success: true,
      output: `Notification sent: ${title}`,
      data: { title, message },
    };
  } catch (err) {
    return {
      success: false,
      output: `Failed to send notification: ${err.message}`,
    };
  }
}
