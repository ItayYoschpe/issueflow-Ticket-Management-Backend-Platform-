export interface MentionedUser {
  id: number;
  username: string;
  fullName: string;
}

export interface CommentResponse {
  id: number;
  ticketId: number;
  authorId: number;
  content: string;
  mentionedUsers: MentionedUser[];
}
