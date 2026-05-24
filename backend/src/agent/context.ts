interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface Session {
  id: string;
  messages: Message[];
  createdAt: Date;
  lastActive: Date;
}

export class ContextManager {
  private sessions: Map<string, Session> = new Map();
  private maxHistory = 50;

  getOrCreateSession(sessionId: string): Session {
    let session = this.sessions.get(sessionId);
    if (!session) {
      session = {
        id: sessionId,
        messages: [],
        createdAt: new Date(),
        lastActive: new Date(),
      };
      this.sessions.set(sessionId, session);
    }
    return session;
  }

  addMessage(sessionId: string, message: Message): void {
    const session = this.getOrCreateSession(sessionId);
    session.messages.push(message);
    session.lastActive = new Date();

    if (session.messages.length > this.maxHistory) {
      session.messages = session.messages.slice(-this.maxHistory);
    }
  }

  getHistory(sessionId: string, limit = 20): Message[] {
    const session = this.sessions.get(sessionId);
    if (!session) return [];
    return session.messages.slice(-limit);
  }

  clear(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}
