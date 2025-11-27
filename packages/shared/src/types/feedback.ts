export interface FeedbackEntry {
  id: string;
  authorId: string | null;
  authorName: string;
  authorAvatarUrl?: string | null;
  message: string;
  rating: number | null;
  createdAt: string;
}

export interface FeedbackListResponse {
  feedback: FeedbackEntry[];
  nextCursor: string | null;
  totalCount: number;
  averageRating: number | null;
}

export interface CreateFeedbackRequest {
  message: string;
  rating?: number | null;
  authorName?: string | null;
}

export interface CreateFeedbackResponse {
  feedback: FeedbackEntry;
}
